import http from 'node:http';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { io as createClient, type Socket } from 'socket.io-client';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { BoardRole } from '../constants/enums.js';
import { clearMemoryRefreshStore } from '../modules/auth/refreshToken.store.js';
import { SocketEvent } from './events.js';
import { closeSocketServer, initSocketServer } from './socket.js';

let mongo: MongoMemoryServer;
let server: http.Server;
let serverUrl: string;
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

function connectSocket(token?: string): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const client = createClient(serverUrl, {
      auth: token ? { token } : undefined,
      transports: ['websocket'],
      reconnection: false,
    });
    const timer = setTimeout(() => {
      client.disconnect();
      reject(new Error('Socket connection timed out'));
    }, 5000);

    client.once('connect', () => {
      clearTimeout(timer);
      resolve(client);
    });
    client.once('connect_error', (err) => {
      clearTimeout(timer);
      client.disconnect();
      reject(err);
    });
  });
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  server = http.createServer(app);
  initSocketServer(server);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  serverUrl = `http://127.0.0.1:${port}`;
});

afterEach(async () => {
  clearMemoryRefreshStore();
  for (const key of Object.keys(mongoose.connection.collections)) {
    await mongoose.connection.collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await closeSocketServer();
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await mongoose.disconnect();
  await mongo.stop();
});

describe('Socket.IO real-time sync', () => {
  it('rejects unauthenticated and invalid-token connections', async () => {
    await expect(connectSocket()).rejects.toThrow(/Authentication required/i);
    await expect(connectSocket('invalid.jwt.token')).rejects.toThrow(/Invalid/i);
  });

  it('blocks unauthorized room join and broadcasts task:created to shared collaborators', async () => {
    const owner = await signup('owner@example.com', 'Owner');
    const collab = await signup('collab@example.com', 'Collab');
    const stranger = await signup('stranger@example.com', 'Stranger');

    const boardRes = await request(app)
      .post('/api/v1/boards')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name: 'Live Board' });
    const boardId = boardRes.body.data.board.id as string;

    await request(app)
      .post(`/api/v1/boards/${boardId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'collab@example.com', role: BoardRole.READ });

    const collabSocket = await connectSocket(collab.token);
    const strangerSocket = await connectSocket(stranger.token);

    try {
      // Stranger cannot join private/unshared board room.
      const strangerJoinOk = await new Promise<boolean>((resolve) => {
        strangerSocket.emit(SocketEvent.BOARD_JOIN, boardId, (ok: boolean) => resolve(ok));
      });
      expect(strangerJoinOk).toBe(false);

      // Collaborator joins board room and listens for live task:created event.
      const collabJoinOk = await new Promise<boolean>((resolve) => {
        collabSocket.emit(SocketEvent.BOARD_JOIN, boardId, (ok: boolean) => resolve(ok));
      });
      expect(collabJoinOk).toBe(true);

      const receivedPromise = new Promise<{ task: { title: string } }>((resolve) => {
        collabSocket.once(SocketEvent.TASK_CREATED, (payload) => resolve(payload));
      });

      const taskRes = await request(app)
        .post(`/api/v1/boards/${boardId}/tasks`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ title: 'Synced live task' });
      expect(taskRes.status).toBe(201);

      const received = await receivedPromise;
      expect(received.task.title).toBe('Synced live task');
    } finally {
      collabSocket.disconnect();
      strangerSocket.disconnect();
    }
  });
});
