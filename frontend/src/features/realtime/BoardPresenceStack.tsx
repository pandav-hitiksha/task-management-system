import { Avatar, Tooltip } from '../../components/ui';
import { useSocket } from './SocketContext';

export function BoardPresenceStack({ boardId }: { boardId: string }) {
  const { presenceByBoard } = useSocket();
  const users = presenceByBoard[boardId] ?? [];

  if (users.length === 0) return null;

  const visible = users.slice(0, 4);
  const extra = users.length - visible.length;

  return (
    <div className="flex items-center -space-x-1.5" aria-label="Online viewers">
      {visible.map((u) => (
        <Tooltip key={u.userId} label={`${u.name} (viewing)`}>
          <span className="inline-flex rounded-full ring-2 ring-[var(--bg-surface)]">
            <Avatar name={u.name} src={u.avatarUrl} size="xs" />
          </span>
        </Tooltip>
      ))}
      {extra > 0 && (
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[10px] font-semibold text-[var(--text-secondary)] ring-2 ring-[var(--bg-surface)]">
          +{extra}
        </span>
      )}
    </div>
  );
}
