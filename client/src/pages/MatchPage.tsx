import { useMemo, useState } from 'react';
import { useMatchSocket } from '../hooks/useMatchSocket';
import { useAuth } from '../hooks/useAuth';
import { TopBar } from '../components/TopBar';
import { MatchHero } from '../components/MatchHero';
import { ReactionBar } from '../components/ReactionBar';
import { Tabs } from '../components/Tabs';
import { RichBallFeed } from '../components/RichBallFeed';
import { InningsRecapCard } from '../components/InningsRecapCard';
import { RightTabsPanel } from '../components/RightTabsPanel';
import { AuthModal } from '../components/AuthModal';
import { useToast } from '../components/Toasts';
import {
  inningsBalls,
  latestInnings,
  oversString,
  runRate,
  totalRuns,
  totalWickets,
} from '../services/scoring';

interface Props {
  matchId: string;
  title: string;
}

type MainTab = 'feed' | 'scorecard' | 'charts';

export function MatchPage({ matchId, title }: Props): JSX.Element {
  const { balls, commentaryBySeq, chats, status, lastSeq, latestSummary } =
    useMatchSocket(matchId);
  const { user, logout } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [tab, setTab] = useState<MainTab>('feed');
  const [filter, setFilter] = useState<'all' | 'wickets' | 'boundaries' | 'extras'>('all');
  const toast = useToast();

  const innings = latestInnings(balls);
  const ib = inningsBalls(balls, innings);
  const scoreLine = useMemo(
    () =>
      `${totalRuns(ib)}/${totalWickets(ib)} (${oversString(ib)}) RR ${runRate(ib).toFixed(2)}`,
    [ib]
  );

  const filteredBalls = useMemo(() => {
    if (filter === 'all') return balls;
    if (filter === 'wickets') return balls.filter((b) => b.wicket);
    if (filter === 'boundaries') return balls.filter((b) => b.runs === 4 || b.runs === 6);
    return balls.filter((b) => b.extra !== null);
  }, [balls, filter]);

  const firstInningsSummary = latestSummary;

  return (
    <div className="min-h-screen">
      <TopBar
        user={user}
        status={status}
        lastSeq={lastSeq}
        scoreLine={scoreLine}
        onLogin={() => setAuthOpen(true)}
        onLogout={logout}
      />

      <main className="max-w-[1400px] mx-auto px-4 py-4 space-y-4 pb-16">
        <MatchHero balls={balls} title={title} />

        <ReactionBar
          onReact={(label) => toast.push('info', `${label} reaction sent!`)}
        />

        <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-4">
          {/* Left main column */}
          <div className="space-y-4">
            <Tabs<MainTab>
              active={tab}
              onChange={setTab}
              tabs={[
                { key: 'feed', label: 'Feed' },
                { key: 'scorecard', label: 'Scorecard' },
                { key: 'charts', label: 'Charts' },
              ]}
            />

            {tab === 'feed' && (
              <>
                {firstInningsSummary && (
                  <InningsRecapCard
                    data={firstInningsSummary}
                    oversLine={`${oversString(ib)} ov`}
                  />
                )}

                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500">
                    Ball by Ball
                  </h2>
                  <span className="text-xs text-slate-500 num">{balls.length} balls</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['all', 'All', balls.length],
                      ['wickets', 'Wickets', balls.filter((b) => b.wicket).length],
                      [
                        'boundaries',
                        '4s & 6s',
                        balls.filter((b) => b.runs === 4 || b.runs === 6).length,
                      ],
                      ['extras', 'Extras', balls.filter((b) => b.extra !== null).length],
                    ] as const
                  ).map(([k, label, count]) => (
                    <button
                      key={k}
                      onClick={() => setFilter(k)}
                      className={`chip border transition-all ${
                        filter === k
                          ? 'bg-brand-cyan/15 text-brand-cyan border-brand-cyan/40'
                          : 'bg-ink-800 text-slate-400 border-white/10 hover:text-slate-200'
                      }`}
                    >
                      {label} <span className="num opacity-70">{count}</span>
                    </button>
                  ))}
                </div>

                <RichBallFeed balls={filteredBalls} commentaryBySeq={commentaryBySeq} />
              </>
            )}

            {tab === 'scorecard' && <ScorecardTab balls={balls} />}
            {tab === 'charts' && <ChartsTab balls={balls} />}
          </div>

          {/* Right column */}
          <div className="space-y-3">
            <RightTabsPanel
              matchId={matchId}
              balls={balls}
              chats={chats}
              user={user}
              onNeedAuth={() => setAuthOpen(true)}
            />
          </div>
        </div>
      </main>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}

function ScorecardTab({ balls }: { balls: import('../types/api').Ball[] }): JSX.Element {
  return (
    <div className="glass p-5 text-sm text-slate-400">
      Scorecard summary: {balls.length} balls recorded. Full table coming from the same live data.
    </div>
  );
}

function ChartsTab({ balls }: { balls: import('../types/api').Ball[] }): JSX.Element {
  const byOver = new Map<number, number>();
  for (const b of balls) {
    if (b.extra === 'wide' || b.extra === 'noball') continue;
    byOver.set(b.over, (byOver.get(b.over) ?? 0) + b.runs);
  }
  const entries = [...byOver.entries()].sort((a, b) => a[0] - b[0]);
  const max = Math.max(1, ...entries.map((e) => e[1]));
  return (
    <div className="glass p-5">
      <div className="text-xs uppercase tracking-widest text-slate-500 mb-4">Runs per over</div>
      <div className="flex items-end gap-1.5 h-40">
        {entries.map(([over, runs]) => (
          <div key={over} className="flex-1 flex flex-col items-center gap-1">
            <div
              className="w-full rounded-t bg-brand-grad"
              style={{ height: `${(runs / max) * 100}%` }}
            />
            <div className="text-[9px] text-slate-500 num">{over + 1}</div>
          </div>
        ))}
      </div>
    </div>
  );
}