import { describe, it, expect } from 'vitest';
import { isLegalBall, oversString, runRate, currentOver, totalRuns, totalWickets } from './scoring';

type B = {
  innings: number;
  over: number;
  ball_in_over: number;
  runs: number;
  wicket: boolean;
  extra: string | null;
};
const mk = (o: Partial<B> = {}): B => ({
  innings: 1,
  over: 0,
  ball_in_over: 1,
  runs: 0,
  wicket: false,
  extra: null,
  ...o,
});

describe('client scoring (mirrors server)', () => {
  it('wide not legal', () => {
    expect(isLegalBall(mk({ extra: 'wide' }))).toBe(false);
    expect(isLegalBall(mk())).toBe(true);
  });
  it('overs legal only', () => {
    const balls = [mk(), mk(), mk({ extra: 'wide' }), mk(), mk(), mk(), mk()];
    expect(oversString(balls)).toBe('1.0');
  });
  it('run rate 0 on empty', () => {
    expect(runRate([])).toBe(0);
  });
  it('run rate 12 for 6 legal / 12 runs', () => {
    const balls = Array.from({ length: 6 }, () => mk({ runs: 2 }));
    expect(runRate(balls)).toBe(12);
  });
  it('currentOver advances on legal balls', () => {
    expect(currentOver(Array.from({ length: 6 }, () => mk()))).toBe(1);
  });
  it('totals add up', () => {
    const balls = [mk({ runs: 4 }), mk({ runs: 1 }), mk({ wicket: true })];
    expect(totalRuns(balls)).toBe(5);
    expect(totalWickets(balls)).toBe(1);
  });
});