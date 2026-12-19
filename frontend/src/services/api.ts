const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api')
  .trim()
  .replace(/\/+$/, '');
export const API_BASE = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;
export const HEALTH_URL = `${API_BASE}/health`;

const DEFAULT_TIMEOUT_MS = 25000;
const MAX_TRANSIENT_RETRIES = 2;
const RETRY_DELAYS_MS = [1200, 2800];
const TRANSIENT_STATUSES = new Set([502, 503, 504]);

export class ApiError extends Error {
  status: number;
  isTransient: boolean;

  constructor(message: string, status: number, isTransient = false) {
    super(message);
    this.status = status;
    this.isTransient = isTransient;
  }
}

export function isTransientError(err: unknown): boolean {
  if (err instanceof ApiError) {
    return err.isTransient || err.status === 0 || TRANSIENT_STATUSES.has(err.status);
  }
  return false;
}

export type RefreshResult =
  | { status: 'ok'; accessToken: string; user: unknown }
  | { status: 'unauthenticated' }
  | { status: 'transient'; message: string };

let inMemoryAccessToken: string | null = null;
let refreshPromise: Promise<RefreshResult> | null = null;
let onAuthExpired: (() => void) | null = null;
let onServerWakingChange: ((waking: boolean) => void) | null = null;
let activeWakingCount = 0;

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
}

export function setAuthExpiredHandler(cb: (() => void) | null) {
  onAuthExpired = cb;
}

export function setServerWakingHandler(cb: ((waking: boolean) => void) | null) {
  onServerWakingChange = cb;
}

function enterWaking() {
  activeWakingCount += 1;
  if (activeWakingCount === 1) {
    onServerWakingChange?.(true);
  }
}

function exitWaking() {
  if (activeWakingCount > 0) {
    activeWakingCount -= 1;
    if (activeWakingCount === 0) {
      onServerWakingChange?.(false);
    }
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Single-flight refresh helper that uses the HTTP-only refresh cookie.
 * Clearly separates invalid/expired sessions (401/403) from Render cold starts / transient errors (0, 502, 503, 504).
 */
export async function refreshSession(): Promise<RefreshResult> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      let wakingMarked = false;
      try {
        for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt++) {
          let res: Response;
          try {
            res = await fetchWithTimeout(
              `${API_BASE}/auth/refresh`,
              {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
              },
              DEFAULT_TIMEOUT_MS
            );
          } catch {
            if (attempt < MAX_TRANSIENT_RETRIES) {
              if (!wakingMarked) {
                wakingMarked = true;
                enterWaking();
              }
              await sleep(RETRY_DELAYS_MS[attempt] ?? 2800);
              continue;
            }
            return {
              status: 'transient',
              message: 'Server is waking up. Please wait...',
            };
          }

          if (TRANSIENT_STATUSES.has(res.status)) {
            if (attempt < MAX_TRANSIENT_RETRIES) {
              if (!wakingMarked) {
                wakingMarked = true;
                enterWaking();
              }
              await sleep(RETRY_DELAYS_MS[attempt] ?? 2800);
              continue;
            }
            return {
              status: 'transient',
              message: 'Server is waking up. Please wait...',
            };
          }

          if (res.status === 401 || res.status === 403) {
            inMemoryAccessToken = null;
            return { status: 'unauthenticated' };
          }

          if (!res.ok) {
            return {
              status: 'transient',
              message: `Server returned status ${res.status}. Please try again shortly.`,
            };
          }

          const json = await res.json().catch(() => null);
          const token = json?.data?.accessToken ?? null;
          if (!token) {
            inMemoryAccessToken = null;
            return { status: 'unauthenticated' };
          }

          inMemoryAccessToken = token;
          return {
            status: 'ok',
            accessToken: token,
            user: json?.data?.user ?? null,
          };
        }

        return {
          status: 'transient',
          message: 'Server is waking up. Please wait...',
        };
      } finally {
        if (wakingMarked) exitWaking();
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipRefresh?: boolean;
  timeoutMs?: number;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    body,
    skipRefresh = false,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    headers: customHeaders,
    ...rest
  } = options;

  const method = (rest.method || 'GET').toUpperCase();
  const isIdempotent = method === 'GET' || method === 'HEAD';

  const normalizedPath = path.startsWith('/api/')
    ? path.slice(4)
    : path.startsWith('/')
    ? path
    : `/${path}`;

  const headers: Record<string, string> = {
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(inMemoryAccessToken ? { Authorization: `Bearer ${inMemoryAccessToken}` } : {}),
    ...(customHeaders as Record<string, string> | undefined),
  };

  let res: Response | null = null;
  let wakingMarked = false;

  try {
    const maxAttempts = isIdempotent ? MAX_TRANSIENT_RETRIES + 1 : 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        res = await fetchWithTimeout(
          `${API_BASE}${normalizedPath}`,
          {
            ...rest,
            method,
            credentials: 'include',
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined,
          },
          timeoutMs
        );
      } catch (err) {
        if (attempt < maxAttempts - 1) {
          if (!wakingMarked) {
            wakingMarked = true;
            enterWaking();
          }
          await sleep(RETRY_DELAYS_MS[attempt] ?? 2800);
          continue;
        }
        if (import.meta.env.DEV) {
          console.error(`[FRONTEND] API request failed: ${method} ${normalizedPath}`, err);
        }
        throw new ApiError(
          'Server is waking up or temporarily unreachable. Please wait and try again.',
          0,
          true
        );
      }

      if (TRANSIENT_STATUSES.has(res.status) && attempt < maxAttempts - 1) {
        if (!wakingMarked) {
          wakingMarked = true;
          enterWaking();
        }
        await sleep(RETRY_DELAYS_MS[attempt] ?? 2800);
        continue;
      }

      break;
    }
  } finally {
    if (wakingMarked) exitWaking();
  }

  if (!res) {
    throw new ApiError(
      'Server is waking up or temporarily unreachable. Please wait and try again.',
      0,
      true
    );
  }

  // Handle access token expiry with a single refresh attempt (never log out on transient errors!)
  if (
    res.status === 401 &&
    !skipRefresh &&
    !normalizedPath.startsWith('/auth/login') &&
    !normalizedPath.startsWith('/auth/register') &&
    !normalizedPath.startsWith('/auth/refresh')
  ) {
    const refreshResult = await refreshSession();
    if (refreshResult.status === 'ok') {
      return request<T>(normalizedPath, { ...options, skipRefresh: true });
    }
    if (refreshResult.status === 'unauthenticated') {
      onAuthExpired?.();
    } else {
      throw new ApiError(refreshResult.message, 503, true);
    }
  }

  let json: { success?: boolean; message?: string; data?: T } | null = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  if (TRANSIENT_STATUSES.has(res.status)) {
    throw new ApiError(
      'Server is waking up. Please wait a moment and try again.',
      res.status,
      true
    );
  }

  if (!res.ok || json?.success === false) {
    throw new ApiError(
      json?.message || `Request failed with status ${res.status}`,
      res.status,
      false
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
