import type http from 'node:http';
import { Server, type Socket } from 'socket.io';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { UserModel } from '../models/user.model.js';
import { verifyAccessToken } from '../modules/auth/token.helper.js';
import {
  listAccessibleBoardIds,
  resolveBoardAccess,
} from '../modules/boards/board.access.js';
import { SocketEvent } from './events.js';

export interface PresenceUser {
  userId: string;
  name: string;
  avatarUrl: string | null;
}

interface AuthedSocket extends Socket {
  data: {
    user?: PresenceUser;
    activeBoardIds?: Set<string>;
  };
}

let ioInstance: Server | null = null;
// Ephemeral online viewers per board: boardId -> Map<socketId, PresenceUser>.
const boardPresence = new Map<string, Map<string, PresenceUser>>();

const userRoom = (userId: string) => `user:${userId}`;
const boardRoom = (boardId: string) => `board:${boardId}`;

function broadcastPresence(boardId: string): void {
  if (!ioInstance) return;
  const socketMap = boardPresence.get(boardId);
  if (!socketMap) {
    ioInstance.to(boardRoom(boardId)).emit(SocketEvent.PRESENCE_UPDATED, {
      boardId,
      users: [],
    });
    return;
  }

  // Deduplicate users who have multiple open tabs on the same board.
  const uniqueUsers = new Map<string, PresenceUser>();
  for (const user of socketMap.values()) {
    uniqueUsers.set(user.userId, user);
  }
  ioInstance.to(boardRoom(boardId)).emit(SocketEvent.PRESENCE_UPDATED, {
    boardId,
    users: [...uniqueUsers.values()],
  });
}

function addPresence(boardId: string, socketId: string, user: PresenceUser): void {
  let map = boardPresence.get(boardId);
  if (!map) {
    map = new Map();
    boardPresence.set(boardId, map);
  }
  map.set(socketId, user);
  broadcastPresence(boardId);
}

function removePresence(boardId: string, socketId: string): void {
  const map = boardPresence.get(boardId);
  if (!map || !map.has(socketId)) return;
  map.delete(socketId);
  if (map.size === 0) boardPresence.delete(boardId);
  broadcastPresence(boardId);
}

export function initSocketServer(httpServer: http.Server): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientOrigins,
      credentials: true,
    },
  });

  // Authenticate every socket handshake with the short-lived JWT access token.
  io.use(async (socket: AuthedSocket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string | undefined) ||
        (socket.handshake.headers.authorization?.startsWith('Bearer ')
          ? socket.handshake.headers.authorization.slice(7).trim()
          : undefined);

      if (!token) {
        next(new Error('Authentication required'));
        return;
      }

      const payload = verifyAccessToken(token);
      const user = await UserModel.findById(payload.sub)
        .select('name avatarUrl passwordChangedAt')
        .lean();

      if (!user) {
        next(new Error('Account not found'));
        return;
      }

      if (user.passwordChangedAt) {
        const changedAtSec = Math.floor(user.passwordChangedAt.getTime() / 1000);
        if (payload.iat < changedAtSec) {
          next(new Error('Session expired'));
          return;
        }
      }

      socket.data.user = {
        userId: user._id.toString(),
        name: user.name,
        avatarUrl: user.avatarUrl ?? null,
      };
      socket.data.activeBoardIds = new Set();
      next();
    } catch {
      next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket: AuthedSocket) => {
    const user = socket.data.user;
    if (!user) {
      socket.disconnect(true);
      return;
    }

    // Register listeners synchronously before awaits so immediate emits are never dropped.
    socket.on(
      SocketEvent.BOARD_JOIN,
      async (boardId: string, ack?: (ok: boolean) => void) => {
        if (typeof boardId !== 'string' || !/^[a-f\d]{24}$/i.test(boardId)) {
          ack?.(false);
          return;
        }
        const access = await resolveBoardAccess(boardId, user.userId);
        if (!access) {
          ack?.(false);
          return;
        }
        await socket.join(boardRoom(boardId));
        socket.data.activeBoardIds?.add(boardId);
        addPresence(boardId, socket.id, user);
        ack?.(true);
      },
    );

    socket.on(SocketEvent.BOARD_LEAVE, (boardId: string) => {
      if (typeof boardId !== 'string') return;
      socket.data.activeBoardIds?.delete(boardId);
      removePresence(boardId, socket.id);
    });

    socket.on('disconnect', () => {
      const activeIds = socket.data.activeBoardIds;
      if (!activeIds) return;
      for (const boardId of activeIds) {
        removePresence(boardId, socket.id);
      }
    });

    void (async () => {
      await socket.join(userRoom(user.userId));
      // Auto-join all boards this user can access so updates arrive immediately.
      try {
        const boardIds = await listAccessibleBoardIds(user.userId);
        for (const boardId of boardIds) {
          await socket.join(boardRoom(boardId));
        }
      } catch (err) {
        logger.warn({ err, userId: user.userId }, 'Failed to pre-join board rooms');
      }
    })();
  });

  ioInstance = io;
  logger.info('Socket.IO server initialized');
  return io;
}

export function closeSocketServer(): Promise<void> {
  return new Promise((resolve) => {
    if (!ioInstance) {
      resolve();
      return;
    }
    const closing = ioInstance;
    ioInstance = null;
    boardPresence.clear();
    closing.close(() => resolve());
  });
}

export function emitToBoard(boardId: string, event: SocketEvent, payload: unknown): void {
  if (!ioInstance) return;
  ioInstance.to(boardRoom(boardId)).emit(event, payload);
}

export function emitToUser(userId: string, event: SocketEvent, payload: unknown): void {
  if (!ioInstance) return;
  ioInstance.to(userRoom(userId)).emit(event, payload);
}

export function joinUserSocketsToBoard(userId: string, boardId: string): void {
  if (!ioInstance) return;
  ioInstance.in(userRoom(userId)).socketsJoin(boardRoom(boardId));
}

export function kickUserFromBoard(userId: string, boardId: string): void {
  if (!ioInstance) return;
  const room = ioInstance.sockets.adapter.rooms.get(userRoom(userId));
  if (room) {
    for (const socketId of room) {
      removePresence(boardId, socketId);
      const s = ioInstance.sockets.sockets.get(socketId) as AuthedSocket | undefined;
      s?.data.activeBoardIds?.delete(boardId);
    }
  }
  ioInstance.in(userRoom(userId)).socketsLeave(boardRoom(boardId));
}
