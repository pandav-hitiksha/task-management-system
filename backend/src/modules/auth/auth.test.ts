import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { ErrorCode } from '../../constants/enums.js';
import { PasswordResetTokenModel } from '../../models/passwordResetToken.model.js';
import { UserModel } from '../../models/user.model.js';
import { generateOpaqueToken, hashToken } from '../../utils/crypto.js';
import { clearMemoryRefreshStore } from './refreshToken.store.js';

let mongo: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterEach(async () => {
  clearMemoryRefreshStore();
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('Auth module (/api/v1/auth)', () => {
  const validUser = {
    name: 'Asha Patel',
    email: 'asha@example.com',
    password: 'StrongPassword@123',
  };

  it('signs up a user, sets refresh cookie, and never exposes passwordHash', async () => {
    const res = await request(app).post('/api/v1/auth/signup').send(validUser);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user.email).toBe(validUser.email);
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.headers['set-cookie']?.join(';')).toContain('cadence_refresh=');
  });

  it('rejects weak password like 12345678 with 400 VALIDATION_ERROR', async () => {
    const res = await request(app)
      .post('/api/v1/auth/signup')
      .send({ ...validUser, password: '12345678' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
  });

  it('rejects duplicate email signup with 409 CONFLICT', async () => {
    await request(app).post('/api/v1/auth/signup').send(validUser);
    const res = await request(app).post('/api/v1/auth/signup').send(validUser);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe(ErrorCode.CONFLICT);
  });

  it('authenticates login and fetches /me with Bearer token', async () => {
    await request(app).post('/api/v1/auth/signup').send(validUser);

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: validUser.email, password: validUser.password });
    expect(loginRes.status).toBe(200);

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.name).toBe(validUser.name);
  });

  it('rejects wrong password with 401 UNAUTHORIZED', async () => {
    await request(app).post('/api/v1/auth/signup').send(validUser);
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: validUser.email, password: 'WrongPassword1' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe(ErrorCode.UNAUTHORIZED);
  });

  it('rotates refresh token and revokes family on reuse', async () => {
    const agent = request.agent(app);
    const signupRes = await agent.post('/api/v1/auth/signup').send(validUser);
    const firstCookie = signupRes.headers['set-cookie']?.[0];
    expect(firstCookie).toBeTruthy();

    const refresh1 = await agent.post('/api/v1/auth/refresh');
    expect(refresh1.status).toBe(200);
    expect(refresh1.body.data.accessToken).toBeTruthy();

    // Replaying the old rotated cookie should fail and revoke the family.
    const reuseRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', firstCookie as string);
    expect(reuseRes.status).toBe(401);

    const refreshAfterRevoke = await agent.post('/api/v1/auth/refresh');
    expect(refreshAfterRevoke.status).toBe(401);
  });

  it('clears refresh cookie and revokes token on logout', async () => {
    const agent = request.agent(app);
    await agent.post('/api/v1/auth/signup').send(validUser);

    const logoutRes = await agent.post('/api/v1/auth/logout');
    expect(logoutRes.status).toBe(200);

    const refreshRes = await agent.post('/api/v1/auth/refresh');
    expect(refreshRes.status).toBe(401);
  });

  it('returns generic 200 on forgot-password even for unknown email', async () => {
    const res = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'nobody@example.com' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('resets password with valid single-use token and invalidates old login', async () => {
    await request(app).post('/api/v1/auth/signup').send(validUser);
    const user = await UserModel.findOne({ email: validUser.email });
    expect(user).toBeTruthy();

    const rawToken = generateOpaqueToken(32);
    await PasswordResetTokenModel.create({
      userId: user!._id,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });

    const resetRes = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: rawToken, password: 'NewStrongPassword@456' });
    expect(resetRes.status).toBe(200);

    // Token cannot be reused.
    const reuseRes = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: rawToken, password: 'AnotherPassword@789' });
    expect(reuseRes.status).toBe(400);

    const oldLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: validUser.email, password: validUser.password });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: validUser.email, password: 'NewStrongPassword@456' });
    expect(newLogin.status).toBe(200);
  });
});
