import type { AuthUser, LoginInput } from '@idesk/shared';
import { apiFetch, setCsrfToken } from '@/lib/api-client';

export async function loginRequest(input: LoginInput): Promise<AuthUser> {
  const res = await apiFetch<{ user: AuthUser }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  setCsrfToken(res.user.csrfToken);
  return res.user;
}

export async function logoutRequest(): Promise<void> {
  await apiFetch<{ message: string }>('/auth/logout', { method: 'POST' });
  setCsrfToken(null);
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  try {
    const res = await apiFetch<{ user: AuthUser }>('/auth/me');
    setCsrfToken(res.user.csrfToken);
    return res.user;
  } catch {
    setCsrfToken(null);
    return null;
  }
}
