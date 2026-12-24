import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { io, type Socket } from 'socket.io-client';
import { createContext, useContext } from 'react';
import { toast } from 'sonner';
import { BOARD_ROLE_LABEL, type BoardRole } from '../../constants/enums';
import { getAccessToken } from '../../lib/api';
import { useAuth } from '../auth/AuthContext';
import { boardsKeys } from '../boards/useBoards';
import { membersKeys } from '../members/useMembers';
import { notificationsKeys } from '../notifications/useNotifications';
import { tasksKeys } from '../tasks/useTasks';

export interface PresenceUser {
  userId: string;
  name: string;
  avatarUrl: string | null;
}

export type SocketStatus = 'connected' | 'connecting' | 'disconnected';

interface SocketContextValue {
  socket: Socket | null;
  status: SocketStatus;
  presenceByBoard: Record<string, PresenceUser[]>;
}

const SocketContext = createContext<SocketContextValue>({
  socket: null,
  status: 'disconnected',
  presenceByBoard: {},
});

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL?.replace(/\/$/, '') || window.location.origin;

export function SocketProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [socket, setSocket] = useState<Socket | null>(null);
  const [status, setStatus] = useState<SocketStatus>('disconnected');
  const [presenceByBoard, setPresenceByBoard] = useState<Record<string, PresenceUser[]>>({});

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setSocket(null);
      setStatus('disconnected');
      setPresenceByBoard({});
      return;
    }

    const token = getAccessToken();
    if (!token) return;

    setStatus('connecting');
    const instance = io(SOCKET_URL, {
      auth: { token },
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    instance.on('connect', () => {
      setStatus('connected');
    });

    instance.on('disconnect', () => {
      setStatus('disconnected');
    });

    instance.on('connect_error', () => {
      setStatus('disconnected');
    });

    const refreshTasksAndDashboard = (boardId?: string) => {
      void queryClient.invalidateQueries({ queryKey: tasksKeys.all });
      void queryClient.invalidateQueries({ queryKey: tasksKeys.summary });
      void queryClient.invalidateQueries({ queryKey: boardsKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['reports', 'analytics'] });
      if (boardId) {
        void queryClient.invalidateQueries({ queryKey: boardsKeys.detail(boardId) });
      }
    };

    instance.on('board:updated', (payload: { boardId: string }) => {
      void queryClient.invalidateQueries({ queryKey: boardsKeys.all });
      void queryClient.invalidateQueries({ queryKey: boardsKeys.detail(payload.boardId) });
    });

    instance.on('board:deleted', (payload: { boardId: string }) => {
      void queryClient.invalidateQueries({ queryKey: boardsKeys.all });
      queryClient.removeQueries({ queryKey: boardsKeys.detail(payload.boardId) });
      if (window.location.pathname === `/boards/${payload.boardId}`) {
        toast.info('This board was deleted by its owner.');
        navigate('/', { replace: true });
      }
    });

    instance.on('task:created', (payload: { boardId: string; actorId?: string }) => {
      if (payload.actorId === user.id) return;
      refreshTasksAndDashboard(payload.boardId);
    });

    instance.on('task:updated', (payload: { boardId: string; actorId?: string }) => {
      if (payload.actorId === user.id) return;
      refreshTasksAndDashboard(payload.boardId);
    });

    instance.on('task:deleted', (payload: { boardId: string; actorId?: string }) => {
      if (payload.actorId === user.id) return;
      refreshTasksAndDashboard(payload.boardId);
    });

    instance.on(
      'task:moved',
      (payload: { sourceBoardId: string; targetBoardId: string; actorId?: string }) => {
        if (payload.actorId === user.id) return;
        refreshTasksAndDashboard(payload.sourceBoardId);
        if (payload.targetBoardId !== payload.sourceBoardId) {
          refreshTasksAndDashboard(payload.targetBoardId);
        }
      },
    );

    instance.on('tasks:bulk_updated', (payload: { boardId: string; actorId?: string }) => {
      if (payload.actorId === user.id) return;
      refreshTasksAndDashboard(payload.boardId);
    });

    instance.on('member:added', (payload: { boardId: string }) => {
      void queryClient.invalidateQueries({ queryKey: membersKeys.byBoard(payload.boardId) });
      void queryClient.invalidateQueries({ queryKey: ['users', 'search'] });
      void queryClient.invalidateQueries({ queryKey: boardsKeys.detail(payload.boardId) });
    });

    instance.on(
      'member:role_updated',
      (payload: { boardId: string; boardName?: string; role: BoardRole }) => {
        void queryClient.invalidateQueries({ queryKey: membersKeys.byBoard(payload.boardId) });
        void queryClient.invalidateQueries({ queryKey: boardsKeys.all });
        void queryClient.invalidateQueries({ queryKey: boardsKeys.detail(payload.boardId) });
        void queryClient.invalidateQueries({ queryKey: ['reports', 'analytics'] });
        if (payload.boardName) {
          toast.info(
            `Your permissions on "${payload.boardName}" were updated.`,
          );
        }
      },
    );

    instance.on('member:removed', (payload: { boardId: string }) => {
      void queryClient.invalidateQueries({ queryKey: membersKeys.byBoard(payload.boardId) });
      void queryClient.invalidateQueries({ queryKey: ['users', 'search'] });
      void queryClient.invalidateQueries({ queryKey: boardsKeys.detail(payload.boardId) });
    });

    instance.on('board:invited', (payload: { boardName: string; role: BoardRole }) => {
      void queryClient.invalidateQueries({ queryKey: boardsKeys.all });
      toast.success(
        `You were added to "${payload.boardName}" with ${BOARD_ROLE_LABEL[payload.role]} access.`,
      );
    });

    instance.on(
      'board:access_revoked',
      (payload: { boardId: string; boardName: string }) => {
        void queryClient.invalidateQueries({ queryKey: boardsKeys.all });
        queryClient.removeQueries({ queryKey: boardsKeys.detail(payload.boardId) });
        if (window.location.pathname.startsWith(`/boards/${payload.boardId}`)) {
          navigate('/', { replace: true });
        }
        toast.error(`Your access to "${payload.boardName}" was removed.`);
      },
    );

    instance.on(
      'presence:updated',
      (payload: { boardId: string; users: PresenceUser[] }) => {
        setPresenceByBoard((prev) => ({
          ...prev,
          [payload.boardId]: payload.users,
        }));
      },
    );

    instance.on(
      'notification:new',
      (payload: { notification?: { title: string; message?: string } }) => {
        void queryClient.invalidateQueries({ queryKey: notificationsKeys.all });
        if (payload.notification?.title) {
          toast.info(payload.notification.title, {
            description: payload.notification.message || undefined,
          });
        }
      },
    );

    instance.on('comment:created', (payload: { taskId: string }) => {
      void queryClient.invalidateQueries({ queryKey: ['tasks', payload.taskId, 'comments'] });
    });

    instance.on('comment:deleted', (payload: { taskId: string }) => {
      void queryClient.invalidateQueries({ queryKey: ['tasks', payload.taskId, 'comments'] });
    });

    instance.on('time_entry:updated', (payload: { taskId: string }) => {
      void queryClient.invalidateQueries({ queryKey: ['time-entries', 'active'] });
      void queryClient.invalidateQueries({ queryKey: ['tasks', payload.taskId, 'time-entries'] });
      void queryClient.invalidateQueries({ queryKey: tasksKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['reports', 'time'] });
    });

    setSocket(instance);

    return () => {
      instance.disconnect();
      setSocket(null);
      setStatus('disconnected');
    };
  }, [isAuthenticated, user, queryClient, navigate]);

  const value = useMemo(
    () => ({ socket, status, presenceByBoard }),
    [socket, status, presenceByBoard],
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  return useContext(SocketContext);
}
