import { describe, it, expect, beforeAll } from 'vitest';
import { Pool } from 'pg';

const BASE = 'http://localhost:4000';
const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ?? 'postgres://krik:krik@localhost:5432/krikbuzz',
});
let token = '';

async function signup(): Promise<string> {
  const email = `ask${Date.now()}-${Math.floor(Math.random() * 1e6)}@x.com`;
  const r = await fetch(`${BASE}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'secret1', name: 'Asker' }),
  });
  const body = await r.json();
  return body.token as string;
}

async function ask(question: string): Promise<string> {
  const r = await fetch(`${BASE}/api/matches/demo/ask`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ question }),
  });
  const body = await r.json();
  return body.answer as string;
}

describe('ask the match grounding', () => {
  beforeAll(async () => {
    token = await signup();
  });

  it('refuses unanswerable question', async () => {
    const a = await ask('Who won the 2011 World Cup?');
    expect(a.toLowerCase()).toContain('only answer');
  });

  it('returns exact stored top scorer total', async () => {
    await new Promise((r) => setTimeout(r, 4000)); // let balls accumulate
    const { rows } = await pool.query<{ striker: string; r: number }>(
      `SELECT striker, SUM(runs)::int AS r
       FROM balls
       WHERE match_id='demo'
         AND innings = (SELECT MAX(innings) FROM balls WHERE match_id='demo')
       GROUP BY striker ORDER BY r DESC LIMIT 1`
    );
    const a = await ask('Who is the top scorer?');
    expect(a).toContain(String(rows[0].r));
  });

  it('answers run rate with a number', async () => {
    const a = await ask('What is the run rate?');
    expect(a).toMatch(/\d/);
  });
});

