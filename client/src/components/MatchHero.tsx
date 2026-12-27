import type { Ball } from '../types/api';
import {
  inningsBalls,
  latestInnings,
  oversString,
  runRate,
  totalRuns,
  totalWickets,
  isLegalBall,
} from '../services/scoring';

interface Props {
  balls: Ball[];
  title: string;
}

export function MatchHero({ balls, title }: Props): JSX.Element {
  const innings = latestInnings(balls);
  const ib = inningsBalls(balls, innings);
  const runs = totalRuns(ib);
  const wickets = totalWickets(ib);
  const overs = oversString(ib);
  const rr = runRate(ib);

  const lastOverBalls = ib.filter((b) => b.over === (ib.length ? ib[ib.length - 1].over : 0));
  const currentOver = ib.length ? ib[ib.length - 1].over + 1 : 1;

  // batter/bowler aggregation from stored fields
  const batterRuns = new Map<string, { runs: number; balls: number; fours: number; sixes: number }>();
  const bowlerStats = new Map<string, { runs: number; wickets: number; balls: number }>();
  for (const b of ib) {
    const striker = b.striker ?? 'Unknown';
    const br = batterRuns.get(striker) ?? { runs: 0, balls: 0, fours: 0, sixes: 0 };
    if (isLegalBall(b)) br.balls += 1;
    br.runs += b.runs;
    if (b.runs === 4) br.fours += 1;
    if (b.runs === 6) br.sixes += 1;
    batterRuns.set(striker, br);

    const bowler = b.bowler ?? 'Unknown';
    const bw = bowlerStats.get(bowler) ?? { runs: 0, wickets: 0, balls: 0 };
    if (isLegalBall(b)) bw.balls += 1;
    bw.runs += b.runs;
    if (b.wicket) bw.wickets += 1;
    bowlerStats.set(bowler, bw);
  }
  const batters = [...batterRuns.entries()].slice(-2);
  const bowlers = [...bowlerStats.entries()].slice(-1);

  return (
    <section className="glass relative overflow-hidden p-5 sm:p-7">
      <div className="pointer-events-none absolute -top-24 -left-16 h-64 w-64 rounded-full bg-brand-cyan/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-brand-violet/10 blur-3xl" />

      <div className="relative">
        {/* chips row */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip bg-red-500/20 text-red-300 border border-red-500/40">
            <span className="h-1.5 w-1.5 rounded-full bg-red-400 animate-pulseDot" /> LIVE
          </span>
          <span className="chip bg-ink-800 text-slate-300 border border-white/10">SIMULATED DEMO</span>
          <span className="chip bg-ink-800 text-slate-300 border border-white/10">
            {innings === 1 ? '1ST INN' : '2ND INN'}
          </span>
        </div>

        {/* teams + score */}
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm text-slate-300">
              <span>🇮🇳 India</span>
              <span className="text-slate-600">vs</span>
              <span>🇵🇰 Pakistan</span>
            </div>
            <div className="mt-1 flex items-end gap-4">
              <div className="text-6xl sm:text-7xl font-black num leading-none tracking-tight">
                <span>{runs}</span>
                <span className="text-brand-cyan">/</span>
                <span>{wickets}</span>
              </div>
              <div className="flex gap-2 pb-2">
                <MiniStat label="OVERS" value={overs} />
                <MiniStat label="RUN RATE" value={rr.toFixed(2)} />
              </div>
            </div>
            <div className="mt-2 text-xs text-slate-500">{title}</div>
          </div>
        </div>

        {/* batters + bowler */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="glass-soft p-3">
            <div className="flex justify-between text-[10px] uppercase tracking-widest text-slate-500 mb-2">
              <span>🏏 Batting · IND</span>
              <span className="flex gap-4"><span>R</span><span>B</span><span>4s</span><span>6s</span></span>
            </div>
            {batters.length === 0 ? (
              <div className="text-xs text-slate-500 py-2">No balls yet.</div>
            ) : (
              batters.map(([name, s], i) => (
                <div
                  key={name}
                  className={`flex items-center justify-between px-2 py-2 rounded-lg text-sm ${
                    i === batters.length - 1
                      ? 'bg-brand-cyan/10 border border-brand-cyan/30'
                      : 'text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-2 font-semibold">
                    {name}
                    {i === batters.length - 1 && (
                      <span className="chip bg-brand-cyan/20 text-brand-cyan">STRIKE</span>
                    )}
                  </span>
                  <span className="flex gap-4 num text-slate-200">
                    <span className="font-bold">{s.runs}</span>
                    <span>{s.balls}</span>
                    <span>{s.fours}</span>
                    <span>{s.sixes}</span>
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="glass-soft p-3">
            <div className="flex justify-between text-[10px] uppercase tracking-widest text-slate-500 mb-2">
              <span>🎯 Bowling · PAK</span>
              <span className="flex gap-4"><span>W-R</span><span>OV</span><span>ECO</span></span>
            </div>
            {bowlers.length === 0 ? (
              <div className="text-xs text-slate-500 py-2">No balls yet.</div>
            ) : (
              bowlers.map(([name, s]) => {
                const eco = s.balls ? (s.runs / (s.balls / 6)).toFixed(1) : '0.0';
                return (
                  <div key={name} className="flex items-center justify-between px-2 py-2 text-sm">
                    <span className="font-semibold">{name}</span>
                    <span className="flex gap-4 num text-slate-200">
                      <span className="font-bold">{s.wickets}-{s.runs}</span>
                      <span>{(s.balls / 6).toFixed(1)}</span>
                      <span>{eco}</span>
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* over strip */}
        <div className="mt-5 flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-widest text-slate-500 mr-1">
            OVER {currentOver}
          </span>
          {Array.from({ length: 6 }).map((_, i) => {
            const b = lastOverBalls[i];
            if (!b) {
              return (
                <span
                  key={i}
                  className="h-8 w-8 rounded-full border border-dashed border-white/10"
                />
              );
            }
            const label = b.wicket ? 'W' : b.extra ? b.extra[0].toUpperCase() : String(b.runs);
            const tone = b.wicket
              ? 'bg-red-500/20 text-red-300 border-red-500/40'
              : b.runs >= 6
              ? 'bg-brand-violet/20 text-brand-violet border-brand-violet/40'
              : b.runs >= 4
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              : 'bg-ink-700 text-slate-200 border-white/10';
            return (
              <span
                key={i}
                className={`h-8 w-8 rounded-full border flex items-center justify-center text-xs font-bold num ${tone}`}
              >
                {label}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function MiniStat({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div className="rounded-xl bg-ink-800/80 border border-white/[0.06] px-3 py-2">
      <div className="text-[9px] uppercase tracking-widest text-slate-500">{label}</div>
      <div className="text-lg font-black num">{value}</div>
    </div>
  );
}