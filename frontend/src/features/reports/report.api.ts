import { api } from '../../lib/api';
import type { ApiSuccess } from '../../types/api.types';
import type { AnalyticsReportDto, ReportQueryParams } from './report.types';

export async function getAnalyticsReportApi(
  params: ReportQueryParams,
): Promise<AnalyticsReportDto> {
  const query: Record<string, string> = {
    from: params.from,
    to: params.to,
  };
  if (params.boardId) query.boardId = params.boardId;

  const res = await api.get<ApiSuccess<{ report: AnalyticsReportDto }>>(
    '/reports/analytics',
    { params: query },
  );
  return res.data.data.report;
}
