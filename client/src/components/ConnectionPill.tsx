import type { SocketStatus } from '../types/api';

interface Props {
  status: SocketStatus;
  lastSeq: number;
}

export function ConnectionPill({ status, lastSeq }: Props): JSX.Element {
  const config = {
    live: { dot: 'bg-lime-400', text: 'text-lime-300', label: 'LIVE', ring: 'shadow-glow' },
    connecting: { dot: 'bg-amber-400 animate-pulseDot', text: 'text-amber-300', label: 'CONNECTING', ring: '' },
    reconnecting: { dot: 'bg-red-500 animate-pulseDot', text: 'text-red-300', label: `REPLAYING · seq ${lastSeq}`, ring: '' },
  }[status];

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center gap-2 rounded-full bg-pitch-900/90 border border-pitch-700 px-3 py-1.5 ${config.ring}`}
    >
      <span className={`h-2 w-2 rounded-full ${config.dot}`} />
      <span className={`text-[10px] font-bold tracking-widest ${config.text}`}>
        {config.label}
      </span>
    </div>
  );
}