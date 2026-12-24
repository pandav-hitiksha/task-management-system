import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { BoardRole, NotificationType, TaskStatus } from '../../constants/enums.js';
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

describe('Notifications module (/api/v1/notifications)', () => {
  it('requires authentication', async () => {
    expect((await request(app).get('/api/v1/notifications')).status).toBe(401);
  });

  it('creates real notifications on invite, task assignment, status change, and supports mark-read', async () => {
    const alice = await signup('alice@cadence.dev', 'Alice');
    const bob = await signup('bob@cadence.dev', 'Bob');

    const boardRes = await request(app)
      .post('/api/v1/boards')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ name: 'Release' });
    const boardId = boardRes.body.data.board.id as string;

    // 1. Inviting Bob notifies Bob (NOT Alice).
    await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ email: 'bob@cadence.dev', role: BoardRole.WRITE });

    // 2. Assigning Bob to a task notifies Bob.
    const taskRes = await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ title: 'Prepare changelog', assigneeIds: [alice.userId, bob.userId] });
    const taskId = taskRes.body.data.task.id as string;

    // 3. Updating status notifies Bob.
    await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ status: TaskStatus.DONE });

    const bobList = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${bob.token}`);
    expect(bobList.status).toBe(200);
    expect(bobList.body.data.unreadCount).toBe(3);
    const types = bobList.body.data.notifications.map((n: { type: number }) => n.type);
    expect(types).toEqual(
      expect.arrayContaining([
        NotificationType.BOARD_INVITED,
        NotificationType.TASK_ASSIGNED,
        NotificationType.TASK_STATUS_CHANGED,
      ]),
    );

    // Alice never receives self-notifications.
    const aliceList = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(aliceList.body.data.unreadCount).toBe(0);

    // Mark single notification read.
    const firstId = bobList.body.data.notifications[0].id as string;
    const singleRead = await request(app)
      .patch(`/api/v1/notifications/${firstId}/read`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(singleRead.status).toBe(200);
    expect(singleRead.body.data.notification.readAt).toBeTruthy();

    // Mark all read clears remaining unread count.
    const allRead = await request(app)
      .patch('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${bob.token}`);
    expect(allRead.status).toBe(200);
    expect(allRead.body.data.updatedCount).toBe(2);

    const after = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${bob.token}`);
    expect(after.body.data.unreadCount).toBe(0);
  });
});
