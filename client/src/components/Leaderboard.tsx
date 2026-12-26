import { useLeaderboard } from '../hooks/useLeaderboard';
import type { User } from '../types/api';

interface Props {
  matchId: string;
  user: User | null;
}

const MEDALS = ['🥇', '🥈', '🥉'];

export function Leaderboard({ matchId, user }: Props): JSX.Element {
  const { rows, loading, error } = useLeaderboard(matchId, 5000);

  return (
    <section aria-label="Leaderboard" className="card p-5">
      <h2 className="card-title mb-3">Leaderboard</h2>

      {loading && rows.length === 0 ? (
        <div className="space-y-2" aria-busy="true">
          <div className="skeleton h-9" />
          <div className="skeleton h-9" />
          <div className="skeleton h-9" />
        </div>
      ) : error ? (
        <p className="text-xs text-red-400">{error}</p>
      ) : rows.length === 0 ? (
        <div className="py-6 text-center text-xs text-slate-500">
          No points yet. Predict an over to get on the board.
        </div>
      ) : (
        <ol className="space-y-1.5">
          {rows.map((r, i) => {
            const isMe = user && r.id === user.id;
            return (
              <li
                key={r.id}
                className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  isMe
                    ? 'bg-lime-500/10 border border-lime-400/40'
                    : 'bg-pitch-950/60 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 text-center text-sm">
                    {MEDALS[i] ?? <span className="text-slate-500 tabular">{i + 1}</span>}
                  </span>
                  <span className={`truncate ${isMe ? 'text-lime-200 font-semibold' : 'text-slate-200'}`}>
                    {r.name}
                    {isMe && <span className="ml-1.5 text-[10px] text-lime-400">YOU</span>}
                  </span>
                </span>
                <span className="font-black tabular text-slate-100">{r.points}</span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}