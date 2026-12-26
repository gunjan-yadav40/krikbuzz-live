import { pool } from '../db/pool';
import { BallRow } from '../types/domain';
import { broadcastCommentary } from '../ws/hub';
import { chat, isLlmEnabled } from './provider';

function facts(ball: BallRow): string {
  if (ball.wicket) {
    return `WICKET! over ${ball.over}.${ball.ball_in_over}, striker ${ball.striker}, bowler ${ball.bowler}`;
  }
  if (ball.extra) {
    return `${ball.extra} called, over ${ball.over}.${ball.ball_in_over}, striker ${ball.striker}`;
  }
  return `${ball.runs} run(s), over ${ball.over}.${ball.ball_in_over}, striker ${ball.striker}, bowler ${ball.bowler}`;
}

export async function generateCommentary(
  matchId: string,
  ball: BallRow
): Promise<void> {
  if (!isLlmEnabled()) return;

  let line = '';
  try {
    line = await chat(
      `You are a cricket commentator. Write ONE short excited line (max 18 words) using ONLY these facts. Do not invent any number or player not given.\nFacts: ${facts(ball)}`,
      { maxTokens: 40, temperature: 0.5 }
    );
  } catch {
    return; // never surface AI errors to live feed
  }
  if (!line) return;

  try {
    await pool.query(
      'UPDATE balls SET commentary=$1 WHERE match_id=$2 AND seq=$3',
      [line, matchId, ball.seq]
    );
  } catch {
    return;
  }
  broadcastCommentary(matchId, { seq: ball.seq, commentary: line });
}