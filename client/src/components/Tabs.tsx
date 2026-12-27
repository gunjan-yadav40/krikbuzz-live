interface Tab<T extends string> {
  key: T;
  label: string;
  icon?: string;
}

interface Props<T extends string> {
  tabs: Tab<T>[];
  active: T;
  onChange: (k: T) => void;
}

export function Tabs<T extends string>({ tabs, active, onChange }: Props<T>): JSX.Element {
  return (
    <div className="glass-soft flex p-1">
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <button
            key={t.key}
            onClick={() => onChange(t.key)}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition-all ${
              on ? 'bg-brand-grad text-white shadow-glowCyan' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.icon ? `${t.icon} ` : ''}{t.label}
          </button>
        );
      })}
    </div>
  );
}