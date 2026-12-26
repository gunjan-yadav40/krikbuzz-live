import { pool } from '../db/pool';
import { broadcastBall } from '../ws/hub';
import { legalBallCount, currentOver, totalWickets } from '../services/scoring';
import { scoreOver } from '../services/predictions';
import { generateCommentary } from '../ai/commentary';
import { generateInningsSummary } from '../ai/inningsSummary';
import { BallRow } from '../types/domain';

const OUTCOMES = [0, 0, 0, 1, 1, 1, 2, 2, 3, 4, 4, 6, 1, 0, 4, 2, 0, 1, 6, 0];

let tick = 0;

export async function runOneBall(matchId: string): Promise<BallRow | null> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [matchId]);

    const { rows: seqRows } = await client.query(
      `SELECT COALESCE(MAX(seq), 0) AS seq FROM balls WHERE match_id=$1`,
      [matchId]
    );
    const nextSeq: number = Number(seqRows[0].seq) + 1;

    const { rows: allRows } = await client.query(
      `SELECT innings, over, ball_in_over, runs, wicket, extra
       FROM balls WHERE match_id=$1 ORDER BY seq ASC`,
      [matchId]
    );
    const all = allRows as Pick<
      BallRow,
      'innings' | 'over' | 'ball_in_over' | 'runs' | 'wicket' | 'extra'
    >[];

    const lastInnings = all.length > 0 ? all[all.length - 1].innings : 1;
    const lastInningsBalls = all.filter((b) => b.innings === lastInnings);
    const legal = legalBallCount(lastInningsBalls);
    const wickets = totalWickets(lastInningsBalls);
    const inningsOver = Math.floor(legal / 6) >= 6 || wickets >= 10;

    const innings = inningsOver ? lastInnings + 1 : lastInnings;
    const ballsThisInnings = inningsOver ? [] : lastInningsBalls;
    const legalThisInnings = legalBallCount(ballsThisInnings);

    const over = currentOver(ballsThisInnings);
    const ballInOver = (legalThisInnings % 6) + 1;

    tick++;
    const runs = OUTCOMES[tick % OUTCOMES.length];
    const isWicket = runs === 0 && tick % 17 === 0;
    const extra = tick % 23 === 0 ? 'wide' : null;

    const { rows } = await client.query(
      `INSERT INTO balls
         (match_id, seq, innings, over, ball_in_over, runs, wicket, extra, striker, bowler)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING id, match_id, seq, innings, over, ball_in_over, runs, wicket,
                 extra, striker, bowler, commentary, created_at`,
      [
        matchId,
        nextSeq,
        innings,
        over,
        ballInOver,
        extra ? 0 : runs,
        isWicket,
        extra,
        'Virat',
        'Cummins',
      ]
    );

    await client.query('COMMIT');
    const ball = rows[0] as BallRow;

    // 1) live feed first
    broadcastBall(matchId, ball);

    // 2) score the over if it just completed
    if (ball.extra !== 'wide' && ball.extra !== 'noball') {
      const afterLegal = legalThisInnings + 1;
      if (afterLegal % 6 === 0) {
        void scoreOver(matchId, ball.innings, ball.over).catch((e: unknown) => {
          console.error('scoreOver error:', (e as Error).message);
        });
      }
    }

    // 3) commentary fire-and-forget
    void generateCommentary(matchId, ball).catch(() => {});

    // 4) innings-end summary fire-and-forget (the over just completed was the last of the innings)
    if (inningsOver) {
      void generateInningsSummary(matchId, lastInnings).catch((e: unknown) => {
        console.error('summary error:', (e as Error).message);
      });
    }

    return ball;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export function startSimulator(
  matchId: string,
  intervalMs = 3000
): NodeJS.Timeout {
  return setInterval(() => {
    runOneBall(matchId).catch((e: unknown) => {
      console.error('simulator error:', (e as Error).message);
    });
  }, intervalMs);
}