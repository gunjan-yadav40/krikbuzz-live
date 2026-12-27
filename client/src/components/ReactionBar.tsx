interface Props {
  onReact: (kind: string) => void;
}

const REACTIONS = [
  { key: 'four', label: '4 Four', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
  { key: 'six', label: '6 Six', cls: 'bg-brand-blue/20 text-brand-blue border-brand-blue/40' },
  { key: 'wicket', label: 'W Wicket', cls: 'bg-red-500/15 text-red-300 border-red-500/40' },
  { key: 'fire', label: '🔥 Fire', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
];

export function ReactionBar({ onReact }: Props): JSX.Element {
  return (
    <div className="glass flex items-center justify-between px-4 py-2.5">
      <div className="flex items-center gap-2">
        {REACTIONS.map((r) => (
          <button
            key={r.key}
            onClick={() => onReact(r.label)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-all active:scale-95 ${r.cls}`}
          >
            {r.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1.5 text-xs text-slate-400">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        Live reactions
      </div>
    </div>
  );
}