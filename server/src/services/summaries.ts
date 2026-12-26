import { pool } from '../db/pool';

export interface InningsSummary {
  id: string;
  match_id: string;
  innings: number;
  summary: string;
  highlights: string[];
  created_at: string;
}

export async function getSummaries(matchId: string): Promise<InningsSummary[]> {
  const { rows } = await pool.query<InningsSummary>(
    `SELECT id, match_id, innings, summary, highlights, created_at
     FROM innings_summaries
     WHERE match_id = $1
     ORDER BY innings DESC`,
    [matchId]
  );
  return rows;
}
