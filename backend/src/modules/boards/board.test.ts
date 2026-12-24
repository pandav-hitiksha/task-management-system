import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { BOARD_COLORS, BoardRole, ErrorCode } from '../../constants/enums.js';
import { clearMemoryRefreshStore } from '../auth/refreshToken.store.js';

let mongo: MongoMemoryServer;
const app = createApp();

async function signupAndGetToken(email: string, name: string): Promise<string> {
  const res = await request(app)
    .post('/api/v1/auth/signup')
    .send({ name, email, password: 'StrongPassword@123' });
  expect(res.status).toBe(201);
  return res.body.data.accessToken as string;
}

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

describe('Boards module (/api/v1/boards)', () => {
  it('blocks unauthenticated access with 401 UNAUTHORIZED', async () => {
    const res = await request(app).get('/api/v1/boards');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe(ErrorCode.UNAUTHORIZED);
  });

  it('creates boards with numeric OWNER role and incrementing positions', async () => {
    const token = await signupAndGetToken('alice@example.com', 'Alice');

    const b1 = await request(app)
      .post('/api/v1/boards')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Product Launch', description: 'Q1 milestones' });
    expect(b1.status).toBe(201);
    expect(b1.body.data.board.role).toBe(BoardRole.OWNER);
    expect(b1.body.data.board.color).toBe(BOARD_COLORS[0]);
    expect(b1.body.data.board.ownerName).toBe('Alice');
    expect(b1.body.data.board.position).toBe(1024);

    const b2 = await request(app)
      .post('/api/v1/boards')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Engineering', color: BOARD_COLORS[2] });
    expect(b2.status).toBe(201);
    expect(b2.body.data.board.position).toBe(2048);
    expect(b2.body.data.board.color).toBe(BOARD_COLORS[2]);
  });

  it('validates board name and color preset on create', async () => {
    const token = await signupAndGetToken('alice@example.com', 'Alice');

    const emptyName = await request(app)
      .post('/api/v1/boards')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: '   ' });
    expect(emptyName.status).toBe(400);
    expect(emptyName.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);

    const badColor = await request(app)
      .post('/api/v1/boards')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Design', color: '#123456' });
    expect(badColor.status).toBe(400);
    expect(badColor.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
  });

  it('isolates boards strictly per user (User B cannot view, edit, or delete User A board)', async () => {
    const tokenA = await signupAndGetToken('alice@example.com', 'Alice');
    const tokenB = await signupAndGetToken('bob@example.com', 'Bob');

    const created = await request(app)
      .post('/api/v1/boards')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Private Board' });
    const boardId = created.body.data.board.id as string;

    const listB = await request(app)
      .get('/api/v1/boards')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(listB.status).toBe(200);
    expect(listB.body.data.boards).toHaveLength(0);

    const getB = await request(app)
      .get(`/api/v1/boards/${boardId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(getB.status).toBe(404);

    const patchB = await request(app)
      .patch(`/api/v1/boards/${boardId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ name: 'Hacked' });
    expect(patchB.status).toBe(404);

    const delB = await request(app)
      .delete(`/api/v1/boards/${boardId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(delB.status).toBe(404);
  });

  it('rejects invalid ObjectId params with 400 VALIDATION_ERROR', async () => {
    const token = await signupAndGetToken('alice@example.com', 'Alice');
    const res = await request(app)
      .get('/api/v1/boards/not-a-valid-id')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
  });

  it('updates and rejects empty update payloads properly', async () => {
    const token = await signupAndGetToken('alice@example.com', 'Alice');
    const created = await request(app)
      .post('/api/v1/boards')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Roadmap' });
    const boardId = created.body.data.board.id as string;

    const emptyPatch = await request(app)
      .patch(`/api/v1/boards/${boardId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(emptyPatch.status).toBe(400);

    const updated = await request(app)
      .patch(`/api/v1/boards/${boardId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: '2026 Roadmap', description: 'Updated plan', color: BOARD_COLORS[3] });
    expect(updated.status).toBe(200);
    expect(updated.body.data.board.name).toBe('2026 Roadmap');
    expect(updated.body.data.board.description).toBe('Updated plan');
    expect(updated.body.data.board.color).toBe(BOARD_COLORS[3]);
  });

  it('deletes a board and returns 404 afterwards', async () => {
    const token = await signupAndGetToken('alice@example.com', 'Alice');
    const created = await request(app)
      .post('/api/v1/boards')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Temp Board' });
    const boardId = created.body.data.board.id as string;

    const delRes = await request(app)
      .delete(`/api/v1/boards/${boardId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.id).toBe(boardId);

    const getAfter = await request(app)
      .get(`/api/v1/boards/${boardId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(getAfter.status).toBe(404);
  });
});
