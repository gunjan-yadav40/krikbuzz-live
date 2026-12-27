interface Props {
  best: number;
  hits: number;
}

export function StreakStrip({ hits }: Props): JSX.Element {
  return (
    <div className="glass flex items-center justify-between px-4 py-3">
      <span className="text-[11px] uppercase tracking-widest text-slate-500">
        ALL-TIME STREAK · BEST · EXACT HITS
      </span>
      <span className="text-sm font-black num">0x · 0x · {hits}</span>
    </div>
  );
}