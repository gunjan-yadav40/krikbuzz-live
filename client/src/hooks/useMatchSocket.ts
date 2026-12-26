import { useCallback, useEffect, useRef, useState } from 'react';
import { wsUrl } from '../services/http';
import type { Ball, ChatMessage, InningsSummary, SocketStatus, WsMessage } from '../types/api';

export interface MatchSocketState {
  balls: Ball[];
  commentaryBySeq: Record<number, string>;
  chats: ChatMessage[];
  status: SocketStatus;
  lastSeq: number;
  latestSummary: InningsSummary | null;
  reconnect: () => void;
}

export function useMatchSocket(matchId: string): MatchSocketState {
  const [balls, setBalls] = useState<Ball[]>([]);
  const [commentaryBySeq, setCommentaryBySeq] = useState<Record<number, string>>({});
  const [chats, setChats] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<SocketStatus>('connecting');
  const [lastSeq, setLastSeq] = useState(0);
  const [latestSummary, setLatestSummary] = useState<InningsSummary | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const lastSeqRef = useRef(0);
  const backoffRef = useRef(1000);
  const reconnectTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const connect = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState <= 1) return;

    setStatus('connecting');
    const url = `${wsUrl('/ws')}?matchId=${encodeURIComponent(
      matchId
    )}&since=${lastSeqRef.current}`;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      backoffRef.current = 1000;
      setStatus('live');
    };

    ws.onmessage = (evt) => {
      let msg: WsMessage;
      try {
        msg = JSON.parse(evt.data as string) as WsMessage;
      } catch {
        return;
      }
      if (msg.type === 'ball') {
        const { type: _t, ...ball } = msg;
        void _t;
        setBalls((prev) => {
          if (prev.some((b) => b.seq === ball.seq)) return prev;
          return [...prev, ball].sort((a, b) => a.seq - b.seq);
        });
        if (ball.seq > lastSeqRef.current) {
          lastSeqRef.current = ball.seq;
          setLastSeq(ball.seq);
        }
      } else if (msg.type === 'commentary') {
        setCommentaryBySeq((prev) => ({ ...prev, [msg.seq]: msg.commentary }));
      } else if (msg.type === 'chat') {
        const { type: _t, ...chat } = msg;
        void _t;
        setChats((prev) => {
          if (prev.some((c) => c.id === chat.id)) return prev;
          return [...prev, chat];
        });
      } else if (msg.type === 'innings_summary') {
        const { type: _t, ...summary } = msg;
        void _t;
        setLatestSummary(summary);
      }
    };

    ws.onclose = () => {
      if (!mountedRef.current) return;
      setStatus('reconnecting');
      const delay = Math.min(backoffRef.current, 10_000);
      backoffRef.current = Math.min(backoffRef.current * 2, 10_000);
      reconnectTimerRef.current = window.setTimeout(() => connect(), delay);
    };

    ws.onerror = () => {
      try {
        ws.close();
      } catch {
        // ignore
      }
    };
  }, [matchId]);

  useEffect(() => {
    mountedRef.current = true;
    connect();
    return () => {
      mountedRef.current = false;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        try {
          wsRef.current.onclose = null;
          wsRef.current.close();
        } catch {
          // ignore
        }
      }
    };
  }, [connect]);

  const reconnect = useCallback(() => {
    if (wsRef.current) {
      try {
        wsRef.current.onclose = null;
        wsRef.current.close();
      } catch {
        // ignore
      }
    }
    connect();
  }, [connect]);

  return { balls, commentaryBySeq, chats, status, lastSeq, latestSummary, reconnect };
}