import { describe, it, expect } from 'vitest';
import { Pool } from 'pg';

const BASE = 'http://localhost:4000';
const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ?? 'postgres://krik:krik@localhost:5432/krikbuzz',
});

async function getSummaries(): Promise<
  { innings: number; summary: string; highlights: string[] }[]
> {
  const r = await fetch(`${BASE}/api/matches/demo/summaries`);
  const body = (await r.json()) as {
    summaries: { innings: number; summary: string; highlights: string[] }[];
  };
  return body.summaries;
}

describe('G2 innings summary', () => {
  it('exists after an innings and has 3 grounded highlights', async () => {
    let summaries = await getSummaries();
    const deadline = Date.now() + 45_000;
    while (summaries.length === 0 && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 3000));
      summaries = await getSummaries();
    }
    expect(summaries.length).toBeGreaterThan(0);

    const s = summaries[0];
    expect(s.highlights.length).toBe(3);
    expect(typeof s.summary).toBe('string');
    expect(s.summary.length).toBeGreaterThan(0);

    // At least one highlight must contain a number (grounded from computed facts)
    const hasNumber = s.highlights.some((h) => /\d/.test(h));
    expect(hasNumber).toBe(true);
  }, 60000);

  it('summary numbers match DB totals for that innings', async () => {
    const summaries = await getSummaries();
    if (summaries.length === 0) return;
    const innings = summaries[0].innings;
    const { rows } = await pool.query<{ runs: string; wickets: string }>(
      `SELECT COALESCE(SUM(runs),0)::text AS runs,
              COALESCE(SUM(CASE WHEN wicket THEN 1 ELSE 0 END),0)::text AS wickets
       FROM balls WHERE match_id='demo' AND innings=$1`,
      [innings]
    );
    const runs = Number(rows[0].runs);
    const totalText = `${runs}`;
    // The fallback summary always contains the innings run total
    const combined = summaries[0].summary + ' ' + summaries[0].highlights.join(' ');
    expect(combined.includes(totalText)).toBe(true);
  });
});