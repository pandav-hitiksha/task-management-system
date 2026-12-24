// Mirrors backend/src/constants/enums.ts so DB codes map directly to UI labels.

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

export const BOARD_ROLE_VALUES = [
  BoardRole.READ,
  BoardRole.WRITE,
  BoardRole.OWNER,
] as const;

export const SHAREABLE_ROLE_OPTIONS = [
  { value: BoardRole.READ, label: BOARD_ROLE_LABEL[BoardRole.READ] },
  { value: BoardRole.WRITE, label: BOARD_ROLE_LABEL[BoardRole.WRITE] },
] as const;

// Mirrors backend/src/constants/enums.ts granular permission codes.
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

export type BoardPermissionGroup = 'Board' | 'Tasks' | 'Analytics & Reports' | 'Collaboration';

export const BOARD_PERMISSION_VALUES = [
  BoardPermission.VIEW_BOARD,
  BoardPermission.EDIT_BOARD,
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
] as const;

export const BOARD_PERMISSION_META: Record<
  BoardPermission,
  { label: string; description: string; group: BoardPermissionGroup; locked?: boolean }
> = {
  [BoardPermission.VIEW_BOARD]: {
    label: 'View board',
    description: 'See board columns and tasks',
    group: 'Board',
    locked: true,
  },
  [BoardPermission.EDIT_BOARD]: {
    label: 'Edit board',
    description: 'Rename, describe, or recolor the board',
    group: 'Board',
  },
  [BoardPermission.CREATE_TASK]: {
    label: 'Create tasks',
    description: 'Add new tasks to columns',
    group: 'Tasks',
  },
  [BoardPermission.EDIT_TASK]: {
    label: 'Edit task details',
    description: 'Update titles, notes, priority & due dates',
    group: 'Tasks',
  },
  [BoardPermission.CHANGE_STATUS]: {
    label: 'Update status',
    description: 'Change task status & mark done',
    group: 'Tasks',
  },
  [BoardPermission.DELETE_TASK]: {
    label: 'Delete tasks',
    description: 'Remove tasks from the board',
    group: 'Tasks',
  },
  [BoardPermission.MOVE_TASK]: {
    label: 'Move & reorder',
    description: 'Drag tasks inside or across boards',
    group: 'Tasks',
  },
  [BoardPermission.ASSIGN_TASKS]: {
    label: 'Assign teammates',
    description: 'Add or remove assignees on tasks',
    group: 'Tasks',
  },
  [BoardPermission.BULK_UPDATE_TASKS]: {
    label: 'Bulk update tasks',
    description: 'Update multiple tasks at once in List view',
    group: 'Tasks',
  },
  [BoardPermission.VIEW_REPORTS]: {
    label: 'View reports',
    description: 'Access Analytics tab & workload charts',
    group: 'Analytics & Reports',
  },
  [BoardPermission.EXPORT_REPORTS]: {
    label: 'Export reports (CSV)',
    description: 'Download board analytics & workload CSV',
    group: 'Analytics & Reports',
  },
  [BoardPermission.MANAGE_MEMBERS]: {
    label: 'Manage members',
    description: 'Invite teammates & update member access',
    group: 'Collaboration',
  },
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

export const TASK_PRIORITY_OPTIONS = TASK_PRIORITY_VALUES.map((value) => ({
  value,
  label: TASK_PRIORITY_LABEL[value],
}));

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

export const TASK_STATUS_OPTIONS = TASK_STATUS_VALUES.map((value) => ({
  value,
  label: TASK_STATUS_LABEL[value],
}));

export const DueDateFilter = {
  ALL: 0,
  OVERDUE: 1,
  TODAY: 2,
  THIS_WEEK: 3,
  UPCOMING: 4,
  NO_DATE: 5,
} as const;
export type DueDateFilter = (typeof DueDateFilter)[keyof typeof DueDateFilter];

export const DUE_DATE_FILTER_LABEL: Record<DueDateFilter, string> = {
  [DueDateFilter.ALL]: 'All dates',
  [DueDateFilter.OVERDUE]: 'Overdue',
  [DueDateFilter.TODAY]: 'Due today',
  [DueDateFilter.THIS_WEEK]: 'This week',
  [DueDateFilter.UPCOMING]: 'Upcoming',
  [DueDateFilter.NO_DATE]: 'No due date',
};

export const DUE_DATE_FILTER_VALUES = [
  DueDateFilter.ALL,
  DueDateFilter.OVERDUE,
  DueDateFilter.TODAY,
  DueDateFilter.THIS_WEEK,
  DueDateFilter.UPCOMING,
  DueDateFilter.NO_DATE,
] as const;

export const DUE_DATE_FILTER_OPTIONS = DUE_DATE_FILTER_VALUES.map((value) => ({
  value,
  label: DUE_DATE_FILTER_LABEL[value],
}));

export const BOARD_COLORS = [
  '#0F766E',
  '#14B8A6',
  '#0EA5E9',
  '#F59E0B',
  '#F43F5E',
  '#8B5CF6',
  '#475569',
] as const;

export const PRESET_AVATARS = [
  { url: '/avatars/avatar-1.jpg', label: 'Aria' },
  { url: '/avatars/avatar-2.jpg', label: 'Leo' },
  { url: '/avatars/avatar-3.jpg', label: 'Maya' },
  { url: '/avatars/avatar-4.jpg', label: 'Noah' },
  { url: '/avatars/avatar-5.jpg', label: 'Hana' },
  { url: '/avatars/avatar-6.jpg', label: 'Kai' },
] as const;

export const DEFAULT_AVATAR_URL = PRESET_AVATARS[0].url;

// Mirrors backend/src/constants/enums.ts notification codes.
export const NotificationType = {
  TASK_ASSIGNED: 1,
  BOARD_INVITED: 2,
  ROLE_UPDATED: 3,
  ACCESS_REVOKED: 4,
  TASK_STATUS_CHANGED: 5,
  TASK_COMMENT: 6,
} as const;
export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

// Mirrors backend/src/constants/enums.ts TeamRole designations.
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
