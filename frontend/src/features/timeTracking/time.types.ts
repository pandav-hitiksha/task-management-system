export interface TimeEntryUser {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface TimeEntryDto {
  id: string;
  taskId: string;
  boardId: string;
  userId: string;
  user: TimeEntryUser | null;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number;
  note: string;
  isRunning: boolean;
}

export interface TaskTimeSummaryDto {
  entries: TimeEntryDto[];
  totalSeconds: number;
  activeEntry: TimeEntryDto | null;
}

export interface ActiveTimerDto {
  id: string;
  taskId: string;
  taskTitle: string;
  boardId: string;
  boardName: string;
  boardColor: string;
  startedAt: string;
  note: string;
}

export interface TimeReportDto {
  range: { from: string; to: string; days: number };
  summary: {
    totalSeconds: number;
    totalEntries: number;
    activeTimers: number;
    avgSecondsPerTask: number;
  };
  byDay: { date: string; seconds: number; hours: number }[];
  byUser: {
    userId: string;
    name: string;
    avatarUrl: string | null;
    seconds: number;
    entries: number;
  }[];
  byTask: {
    taskId: string;
    title: string;
    boardId: string;
    boardName: string;
    seconds: number;
    entries: number;
  }[];
}
