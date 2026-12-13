'use client';

export const CLIENT_API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000';

const TOKEN_KEY = 'scry_session_token';

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Storage unavailable
  }
}

export interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  meta?: Record<string, unknown>;
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

export async function clientApiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  try {
    const res = await fetch(`${CLIENT_API_BASE}${path}`, {
      ...options,
      headers,
    });
    const json = (await res.json()) as ApiResponse<T>;
    if (!res.ok) {
      return {
        ok: false,
        error: json.error || { code: `HTTP_${res.status}`, message: `Request failed (${res.status})` },
      };
    }
    return json;
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'Unable to reach Scry API',
      },
    };
  }
}
