import fs from 'node:fs/promises';
import path from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { ErrorCode } from '../../constants/enums.js';
import { clearMemoryRefreshStore } from '../auth/refreshToken.store.js';
import { getAvatarsDir } from './avatarUpload.middleware.js';

let mongo: MongoMemoryServer;
const app = createApp();

// Minimal valid 1x1 PNG buffer matching PNG magic bytes.
const TINY_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex',
);

async function signup(email = 'profile@cadence.dev', name = 'Priya Shah') {
  const res = await request(app)
    .post('/api/v1/auth/signup')
    .send({ name, email, password: 'StrongPassword@123' });
  return {
    token: res.body.data.accessToken as string,
    userId: res.body.data.user.id as string,
  };
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterEach(async () => {
  clearMemoryRefreshStore();
  for (const key of Object.keys(mongoose.connection.collections)) {
    await mongoose.connection.collections[key].deleteMany({});
  }
  // Clean up test avatars between runs.
  try {
    const dir = getAvatarsDir();
    const files = await fs.readdir(dir);
    await Promise.all(files.map((f) => fs.unlink(path.join(dir, f))));
  } catch {
    // Ignore if dir does not exist yet.
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('Profile module (/api/v1/profile)', () => {
  it('requires authentication on all profile routes', async () => {
    expect((await request(app).get('/api/v1/profile')).status).toBe(401);
    expect((await request(app).patch('/api/v1/profile').send({ name: 'Test' })).status).toBe(401);
    expect((await request(app).patch('/api/v1/profile/password').send({})).status).toBe(401);
  });

  it('updates display name with Zod validation', async () => {
    const { token } = await signup();

    const invalid = await request(app)
      .patch('/api/v1/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'A' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);

    const updated = await request(app)
      .patch('/api/v1/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Priya Patel' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.user.name).toBe('Priya Patel');
    expect(updated.body.data.user.passwordHash).toBeUndefined();
    expect(updated.body.data.user.avatarPublicId).toBeUndefined();
  });

  it('uploads, replaces (deleting old file), serves, and removes avatar securely', async () => {
    const { token } = await signup();

    // Reject spoofed file masquerading as PNG.
    const spoofed = await request(app)
      .post('/api/v1/profile/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', Buffer.from('<script>alert(1)</script>'), {
        filename: 'fake.png',
        contentType: 'image/png',
      });
    expect(spoofed.status).toBe(400);

    // Reject oversized file > 2MB with 413.
    const bigBuf = Buffer.concat([TINY_PNG, Buffer.alloc(2 * 1024 * 1024 + 64)]);
    const oversized = await request(app)
      .post('/api/v1/profile/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', bigBuf, {
        filename: 'huge.png',
        contentType: 'image/png',
      });
    expect(oversized.status).toBe(413);
    expect(oversized.body.error.code).toBe(ErrorCode.PAYLOAD_TOO_LARGE);

    // First valid upload succeeds & is served statically.
    const first = await request(app)
      .post('/api/v1/profile/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', TINY_PNG, { filename: 'avatar1.png', contentType: 'image/png' });
    expect(first.status).toBe(200);
    const firstUrl = first.body.data.user.avatarUrl as string;
    expect(firstUrl).toMatch(/^\/uploads\/avatars\/.+\.png$/);
    expect(first.body.data.user.avatarPublicId).toBeUndefined();

    const served = await request(app).get(firstUrl);
    expect(served.status).toBe(200);

    // Replace avatar -> old file deleted from disk.
    const firstFile = path.join(getAvatarsDir(), path.basename(firstUrl));
    const second = await request(app)
      .post('/api/v1/profile/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', TINY_PNG, { filename: 'avatar2.png', contentType: 'image/png' });
    expect(second.status).toBe(200);
    const secondUrl = second.body.data.user.avatarUrl as string;
    expect(secondUrl).not.toBe(firstUrl);
    await expect(fs.access(firstFile)).rejects.toThrow();

    // Remove avatar -> clears URL & removes second file.
    const removed = await request(app)
      .delete('/api/v1/profile/avatar')
      .set('Authorization', `Bearer ${token}`);
    expect(removed.status).toBe(200);
    expect(removed.body.data.user.avatarUrl).toBeNull();
    await expect(fs.access(path.join(getAvatarsDir(), path.basename(secondUrl)))).rejects.toThrow();
  });

  it('assigns a default avatar on signup and allows choosing valid preset avatars only', async () => {
    const signupRes = await request(app)
      .post('/api/v1/auth/signup')
      .send({
        name: 'Preset User',
        email: 'preset@cadence.dev',
        password: 'StrongPassword@123',
      });
    expect(signupRes.status).toBe(201);
    expect(signupRes.body.data.user.avatarUrl).toBe('/avatars/avatar-1.jpg');
    const token = signupRes.body.data.accessToken as string;

    // Upload a custom photo first so we verify preset selection cleans it up.
    const uploaded = await request(app)
      .post('/api/v1/profile/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', TINY_PNG, { filename: 'custom.png', contentType: 'image/png' });
    const customUrl = uploaded.body.data.user.avatarUrl as string;
    const customFile = path.join(getAvatarsDir(), path.basename(customUrl));

    // Invalid preset URL must be rejected.
    const bad = await request(app)
      .patch('/api/v1/profile/avatar/preset')
      .set('Authorization', `Bearer ${token}`)
      .send({ avatarUrl: 'https://evil.example/hack.png' });
    expect(bad.status).toBe(400);

    // Valid preset updates DB and removes old custom file.
    const ok = await request(app)
      .patch('/api/v1/profile/avatar/preset')
      .set('Authorization', `Bearer ${token}`)
      .send({ avatarUrl: '/avatars/avatar-4.jpg' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.user.avatarUrl).toBe('/avatars/avatar-4.jpg');
    await expect(fs.access(customFile)).rejects.toThrow();
  });

  it('changes password securely, validates strength & current password, and rotates session', async () => {
    const { token } = await signup();

    // Weak new password rejected.
    const weak = await request(app)
      .patch('/api/v1/profile/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'StrongPassword@123', newPassword: 'weak' });
    expect(weak.status).toBe(400);

    // Reusing current password rejected.
    const same = await request(app)
      .patch('/api/v1/profile/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'StrongPassword@123', newPassword: 'StrongPassword@123' });
    expect(same.status).toBe(400);

    // Wrong current password rejected with 401.
    const wrong = await request(app)
      .patch('/api/v1/profile/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'WrongPassword@999', newPassword: 'NewStrongPassword@456' });
    expect(wrong.status).toBe(401);

    // Valid change succeeds and returns fresh access token.
    const ok = await request(app)
      .patch('/api/v1/profile/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'StrongPassword@123', newPassword: 'NewStrongPassword@456' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.accessToken).toBeTruthy();

    // Old password no longer works, new password does.
    const oldLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'profile@cadence.dev', password: 'StrongPassword@123' });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'profile@cadence.dev', password: 'NewStrongPassword@456' });
    expect(newLogin.status).toBe(200);
  });
});
