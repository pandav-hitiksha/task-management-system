import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import {
  DueDateFilter,
  ErrorCode,
  TaskPriority,
  TaskStatus,
} from '../../constants/enums.js';
import { TaskModel } from '../../models/task.model.js';
import { clearMemoryRefreshStore } from '../auth/refreshToken.store.js';

let mongo: MongoMemoryServer;
const app = createApp();

async function signup(email: string, name: string): Promise<string> {
  const res = await request(app)
    .post('/api/v1/auth/signup')
    .send({ name, email, password: 'StrongPassword@123' });
  return res.body.data.accessToken as string;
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

describe('Tasks & Dashboard modules', () => {
  it('creates tasks with numeric enums and increments positions', async () => {
    const token = await signup('alice@example.com', 'Alice');
    const boardId = await createBoard(token, 'Sprint 1');

    const t1 = await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Design schema', priority: TaskPriority.HIGH, status: TaskStatus.IN_PROGRESS });
    expect(t1.status).toBe(201);
    expect(t1.body.data.task.priority).toBe(TaskPriority.HIGH);
    expect(t1.body.data.task.status).toBe(TaskStatus.IN_PROGRESS);
    expect(t1.body.data.task.position).toBe(1024);

    const t2 = await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Write tests' });
    expect(t2.status).toBe(201);
    expect(t2.body.data.task.priority).toBe(TaskPriority.MEDIUM);
    expect(t2.body.data.task.status).toBe(TaskStatus.TODO);
    expect(t2.body.data.task.position).toBe(2048);
  });

  it('rejects invalid priority/status codes and empty title', async () => {
    const token = await signup('alice@example.com', 'Alice');
    const boardId = await createBoard(token, 'Sprint 1');

    const badEnum = await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Bad enum', priority: 99 });
    expect(badEnum.status).toBe(400);
    expect(badEnum.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);

    const emptyTitle = await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '  ' });
    expect(emptyTitle.status).toBe(400);
  });

  it('filters tasks by search, priority, status, and dueDate', async () => {
    const token = await signup('alice@example.com', 'Alice');
    const boardId = await createBoard(token, 'Work');

    await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Urgent bug fix',
        priority: TaskPriority.URGENT,
        dueDate: isoDateOffset(-3),
      });

    await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Ship release notes',
        priority: TaskPriority.LOW,
        status: TaskStatus.DONE,
        dueDate: isoDateOffset(-2),
      });

    await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Plan demo today',
        priority: TaskPriority.HIGH,
        dueDate: isoDateOffset(0),
      });

    await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Backlog idea', priority: TaskPriority.MEDIUM });

    const bySearch = await request(app)
      .get('/api/v1/tasks?search=bug')
      .set('Authorization', `Bearer ${token}`);
    expect(bySearch.body.data.tasks).toHaveLength(1);

    const byPriority = await request(app)
      .get(`/api/v1/tasks?priority=${TaskPriority.HIGH}`)
      .set('Authorization', `Bearer ${token}`);
    expect(byPriority.body.data.tasks).toHaveLength(1);

    const overdue = await request(app)
      .get(`/api/v1/tasks?dueDate=${DueDateFilter.OVERDUE}`)
      .set('Authorization', `Bearer ${token}`);
    // Completed overdue task should NOT be returned as overdue.
    expect(overdue.body.data.tasks).toHaveLength(1);
    expect(overdue.body.data.tasks[0].title).toBe('Urgent bug fix');

    const today = await request(app)
      .get(`/api/v1/tasks?dueDate=${DueDateFilter.TODAY}`)
      .set('Authorization', `Bearer ${token}`);
    expect(today.body.data.tasks).toHaveLength(1);

    const noDate = await request(app)
      .get(`/api/v1/tasks?dueDate=${DueDateFilter.NO_DATE}`)
      .set('Authorization', `Bearer ${token}`);
    expect(noDate.body.data.tasks).toHaveLength(1);
  });

  it('reorders within a board and moves tasks across boards cleanly', async () => {
    const token = await signup('alice@example.com', 'Alice');
    const boardA = await createBoard(token, 'Board A');
    const boardB = await createBoard(token, 'Board B');

    const t1 = (
      await request(app)
        .post(`/api/v1/boards/${boardA}/tasks`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Task 1' })
    ).body.data.task;
    const t2 = (
      await request(app)
        .post(`/api/v1/boards/${boardA}/tasks`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Task 2' })
    ).body.data.task;
    const t3 = (
      await request(app)
        .post(`/api/v1/boards/${boardA}/tasks`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Task 3' })
    ).body.data.task;

    // Move Task 3 between Task 1 and Task 2.
    const reorderRes = await request(app)
      .patch(`/api/v1/tasks/${t3.id}/move`)
      .set('Authorization', `Bearer ${token}`)
      .send({ targetBoardId: boardA, afterTaskId: t1.id, beforeTaskId: t2.id });
    expect(reorderRes.status).toBe(200);
    expect(reorderRes.body.data.task.position).toBe(1536);

    const orderedA = (
      await request(app)
        .get(`/api/v1/boards/${boardA}/tasks`)
        .set('Authorization', `Bearer ${token}`)
    ).body.data.tasks as { id: string }[];
    expect(orderedA.map((t) => t.id)).toEqual([t1.id, t3.id, t2.id]);

    // Move Task 3 into Board B.
    const crossMove = await request(app)
      .patch(`/api/v1/tasks/${t3.id}/move`)
      .set('Authorization', `Bearer ${token}`)
      .send({ targetBoardId: boardB });
    expect(crossMove.status).toBe(200);
    expect(crossMove.body.data.task.boardId).toBe(boardB);

    const listB = (
      await request(app)
        .get(`/api/v1/boards/${boardB}/tasks`)
        .set('Authorization', `Bearer ${token}`)
    ).body.data.tasks as { id: string }[];
    expect(listB.map((t) => t.id)).toEqual([t3.id]);
  });

  it('cascades task deletion when parent board is deleted', async () => {
    const token = await signup('alice@example.com', 'Alice');
    const boardId = await createBoard(token, 'Disposable');

    await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Will be deleted' });

    const delRes = await request(app)
      .delete(`/api/v1/boards/${boardId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);

    const remaining = await TaskModel.countDocuments({ boardId });
    expect(remaining).toBe(0);
  });

  it('isolates tasks strictly per user', async () => {
    const tokenA = await signup('alice@example.com', 'Alice');
    const tokenB = await signup('bob@example.com', 'Bob');
    const boardA = await createBoard(tokenA, 'Alice Board');

    const task = (
      await request(app)
        .post(`/api/v1/boards/${boardA}/tasks`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ title: 'Secret task' })
    ).body.data.task;

    expect(
      (await request(app).get(`/api/v1/tasks/${task.id}`).set('Authorization', `Bearer ${tokenB}`)).status,
    ).toBe(404);
    expect(
      (
        await request(app)
          .patch(`/api/v1/tasks/${task.id}`)
          .set('Authorization', `Bearer ${tokenB}`)
          .send({ title: 'Tampered' })
      ).status,
    ).toBe(404);
    expect(
      (await request(app).delete(`/api/v1/tasks/${task.id}`).set('Authorization', `Bearer ${tokenB}`)).status,
    ).toBe(404);
  });

  it('computes accurate dashboard KPIs (Total, Completed, Overdue)', async () => {
    const token = await signup('alice@example.com', 'Alice');
    const boardId = await createBoard(token, 'KPIs');

    await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Done on time', status: TaskStatus.DONE, priority: TaskPriority.HIGH });
    await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Done late (NOT overdue)',
        status: TaskStatus.DONE,
        dueDate: isoDateOffset(-5),
      });
    await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Actually overdue',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.URGENT,
        dueDate: isoDateOffset(-2),
      });
    await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Due today', dueDate: isoDateOffset(0) });

    const res = await request(app)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);

    const summary = res.body.data.summary;
    expect(summary.totalTasks).toBe(4);
    expect(summary.completedTasks).toBe(2);
    expect(summary.overdueTasks).toBe(1);
    expect(summary.dueTodayTasks).toBe(1);
    expect(summary.inProgressTasks).toBe(1);
    expect(summary.completionRate).toBe(50);
    expect(summary.byPriority[TaskPriority.URGENT]).toBe(1);
    expect(summary.byPriority[TaskPriority.HIGH]).toBe(1);
  });

  it('bulk updates status & priority atomically and blocks other users', async () => {
    const tokenA = await signup('alice@example.com', 'Alice');
    const tokenB = await signup('bob@example.com', 'Bob');
    const boardA = await createBoard(tokenA, 'Bulk Board');

    const t1 = (
      await request(app)
        .post(`/api/v1/boards/${boardA}/tasks`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ title: 'Bulk 1' })
    ).body.data.task;
    const t2 = (
      await request(app)
        .post(`/api/v1/boards/${boardA}/tasks`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ title: 'Bulk 2' })
    ).body.data.task;

    // Missing status & priority should fail validation.
    const invalidBulk = await request(app)
      .patch('/api/v1/tasks/bulk')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ taskIds: [t1.id, t2.id] });
    expect(invalidBulk.status).toBe(400);

    // Other user cannot bulk-update Alice's tasks.
    const unauthBulk = await request(app)
      .patch('/api/v1/tasks/bulk')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ taskIds: [t1.id, t2.id], status: TaskStatus.DONE });
    expect(unauthBulk.status).toBe(404);

    // Alice updates both tasks at once.
    const okBulk = await request(app)
      .patch('/api/v1/tasks/bulk')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        taskIds: [t1.id, t2.id],
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
      });
    expect(okBulk.status).toBe(200);
    expect(okBulk.body.data.updatedCount).toBe(2);

    const fetched = (
      await request(app)
        .get(`/api/v1/boards/${boardA}/tasks`)
        .set('Authorization', `Bearer ${tokenA}`)
    ).body.data.tasks as { status: number; priority: number }[];
    expect(fetched.every((t) => t.status === TaskStatus.IN_PROGRESS)).toBe(true);
    expect(fetched.every((t) => t.priority === TaskPriority.HIGH)).toBe(true);
  });

  it('supports multiple assignees on create, update, and filtering', async () => {
    const aliceRes = await request(app)
      .post('/api/v1/auth/signup')
      .send({ name: 'Alice', email: 'alice2@example.com', password: 'StrongPassword@123' });
    const bobRes = await request(app)
      .post('/api/v1/auth/signup')
      .send({ name: 'Bob', email: 'bob2@example.com', password: 'StrongPassword@123' });
    const tokenA = aliceRes.body.data.accessToken as string;
    const aliceId = aliceRes.body.data.user.id as string;
    const bobId = bobRes.body.data.user.id as string;

    const boardId = await createBoard(tokenA, 'Collab Multi');
    await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ email: 'bob2@example.com', role: 2 });

    const created = await request(app)
      .post(`/api/v1/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Launch checklist',
        assigneeIds: [aliceId, bobId, aliceId], // duplicates are deduped
      });
    expect(created.status).toBe(201);
    expect(created.body.data.task.assigneeIds).toEqual([aliceId, bobId]);
    expect(created.body.data.task.assignees).toHaveLength(2);
    const taskId = created.body.data.task.id as string;

    // Filter by Bob finds the shared task.
    const byBob = await request(app)
      .get(`/api/v1/tasks?boardId=${boardId}&assigneeId=${bobId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(byBob.status).toBe(200);
    expect(byBob.body.data.tasks).toHaveLength(1);

    // Clear all assignees -> matches unassigned filter.
    const cleared = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ assigneeIds: [] });
    expect(cleared.status).toBe(200);
    expect(cleared.body.data.task.assigneeIds).toEqual([]);
    expect(cleared.body.data.task.assigneeId).toBeNull();

    const unassigned = await request(app)
      .get(`/api/v1/tasks?boardId=${boardId}&assigneeId=unassigned`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(unassigned.body.data.tasks).toHaveLength(1);
  });
});
