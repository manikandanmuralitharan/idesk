import type { DashboardSummary } from '@idesk/shared';
import { apiFetch } from '@/lib/api-client';

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  return apiFetch<DashboardSummary>('/dashboard/summary');
}
