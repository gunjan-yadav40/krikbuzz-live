import { pool } from '../db/pool';
import { BallRow } from '../types/domain';
import { chat, isLlmEnabled } from './provider';
import { legalBallCount, totalRuns, totalWickets, runRate } from '../services/scoring';
import { broadcastInningsSummary } from '../ws/hub';

export interface ComputedSummary {
  innings: number;
  runs: number;
  wickets: number;
  overs: string;
  runRate: number;
  topScorer: { name: string; runs: number } | null;
  bestOver: { over: number; runs: number } | null;
}

function computeFacts(balls: BallRow[], innings: number): ComputedSummary {
  const ib = balls.filter((b) => b.innings === innings);
  const runs = totalRuns(ib);
  const wickets = totalWickets(ib);
  const legal = legalBallCount(ib);
  const overs = `${Math.floor(legal / 6)}.${legal % 6}`;

  const byStriker = new Map<string, number>();
  for (const b of ib) {
    const name = b.striker ?? 'Unknown';
    byStriker.set(name, (byStriker.get(name) ?? 0) + b.runs);
  }
  const topEntries = [...byStriker.entries()].sort((a, b) => b[1] - a[1]);
  const topScorer = topEntries[0]
    ? { name: topEntries[0][0], runs: topEntries[0][1] }
    : null;

  const byOver = new Map<number, number>();
  for (const b of ib) {
    if (b.extra === 'wide' || b.extra === 'noball') continue;
    byOver.set(b.over, (byOver.get(b.over) ?? 0) + b.runs);
  }
  const bestEntry = [...byOver.entries()].sort((a, b) => b[1] - a[1])[0];
  const bestOver = bestEntry ? { over: bestEntry[0], runs: bestEntry[1] } : null;

  return {
    innings,
    runs,
    wickets,
    overs,
    runRate: runRate(ib),
    topScorer,
    bestOver,
  };
}

function deterministicFallback(f: ComputedSummary): {
  summary: string;
  highlights: string[];
} {
  const summary = `Innings ${f.innings}: ${f.runs}/${f.wickets} in ${f.overs} overs at ${f.runRate.toFixed(2)} run rate.`;
  const highlights: string[] = [];
  if (f.topScorer) {
    highlights.push(`${f.topScorer.name} top-scored with ${f.topScorer.runs} runs.`);
  }
  if (f.bestOver) {
    highlights.push(`Best over was over ${f.bestOver.over} with ${f.bestOver.runs} runs.`);
  }
  highlights.push(`Innings total: ${f.runs} runs for ${f.wickets} wickets.`);
  while (highlights.length < 3) highlights.push(`Innings ${f.innings} concluded.`);
  return { summary, highlights: highlights.slice(0, 3) };
}

function factsBlock(f: ComputedSummary): string {
  return [
    `innings=${f.innings}`,
    `runs=${f.runs}`,
    `wickets=${f.wickets}`,
    `overs=${f.overs}`,
    `run_rate=${f.runRate}`,
    f.topScorer
      ? `top_scorer=${f.topScorer.name} with ${f.topScorer.runs} runs`
      : 'top_scorer=none',
    f.bestOver
      ? `best_over=over ${f.bestOver.over} with ${f.bestOver.runs} runs`
      : 'best_over=none',
  ].join('\n');
}

export async function generateInningsSummary(
  matchId: string,
  innings: number
): Promise<void> {
  const { rows } = await pool.query<BallRow>(
    `SELECT id, match_id, seq, innings, over, ball_in_over, runs, wicket,
            extra, striker, bowler, commentary, created_at
     FROM balls WHERE match_id=$1 AND innings=$2 ORDER BY seq ASC`,
    [matchId, innings]
  );

  const facts = computeFacts(rows, innings);
  let summary: string;
  let highlights: string[];

  if (isLlmEnabled() && rows.length > 0) {
    try {
      const out = await chat(
        `Write a 2-sentence cricket innings summary, then exactly 3 short highlights. Use ONLY these facts. Do not invent any number or player.\nFacts:\n${factsBlock(facts)}\nRespond as JSON: {"summary": "...", "highlights": ["...","...","..."]}`,
        { maxTokens: 200, temperature: 0.3 }
      );
      const parsed = safeParseJson(out);
      if (parsed && typeof parsed.summary === 'string' && Array.isArray(parsed.highlights)) {
        summary = parsed.summary;
        highlights = parsed.highlights.slice(0, 3).map(String);
      } else {
        const fb = deterministicFallback(facts);
        summary = fb.summary;
        highlights = fb.highlights;
      }
    } catch {
      const fb = deterministicFallback(facts);
      summary = fb.summary;
      highlights = fb.highlights;
    }
  } else {
    const fb = deterministicFallback(facts);
    summary = fb.summary;
    highlights = fb.highlights;
  }

  try {
    await pool.query(
      `INSERT INTO innings_summaries (match_id, innings, summary, highlights)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (match_id, innings) DO UPDATE
         SET summary = EXCLUDED.summary, highlights = EXCLUDED.highlights`,
      [matchId, innings, summary, JSON.stringify(highlights)]
    );
  } catch (e) {
    console.error('summary persist failed:', (e as Error).message);
    return;
  }

  broadcastInningsSummary(matchId, { innings, summary, highlights });
}

function safeParseJson(text: string): {
  summary?: unknown;
  highlights?: unknown;
} | null {
  try {
    const m = /\{[\s\S]*\}/.exec(text);
    if (!m) return null;
    const parsed = JSON.parse(m[0]) as { summary?: unknown; highlights?: unknown };
    return parsed;
  } catch {
    return null;
  }
}