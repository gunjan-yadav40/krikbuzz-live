import { BallRow, ScoreSummary } from '../types/domain';

type BallLike = Pick<
  BallRow,
  'innings' | 'over' | 'ball_in_over' | 'runs' | 'wicket' | 'extra'
>;

export function isLegalBall(b: Pick<BallLike, 'extra'>): boolean {
  return b.extra !== 'wide' && b.extra !== 'noball';
}

export function legalBallCount(balls: Pick<BallLike, 'extra'>[]): number {
  let n = 0;
  for (const b of balls) if (isLegalBall(b)) n++;
  return n;
}

export function oversString(balls: BallLike[]): string {
  const legal = legalBallCount(balls);
  return `${Math.floor(legal / 6)}.${legal % 6}`;
}

export function totalRuns(balls: Pick<BallLike, 'runs'>[]): number {
  let r = 0;
  for (const b of balls) r += b.runs;
  return r;
}

export function totalWickets(balls: BallLike[]): number {
  let w = 0;
  for (const b of balls) if (b.wicket) w++;
  return w;
}

export function runRate(balls: BallLike[]): number {
  const legal = legalBallCount(balls);
  if (legal === 0) return 0;
  return Number((totalRuns(balls) / (legal / 6)).toFixed(2));
}

export function currentOver(balls: BallLike[]): number {
  return Math.floor(legalBallCount(balls) / 6);
}

export function summarize(balls: BallLike[]): ScoreSummary {
  return {
    runs: totalRuns(balls),
    wickets: totalWickets(balls),
    overs: oversString(balls),
    runRate: runRate(balls),
  };
}
