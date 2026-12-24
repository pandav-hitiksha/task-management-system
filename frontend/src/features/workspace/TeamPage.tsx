import { useQuery } from '@tanstack/react-query';
import { Clock, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/feedback';
import { AppShell } from '../../components/layout/AppShell';
import { Avatar, Badge, Card, Skeleton } from '../../components/ui';
import { TEAM_ROLE_LABEL, TeamRole } from '../../constants/enums';
import { formatDuration } from '../timeTracking/time.helpers';
import { getWorkspaceTeamApi } from './workspace.api';

export function TeamPage() {
  const { data: members = [], isLoading } = useQuery({
    queryKey: ['workspace', 'team'],
    queryFn: getWorkspaceTeamApi,
  });

  return (
    <AppShell title="Team">
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Team Directory
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Everyone collaborating across your owned and shared boards.
          </p>
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-36 w-full rounded-2xl" />
            ))}
          </div>
        ) : members.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No team members yet"
            description="Share a board with teammates to collaborate and see their stats here."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((member) => (
              <Card key={member.userId} className="p-4 space-y-4">
                <div className="flex items-center gap-3">
                  <Avatar name={member.name} src={member.avatarUrl} size="lg" className="h-11 w-11" />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {member.name}
                    </h3>
                    <p className="truncate text-xs text-[var(--text-muted)]">{member.email}</p>
                    <Badge variant="brand" className="mt-1 text-[10px]">
                      {TEAM_ROLE_LABEL[member.teamRole ?? TeamRole.FULLSTACK_ENGINEER]}
                    </Badge>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--bg-canvas)]/70 p-2.5 text-center">
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                      {member.activeTasks}
                    </p>
                    <p className="text-[10px] text-[var(--text-muted)]">Active</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {member.completedTasks}
                    </p>
                    <p className="text-[10px] text-[var(--text-muted)]">Done</p>
                  </div>
                  <div>
                    <p
                      className={`text-sm font-bold tabular-nums ${
                        member.overdueTasks > 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {member.overdueTasks}
                    </p>
                    <p className="text-[10px] text-[var(--text-muted)]">Overdue</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                  <div className="flex flex-wrap gap-1 min-w-0">
                    {member.boards.slice(0, 3).map((b) => (
                      <Link
                        key={b.id}
                        to={`/boards/${b.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] hover:border-[var(--brand)]"
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: b.color }}
                        />
                        {b.name}
                      </Link>
                    ))}
                    {member.boards.length > 3 && (
                      <span className="px-1 text-[10px]">+{member.boards.length - 3}</span>
                    )}
                  </div>

                  {member.totalTimeSeconds > 0 && (
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono font-semibold text-[var(--brand-text)] tabular-nums">
                      <Clock className="h-3 w-3" />
                      {formatDuration(member.totalTimeSeconds)}
                    </span>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
