import { useEffect, useRef } from 'react';
import type { Ball } from '../types/api';

interface Props {
  balls: Ball[];
  commentaryBySeq: Record<number, string>;
}

export function BallFeed({ balls, commentaryBySeq }: Props): JSX.Element {
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // disabled viewport scrollIntoView to prevent hijacking scroll while reading/asking AI
  }, [balls.length]);

  return (
    <section aria-label="Ball by ball feed" className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="card-title">Ball-by-ball</h2>
        <span className="text-[10px] text-slate-500 tabular">{balls.length} balls</span>
      </div>

      {balls.length === 0 ? (
        <div className="py-10 text-center">
          <div className="mx-auto mb-3 h-10 w-10 rounded-full border-2 border-dashed border-pitch-700 animate-pulseDot" />
          <p className="text-sm text-slate-500">Waiting for the first ball…</p>
        </div>
      ) : (
        <ol className="space-y-2 max-h-96 overflow-y-auto pr-1 scroll-smooth">
          {balls.map((b) => {
            const commentary = commentaryBySeq[b.seq] ?? b.commentary ?? null;
            return (
              <li
                key={b.seq}
                className="group rounded-xl bg-pitch-950/60 border border-pitch-700/40 px-3 py-2.5 animate-riseIn hover:border-lime-400/30 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-[11px] text-slate-500 tabular w-8">
                    {b.over}.{b.ball_in_over}
                  </span>
                  <span
                    className={`inline-flex items-center justify-center min-w-[2.25rem] h-7 rounded-lg px-2 text-xs font-black tabular ${
                      b.wicket
                        ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                        : b.runs >= 6
                        ? 'bg-lime-500/20 text-lime-300 border border-lime-500/40'
                        : b.runs >= 4
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : b.extra
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-pitch-800 text-slate-300'
                    }`}
                  >
                    {b.wicket ? 'W' : b.extra ? b.extra.toUpperCase() : b.runs}
                  </span>
                  <span className="text-xs text-slate-400 truncate">{b.striker ?? ''}</span>
                </div>
                {commentary && (
                  <p className="mt-1.5 pl-10 text-xs italic text-lime-200/70 leading-relaxed">
                    “{commentary}”
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
      <div ref={endRef} />
    </section>
  );
}