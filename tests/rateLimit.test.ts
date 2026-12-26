import { describe, it, expect } from 'vitest';
import { createRateLimiter } from '../server/src/services/rateLimit';

describe('rate limiter', () => {
  it('allows 5, rejects 6th in window', () => {
    const rl = createRateLimiter(5, 10_000);
    for (let i = 0; i < 5; i++) expect(rl.allow('u1')).toBe(true);
    expect(rl.allow('u1')).toBe(false);
  });

  it('different keys are independent', () => {
    const rl = createRateLimiter(1, 10_000);
    expect(rl.allow('a')).toBe(true);
    expect(rl.allow('a')).toBe(false);
    expect(rl.allow('b')).toBe(true);
  });
});