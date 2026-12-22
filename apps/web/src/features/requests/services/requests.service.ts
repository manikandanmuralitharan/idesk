import type {
  AssignRequestInput,
  AuditLogItem,
  CreateRequestInput,
  PaginatedResponse,
  RequestPriority,
  RequestStatus,
  ServiceRequestItem,
  UpdateRequestStatusInput,
} from '@idesk/shared';
import { apiFetch } from '@/lib/api-client';

export interface RequestListFilters {
  search?: string;
  status?: RequestStatus | '';
  priority?: RequestPriority | '';
  sortOrder?: 'asc' | 'desc';
  assignedToMe?: boolean;
  unassignedOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export async function listRequests(
  filters: RequestListFilters,
): Promise<PaginatedResponse<ServiceRequestItem>> {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.status) params.set('status', filters.status);
  if (filters.priority) params.set('priority', filters.priority);
  if (filters.sortOrder) params.set('sortOrder', filters.sortOrder);
  if (filters.assignedToMe) params.set('assignedToMe', 'true');
  if (filters.unassignedOnly) params.set('unassignedOnly', 'true');
  if (filters.page) params.set('page', String(filters.page));
  if (filters.pageSize) params.set('pageSize', String(filters.pageSize));

  const qs = params.toString();
  return apiFetch<PaginatedResponse<ServiceRequestItem>>(
    `/requests${qs ? `?${qs}` : ''}`,
  );
}

export async function getRequestById(id: string): Promise<ServiceRequestItem> {
  return apiFetch<ServiceRequestItem>(`/requests/${id}`);
}

export async function getRequestAuditLogs(
  id: string,
): Promise<PaginatedResponse<AuditLogItem>> {
  return apiFetch<PaginatedResponse<AuditLogItem>>(
    `/requests/${id}/audit-logs`,
  );
}

export async function createRequest(
  input: CreateRequestInput,
): Promise<ServiceRequestItem> {
  return apiFetch<ServiceRequestItem>('/requests', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateRequestStatus(
  id: string,
  input: UpdateRequestStatusInput,
): Promise<ServiceRequestItem> {
  return apiFetch<ServiceRequestItem>(`/requests/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function assignRequest(
  id: string,
  input: AssignRequestInput,
): Promise<ServiceRequestItem> {
  return apiFetch<ServiceRequestItem>(`/requests/${id}/assign`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}
