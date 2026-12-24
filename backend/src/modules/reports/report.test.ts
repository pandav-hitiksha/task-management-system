import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { TaskPriority, TaskStatus } from '../../constants/enums.js';
import { TaskModel } from '../../models/task.model.js';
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

async function createBoard(token: string, name: string): Promise<string> {
  const res = await request(app)
    .post('/api/v1/boards')
    .set('Authorization', `Bearer ${token}`)
    .send({ name });
  return res.body.data.board.id as string;
}

function isoDateOffset(daysOffset: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysOffset);
  return d.toISOString().slice(0, 10);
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

describe('Reports module (/api/v1/reports/analytics)', () => {
  it('blocks unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/v1/reports/analytics');
    expect(res.status).toBe(401);
  });

  it('rejects invalid or oversized date ranges with 400', async () => {
    const { token } = await signup('alice@example.com', 'Alice');

    const inverted = await request(app)
      .get('/api/v1/reports/analytics?from=2026-12-20&to=2026-12-10')
      .set('Authorization', `Bearer ${token}`);
    expect(inverted.status).toBe(400);

    const tooWide = await request(app)
      .get('/api/v1/reports/analytics?from=2024-01-01&to=2026-12-31')
      .set('Authorization', `Bearer ${token}`);
    expect(tooWide.status).toBe(400);
  });

  it('computes assignee workload, status/priority breakdowns, and honors date range filter', async () => {
    const alice = await signup('alice@example.com', 'Alice');
    const boardA = await createBoard(alice.token, 'Product');
    const boardB = await createBoard(alice.token, 'Ops');

    // Assigned to Alice, completed.
    await request(app)
      .post(`/api/v1/boards/${boardA}/tasks`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        title: 'Ship API',
        status: TaskStatus.DONE,
        priority: TaskPriority.HIGH,
        assigneeId: alice.userId,
      });

    // Assigned to Alice, overdue.
    await request(app)
      .post(`/api/v1/boards/${boardA}/tasks`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        title: 'Fix bug',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.URGENT,
        dueDate: isoDateOffset(-2),
        assigneeId: alice.userId,
      });

    // Unassigned on Board B.
    await request(app)
      .post(`/api/v1/boards/${boardB}/tasks`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        title: 'Draft doc',
        status: TaskStatus.TODO,
        priority: TaskPriority.LOW,
      });

    // Old task created 60 days ago — should be EXCLUDED by last-7-days report!
    const oldTask = await request(app)
      .post(`/api/v1/boards/${boardA}/tasks`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ title: 'Ancient task' });
    // Use raw collection update so Mongoose timestamps plugin does not overwrite createdAt.
    await TaskModel.collection.updateOne(
      { _id: new mongoose.Types.ObjectId(oldTask.body.data.task.id) },
      { $set: { createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000) } },
    );

    const from = isoDateOffset(-6);
    const to = isoDateOffset(0);

    const overall = await request(app)
      .get(`/api/v1/reports/analytics?from=${from}&to=${to}`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(overall.status).toBe(200);
    const report = overall.body.data.report;

    expect(report.summary.totalTasks).toBe(3);
    expect(report.summary.completedTasks).toBe(1);
    expect(report.summary.overdueTasks).toBe(1);
    expect(report.summary.unassignedTasks).toBe(1);
    expect(report.summary.completionRate).toBe(33);
    expect(report.dailyTrend).toHaveLength(7);

    // Assignee workload breakdown
    const aliceRow = report.byAssignee.find((r: { userId: string | null }) => r.userId === alice.userId);
    const unassignedRow = report.byAssignee.find((r: { userId: string | null }) => r.userId === null);
    expect(aliceRow).toBeTruthy();
    expect(aliceRow.total).toBe(2);
    expect(aliceRow.completed).toBe(1);
    expect(aliceRow.overdue).toBe(1);
    expect(aliceRow.completionRate).toBe(50);
    expect(unassignedRow.total).toBe(1);

    // Board breakdown
    expect(report.byBoard).toHaveLength(2);

    // Single-board scoped report
    const scoped = await request(app)
      .get(`/api/v1/reports/analytics?boardId=${boardA}&from=${from}&to=${to}`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(scoped.status).toBe(200);
    expect(scoped.body.data.report.summary.totalTasks).toBe(2);
    expect(scoped.body.data.report.scope.boardName).toBe('Product');
  });

  it('prevents another user from reading private board reports', async () => {
    const alice = await signup('alice@example.com', 'Alice');
    const bob = await signup('bob@example.com', 'Bob');
    const boardA = await createBoard(alice.token, 'Secret');

    const res = await request(app)
      .get(`/api/v1/reports/analytics?boardId=${boardA}`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(res.status).toBe(404);
  });

  it('credits every assignee when a task has multiple assignees', async () => {
    const alice = await signup('alice@example.com', 'Alice');
    const bob = await signup('bob@example.com', 'Bob');
    const boardId = await createBoard(alice.token, 'Multi');

    await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ email: 'bob@example.com', role: 2 });

    await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        title: 'Pair architecture review',
        status: TaskStatus.DONE,
        assigneeIds: [alice.userId, bob.userId],
      });

    const from = isoDateOffset(-2);
    const to = isoDateOffset(0);
    const res = await request(app)
      .get(`/api/v1/reports/analytics?boardId=${boardId}&from=${from}&to=${to}`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(res.status).toBe(200);

    const report = res.body.data.report;
    expect(report.summary.totalTasks).toBe(1);
    expect(report.summary.unassignedTasks).toBe(0);
    const aliceRow = report.byAssignee.find((r: { userId: string | null }) => r.userId === alice.userId);
    const bobRow = report.byAssignee.find((r: { userId: string | null }) => r.userId === bob.userId);
    expect(aliceRow?.total).toBe(1);
    expect(aliceRow?.completed).toBe(1);
    expect(bobRow?.total).toBe(1);
    expect(bobRow?.completed).toBe(1);
  });
});
