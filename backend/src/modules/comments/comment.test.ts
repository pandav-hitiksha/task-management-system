import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { BoardRole, NotificationType } from '../../constants/enums.js';
import { TaskCommentModel } from '../../models/taskComment.model.js';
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

describe('Task Comments module (/api/v1/tasks/:taskId/comments)', () => {
  it('allows board members to comment, notifies assignees, enforces delete ownership, and cascades on task delete', async () => {
    const owner = await signup('owner@cadence.dev', 'Owner');
    const member = await signup('member@cadence.dev', 'Member');
    const stranger = await signup('stranger@cadence.dev', 'Stranger');

    const boardRes = await request(app)
      .post('/api/v1/boards')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name: 'Design' });
    const boardId = boardRes.body.data.board.id as string;

    await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'member@cadence.dev', role: BoardRole.READ });

    const taskRes = await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ title: 'Hero mockup', assigneeIds: [owner.userId] });
    const taskId = taskRes.body.data.task.id as string;

    // Stranger cannot view or post comments.
    expect(
      (await request(app).get(`/api/v1/tasks/${taskId}/comments`).set('Authorization', `Bearer ${stranger.token}`)).status,
    ).toBe(404);

    // Member posts a comment.
    const postRes = await request(app)
      .post(`/api/v1/tasks/${taskId}/comments`)
      .set('Authorization', `Bearer ${member.token}`)
      .send({ body: 'Looks super crisp!' });
    expect(postRes.status).toBe(201);
    const commentId = postRes.body.data.comment.id as string;

    // Owner received a TASK_COMMENT notification.
    const notifRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(
      notifRes.body.data.notifications.some(
        (n: { type: number }) => n.type === NotificationType.TASK_COMMENT,
      ),
    ).toBe(true);

    // Author posts a second comment; member cannot delete owner's comment.
    const ownerComment = await request(app)
      .post(`/api/v1/tasks/${taskId}/comments`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ body: 'Thanks, shipping today.' });
    expect(ownerComment.status).toBe(201);
    const ownerCommentId = ownerComment.body.data.comment.id as string;

    expect(
      (
        await request(app)
          .delete(`/api/v1/comments/${ownerCommentId}`)
          .set('Authorization', `Bearer ${member.token}`)
      ).status,
    ).toBe(403);

    // Owner CAN delete member's comment.
    expect(
      (
        await request(app)
          .delete(`/api/v1/comments/${commentId}`)
          .set('Authorization', `Bearer ${owner.token}`)
      ).status,
    ).toBe(200);

    // Deleting the task cascades remaining comments.
    await request(app)
      .delete(`/api/v1/tasks/${taskId}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(await TaskCommentModel.countDocuments({ taskId })).toBe(0);
  });
});
