import type { InningsSummary } from '../types/api';

interface Props {
  data: InningsSummary;
  oversLine: string;
}

export function InningsRecapCard({ data, oversLine }: Props): JSX.Element {
  const label = data.innings === 1 ? '1ST INNINGS SUMMARY' : 'INNINGS SUMMARY';
  return (
    <section className="glass relative overflow-hidden p-5">
      <div className="pointer-events-none absolute -top-16 -right-10 h-40 w-40 rounded-full bg-brand-violet/15 blur-3xl" />
      <div className="relative">
        <div className="flex items-center gap-2">
          <span className="chip bg-brand-grad text-white">{label}</span>
          <span className="chip bg-ink-800 text-slate-400 border border-white/10">
            PREVIOUS INNINGS
          </span>
          <span className="ml-auto text-xs text-slate-400 num">{oversLine}</span>
        </div>
        <p className="mt-3 text-[15px] font-semibold text-slate-100">{data.summary}</p>
        <ol className="mt-3 space-y-2">
          {data.highlights.map((h, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-slate-300">
              <span className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-ink-800 border border-white/10 flex items-center justify-center text-[10px] font-bold text-slate-400">
                {i + 1}
              </span>
              {h}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}