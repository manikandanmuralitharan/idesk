import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  addComment,
  type AddCommentPayload,
  listComments,
} from '../services/comments.service';

export function useComments(requestId: string) {
  return useQuery({
    queryKey: ['request', requestId, 'comments'],
    queryFn: () => listComments(requestId),
    enabled: Boolean(requestId),
  });
}

export function useAddCommentMutation(requestId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AddCommentPayload) => addComment(requestId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['request', requestId, 'comments'],
      });
      queryClient.invalidateQueries({
        queryKey: ['request', requestId, 'audit-logs'],
      });
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : 'Failed to send message',
      );
    },
  });
}
