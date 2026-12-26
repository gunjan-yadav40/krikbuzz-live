import { useState } from 'react';
import { useMatchSocket } from '../hooks/useMatchSocket';
import { useAuth } from '../hooks/useAuth';
import { Scoreboard } from '../components/Scoreboard';
import { BallFeed } from '../components/BallFeed';
import { PredictionPanel } from '../components/PredictionPanel';
import { Leaderboard } from '../components/Leaderboard';
import { ChatPanel } from '../components/ChatPanel';
import { AskPanel } from '../components/AskPanel';
import { ConnectionPill } from '../components/ConnectionPill';
import { AuthModal } from '../components/AuthModal';
import { InningsSummary } from '../components/InningsSummary';

interface Props {
  matchId: string;
  title: string;
}

export function MatchPage({ matchId, title }: Props): JSX.Element {
  const { balls, commentaryBySeq, chats, status, lastSeq, latestSummary } =
    useMatchSocket(matchId);
  const { user, logout } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  const openAuth = (): void => setAuthOpen(true);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-pitch-700/50 bg-pitch-950/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime-500 text-pitch-950 font-black text-lg shadow-glow">
              K
            </div>
            <div className="min-w-0">
              <div className="text-sm font-black tracking-tight truncate">
                Krikbuzz <span className="text-lime-400">Live</span>
              </div>
              <div className="text-[11px] text-slate-400 truncate">{title}</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ConnectionPill status={status} lastSeq={lastSeq} />
            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-xs text-slate-300 font-medium">
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="btn-ghost px-3 py-1.5 text-xs"
                >
                  Log out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openAuth}
                className="btn-primary px-3.5 py-1.5 text-xs"
              >
                Log in
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-5 space-y-4 pb-16">
        <Scoreboard balls={balls} title={title} />

        {latestSummary && (
          <InningsSummary
            innings={latestSummary.innings}
            summary={latestSummary.summary}
            highlights={latestSummary.highlights}
          />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <BallFeed balls={balls} commentaryBySeq={commentaryBySeq} />
          <div className="space-y-4">
            <PredictionPanel
              matchId={matchId}
              balls={balls}
              user={user}
              onNeedAuth={openAuth}
            />
            <Leaderboard matchId={matchId} user={user} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ChatPanel
            matchId={matchId}
            chats={chats}
            user={user}
            onNeedAuth={openAuth}
          />
          <AskPanel matchId={matchId} user={user} onNeedAuth={openAuth} />
        </div>
      </main>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}