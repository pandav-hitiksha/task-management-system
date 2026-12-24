import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { BoardPermission, BoardRole, ErrorCode, TaskStatus } from '../../constants/enums.js';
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

describe('Sharing & RBAC matrix (/api/v1/boards/:boardId/members)', () => {
  it('validates invite edge cases (unregistered 404, self 400, duplicate 409)', async () => {
    const owner = await signup('owner@example.com', 'Owner');
    const guest = await signup('guest@example.com', 'Guest');
    const boardId = await createBoard(owner.token, 'Team Board');

    const missing = await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'nobody@example.com', role: BoardRole.READ });
    expect(missing.status).toBe(404);

    const self = await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'owner@example.com', role: BoardRole.WRITE });
    expect(self.status).toBe(400);

    const invite = await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'guest@example.com', role: BoardRole.READ });
    expect(invite.status).toBe(201);
    expect(invite.body.data.member.role).toBe(BoardRole.READ);
    expect(invite.body.data.member.userId).toBe(guest.userId);

    const dup = await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'guest@example.com', role: BoardRole.WRITE });
    expect(dup.status).toBe(409);
  });

  it('enforces READ role permissions strictly (view OK, all mutations 403)', async () => {
    const owner = await signup('owner@example.com', 'Owner');
    const reader = await signup('reader@example.com', 'Reader');
    const boardId = await createBoard(owner.token, 'Read Only');

    const task = (
      await request(app)
        .post(`/api/v1/boards/${boardId}/tasks`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ title: 'Existing task' })
    ).body.data.task;

    await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'reader@example.com', role: BoardRole.READ });

    // Reader CAN view board, list, tasks, and members.
    expect((await request(app).get(`/api/v1/boards/${boardId}`).set('Authorization', `Bearer ${reader.token}`)).status).toBe(200);
    expect((await request(app).get(`/api/v1/boards/${boardId}/tasks`).set('Authorization', `Bearer ${reader.token}`)).status).toBe(200);
    expect((await request(app).get(`/api/v1/boards/${boardId}/members`).set('Authorization', `Bearer ${reader.token}`)).status).toBe(200);

    // Default READ preset excludes VIEW_REPORTS, so board analytics returns 403.
    const reportRes = await request(app)
      .get(`/api/v1/reports/analytics?boardId=${boardId}`)
      .set('Authorization', `Bearer ${reader.token}`);
    expect(reportRes.status).toBe(403);
    expect(reportRes.body.error.code).toBe(ErrorCode.FORBIDDEN);

    // Reader gets 403 on ALL mutations.
    const createRes = await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${reader.token}`)
      .send({ title: 'Blocked' });
    expect(createRes.status).toBe(403);
    expect(createRes.body.error.code).toBe(ErrorCode.FORBIDDEN);

    expect(
      (
        await request(app)
          .patch(`/api/v1/tasks/${task.id}`)
          .set('Authorization', `Bearer ${reader.token}`)
          .send({ title: 'Blocked' })
      ).status,
    ).toBe(403);

    expect(
      (
        await request(app)
          .patch('/api/v1/tasks/bulk')
          .set('Authorization', `Bearer ${reader.token}`)
          .send({ taskIds: [task.id], status: TaskStatus.DONE })
      ).status,
    ).toBe(403);

    expect(
      (await request(app).delete(`/api/v1/tasks/${task.id}`).set('Authorization', `Bearer ${reader.token}`)).status,
    ).toBe(403);

    expect(
      (
        await request(app)
          .patch(`/api/v1/boards/${boardId}`)
          .set('Authorization', `Bearer ${reader.token}`)
          .send({ name: 'Rename Blocked' })
      ).status,
    ).toBe(403);

    expect(
      (await request(app).delete(`/api/v1/boards/${boardId}`).set('Authorization', `Bearer ${reader.token}`)).status,
    ).toBe(403);
  });

  it('enforces WRITE role (task CRUD OK, rename/delete/share 403)', async () => {
    const owner = await signup('owner@example.com', 'Owner');
    const writer = await signup('writer@example.com', 'Writer');
    const third = await signup('third@example.com', 'Third');
    const boardId = await createBoard(owner.token, 'Collab');

    await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'writer@example.com', role: BoardRole.WRITE });

    const created = await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${writer.token}`)
      .send({ title: 'Writer task', assigneeId: writer.userId });
    expect(created.status).toBe(201);
    const taskId = created.body.data.task.id as string;

    expect(
      (
        await request(app)
          .patch(`/api/v1/tasks/${taskId}`)
          .set('Authorization', `Bearer ${writer.token}`)
          .send({ status: TaskStatus.DONE })
      ).status,
    ).toBe(200);

    // Writer CANNOT assign task to an unshared stranger.
    expect(
      (
        await request(app)
          .patch(`/api/v1/tasks/${taskId}`)
          .set('Authorization', `Bearer ${writer.token}`)
          .send({ assigneeId: third.userId })
      ).status,
    ).toBe(400);

    // Writer CANNOT rename, delete, or share the board.
    expect(
      (
        await request(app)
          .patch(`/api/v1/boards/${boardId}`)
          .set('Authorization', `Bearer ${writer.token}`)
          .send({ name: 'Hacked' })
      ).status,
    ).toBe(403);

    expect(
      (await request(app).delete(`/api/v1/boards/${boardId}`).set('Authorization', `Bearer ${writer.token}`)).status,
    ).toBe(403);

    expect(
      (
        await request(app)
          .post(`/api/v1/boards/${boardId}/members`)
          .set('Authorization', `Bearer ${writer.token}`)
          .send({ email: 'third@example.com', role: BoardRole.READ })
      ).status,
    ).toBe(403);
  });

  it('requires WRITE/OWNER on BOTH boards when moving tasks across boards', async () => {
    const owner = await signup('owner@example.com', 'Owner');
    const user = await signup('collab@example.com', 'Collab');

    const boardWrite = await createBoard(owner.token, 'Write Board');
    const boardRead = await createBoard(owner.token, 'Read Board');
    const boardWrite2 = await createBoard(owner.token, 'Write Board 2');

    await request(app)
      .post(`/api/v1/boards/${boardWrite}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'collab@example.com', role: BoardRole.WRITE });
    await request(app)
      .post(`/api/v1/boards/${boardRead}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'collab@example.com', role: BoardRole.READ });
    await request(app)
      .post(`/api/v1/boards/${boardWrite2}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'collab@example.com', role: BoardRole.WRITE });

    const taskInWrite = (
      await request(app)
        .post(`/api/v1/boards/${boardWrite}/tasks`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ title: 'From Write' })
    ).body.data.task;

    const taskInRead = (
      await request(app)
        .post(`/api/v1/boards/${boardRead}/tasks`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ title: 'From Read' })
    ).body.data.task;

    // WRITE -> READ must be 403.
    expect(
      (
        await request(app)
          .patch(`/api/v1/tasks/${taskInWrite.id}/move`)
          .set('Authorization', `Bearer ${user.token}`)
          .send({ targetBoardId: boardRead })
      ).status,
    ).toBe(403);

    // READ -> WRITE must be 403.
    expect(
      (
        await request(app)
          .patch(`/api/v1/tasks/${taskInRead.id}/move`)
          .set('Authorization', `Bearer ${user.token}`)
          .send({ targetBoardId: boardWrite })
      ).status,
    ).toBe(403);

    // WRITE -> WRITE must succeed (200).
    const okMove = await request(app)
      .patch(`/api/v1/tasks/${taskInWrite.id}/move`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ targetBoardId: boardWrite2 });
    expect(okMove.status).toBe(200);
    expect(okMove.body.data.task.boardId).toBe(boardWrite2);
  });

  it('upgrades role dynamically and revokes access on member removal', async () => {
    const owner = await signup('owner@example.com', 'Owner');
    const guest = await signup('guest@example.com', 'Guest');
    const boardId = await createBoard(owner.token, 'Dynamic');

    await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'guest@example.com', role: BoardRole.READ });

    // Upgrade READ -> WRITE.
    const roleRes = await request(app)
      .patch(`/api/v1/boards/${boardId}/members/${guest.userId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ role: BoardRole.WRITE });
    expect(roleRes.status).toBe(200);
    expect(roleRes.body.data.member.role).toBe(BoardRole.WRITE);

    // Guest can now create a task.
    expect(
      (
        await request(app)
          .post(`/api/v1/boards/${boardId}/tasks`)
          .set('Authorization', `Bearer ${guest.token}`)
          .send({ title: 'After upgrade' })
      ).status,
    ).toBe(201);

    // Remove guest -> immediately loses access.
    const removeRes = await request(app)
      .delete(`/api/v1/boards/${boardId}/members/${guest.userId}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(removeRes.status).toBe(200);

    expect(
      (await request(app).get(`/api/v1/boards/${boardId}`).set('Authorization', `Bearer ${guest.token}`)).status,
    ).toBe(404);
  });

  it('enforces granular BoardPermission flags independently of role preset', async () => {
    const owner = await signup('owner@example.com', 'Owner');
    const creator = await signup('creator@example.com', 'Creator Only');
    const analyst = await signup('analyst@example.com', 'Analyst Only');
    const admin = await signup('admin@example.com', 'Co-Admin');
    const newcomer = await signup('newcomer@example.com', 'Newcomer');
    const boardId = await createBoard(owner.token, 'Granular Board');

    // Creator can ONLY view + create tasks.
    const creatorInvite = await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        email: 'creator@example.com',
        role: BoardRole.READ,
        permissions: [BoardPermission.VIEW_BOARD, BoardPermission.CREATE_TASK],
      });
    expect(creatorInvite.status).toBe(201);
    expect(creatorInvite.body.data.member.permissions).toEqual(
      expect.arrayContaining([BoardPermission.VIEW_BOARD, BoardPermission.CREATE_TASK]),
    );

    const createdTask = await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${creator.token}`)
      .send({ title: 'Allowed create' });
    expect(createdTask.status).toBe(201);
    const taskId = createdTask.body.data.task.id as string;

    // Creator cannot edit, delete, move, view reports, or manage members.
    expect(
      (
        await request(app)
          .patch(`/api/v1/tasks/${taskId}`)
          .set('Authorization', `Bearer ${creator.token}`)
          .send({ title: 'Blocked edit' })
      ).status,
    ).toBe(403);
    expect(
      (await request(app).delete(`/api/v1/tasks/${taskId}`).set('Authorization', `Bearer ${creator.token}`)).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .patch(`/api/v1/tasks/${taskId}/move`)
          .set('Authorization', `Bearer ${creator.token}`)
          .send({ targetBoardId: boardId, status: TaskStatus.IN_PROGRESS })
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .get(`/api/v1/reports/analytics?boardId=${boardId}`)
          .set('Authorization', `Bearer ${creator.token}`)
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .post(`/api/v1/boards/${boardId}/members`)
          .set('Authorization', `Bearer ${creator.token}`)
          .send({ email: 'newcomer@example.com', role: BoardRole.READ })
      ).status,
    ).toBe(403);

    // Analyst can view board + reports only.
    await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        email: 'analyst@example.com',
        role: BoardRole.READ,
        permissions: [BoardPermission.VIEW_REPORTS], // VIEW_BOARD is auto-included
      });
    expect(
      (
        await request(app)
          .get(`/api/v1/reports/analytics?boardId=${boardId}`)
          .set('Authorization', `Bearer ${analyst.token}`)
      ).status,
    ).toBe(200);
    expect(
      (
        await request(app)
          .post(`/api/v1/boards/${boardId}/tasks`)
          .set('Authorization', `Bearer ${analyst.token}`)
          .send({ title: 'Blocked create' })
      ).status,
    ).toBe(403);

    // Co-Admin with MANAGE_MEMBERS + EDIT_BOARD can invite & rename, but NOT delete board.
    await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        email: 'admin@example.com',
        role: BoardRole.WRITE,
        permissions: [
          BoardPermission.VIEW_BOARD,
          BoardPermission.MANAGE_MEMBERS,
          BoardPermission.EDIT_BOARD,
        ],
      });
    expect(
      (
        await request(app)
          .post(`/api/v1/boards/${boardId}/members`)
          .set('Authorization', `Bearer ${admin.token}`)
          .send({ email: 'newcomer@example.com', role: BoardRole.READ })
      ).status,
    ).toBe(201);
    expect(
      (
        await request(app)
          .patch(`/api/v1/boards/${boardId}`)
          .set('Authorization', `Bearer ${admin.token}`)
          .send({ name: 'Renamed by Co-Admin' })
      ).status,
    ).toBe(200);
    expect(
      (
        await request(app)
          .delete(`/api/v1/boards/${boardId}`)
          .set('Authorization', `Bearer ${admin.token}`)
      ).status,
    ).toBe(403);

    // Patching permissions only updates capabilities dynamically.
    const patchRes = await request(app)
      .patch(`/api/v1/boards/${boardId}/members/${creator.userId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ permissions: [BoardPermission.VIEW_BOARD, BoardPermission.EDIT_TASK] });
    expect(patchRes.status).toBe(200);
    expect(
      (
        await request(app)
          .patch(`/api/v1/tasks/${taskId}`)
          .set('Authorization', `Bearer ${creator.token}`)
          .send({ title: 'Now allowed edit' })
      ).status,
    ).toBe(200);
    expect(
      (
        await request(app)
          .post(`/api/v1/boards/${boardId}/tasks`)
          .set('Authorization', `Bearer ${creator.token}`)
          .send({ title: 'Now blocked create' })
      ).status,
    ).toBe(403);
    // Avoid unused var warning.
    expect(newcomer.userId).toBeTruthy();
  });

  it('enforces CHANGE_STATUS, ASSIGN_TASKS, and BULK_UPDATE_TASKS independently', async () => {
    const owner = await signup('owner2@example.com', 'Owner');
    const qa = await signup('qa@example.com', 'QA Tester');
    const boardId = await createBoard(owner.token, 'Granular Task Flags');

    const created = await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ title: 'QA target task' });
    expect(created.status).toBe(201);
    const taskId = created.body.data.task.id as string;

    await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        email: 'qa@example.com',
        role: BoardRole.READ,
        permissions: [BoardPermission.VIEW_BOARD, BoardPermission.CHANGE_STATUS],
      });

    // QA can change status, CANNOT edit title, assign, or bulk update.
    expect(
      (
        await request(app)
          .patch(`/api/v1/tasks/${taskId}`)
          .set('Authorization', `Bearer ${qa.token}`)
          .send({ status: TaskStatus.IN_REVIEW })
      ).status,
    ).toBe(200);
    expect(
      (
        await request(app)
          .patch(`/api/v1/tasks/${taskId}`)
          .set('Authorization', `Bearer ${qa.token}`)
          .send({ title: 'Blocked title edit' })
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .patch(`/api/v1/tasks/${taskId}`)
          .set('Authorization', `Bearer ${qa.token}`)
          .send({ assigneeIds: [qa.userId] })
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .patch('/api/v1/tasks/bulk')
          .set('Authorization', `Bearer ${qa.token}`)
          .send({ taskIds: [taskId], status: TaskStatus.DONE })
      ).status,
    ).toBe(403);

    // Grant ASSIGN_TASKS + BULK_UPDATE_TASKS -> both succeed now.
    await request(app)
      .patch(`/api/v1/boards/${boardId}/members/${qa.userId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        permissions: [
          BoardPermission.VIEW_BOARD,
          BoardPermission.CHANGE_STATUS,
          BoardPermission.ASSIGN_TASKS,
          BoardPermission.BULK_UPDATE_TASKS,
        ],
      });
    expect(
      (
        await request(app)
          .patch(`/api/v1/tasks/${taskId}`)
          .set('Authorization', `Bearer ${qa.token}`)
          .send({ assigneeIds: [qa.userId, owner.userId] })
      ).status,
    ).toBe(200);
    expect(
      (
        await request(app)
          .patch('/api/v1/tasks/bulk')
          .set('Authorization', `Bearer ${qa.token}`)
          .send({ taskIds: [taskId], status: TaskStatus.DONE })
      ).status,
    ).toBe(200);
  });
});
