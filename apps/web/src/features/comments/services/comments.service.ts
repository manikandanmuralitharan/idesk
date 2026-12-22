import type { RequestCommentItem } from '@idesk/shared';
import { apiFetch } from '@/lib/api-client';

export interface AddCommentPayload {
  content: string;
  files?: File[];
}

export async function listComments(
  requestId: string,
): Promise<RequestCommentItem[]> {
  return apiFetch<RequestCommentItem[]>(`/requests/${requestId}/comments`);
}

export async function addComment(
  requestId: string,
  payload: AddCommentPayload,
): Promise<RequestCommentItem> {
  if (payload.files && payload.files.length > 0) {
    const formData = new FormData();
    formData.append('content', payload.content);
    for (const file of payload.files) {
      formData.append('files', file);
    }
    return apiFetch<RequestCommentItem>(`/requests/${requestId}/comments`, {
      method: 'POST',
      body: formData,
    });
  }

  return apiFetch<RequestCommentItem>(`/requests/${requestId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ content: payload.content }),
  });
}
