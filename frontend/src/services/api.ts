const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api')
  .trim()
  .replace(/\/+$/, '');
const API_BASE = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let inMemoryAccessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
let onAuthExpired: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
}

export function setAuthExpiredHandler(cb: (() => void) | null) {
  onAuthExpired = cb;
}

async function attemptRefresh(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
        });
        if (!res.ok) {
          inMemoryAccessToken = null;
          return null;
        }
        const json = await res.json();
        const token = json?.data?.accessToken ?? null;
        inMemoryAccessToken = token;
        return token;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipRefresh?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, skipRefresh = false, headers: customHeaders, ...rest } = options;

  const headers: Record<string, string> = {
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(inMemoryAccessToken ? { Authorization: `Bearer ${inMemoryAccessToken}` } : {}),
    ...(customHeaders as Record<string, string> | undefined),
  };

  const normalizedPath = path.startsWith('/api/')
    ? path.slice(4)
    : path.startsWith('/')
    ? path
    : `/${path}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${normalizedPath}`, {
      ...rest,
      credentials: 'include',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    console.error(`[FRONTEND] API request failed: ${rest.method || 'GET'} ${API_BASE}${normalizedPath}`, err);
    throw new ApiError(
      'Unable to reach the backend server. Please verify the API is running on port 5000.',
      0
    );
  }

  if (
    res.status === 401 &&
    !skipRefresh &&
    !normalizedPath.startsWith('/auth/login') &&
    !normalizedPath.startsWith('/auth/register') &&
    !normalizedPath.startsWith('/auth/refresh')
  ) {
    const newToken = await attemptRefresh();
    if (newToken) {
      return request<T>(normalizedPath, { ...options, skipRefresh: true });
    }
    onAuthExpired?.();
  }

  let json: { success?: boolean; message?: string; data?: T } | null = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  if (!res.ok || json?.success === false) {
    throw new ApiError(
      json?.message || `Request failed with status ${res.status}`,
      res.status
    );
  }

  return (json?.data ?? (null as unknown)) as T;
}

export const api = {
  get: <T>(path: string, skipRefresh = false) =>
    request<T>(path, { method: 'GET', skipRefresh }),
  post: <T>(path: string, body?: unknown, skipRefresh = false) =>
    request<T>(path, { method: 'POST', body, skipRefresh }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};
