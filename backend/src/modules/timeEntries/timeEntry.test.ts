import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { BoardRole } from '../../constants/enums.js';
import { TimeEntryModel } from '../../models/timeEntry.model.js';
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

describe('Time Entries & Time Reports', () => {
  it('supports multiple simultaneous timers, stops with duration, reports time, and cascades on delete', async () => {
    const owner = await signup('owner@cadence.dev', 'Owner');
    const member = await signup('member@cadence.dev', 'Member');

    const boardRes = await request(app)
      .post('/api/v1/boards')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name: 'Sprint Timer' });
    const boardId = boardRes.body.data.board.id as string;

    await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'member@cadence.dev', role: BoardRole.READ });

    const t1 = (
      await request(app)
        .post(`/api/v1/boards/${boardId}/tasks`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ title: 'API optimization' })
    ).body.data.task.id as string;

    const t2 = (
      await request(app)
        .post(`/api/v1/boards/${boardId}/tasks`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ title: 'UI polish' })
    ).body.data.task.id as string;

    // Start timer on Task 1.
    const start1 = await request(app)
      .post(`/api/v1/tasks/${t1}/timer/start`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ note: 'Profiling queries' });
    expect(start1.status).toBe(201);
    const entry1Id = start1.body.data.entry.id as string;
    expect(start1.body.data.entry.isRunning).toBe(true);

    // Backdate entry1 start by 120 seconds for deterministic duration math.
    await TimeEntryModel.collection.updateOne(
      { _id: new mongoose.Types.ObjectId(entry1Id) },
      { $set: { startedAt: new Date(Date.now() - 120_000) } },
    );

    // Starting timer on Task 2 runs simultaneously WITHOUT stopping Task 1.
    const start2 = await request(app)
      .post(`/api/v1/tasks/${t2}/timer/start`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ note: 'Spacing pass' });
    expect(start2.status).toBe(201);

    // Both timers appear in GET /api/v1/time-entries/active.
    const activeRes = await request(app)
      .get('/api/v1/time-entries/active')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(activeRes.status).toBe(200);
    expect(activeRes.body.data.timers).toHaveLength(2);

    // Stop Task 1 & verify duration.
    const stop1 = await request(app)
      .post(`/api/v1/tasks/${t1}/timer/stop`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(stop1.status).toBe(200);
    expect(stop1.body.data.entry.isRunning).toBe(false);
    expect(stop1.body.data.entry.durationSeconds).toBeGreaterThanOrEqual(115);

    // Stop Task 2 timer.
    const stop2 = await request(app)
      .post(`/api/v1/tasks/${t2}/timer/stop`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(stop2.status).toBe(200);
    expect(stop2.body.data.entry.isRunning).toBe(false);

    // Active list is now empty.
    const activeAfter = await request(app)
      .get('/api/v1/time-entries/active')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(activeAfter.body.data.timers).toHaveLength(0);

    // Member cannot delete Owner's entry (403).
    expect(
      (
        await request(app)
          .delete(`/api/v1/time-entries/${entry1Id}`)
          .set('Authorization', `Bearer ${member.token}`)
      ).status,
    ).toBe(403);

    // Time report aggregates both tasks and user totals.
    const today = new Date().toISOString().slice(0, 10);
    const reportRes = await request(app)
      .get(`/api/v1/reports/time?boardId=${boardId}&from=${today}&to=${today}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.data.report.summary.totalEntries).toBe(2);
    expect(reportRes.body.data.report.summary.totalSeconds).toBeGreaterThanOrEqual(115);
    expect(reportRes.body.data.report.byUser).toHaveLength(1);
    expect(reportRes.body.data.report.byTask).toHaveLength(2);

    // Deleting Task 1 cascades its time entry.
    await request(app)
      .delete(`/api/v1/tasks/${t1}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(await TimeEntryModel.countDocuments({ taskId: t1 })).toBe(0);
  });
});
