import type { NextRequest } from 'next/server';

export interface RateLimitOptions {
  /** Maximum number of attempts allowed inside the window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface WindowEntry {
  count: number;
  resetAt: number;
}

// Process-local counters: enough for a single Node instance. Behind multiple
// replicas each process enforces its own window, which still caps brute force.
const windows = new Map<string, WindowEntry>();
const MAX_TRACKED_KEYS = 10_000;

function sweepExpired(now: number): void {
  if (windows.size < MAX_TRACKED_KEYS) return;
  for (const [key, entry] of windows) {
    if (entry.resetAt <= now) {
      windows.delete(key);
    }
  }
}

/** Counts one attempt for `key` and reports whether it is still allowed. */
export function consumeRateLimit(
  key: string,
  options: RateLimitOptions
): RateLimitResult {
  const now = Date.now();
  sweepExpired(now);

  let entry = windows.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + options.windowMs };
    windows.set(key, entry);
  }
  entry.count += 1;

  return {
    allowed: entry.count <= options.limit,
    remaining: Math.max(0, options.limit - entry.count),
    retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
  };
}

/** Clears the counter for `key` (used after a successful sign-in). */
export function resetRateLimit(key: string): void {
  windows.delete(key);
}

/** Best-effort client IP from proxy headers. */
export function getRequestIp(request: NextRequest): string {
  const forwarded = request.headers
    .get('x-forwarded-for')
    ?.split(',')[0]
    ?.trim();
  return (
    forwarded || request.headers.get('x-real-ip')?.trim() || 'unknown-client'
  );
}
