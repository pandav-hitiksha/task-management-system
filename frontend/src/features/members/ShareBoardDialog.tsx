import {
  ChevronDown,
  Eye,
  Pencil,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import {
  Avatar,
  Badge,
  Button,
  InlineDropdown,
  Modal,
  Skeleton,
} from '../../components/ui';
import {
  BOARD_PERMISSION_META,
  BOARD_PERMISSION_VALUES,
  BOARD_ROLE_LABEL,
  BoardPermission,
  BoardRole,
  ROLE_DEFAULT_PERMISSIONS,
} from '../../constants/enums';
import { cn } from '../../lib/cn';
import { canManageMembers } from '../../utils/permissions';
import { PermissionsMatrix, isPresetActive } from './PermissionsMatrix';
import { UserPickerDropdown } from './UserPickerDropdown';
import type { BoardMemberDto, DirectoryUserDto } from './member.types';
import {
  useBoardMembers,
  useInviteMember,
  useRemoveMember,
  useUpdateMemberRole,
} from './useMembers';

interface ShareBoardDialogProps {
  open: boolean;
  onClose: () => void;
  boardId: string;
  boardName: string;
  userRole: BoardRole;
  userPermissions?: BoardPermission[];
}

const ROLE_MENU_OPTIONS = [
  {
    value: BoardRole.READ,
    label: 'Read',
    description: 'View board and tasks only',
    icon: <Eye className="h-3.5 w-3.5 text-[var(--text-muted)]" />,
  },
  {
    value: BoardRole.WRITE,
    label: 'Write',
    description: 'Create, edit, delete, move & reports',
    icon: <Pencil className="h-3.5 w-3.5 text-[var(--brand-text)]" />,
  },
] as const;

function getRoleSummaryLabel(member: BoardMemberDto): string {
  if (member.isOwner) return 'Owner';
  if (isPresetActive(member.permissions, BoardRole.READ)) return 'Read';
  if (isPresetActive(member.permissions, BoardRole.WRITE)) return 'Write';
  return 'Custom';
}

export function ShareBoardDialog({
  open,
  onClose,
  boardId,
  boardName,
  userRole,
  userPermissions,
}: ShareBoardDialogProps) {
  const canManage = canManageMembers({ role: userRole, permissions: userPermissions });
  const { data: members = [], isLoading } = useBoardMembers(open ? boardId : undefined);
  const inviteMember = useInviteMember(boardId);
  const updateRole = useUpdateMemberRole(boardId);
  const removeMember = useRemoveMember(boardId);

  const [selectedUser, setSelectedUser] = useState<DirectoryUserDto | null>(null);
  const [inviteRole, setInviteRole] = useState<typeof BoardRole.READ | typeof BoardRole.WRITE>(
    BoardRole.READ,
  );
  const [invitePermissions, setInvitePermissions] = useState<BoardPermission[]>([
    ...ROLE_DEFAULT_PERMISSIONS[BoardRole.READ],
  ]);
  const [showInvitePerms, setShowInvitePerms] = useState(false);
  const [pickerError, setPickerError] = useState('');
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);

  const handleRolePresetChange = (nextRole: typeof BoardRole.READ | typeof BoardRole.WRITE) => {
    setInviteRole(nextRole);
    setInvitePermissions([...ROLE_DEFAULT_PERMISSIONS[nextRole]]);
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) {
      setPickerError('Please select a registered user from the list.');
      return;
    }
    setPickerError('');
    await inviteMember.mutateAsync({
      email: selectedUser.email,
      role: inviteRole,
      permissions: invitePermissions,
    });
    setSelectedUser(null);
    setInviteRole(BoardRole.READ);
    setInvitePermissions([...ROLE_DEFAULT_PERMISSIONS[BoardRole.READ]]);
    setShowInvitePerms(false);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Share "${boardName}"`}
      description="Search teammates and assign exact permissions for tasks, reports, and board access."
      maxWidth="lg"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <span className="text-[11px] text-[var(--text-muted)]">
            Changes sync immediately for active collaborators.
          </span>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Invite section with searchable user directory & granular permissions */}
        {canManage && (
          <form
            onSubmit={(e) => void handleInviteSubmit(e)}
            className="space-y-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/55 p-3.5"
          >
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start">
              <div className="flex-1 min-w-0">
                <UserPickerDropdown
                  boardId={boardId}
                  selectedUser={selectedUser}
                  onSelect={(user) => {
                    setSelectedUser(user);
                    if (user) setPickerError('');
                  }}
                  error={pickerError}
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <InlineDropdown<typeof BoardRole.READ | typeof BoardRole.WRITE>
                  ariaLabel="Select role preset"
                  value={inviteRole}
                  options={ROLE_MENU_OPTIONS}
                  align="right"
                  menuWidthClass="min-w-[210px]"
                  onSelect={handleRolePresetChange}
                  trigger={
                    <span className="inline-flex h-10 items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand)] transition-colors min-w-[92px]">
                      <span>{BOARD_ROLE_LABEL[inviteRole]}</span>
                      <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    </span>
                  }
                />

                <Button
                  type="submit"
                  size="md"
                  className="h-10 rounded-xl px-4"
                  loading={inviteMember.isPending}
                >
                  <UserPlus className="h-4 w-4" />
                  Invite
                </Button>
              </div>
            </div>

            {/* Expandable custom permissions toggle panel */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => setShowInvitePerms((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--brand-text)] hover:underline cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {showInvitePerms ? 'Hide granular permissions' : 'Customize permissions'}
              </button>

              <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                {invitePermissions.length} of {BOARD_PERMISSION_VALUES.length} enabled
              </span>
            </div>

            {showInvitePerms && (
              <div className="border-t border-[var(--border-default)] pt-3">
                <PermissionsMatrix
                  permissions={invitePermissions}
                  onChange={setInvitePermissions}
                />
              </div>
            )}
          </form>
        )}

        {/* Current members list */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            People with access ({members.length})
          </p>

          <div className="divide-y divide-[var(--border-default)] rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/35">
            {isLoading ? (
              <div className="p-3 space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : (
              members.map((member) => {
                const isExpanded = expandedMemberId === member.userId;
                const roleLabel = getRoleSummaryLabel(member);
                const enabledCount = member.isOwner
                  ? BOARD_PERMISSION_VALUES.length
                  : member.permissions.length;

                return (
                  <div key={member.userId} className="px-3.5 py-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar name={member.name} src={member.avatarUrl} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                              {member.name}
                            </p>
                            {!member.isOwner && (
                              <span className="hidden sm:inline text-[10px] font-medium text-[var(--text-muted)] tabular-nums">
                                ({enabledCount}/{BOARD_PERMISSION_VALUES.length})
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[11px] text-[var(--text-muted)]">
                            {member.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {member.isOwner ? (
                          <Badge variant="brand">Owner</Badge>
                        ) : canManage ? (
                          <>
                            <InlineDropdown<typeof BoardRole.READ | typeof BoardRole.WRITE>
                              ariaLabel={`Change role preset for ${member.name}`}
                              value={
                                member.role === BoardRole.WRITE
                                  ? BoardRole.WRITE
                                  : BoardRole.READ
                              }
                              options={ROLE_MENU_OPTIONS}
                              align="right"
                              menuWidthClass="min-w-[205px]"
                              onSelect={(role) => {
                                updateRole.mutate({
                                  userId: member.userId,
                                  role,
                                  permissions: [...ROLE_DEFAULT_PERMISSIONS[role]],
                                });
                              }}
                              trigger={
                                <span
                                  className={cn(
                                    'inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors',
                                    roleLabel === 'Custom'
                                      ? 'border-[var(--brand)]/40 bg-[var(--brand-soft)] text-[var(--brand-text)]'
                                      : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--brand)]',
                                  )}
                                >
                                  {roleLabel}
                                  <ChevronDown className="h-3 w-3 opacity-60" />
                                </span>
                              }
                            />

                            <button
                              type="button"
                              aria-label={`Customize permissions for ${member.name}`}
                              title="Customize permissions"
                              onClick={() =>
                                setExpandedMemberId(isExpanded ? null : member.userId)
                              }
                              className={cn(
                                'rounded-lg p-1.5 transition-colors cursor-pointer',
                                isExpanded
                                  ? 'bg-[var(--brand-soft)] text-[var(--brand-text)]'
                                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
                              )}
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              aria-label={`Remove ${member.name}`}
                              title="Remove access"
                              onClick={() => removeMember.mutate(member.userId)}
                              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <Badge variant={roleLabel === 'Custom' ? 'brand' : 'neutral'}>
                            {roleLabel}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Inline expandable granular permissions editor for this member */}
                    {canManage && !member.isOwner && isExpanded && (
                      <div className="mt-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3">
                        <PermissionsMatrix
                          compact
                          permissions={member.permissions}
                          disabled={updateRole.isPending}
                          onChange={(nextPermissions) => {
                            updateRole.mutate({
                              userId: member.userId,
                              permissions: nextPermissions,
                            });
                          }}
                        />
                      </div>
                    )}

                    {/* Read-only pill summary for non-managers */}
                    {!canManage && !member.isOwner && member.permissions.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {member.permissions.map((perm) => (
                          <span
                            key={perm}
                            className="rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]"
                          >
                            {BOARD_PERMISSION_META[perm].label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Concise security legend */}
        <div className="flex items-start gap-2.5 rounded-xl bg-[var(--bg-subtle)] p-3 text-[11.5px] text-[var(--text-secondary)]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-text)]" />
          <p>
            <strong className="text-[var(--text-primary)]">Owner</strong> always retains full access including deleting the board. Individual toggles for creating, editing, deleting, moving, viewing reports, managing members, and editing board details are enforced directly on the backend.
          </p>
        </div>
      </div>
    </Modal>
  );
}
