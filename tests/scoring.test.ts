import { describe, it, expect } from 'vitest';
import {
  isLegalBall,
  oversString,
  runRate,
  currentOver,
  summarize,
} from '../server/src/services/scoring';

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

describe('scoring', () => {
  it('wides are not legal balls', () => {
    expect(isLegalBall(mk({ extra: 'wide' }))).toBe(false);
    expect(isLegalBall(mk())).toBe(true);
  });

  it('overs count only legal balls', () => {
    const balls = [
      mk(),
      mk(),
      mk({ extra: 'wide' }),
      mk(),
      mk(),
      mk(),
      mk(),
    ];
    expect(oversString(balls)).toBe('1.0');
  });

  it('run rate is 0 when no legal balls', () => {
    expect(runRate([])).toBe(0);
    expect(runRate([mk({ extra: 'wide' })])).toBe(0);
  });

  it('run rate is correct for 6 legal balls / 12 runs', () => {
    const balls = Array.from({ length: 6 }, () => mk({ runs: 2 }));
    expect(runRate(balls)).toBe(12);
  });

  it('current over advances only on legal balls', () => {
    const balls = Array.from({ length: 6 }, () => mk());
    expect(currentOver(balls)).toBe(1);
  });

  it('summarize produces exact scorecard', () => {
    const balls = [
      ...Array.from({ length: 6 }, () => mk({ runs: 1 })),
      mk({ runs: 4, wicket: true }),
    ];
    expect(summarize(balls)).toEqual({
      runs: 10,
      wickets: 1,
      overs: '1.1',
      runRate: 8.57,
    });
  });
});
