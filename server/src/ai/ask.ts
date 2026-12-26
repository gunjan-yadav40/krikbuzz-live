import { pool } from '../db/pool';
import { BallRow } from '../types/domain';
import { chat, isLlmEnabled } from './provider';
import {
  legalBallCount,
  totalRuns,
  totalWickets,
  runRate,
} from '../services/scoring';

export type Intent =
  | 'top_scorer'
  | 'score'
  | 'wickets'
  | 'run_rate'
  | 'last_ball'
  | 'unknown';

export function route(question: string): Intent {
  const s = question.toLowerCase();
  if (/top scorer|highest scorer|most runs|top batsman|top batter/.test(s))
    return 'top_scorer';
  if (/run rate|\brr\b/.test(s)) return 'run_rate';
  if (/wicket/.test(s)) return 'wickets';
  if (/score|runs|total/.test(s)) return 'score';
  if (/last ball|previous ball|latest ball/.test(s)) return 'last_ball';
  return 'unknown';
}

const REFUSAL =
  "I can only answer questions about this match's stored data (score, wickets, run rate, top scorer, last ball).";

export async function answer(
  matchId: string,
  question: string
): Promise<string> {
  const intent = route(question);
  if (intent === 'unknown') return REFUSAL;

  const { rows: allBalls } = await pool.query<BallRow>(
    `SELECT id, match_id, seq, innings, over, ball_in_over, runs, wicket,
            extra, striker, bowler, commentary, created_at
     FROM balls WHERE match_id=$1 ORDER BY seq ASC`,
    [matchId]
  );
  if (allBalls.length === 0) return 'No balls have been bowled yet.';

  const currentInnings = Math.max(...allBalls.map((b) => b.innings));
  const balls = allBalls.filter((b) => b.innings === currentInnings);

  const runs = totalRuns(balls);
  const wkts = totalWickets(balls);
  const legal = legalBallCount(balls);
  const rr = runRate(balls);
  const last = balls[balls.length - 1];

  const byStriker = new Map<string, number>();
  for (const b of balls) {
    const name = b.striker ?? 'Unknown';
    byStriker.set(name, (byStriker.get(name) ?? 0) + b.runs);
  }
  const top = [...byStriker.entries()].sort((a, b) => b[1] - a[1])[0];

  let fact = '';
  if (intent === 'score')
    fact = `Innings ${currentInnings} score is ${runs}/${wkts} after ${Math.floor(legal / 6)}.${legal % 6} overs.`;
  else if (intent === 'wickets')
    fact = `${wkts} wicket(s) have fallen in innings ${currentInnings}.`;
  else if (intent === 'run_rate')
    fact = `Current run rate in innings ${currentInnings} is ${rr}.`;
  else if (intent === 'top_scorer')
    fact = `Top scorer in innings ${currentInnings} is ${top?.[0] ?? 'n/a'} with ${top?.[1] ?? 0} runs.`;
  else if (intent === 'last_ball')
    fact = `Last ball: ${last.runs} run(s)${last.wicket ? ', wicket' : ''}, over ${last.over}.${last.ball_in_over}.`;

  if (!isLlmEnabled()) return fact;

  try {
    const phrased = await chat(
      `Rewrite this cricket fact as one natural sentence. Do NOT add any number not present.\nFact: ${fact}`,
      { maxTokens: 40, temperature: 0.3 }
    );
    return phrased || fact;
  } catch {
    return fact;
  }
}
