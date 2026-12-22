import type { AuditLogItem, PaginatedResponse } from '@idesk/shared';
import { apiFetch } from '@/lib/api-client';

export async function listAuditLogs(params: {
  page?: number;
  pageSize?: number;
  action?: string;
}): Promise<PaginatedResponse<AuditLogItem>> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.pageSize) qs.set('pageSize', String(params.pageSize));
  if (params.action) qs.set('action', params.action);
  const query = qs.toString();
  return apiFetch<PaginatedResponse<AuditLogItem>>(
    `/admin/audit-logs${query ? `?${query}` : ''}`,
  );
}
