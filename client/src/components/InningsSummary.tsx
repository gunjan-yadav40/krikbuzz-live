interface Props {
  innings: number;
  summary: string;
  highlights: string[];
}

export function InningsSummary({ innings, summary, highlights }: Props): JSX.Element {
  return (
    <section
      aria-label={`Innings ${innings} summary`}
      className="card relative overflow-hidden p-5 animate-riseIn"
    >
      <div className="pointer-events-none absolute -top-16 -right-10 h-40 w-40 rounded-full bg-lime-500/10 blur-3xl" />
      <div className="relative">
        <div className="flex items-center gap-2 mb-2">
          <span className="rounded-full bg-lime-500/20 border border-lime-400/40 px-2.5 py-0.5 text-[10px] font-bold tracking-widest text-lime-300">
            INNINGS {innings} · SUMMARY
          </span>
        </div>
        <p className="text-sm text-slate-100 leading-relaxed">{summary}</p>
        <ul className="mt-3 space-y-1.5">
          {highlights.map((h, i) => (
            <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-lime-400 shrink-0" />
              {h}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}