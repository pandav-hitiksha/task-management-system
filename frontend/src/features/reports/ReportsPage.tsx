import { ArrowLeft, ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { InlineDropdown } from '../../components/ui';
import { canExportReports } from '../../utils/permissions';
import { useBoards } from '../boards/useBoards';
import { ReportsView } from './ReportsView';
import { getPresetDateRange, useAnalyticsReport } from './useReports';

export function ReportsPage() {
  const { boardId } = useParams<{ boardId?: string }>();
  const navigate = useNavigate();
  const { data: boards = [] } = useBoards();

  const initialRange = getPresetDateRange(30);
  const [dateState, setDateState] = useState<{
    from: string;
    to: string;
    preset: number | 'custom';
  }>({ ...initialRange, preset: 30 });

  const { data: report, isLoading, isError } = useAnalyticsReport({
    boardId,
    from: dateState.from,
    to: dateState.to,
  });

  const activeBoard = boardId ? boards.find((b) => b.id === boardId) : undefined;
  const allowExport = activeBoard ? canExportReports(activeBoard) : true;

  const boardOptions = [
    { value: '', label: 'All Boards (Overall)' },
    ...boards.map((b) => ({
      value: b.id,
      label: b.name,
      icon: (
        <span
          className="h-2.5 w-2.5 rounded-full inline-block"
          style={{ backgroundColor: b.color }}
        />
      ),
    })),
  ];

  const navbarBreadcrumb = boardId ? (
    <div className="flex items-center gap-1.5 min-w-0 text-sm">
      <Link
        to={`/boards/${boardId}`}
        className="inline-flex items-center gap-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0"
      >
        <ArrowLeft className="h-4 w-4" />
        <span className="hidden sm:inline">{activeBoard?.name ?? 'Board'}</span>
      </Link>
      <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)]/70 shrink-0" />
      <span className="font-semibold text-[var(--text-primary)] truncate">Reports &amp; Analytics</span>
    </div>
  ) : (
    <span className="text-sm font-semibold text-[var(--text-primary)]">
      Reports &amp; Analytics
    </span>
  );

  return (
    <AppShell headerLeft={navbarBreadcrumb}>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {activeBoard ? `${activeBoard.name} Analytics` : 'Workspace Analytics'}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              {activeBoard
                ? 'Track task trends, priority balance, and employee workload for this board.'
                : 'Overall performance, completion trends, and employee workload across all boards.'}
            </p>
          </div>

          {boards.length > 0 && (
            <InlineDropdown<string>
              ariaLabel="Switch analytics scope"
              value={boardId ?? ''}
              options={boardOptions}
              align="right"
              menuWidthClass="min-w-[220px]"
              onSelect={(selected) =>
                navigate(selected ? `/boards/${selected}/reports` : '/reports')
              }
              trigger={
                <span className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--brand)] transition-colors">
                  {activeBoard && (
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: activeBoard.color }}
                    />
                  )}
                  <span>{activeBoard ? activeBoard.name : 'All Boards (Overall)'}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </span>
              }
            />
          )}
        </div>

        <ReportsView
          report={report}
          isLoading={isLoading}
          isError={isError}
          from={dateState.from}
          to={dateState.to}
          activePreset={dateState.preset}
          onDateChange={setDateState}
          showBoardBreakdown={!boardId}
          canExport={allowExport}
        />
      </div>
    </AppShell>
  );
}
