import { pool } from '../db/pool';
import { BallRow } from '../types/domain';
import { currentOver, legalBallCount, totalRuns } from './scoring';

export type Bucket = '0-5' | '6-10' | '11+';
export const BUCKETS: Bucket[] = ['0-5', '6-10', '11+'];

export interface CreatePredictionInput {
  matchId: string;
  userId: string;
  innings: number;
  over: number;
  bucket: Bucket;
}

export type CreateResult =
  | { ok: true; prediction: unknown }
  | { ok: false; status: number; error: string };

export async function createPrediction(
  input: CreatePredictionInput
): Promise<CreateResult> {
  const { matchId, userId, innings, over, bucket } = input;

  const { rows: balls } = await pool.query<Pick<BallRow, 'innings' | 'over' | 'ball_in_over' | 'runs' | 'wicket' | 'extra'>>(
    `SELECT innings, over, ball_in_over, runs, wicket, extra
     FROM balls WHERE match_id=$1 AND innings=$2 ORDER BY seq ASC`,
    [matchId, innings]
  );

  // Over is locked once its first legal ball has been bowled:
  // currentOver > over means that over has already started/passed.
  if (currentOver(balls) > over) {
    return { ok: false, status: 409, error: 'over locked' };
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO predictions (match_id, user_id, innings, over, bucket)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING id, match_id, user_id, innings, over, bucket, created_at`,
      [matchId, userId, innings, over, bucket]
    );
    return { ok: true, prediction: rows[0] };
  } catch (e: unknown) {
    const err = e as { code?: string };
    if (err.code === '23505') {
      return { ok: false, status: 409, error: 'already predicted' };
    }
    throw e;
  }
}

export function bucketForRuns(runs: number): Bucket {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

export function pointsFor(actual: Bucket, predicted: Bucket): number {
  const a = BUCKETS.indexOf(actual);
  const p = BUCKETS.indexOf(predicted);
  const d = Math.abs(a - p);
  if (d === 0) return 10;
  if (d === 1) return 3;
  return 0;
}

export async function scoreOver(
  matchId: string,
  innings: number,
  over: number
): Promise<number> {
  const { rows: balls } = await pool.query<Pick<BallRow, 'runs' | 'extra'>>(
    `SELECT runs, extra FROM balls
     WHERE match_id=$1 AND innings=$2 AND over=$3`,
    [matchId, innings, over]
  );
  const legal = balls.filter((b) => b.extra !== 'wide' && b.extra !== 'noball');
  const actual = bucketForRuns(totalRuns(legal));

  const { rows: preds } = await pool.query<{
    user_id: string;
    bucket: Bucket;
  }>(
    `SELECT user_id, bucket FROM predictions
     WHERE match_id=$1 AND innings=$2 AND over=$3`,
    [matchId, innings, over]
  );

  let scored = 0;
  for (const p of preds) {
    const pts = pointsFor(actual, p.bucket);
    if (pts > 0) {
      await pool.query(
        `INSERT INTO scores (match_id, user_id, points) VALUES ($1,$2,$3)`,
        [matchId, p.user_id, pts]
      );
      scored++;
    }
  }
  return scored;
}

export async function getLeaderboard(
  matchId: string
): Promise<{ id: string; name: string; points: number }[]> {
  const { rows } = await pool.query<{
    id: string;
    name: string;
    points: number;
  }>(
    `SELECT u.id, u.name, COALESCE(SUM(s.points),0)::int AS points
     FROM scores s
     JOIN users u ON u.id = s.user_id
     WHERE s.match_id=$1
     GROUP BY u.id, u.name
     ORDER BY points DESC, u.name ASC
     LIMIT 50`,
    [matchId]
  );
  return rows;
}

// Re-export helper for tests
export function overComplete(ballsInInnings: Pick<BallRow, 'extra'>[]): boolean {
  return legalBallCount(ballsInInnings) > 0 && legalBallCount(ballsInInnings) % 6 === 0;
}