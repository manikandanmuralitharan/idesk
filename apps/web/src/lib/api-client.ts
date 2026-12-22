import type { ApiErrorResponse } from '@idesk/shared';

const BASE_URL = import.meta.env.VITE_API_URL ?? '/api/v1';

let csrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  csrfToken = token;
}

export class ApiError extends Error {
  readonly statusCode: number;
  readonly error: string;
  readonly details: string | string[];

  constructor(payload: ApiErrorResponse) {
    const msg = Array.isArray(payload.message)
      ? payload.message.join(', ')
      : payload.message;
    super(msg);
    this.statusCode = payload.statusCode;
    this.error = payload.error;
    this.details = payload.message;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (
    !headers.has('Content-Type') &&
    options.body &&
    !(options.body instanceof FormData)
  ) {
    headers.set('Content-Type', 'application/json');
  }

  const method = (options.method ?? 'GET').toUpperCase();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && csrfToken) {
    headers.set('X-CSRF-Token', csrfToken);
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let payload: ApiErrorResponse;
    try {
      payload = (await res.json()) as ApiErrorResponse;
    } catch {
      payload = {
        statusCode: res.status,
        error: 'HTTP_ERROR',
        message: res.statusText || 'Request failed',
        timestamp: new Date().toISOString(),
        path,
      };
    }
    throw new ApiError(payload);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}
