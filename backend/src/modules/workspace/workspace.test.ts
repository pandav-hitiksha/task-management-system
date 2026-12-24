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

describe('Workspace module (/api/v1/workspace & /api/v1/time-entries)', () => {
  it('requires authentication on team, activity, and timesheet routes', async () => {
    expect((await request(app).get('/api/v1/workspace/team')).status).toBe(401);
    expect((await request(app).get('/api/v1/workspace/activity')).status).toBe(401);
    expect((await request(app).get('/api/v1/time-entries')).status).toBe(401);
  });

  it('aggregates collaborators, activity feed, and timesheet entries scoped to accessible boards', async () => {
    const owner = await signup('owner@cadence.dev', 'Owner');
    const teammate = await signup('teammate@cadence.dev', 'Teammate');
    const stranger = await signup('stranger@cadence.dev', 'Stranger');

    const boardRes = await request(app)
      .post('/api/v1/boards')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name: 'Platform' });
    const boardId = boardRes.body.data.board.id as string;

    await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'teammate@cadence.dev', role: BoardRole.WRITE });

    const taskRes = await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ title: 'Build timesheet', assigneeIds: [owner.userId, teammate.userId] });
    const taskId = taskRes.body.data.task.id as string;

    await request(app)
      .post(`/api/v1/tasks/${taskId}/comments`)
      .set('Authorization', `Bearer ${teammate.token}`)
      .send({ body: 'On it!' });

    await request(app)
      .post(`/api/v1/tasks/${taskId}/timer/start`)
      .set('Authorization', `Bearer ${teammate.token}`)
      .send({ note: 'Coding API' });
    await request(app)
      .post(`/api/v1/tasks/${taskId}/timer/stop`)
      .set('Authorization', `Bearer ${teammate.token}`);

    // Team endpoint returns both owner & teammate with active tasks = 1.
    const teamRes = await request(app)
      .get('/api/v1/workspace/team')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(teamRes.status).toBe(200);
    expect(teamRes.body.data.members).toHaveLength(2);
    expect(teamRes.body.data.members.every((m: { activeTasks: number }) => m.activeTasks === 1)).toBe(true);

    // Activity feed merges tasks, comments, timers, and members.
    const activityRes = await request(app)
      .get('/api/v1/workspace/activity')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(activityRes.status).toBe(200);
    const kinds = activityRes.body.data.items.map((i: { kind: string }) => i.kind);
    expect(kinds).toEqual(expect.arrayContaining(['task', 'comment', 'timer', 'member']));

    // Timesheet returns teammate's session.
    const logsRes = await request(app)
      .get('/api/v1/time-entries')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.data.entries).toHaveLength(1);

    // Stranger sees empty team/activity/timesheet.
    const sTeam = await request(app)
      .get('/api/v1/workspace/team')
      .set('Authorization', `Bearer ${stranger.token}`);
    expect(sTeam.body.data.members).toHaveLength(0);
    const sLogs = await request(app)
      .get('/api/v1/time-entries')
      .set('Authorization', `Bearer ${stranger.token}`);
    expect(sLogs.body.data.entries).toHaveLength(0);
  });
});
