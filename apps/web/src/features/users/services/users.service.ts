import type {
  CreateUserInput,
  RoleName,
  UpdateUserInput,
  UserSummary,
} from '@idesk/shared';
import { apiFetch } from '@/lib/api-client';

export async function listUsers(role?: RoleName): Promise<UserSummary[]> {
  const qs = role ? `?role=${encodeURIComponent(role)}` : '';
  return apiFetch<UserSummary[]>(`/users${qs}`);
}

export async function listRequesterOptions(): Promise<UserSummary[]> {
  return apiFetch<UserSummary[]>('/users/requesters');
}

export async function createUser(input: CreateUserInput): Promise<UserSummary> {
  return apiFetch<UserSummary>('/users', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateUser(
  id: string,
  input: UpdateUserInput,
): Promise<UserSummary> {
  return apiFetch<UserSummary>(`/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}
