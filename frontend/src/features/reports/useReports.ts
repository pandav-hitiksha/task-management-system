import { useQuery } from '@tanstack/react-query';
import { getAnalyticsReportApi } from './report.api';
import type { ReportQueryParams } from './report.types';

export function useAnalyticsReport(params: ReportQueryParams, enabled = true) {
  return useQuery({
    queryKey: ['reports', 'analytics', params] as const,
    queryFn: () => getAnalyticsReportApi(params),
    enabled: Boolean(enabled && params.from && params.to),
  });
}

export function getPresetDateRange(days: number): { from: string; to: string } {
  const now = new Date();
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const start = new Date(end.getTime() - (days - 1) * 24 * 60 * 60 * 1000);
  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
  };
}
