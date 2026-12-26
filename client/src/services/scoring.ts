import type { Ball } from '../types/api';

type BallLike = Pick<
  Ball,
  'innings' | 'over' | 'ball_in_over' | 'runs' | 'wicket' | 'extra'
>;

export function isLegalBall(b: BallLike): boolean {
  return b.extra !== 'wide' && b.extra !== 'noball';
}

export function legalBallCount(balls: BallLike[]): number {
  let n = 0;
  for (const b of balls) if (isLegalBall(b)) n++;
  return n;
}

export function oversString(balls: BallLike[]): string {
  const legal = legalBallCount(balls);
  return `${Math.floor(legal / 6)}.${legal % 6}`;
}

export function totalRuns(balls: BallLike[]): number {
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

export function inningsBalls(balls: Ball[], innings: number): Ball[] {
  return balls.filter((b) => b.innings === innings);
}

export function latestInnings(balls: Ball[]): number {
  return balls.length > 0 ? balls[balls.length - 1].innings : 1;
}