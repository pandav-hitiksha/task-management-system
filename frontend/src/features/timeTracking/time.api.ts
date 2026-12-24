import { api } from '../../lib/api';
import type { ApiSuccess } from '../../types/api.types';
import type {
  ActiveTimerDto,
  TaskTimeSummaryDto,
  TimeEntryDto,
  TimeReportDto,
} from './time.types';

export async function listActiveTimersApi(): Promise<ActiveTimerDto[]> {
  const res = await api.get<ApiSuccess<{ timers: ActiveTimerDto[] }>>('/time-entries/active');
  return res.data.data.timers;
}

export async function listTaskTimeEntriesApi(taskId: string): Promise<TaskTimeSummaryDto> {
  const res = await api.get<ApiSuccess<TaskTimeSummaryDto>>(
    `/tasks/${taskId}/time-entries`,
  );
  return res.data.data;
}

export async function startTaskTimerApi(
  taskId: string,
  note?: string,
): Promise<TimeEntryDto> {
  const res = await api.post<ApiSuccess<{ entry: TimeEntryDto }>>(
    `/tasks/${taskId}/timer/start`,
    { note: note?.trim() || '' },
  );
  return res.data.data.entry;
}

export async function stopTaskTimerApi(taskId: string): Promise<TimeEntryDto> {
  const res = await api.post<ApiSuccess<{ entry: TimeEntryDto }>>(
    `/tasks/${taskId}/timer/stop`,
  );
  return res.data.data.entry;
}

export async function deleteTimeEntryApi(entryId: string): Promise<{ id: string }> {
  const res = await api.delete<ApiSuccess<{ id: string }>>(`/time-entries/${entryId}`);
  return res.data.data;
}

export async function getTimeReportApi(params: {
  boardId?: string;
  from?: string;
  to?: string;
}): Promise<TimeReportDto> {
  const res = await api.get<ApiSuccess<{ report: TimeReportDto }>>('/reports/time', {
    params,
  });
  return res.data.data.report;
}
