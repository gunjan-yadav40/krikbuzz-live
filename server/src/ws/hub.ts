import { Server as HttpServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { pool } from '../db/pool';
import { BallRow } from '../types/domain';
import {
  initRedisBus,
  onBallsMessage,
  onSummaryMessage,
  publishBall,
  publishSummary,
} from './redisBus';

interface HubClient {
  ws: WebSocket;
  matchId: string;
  live: boolean;
  lastSeq: number;
  buffer: BallRow[];
}

export interface InningsSummaryPayload {
  innings: number;
  summary: string;
  highlights: string[];
}

const clientsByMatch = new Map<string, Set<HubClient>>();
let wss: WebSocketServer | null = null;

function serializeBall(ball: BallRow): string {
  return JSON.stringify({ type: 'ball', ...ball });
}

function sendToLiveClients(matchId: string, payload: string): void {
  const set = clientsByMatch.get(matchId);
  if (!set) return;
  for (const c of set) {
    if (c.live && c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(payload);
    }
  }
}

function localFanoutBall(matchId: string, ball: BallRow): void {
  const set = clientsByMatch.get(matchId);
  if (!set) return;
  const msg = serializeBall(ball);
  for (const c of set) {
    if (!c.live) {
      c.buffer.push(ball);
    } else if (ball.seq > c.lastSeq && c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(msg);
      c.lastSeq = ball.seq;
    }
  }
}

export async function attachHub(server: HttpServer): Promise<void> {
  await initRedisBus();

  // Redis ball messages → local fan-out (dedupe by seq inside localFanoutBall)
  onBallsMessage((matchId, payload) => {
    try {
      const ball = JSON.parse(payload) as BallRow;
      localFanoutBall(matchId, ball);
    } catch {
      // ignore malformed
    }
  });

  // Redis summary messages → local fan-out
  onSummaryMessage((matchId, payload) => {
    try {
      const p = JSON.parse(payload) as InningsSummaryPayload;
      const msg = JSON.stringify({ type: 'innings_summary', ...p });
      sendToLiveClients(matchId, msg);
    } catch {
      // ignore malformed
    }
  });

  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url ?? '/ws', 'http://localhost');
    const matchId = url.searchParams.get('matchId') ?? 'demo';
    const since =
      Number.parseInt(url.searchParams.get('since') ?? '0', 10) || 0;

    const client: HubClient = {
      ws,
      matchId,
      live: false,
      lastSeq: since,
      buffer: [],
    };

    let set = clientsByMatch.get(matchId);
    if (!set) {
      set = new Set();
      clientsByMatch.set(matchId, set);
    }
    set.add(client);

    void replayAndGoLive(client);
    ws.on('close', () => {
      clientsByMatch.get(matchId)?.delete(client);
    });
  });
}

async function replayAndGoLive(client: HubClient): Promise<void> {
  const { rows } = await pool.query<BallRow>(
    `SELECT id, match_id, seq, innings, over, ball_in_over, runs, wicket,
            extra, striker, bowler, commentary, created_at
     FROM balls
     WHERE match_id=$1 AND seq > $2
     ORDER BY seq ASC`,
    [client.matchId, client.lastSeq]
  );

  for (const ball of rows) {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(serializeBall(ball));
      if (ball.seq > client.lastSeq) client.lastSeq = ball.seq;
    }
  }

  for (const ball of client.buffer) {
    if (ball.seq > client.lastSeq && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(serializeBall(ball));
      client.lastSeq = ball.seq;
    }
  }
  client.buffer = [];
  client.live = true;
}

export function broadcastBall(matchId: string, ball: BallRow): void {
  // 1) local fan-out immediately (so single-instance works even with Redis down)
  localFanoutBall(matchId, ball);
  // 2) publish for other instances (no-op if Redis unavailable)
  void publishBall(matchId, JSON.stringify(ball));
}

export function broadcastCommentary(
  matchId: string,
  payload: { seq: number; commentary: string }
): void {
  sendToLiveClients(
    matchId,
    JSON.stringify({ type: 'commentary', ...payload })
  );
}

export function broadcastChat(
  matchId: string,
  message: { id: number; user_id: string; text: string; created_at: string }
): void {
  sendToLiveClients(matchId, JSON.stringify({ type: 'chat', ...message }));
}

export function broadcastInningsSummary(
  matchId: string,
  payload: InningsSummaryPayload
): void {
  // Local clients first, then publish to other instances
  sendToLiveClients(matchId, JSON.stringify({ type: 'innings_summary', ...payload }));
  void publishSummary(matchId, JSON.stringify(payload));
}

export function activeClientCount(matchId: string): number {
  return clientsByMatch.get(matchId)?.size ?? 0;
}