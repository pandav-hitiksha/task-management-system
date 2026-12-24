import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  CheckSquare,
  Clock,
  MessageSquare,
  UserPlus,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/feedback';
import { AppShell } from '../../components/layout/AppShell';
import { Avatar, Card, Skeleton } from '../../components/ui';
import { getWorkspaceActivityApi } from './workspace.api';

function formatAgo(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function KindIcon({ kind }: { kind: 'task' | 'comment' | 'timer' | 'member' }) {
  switch (kind) {
    case 'comment':
      return <MessageSquare className="h-3.5 w-3.5 text-sky-500" />;
    case 'timer':
      return <Clock className="h-3.5 w-3.5 text-emerald-500" />;
    case 'member':
      return <UserPlus className="h-3.5 w-3.5 text-amber-500" />;
    default:
      return <CheckSquare className="h-3.5 w-3.5 text-[var(--brand-text)]" />;
  }
}

export function ActivityPage() {
  const { data: items = [], isLoading } = useQuery({
    queryKey: ['workspace', 'activity'],
    queryFn: () => getWorkspaceActivityApi({ limit: 50 }),
  });

  return (
    <AppShell title="Activity">
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Activity Feed
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Chronological log of tasks, comments, timers, and collaborations across your boards.
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Activity className="h-5 w-5" />}
            title="No workspace activity yet"
            description="Create a task, start a timer, or add a comment to see updates here."
          />
        ) : (
          <Card className="divide-y divide-[var(--border-default)]">
            {items.map((item) => (
              <Link
                key={item.id}
                to={`/boards/${item.boardId}`}
                className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-[var(--bg-subtle)]/45 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="relative shrink-0 mt-0.5">
                    <Avatar
                      name={item.actor?.name ?? 'User'}
                      src={item.actor?.avatarUrl}
                      size="sm"
                    />
                    <span className="absolute -bottom-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[var(--bg-surface)] ring-1 ring-[var(--border-default)]">
                      <KindIcon kind={item.kind} />
                    </span>
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      <span className="text-[var(--brand-text)]">
                        {item.actor?.name ?? 'Member'}
                      </span>{' '}
                      {item.title}
                    </p>
                    <p className="truncate text-[11.5px] text-[var(--text-muted)]">
                      {item.description}
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-[10.5px] text-[var(--text-muted)]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: item.boardColor }}
                      />
                      {item.boardName}
                    </span>
                  </div>
                </div>

                <span className="shrink-0 text-[10.5px] text-[var(--text-muted)] tabular-nums">
                  {formatAgo(item.timestamp)}
                </span>
              </Link>
            ))}
          </Card>
        )}
      </div>
    </AppShell>
  );
}
