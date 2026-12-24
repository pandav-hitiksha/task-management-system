import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { BoardRole } from '../../constants/enums.js';
import { clearMemoryRefreshStore } from '../auth/refreshToken.store.js';

let mongo: MongoMemoryServer;
const app = createApp();

async function signup(email: string, name: string) {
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
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('Users directory search (/api/v1/users/search)', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/api/v1/users/search');
    expect(res.status).toBe(401);
  });

  it('searches registered users by name or email with pagination', async () => {
    const alice = await signup('alice@cadence.dev', 'Alice Patel');
    await signup('bob@cadence.dev', 'Bob Shah');
    await signup('charlie@cadence.dev', 'Charlie Mehta');
    await signup('diana@other.dev', 'Diana Patel');

    const page1 = await request(app)
      .get('/api/v1/users/search?limit=2&page=1')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(page1.status).toBe(200);
    expect(page1.body.data.users).toHaveLength(2);
    expect(page1.body.data.pagination).toEqual({
      page: 1,
      limit: 2,
      total: 4,
      hasMore: true,
    });

    const page2 = await request(app)
      .get('/api/v1/users/search?limit=2&page=2')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(page2.status).toBe(200);
    expect(page2.body.data.users).toHaveLength(2);
    expect(page2.body.data.pagination.hasMore).toBe(false);

    // Search by name.
    const byName = await request(app)
      .get('/api/v1/users/search?q=patel')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(byName.status).toBe(200);
    expect(byName.body.data.users).toHaveLength(2);

    // Search by email domain.
    const byEmail = await request(app)
      .get('/api/v1/users/search?q=charlie@')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(byEmail.status).toBe(200);
    expect(byEmail.body.data.users).toHaveLength(1);
    expect(byEmail.body.data.users[0].email).toBe('charlie@cadence.dev');
  });

  it('excludes board owner and existing members when excludeBoardId is passed', async () => {
    const owner = await signup('owner@cadence.dev', 'Owner');
    const existing = await signup('existing@cadence.dev', 'Existing Member');
    const available = await signup('available@cadence.dev', 'Available User');

    const boardRes = await request(app)
      .post('/api/v1/boards')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name: 'Product' });
    const boardId = boardRes.body.data.board.id as string;

    await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'existing@cadence.dev', role: BoardRole.READ });

    const res = await request(app)
      .get(`/api/v1/users/search?excludeBoardId=${boardId}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.users).toHaveLength(1);
    expect(res.body.data.users[0].id).toBe(available.userId);
    expect(res.body.data.users.some((u: { id: string }) => u.id === owner.userId)).toBe(false);
    expect(res.body.data.users.some((u: { id: string }) => u.id === existing.userId)).toBe(false);
  });

  it('handles special regex characters safely in search query', async () => {
    const owner = await signup('owner@cadence.dev', 'Owner');
    const res = await request(app)
      .get('/api/v1/users/search?q=.*+(test)')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.users).toHaveLength(0);
  });
});
