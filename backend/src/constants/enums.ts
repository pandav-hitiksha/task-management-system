// Numeric enum values stored in MongoDB so hierarchy & lookups stay consistent.

export const BoardRole = {
  READ: 1,
  WRITE: 2,
  OWNER: 3,
} as const;
export type BoardRole = (typeof BoardRole)[keyof typeof BoardRole];

export const BOARD_ROLE_LABEL: Record<BoardRole, string> = {
  [BoardRole.READ]: 'Read',
  [BoardRole.WRITE]: 'Write',
  [BoardRole.OWNER]: 'Owner',
};

export const BOARD_ROLE_KEY: Record<BoardRole, string> = {
  [BoardRole.READ]: 'read',
  [BoardRole.WRITE]: 'write',
  [BoardRole.OWNER]: 'owner',
};

export const BOARD_ROLE_VALUES = [
  BoardRole.READ,
  BoardRole.WRITE,
  BoardRole.OWNER,
] as const;

// Granular numeric permission codes stored on BoardMember documents.
export const BoardPermission = {
  VIEW_BOARD: 1,
  CREATE_TASK: 2,
  EDIT_TASK: 3,
  DELETE_TASK: 4,
  MOVE_TASK: 5,
  VIEW_REPORTS: 6,
  MANAGE_MEMBERS: 7,
  EDIT_BOARD: 8,
  ASSIGN_TASKS: 9,
  BULK_UPDATE_TASKS: 10,
  EXPORT_REPORTS: 11,
  CHANGE_STATUS: 12,
} as const;
export type BoardPermission = (typeof BoardPermission)[keyof typeof BoardPermission];

export const BOARD_PERMISSION_VALUES = [
  BoardPermission.VIEW_BOARD,
  BoardPermission.CREATE_TASK,
  BoardPermission.EDIT_TASK,
  BoardPermission.CHANGE_STATUS,
  BoardPermission.DELETE_TASK,
  BoardPermission.MOVE_TASK,
  BoardPermission.ASSIGN_TASKS,
  BoardPermission.BULK_UPDATE_TASKS,
  BoardPermission.VIEW_REPORTS,
  BoardPermission.EXPORT_REPORTS,
  BoardPermission.MANAGE_MEMBERS,
  BoardPermission.EDIT_BOARD,
] as const;

export const BOARD_PERMISSION_LABEL: Record<BoardPermission, string> = {
  [BoardPermission.VIEW_BOARD]: 'View board & tasks',
  [BoardPermission.CREATE_TASK]: 'Create tasks',
  [BoardPermission.EDIT_TASK]: 'Edit task details',
  [BoardPermission.CHANGE_STATUS]: 'Update task status',
  [BoardPermission.DELETE_TASK]: 'Delete tasks',
  [BoardPermission.MOVE_TASK]: 'Move & reorder tasks',
  [BoardPermission.ASSIGN_TASKS]: 'Assign teammates',
  [BoardPermission.BULK_UPDATE_TASKS]: 'Bulk update tasks',
  [BoardPermission.VIEW_REPORTS]: 'View analytics & reports',
  [BoardPermission.EXPORT_REPORTS]: 'Export reports (CSV)',
  [BoardPermission.MANAGE_MEMBERS]: 'Invite & manage members',
  [BoardPermission.EDIT_BOARD]: 'Edit board details',
};

export const ROLE_DEFAULT_PERMISSIONS: Record<BoardRole, BoardPermission[]> = {
  [BoardRole.READ]: [BoardPermission.VIEW_BOARD],
  [BoardRole.WRITE]: [
    BoardPermission.VIEW_BOARD,
    BoardPermission.CREATE_TASK,
    BoardPermission.EDIT_TASK,
    BoardPermission.CHANGE_STATUS,
    BoardPermission.DELETE_TASK,
    BoardPermission.MOVE_TASK,
    BoardPermission.ASSIGN_TASKS,
    BoardPermission.BULK_UPDATE_TASKS,
    BoardPermission.VIEW_REPORTS,
    BoardPermission.EXPORT_REPORTS,
  ],
  [BoardRole.OWNER]: [...BOARD_PERMISSION_VALUES],
};

// Ordered low -> urgent for intuitive sorting.
export const TaskPriority = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  URGENT: 4,
} as const;
export type TaskPriority = (typeof TaskPriority)[keyof typeof TaskPriority];

export const TASK_PRIORITY_LABEL: Record<TaskPriority, string> = {
  [TaskPriority.LOW]: 'Low',
  [TaskPriority.MEDIUM]: 'Medium',
  [TaskPriority.HIGH]: 'High',
  [TaskPriority.URGENT]: 'Urgent',
};

export const TASK_PRIORITY_VALUES = [
  TaskPriority.LOW,
  TaskPriority.MEDIUM,
  TaskPriority.HIGH,
  TaskPriority.URGENT,
] as const;

// Ordered across the task lifecycle.
export const TaskStatus = {
  TODO: 1,
  IN_PROGRESS: 2,
  IN_REVIEW: 3,
  DONE: 4,
} as const;
export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  [TaskStatus.TODO]: 'Todo',
  [TaskStatus.IN_PROGRESS]: 'In Progress',
  [TaskStatus.IN_REVIEW]: 'In Review',
  [TaskStatus.DONE]: 'Done',
};

export const TASK_STATUS_VALUES = [
  TaskStatus.TODO,
  TaskStatus.IN_PROGRESS,
  TaskStatus.IN_REVIEW,
  TaskStatus.DONE,
] as const;

export const DueDateFilter = {
  ALL: 0,
  OVERDUE: 1,
  TODAY: 2,
  THIS_WEEK: 3,
  UPCOMING: 4,
  NO_DATE: 5,
} as const;
export type DueDateFilter = (typeof DueDateFilter)[keyof typeof DueDateFilter];

export const TokenType = {
  ACCESS: 1,
  REFRESH: 2,
  PASSWORD_RESET: 3,
} as const;
export type TokenType = (typeof TokenType)[keyof typeof TokenType];

export const ErrorCode = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  BAD_REQUEST: 'BAD_REQUEST',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;
export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

export const BOARD_COLORS = [
  '#0F766E', // deep teal
  '#14B8A6', // crisp mint
  '#0EA5E9', // sky
  '#F59E0B', // amber
  '#F43F5E', // rose
  '#8B5CF6', // violet
  '#475569', // slate
] as const;

export const PRESET_AVATARS = [
  '/avatars/avatar-1.jpg',
  '/avatars/avatar-2.jpg',
  '/avatars/avatar-3.jpg',
  '/avatars/avatar-4.jpg',
  '/avatars/avatar-5.jpg',
  '/avatars/avatar-6.jpg',
] as const;

export const DEFAULT_AVATAR_URL = PRESET_AVATARS[0];

// Numeric notification codes stored in MongoDB for real-time activity alerts.
export const NotificationType = {
  TASK_ASSIGNED: 1,
  BOARD_INVITED: 2,
  ROLE_UPDATED: 3,
  ACCESS_REVOKED: 4,
  TASK_STATUS_CHANGED: 5,
  TASK_COMMENT: 6,
} as const;
export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

export const NOTIFICATION_TYPE_VALUES = [
  NotificationType.TASK_ASSIGNED,
  NotificationType.BOARD_INVITED,
  NotificationType.ROLE_UPDATED,
  NotificationType.ACCESS_REVOKED,
  NotificationType.TASK_STATUS_CHANGED,
  NotificationType.TASK_COMMENT,
] as const;

// Workspace member designation stored as numeric enum on User documents.
export const TeamRole = {
  PRODUCT_MANAGER: 1,
  TECH_LEAD: 2,
  FRONTEND_ENGINEER: 3,
  BACKEND_ENGINEER: 4,
  FULLSTACK_ENGINEER: 5,
  UI_UX_DESIGNER: 6,
  QA_ENGINEER: 7,
  DEVOPS_ENGINEER: 8,
  DATA_ANALYST: 9,
  PROJECT_COORDINATOR: 10,
} as const;
export type TeamRole = (typeof TeamRole)[keyof typeof TeamRole];

export const TEAM_ROLE_VALUES = [
  TeamRole.PRODUCT_MANAGER,
  TeamRole.TECH_LEAD,
  TeamRole.FRONTEND_ENGINEER,
  TeamRole.BACKEND_ENGINEER,
  TeamRole.FULLSTACK_ENGINEER,
  TeamRole.UI_UX_DESIGNER,
  TeamRole.QA_ENGINEER,
  TeamRole.DEVOPS_ENGINEER,
  TeamRole.DATA_ANALYST,
  TeamRole.PROJECT_COORDINATOR,
] as const;

export const TEAM_ROLE_LABEL: Record<TeamRole, string> = {
  [TeamRole.PRODUCT_MANAGER]: 'Product Manager',
  [TeamRole.TECH_LEAD]: 'Tech Lead',
  [TeamRole.FRONTEND_ENGINEER]: 'Frontend Engineer',
  [TeamRole.BACKEND_ENGINEER]: 'Backend Engineer',
  [TeamRole.FULLSTACK_ENGINEER]: 'Full-Stack Engineer',
  [TeamRole.UI_UX_DESIGNER]: 'UI/UX Designer',
  [TeamRole.QA_ENGINEER]: 'QA Engineer',
  [TeamRole.DEVOPS_ENGINEER]: 'DevOps Engineer',
  [TeamRole.DATA_ANALYST]: 'Data Analyst',
  [TeamRole.PROJECT_COORDINATOR]: 'Project Coordinator',
};
