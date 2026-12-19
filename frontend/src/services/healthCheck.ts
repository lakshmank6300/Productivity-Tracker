import { HEALTH_URL } from './api';

const PING_INTERVAL_MS = 11 * 60 * 1000; // 11 minutes (within 10-12 min window)
const PING_TIMEOUT_MS = 15000;

let refCount = 0;
let intervalId: number | null = null;
let activeController: AbortController | null = null;
let lastPingAt = 0;

async function pingHealth(): Promise<void> {
  if (typeof document !== 'undefined' && document.hidden) {
    return;
  }

  // Avoid duplicate back-to-back pings within 30s (e.g. rapid tab visibility flips / StrictMode)
  if (Date.now() - lastPingAt < 30_000) {
    return;
  }
  lastPingAt = Date.now();

  if (activeController) {
    activeController.abort();
  }
  const controller = new AbortController();
  activeController = controller;
  const timeoutId = window.setTimeout(() => controller.abort(), PING_TIMEOUT_MS);

  try {
    const res = await fetch(HEALTH_URL, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (import.meta.env.DEV) {
      console.log(`[HEALTH] Backend status: ${res.status}`);
    }
  } catch (err) {
    if (import.meta.env.DEV && (err as Error)?.name !== 'AbortError') {
      console.warn('[HEALTH] Backend wake-up ping failed (non-blocking)');
    }
  } finally {
    window.clearTimeout(timeoutId);
    if (activeController === controller) {
      activeController = null;
    }
  }
}

function handleVisibilityChange(): void {
  if (!document.hidden && Date.now() - lastPingAt >= PING_INTERVAL_MS) {
    void pingHealth();
  }
}

/**
 * Starts a single shared keep-alive health-check loop while the tab is open and visible.
 * Note: Browser pings only run while a user has the website open; use external monitoring for 24/7 uptime.
 */
export function startHealthCheck(): () => void {
  refCount += 1;

  if (refCount === 1) {
    void pingHealth();
    intervalId = window.setInterval(() => {
      void pingHealth();
    }, PING_INTERVAL_MS);
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  return () => {
    refCount = Math.max(0, refCount - 1);
    if (refCount === 0) {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
      if (activeController) {
        activeController.abort();
        activeController = null;
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
  };
}
