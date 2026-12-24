import {
  BOARD_ROLE_LABEL,
  BoardPermission,
  BoardRole,
  ROLE_DEFAULT_PERMISSIONS,
} from '../constants/enums';

export interface PermissionSubject {
  role: BoardRole;
  permissions?: BoardPermission[];
}

// Mirrors backend RBAC & granular permission checks for UX gating.
export function hasRole(
  userRole: BoardRole | null | undefined,
  requiredRole: BoardRole,
): boolean {
  if (!userRole) return false;
  return userRole >= requiredRole;
}

export function hasBoardPermission(
  subject: PermissionSubject | null | undefined,
  permission: BoardPermission,
): boolean {
  if (!subject) return false;
  if (subject.role === BoardRole.OWNER) return true;
  const list =
    subject.permissions && subject.permissions.length > 0
      ? subject.permissions
      : ROLE_DEFAULT_PERMISSIONS[subject.role];
  return list.includes(permission);
}

export function canEditTasks(role: BoardRole | null | undefined): boolean {
  return hasRole(role, BoardRole.WRITE);
}

export function canManageBoard(role: BoardRole | null | undefined): boolean {
  return hasRole(role, BoardRole.OWNER);
}

export function canShareBoard(role: BoardRole | null | undefined): boolean {
  return hasRole(role, BoardRole.OWNER);
}

export function canCreateTask(board: PermissionSubject | null | undefined): boolean {
  return hasBoardPermission(board, BoardPermission.CREATE_TASK);
}

export function canEditTask(board: PermissionSubject | null | undefined): boolean {
  return hasBoardPermission(board, BoardPermission.EDIT_TASK);
}

export function canChangeTaskStatus(board: PermissionSubject | null | undefined): boolean {
  return hasBoardPermission(board, BoardPermission.CHANGE_STATUS);
}

export function canAssignTasks(board: PermissionSubject | null | undefined): boolean {
  return hasBoardPermission(board, BoardPermission.ASSIGN_TASKS);
}

export function canBulkUpdateTasks(board: PermissionSubject | null | undefined): boolean {
  return hasBoardPermission(board, BoardPermission.BULK_UPDATE_TASKS);
}

export function canDeleteTask(board: PermissionSubject | null | undefined): boolean {
  return hasBoardPermission(board, BoardPermission.DELETE_TASK);
}

export function canMoveTaskPerm(board: PermissionSubject | null | undefined): boolean {
  return hasBoardPermission(board, BoardPermission.MOVE_TASK);
}

export function canViewReports(board: PermissionSubject | null | undefined): boolean {
  return hasBoardPermission(board, BoardPermission.VIEW_REPORTS);
}

export function canExportReports(board: PermissionSubject | null | undefined): boolean {
  return hasBoardPermission(board, BoardPermission.EXPORT_REPORTS);
}

export function canManageMembers(board: PermissionSubject | null | undefined): boolean {
  return hasBoardPermission(board, BoardPermission.MANAGE_MEMBERS);
}

export function canEditBoard(board: PermissionSubject | null | undefined): boolean {
  return hasBoardPermission(board, BoardPermission.EDIT_BOARD);
}

export function canDeleteBoard(board: PermissionSubject | null | undefined): boolean {
  return board?.role === BoardRole.OWNER;
}

export function canMoveTask(
  source: PermissionSubject | BoardRole | null | undefined,
  target: PermissionSubject | BoardRole | null | undefined,
): boolean {
  const srcSub = typeof source === 'number' ? { role: source } : source;
  const tgtSub = typeof target === 'number' ? { role: target } : target;
  return canMoveTaskPerm(srcSub) && canMoveTaskPerm(tgtSub);
}

export function getRoleLabel(role: BoardRole): string {
  return BOARD_ROLE_LABEL[role];
}
