export interface RateLimiter {
  allow(key: string): boolean;
  reset(): void;
}

export function createRateLimiter(
  max: number,
  windowMs: number
): RateLimiter {
  const buckets = new Map<string, number[]>();

  function prune(key: string, now: number): number[] {
    const arr = buckets.get(key) ?? [];
    const fresh = arr.filter((t) => now - t < windowMs);
    buckets.set(key, fresh);
    return fresh;
  }

  return {
    allow(key: string): boolean {
      const now = Date.now();
      const fresh = prune(key, now);
      if (fresh.length >= max) return false;
      fresh.push(now);
      buckets.set(key, fresh);
      return true;
    },
    reset(): void {
      buckets.clear();
    },
  };
}

export const chatRateLimiter = createRateLimiter(5, 10_000);