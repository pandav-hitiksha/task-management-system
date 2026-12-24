import { BoardRole } from '../constants/enums.js';

// Numeric comparison works because READ(1) < WRITE(2) < OWNER(3).
export function hasRole(
  userRole: BoardRole | null | undefined,
  requiredRole: BoardRole,
): boolean {
  if (!userRole) return false;
  return userRole >= requiredRole;
}

export function canEditTasks(role: BoardRole | null | undefined): boolean {
  return hasRole(role, BoardRole.WRITE);
}

export function canManageBoard(role: BoardRole | null | undefined): boolean {
  return hasRole(role, BoardRole.OWNER);
}

// Moving tasks across boards requires WRITE or OWNER on both boards.
export function canMoveTask(
  sourceRole: BoardRole | null | undefined,
  targetRole: BoardRole | null | undefined,
): boolean {
  return canEditTasks(sourceRole) && canEditTasks(targetRole);
}
