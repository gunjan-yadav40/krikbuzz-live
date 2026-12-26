import { describe, it, expect } from 'vitest';
import WebSocket from 'ws';

const URL = 'ws://localhost:4000/ws';

interface BallMsg {
  type: string;
  seq: number;
}

function connect(
  matchId: string,
  since: number
): Promise<{ ws: WebSocket; msgs: BallMsg[] }> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${URL}?matchId=${matchId}&since=${since}`);
    const msgs: BallMsg[] = [];
    ws.on('message', (data) => {
      const parsed = JSON.parse(data.toString()) as BallMsg;
      if (parsed.type === 'ball') msgs.push(parsed);
    });
    ws.on('open', () => resolve({ ws, msgs }));
    ws.on('error', reject);
  });
}

describe('realtime', () => {
  it('50 clients each receive live balls in order', async () => {
    const clients = await Promise.all(
      Array.from({ length: 50 }, () => connect('demo', 0))
    );
    await new Promise((r) => setTimeout(r, 7000));
    for (const c of clients) {
      const seqs = c.msgs.map((m) => m.seq);
      expect(seqs.length).toBeGreaterThanOrEqual(1);
      expect(seqs).toEqual([...seqs].sort((a, b) => a - b));
    }
    clients.forEach((c) => c.ws.close());
  }, 20000);

  it('reconnect delivers missed balls in order before live', async () => {
    const first = await connect('demo', 0);
    await new Promise((r) => setTimeout(r, 3500));
    const lastSeq = Math.max(...first.msgs.map((m) => m.seq));
    first.ws.close();
    await new Promise((r) => setTimeout(r, 7000));
    const second = await connect('demo', lastSeq);
    await new Promise((r) => setTimeout(r, 6500));
    const seqs = second.msgs.map((m) => m.seq);
    expect(seqs.length).toBeGreaterThanOrEqual(2);
    expect(seqs[0]).toBe(lastSeq + 1);
    expect(seqs).toEqual([...seqs].sort((a, b) => a - b));
    second.ws.close();
  }, 30000);
});
