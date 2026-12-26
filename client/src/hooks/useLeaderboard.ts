import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/http';

export interface LeaderboardEntry {
  id?: string;
  user_id?: string;
  userId?: string;
  name?: string;
  email?: string;
  points?: number;
  score?: number;
  rank?: number;
}

export function useLeaderboard(matchId: string, pollIntervalMs = 5000) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  const refresh = useCallback(async () => {
    if (!matchId) return;
    try {
      const data = await api<{ leaderboard?: LeaderboardEntry[] }>(
        `/api/matches/${encodeURIComponent(matchId)}/leaderboard`
      );
      setEntries(Array.isArray(data?.leaderboard) ? data.leaderboard : []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load leaderboard');
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    setLoading(true);
    void refresh();
    if (pollIntervalMs <= 0) return;
    const timer = setInterval(() => {
      void refresh();
    }, pollIntervalMs);
    return () => clearInterval(timer);
  }, [refresh, pollIntervalMs]);

  return { rows: entries, entries, leaderboard: entries, loading, error, refresh };
}
