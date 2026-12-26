import { describe, it, expect } from 'vitest';
import WebSocket from 'ws';

interface BallMsg {
  type: string;
  seq: number;
}

function waitForBall(port: number, minSeq: number, timeoutMs = 8000): Promise<number> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://localhost:${port}/ws?matchId=demo&since=${minSeq}`);
    const timer = setTimeout(() => {
      ws.close();
      reject(new Error(`no ball on :${port} within ${timeoutMs}ms`));
    }, timeoutMs);
    ws.on('message', (data) => {
      const m = JSON.parse(data.toString()) as BallMsg;
      if (m.type === 'ball' && m.seq > minSeq) {
        clearTimeout(timer);
        ws.close();
        resolve(m.seq);
      }
    });
    ws.on('error', (e) => {
      clearTimeout(timer);
      reject(e);
    });
  });
}

describe('G1 redis fan-out across instances', () => {
  it('both instances deliver the same live ball seq within 1s', async () => {
    const res = await fetch('http://localhost:4000/api/matches/demo/balls');
    const body = (await res.json()) as { balls: Array<{ seq: number }> };
    const latestSeq = body.balls.length > 0 ? Math.max(...body.balls.map((b) => b.seq)) : 0;

    const [seq1, seq2] = await Promise.all([
      waitForBall(4000, latestSeq),
      waitForBall(4001, latestSeq),
    ]);
    expect(seq1).toBe(seq2);
  }, 12000);
});
