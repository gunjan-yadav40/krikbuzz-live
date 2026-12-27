import type { Ball } from '../types/api';
import { isLegalBall } from '../services/scoring';

interface Props {
  balls: Ball[];
  commentaryBySeq: Record<number, string>;
}

interface OverGroup {
  innings: number;
  over: number;
  runs: number;
  wickets: number;
  balls: Ball[];
}

function groupByOver(balls: Ball[]): OverGroup[] {
  const map = new Map<string, OverGroup>();
  for (const b of balls) {
    const key = `${b.innings}-${b.over}`;
    let g = map.get(key);
    if (!g) {
      g = { innings: b.innings, over: b.over, runs: 0, wickets: 0, balls: [] };
      map.set(key, g);
    }
    g.balls.push(b);
    if (isLegalBall(b)) g.runs += b.runs;
    if (b.wicket) g.wickets += 1;
  }
  return [...map.values()].sort((a, b) =>
    a.innings === b.innings ? b.over - a.over : b.innings - a.innings
  );
}

export function RichBallFeed({ balls, commentaryBySeq }: Props): JSX.Element {
  const groups = groupByOver(balls);
  if (groups.length === 0) {
    return (
      <div className="glass p-8 text-center text-sm text-slate-500">
        Waiting for the first ball…
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {groups.map((g) => (
        <div key={`${g.innings}-${g.over}`} className="glass overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06] bg-ink-800/40">
            <div className="text-sm font-bold">
              Over {g.over + 1}
              <span className="text-slate-500 font-medium">
                {' '}· {g.runs} runs · {g.wickets} wicket{g.wickets === 1 ? '' : 's'}
              </span>
            </div>
            <span className="chip bg-ink-800 text-slate-400 border border-white/10">
              INN {g.innings}
            </span>
          </div>
          <div>
            {[...g.balls].reverse().map((b) => {
              const commentary = commentaryBySeq[b.seq] ?? b.commentary ?? '';
              const badge = b.wicket ? 'W' : b.extra ? b.extra.toUpperCase() : String(b.runs);
              const tone = b.wicket
                ? 'bg-red-500 text-white'
                : b.runs >= 6
                ? 'bg-brand-violet text-white'
                : b.runs >= 4
                ? 'bg-emerald-500 text-white'
                : 'bg-ink-700 text-slate-200';
              return (
                <div
                  key={b.seq}
                  className={`flex gap-3 px-4 py-3 border-b border-white/[0.04] last:border-0 ${
                    b.wicket ? 'bg-red-500/[0.06] border-l-2 border-l-red-500' : ''
                  }`}
                >
                  <div className="text-[11px] text-slate-500 num w-8 pt-1.5">
                    {b.over}.{b.ball_in_over}
                  </div>
                  <div
                    className={`h-8 w-8 shrink-0 rounded-lg flex items-center justify-center text-xs font-black ${tone}`}
                  >
                    {badge}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-slate-400">
                      {b.bowler ?? 'Bowler'} to{' '}
                      <span className="text-slate-200 font-semibold">{b.striker ?? 'Batter'}</span>
                      {b.wicket && <span className="ml-2 chip bg-red-500/20 text-red-300">OUT</span>}
                    </div>
                    <div className="text-sm text-slate-200 mt-0.5">
                      {commentary || `${b.runs} run${b.runs === 1 ? '' : 's'}`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}