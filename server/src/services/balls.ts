import { pool } from '../db/pool';
import { BallRow } from '../types/domain';

export async function listMatches(): Promise<{ id: string; title: string }[]> {
  const { rows } = await pool.query(
    'SELECT id, title FROM matches ORDER BY created_at ASC'
  );
  return rows;
}

export async function getBallsSince(
  matchId: string,
  since: number
): Promise<BallRow[]> {
  const { rows } = await pool.query(
    `SELECT id, match_id, seq, innings, over, ball_in_over, runs, wicket,
            extra, striker, bowler, commentary, created_at
     FROM balls
     WHERE match_id=$1 AND seq > $2
     ORDER BY seq ASC`,
    [matchId, since]
  );
  return rows;
}

export async function getAllBalls(matchId: string): Promise<BallRow[]> {
  return getBallsSince(matchId, 0);
}
