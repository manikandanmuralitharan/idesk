import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AssignRequestInput,
  CreateRequestInput,
  UpdateRequestStatusInput,
} from '@idesk/shared';
import { toast } from 'sonner';
import {
  assignRequest,
  createRequest,
  getRequestAuditLogs,
  getRequestById,
  listRequests,
  type RequestListFilters,
  updateRequestStatus,
} from '../services/requests.service';

export function useRequestsList(filters: RequestListFilters) {
  return useQuery({
    queryKey: ['requests', filters],
    queryFn: () => listRequests(filters),
    placeholderData: (prev) => prev,
  });
}

export function useRequestDetail(id: string) {
  return useQuery({
    queryKey: ['request', id],
    queryFn: () => getRequestById(id),
    enabled: Boolean(id),
  });
}

export function useRequestAuditLogs(id: string) {
  return useQuery({
    queryKey: ['request', id, 'audit-logs'],
    queryFn: () => getRequestAuditLogs(id),
    enabled: Boolean(id),
  });
}

export function useCreateRequestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateRequestInput) => createRequest(input),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(`Request ${created.reference} created`);
    },
  });
}

export function useUpdateStatusMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateRequestStatusInput) =>
      updateRequestStatus(id, input),
    onSuccess: (updated) => {
      queryClient.setQueryData(['request', id], updated);
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      queryClient.invalidateQueries({ queryKey: ['request', id, 'audit-logs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(`Status updated to ${updated.status}`);
    },
  });
}

export function useAssignRequestMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AssignRequestInput) => assignRequest(id, input),
    onSuccess: (updated) => {
      queryClient.setQueryData(['request', id], updated);
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      queryClient.invalidateQueries({ queryKey: ['request', id, 'audit-logs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(
        updated.assignedTo
          ? `Assigned to ${updated.assignedTo.name}`
          : 'Request unassigned',
      );
    },
  });
}
