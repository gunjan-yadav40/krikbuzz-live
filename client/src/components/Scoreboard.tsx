import type { Ball } from '../types/api';
import { inningsBalls, latestInnings, oversString, runRate, totalRuns, totalWickets } from '../services/scoring';

interface Props {
  balls: Ball[];
  title: string;
}

export function Scoreboard({ balls, title }: Props): JSX.Element {
  const innings = latestInnings(balls);
  const ib = inningsBalls(balls, innings);
  const runs = totalRuns(ib);
  const wickets = totalWickets(ib);
  const overs = oversString(ib);
  const rr = runRate(ib);
  const last = ib[ib.length - 1];

  return (
    <section
      aria-label="Live scoreboard"
      className="card relative overflow-hidden p-6 sm:p-8"
    >
      {/* ambient glow */}
      <div className="pointer-events-none absolute -top-24 -right-16 h-56 w-56 rounded-full bg-lime-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-sky-500/10 blur-3xl" />

      <div className="relative">
        <div className="flex items-center justify-between">
          <span className="card-title">{title}</span>
          <span className="rounded-full bg-pitch-800 px-2.5 py-0.5 text-[10px] font-bold tracking-widest text-slate-400">
            INNINGS {innings}
          </span>
        </div>

        <div className="mt-4 flex items-end gap-3 sm:gap-4">
          <div className="text-6xl sm:text-7xl font-black tabular leading-none tracking-tight">
            <span className="text-white">{runs}</span>
            <span className="text-lime-400">/</span>
            <span className="text-white">{wickets}</span>
          </div>
          {last && (
            <div
              key={last.seq}
              className="mb-2 animate-riseIn rounded-lg bg-pitch-800 px-2.5 py-1 text-xs font-bold"
            >
              {last.wicket ? (
                <span className="text-red-400">WICKET</span>
              ) : last.extra ? (
                <span className="text-amber-300">{last.extra.toUpperCase()}</span>
              ) : (
                <span className="text-lime-300">{last.runs} run{last.runs === 1 ? '' : 's'}</span>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3">
          <Stat label="Overs" value={overs} />
          <Stat label="Run rate" value={rr.toFixed(2)} />
          <Stat label="Balls" value={String(ib.filter((b) => b.extra !== 'wide' && b.extra !== 'noball').length)} />
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div className="rounded-xl bg-pitch-950/60 border border-pitch-700/50 px-3 py-2.5">
      <div className="text-[10px] uppercase tracking-widest text-slate-500">{label}</div>
      <div className="mt-0.5 text-lg font-bold tabular text-slate-100">{value}</div>
    </div>
  );
}