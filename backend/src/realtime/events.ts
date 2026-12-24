export const SocketEvent = {
  // Client -> Server
  BOARD_JOIN: 'board:join',
  BOARD_LEAVE: 'board:leave',

  // Server -> Client (boards & tasks)
  BOARD_UPDATED: 'board:updated',
  BOARD_DELETED: 'board:deleted',
  TASK_CREATED: 'task:created',
  TASK_UPDATED: 'task:updated',
  TASK_MOVED: 'task:moved',
  TASK_DELETED: 'task:deleted',
  TASKS_BULK_UPDATED: 'tasks:bulk_updated',

  // Server -> Client (members & access control)
  MEMBER_ADDED: 'member:added',
  MEMBER_ROLE_UPDATED: 'member:role_updated',
  MEMBER_REMOVED: 'member:removed',
  BOARD_INVITED: 'board:invited',
  BOARD_ACCESS_REVOKED: 'board:access_revoked',

  // Server -> Client (presence)
  PRESENCE_UPDATED: 'presence:updated',

  // Server -> Client (notifications & task comments)
  NOTIFICATION_NEW: 'notification:new',
  COMMENT_CREATED: 'comment:created',
  COMMENT_DELETED: 'comment:deleted',
  TIME_ENTRY_UPDATED: 'time_entry:updated',
} as const;
export type SocketEvent = (typeof SocketEvent)[keyof typeof SocketEvent];
