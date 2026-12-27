import type { User, SocketStatus } from '../types/api';

interface Props {
  user: User | null;
  status: SocketStatus;
  lastSeq: number;
  scoreLine: string;
  onLogin: () => void;
  onLogout: () => void;
}

export function TopBar({ user, status, lastSeq, scoreLine, onLogin, onLogout }: Props): JSX.Element {
  const live = status === 'live';
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-ink-950/80 backdrop-blur-xl">
      <div className="max-w-[1400px] mx-auto flex items-center gap-4 px-4 h-14">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-brand-grad flex items-center justify-center shadow-glowCyan">
            <span className="text-white font-black text-sm">K</span>
          </div>
          <span className="font-black tracking-tight text-[15px]">
            Krikbuzz <span className="bg-brand-grad bg-clip-text text-transparent">Live</span>
          </span>
          <span className="hidden sm:inline chip bg-ink-800 text-slate-400 border border-white/10">
            SIMULATED DEMO
          </span>
        </div>

        {/* Live score ticker */}
        <div className="hidden md:flex items-center gap-2 ml-2 text-xs text-slate-300 num">
          <span className="text-base">🇮🇳</span>
          <span className="font-bold">IND</span>
          <span className="text-slate-500">v</span>
          <span className="text-base">🇵🇰</span>
          <span className="font-bold">PAK</span>
          <span className="text-slate-200 font-semibold">{scoreLine}</span>
        </div>

        <div className="flex-1" />

        {/* Right controls */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-ink-800/70 border border-white/10 px-3 py-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                live ? 'bg-emerald-400 animate-pulseDot' : 'bg-amber-400 animate-pulseDot'
              }`}
            />
            <span className="text-[11px] font-bold tracking-wider text-slate-300">
              {live ? 'LIVE' : status === 'connecting' ? 'CONNECTING' : `REPLAY seq ${lastSeq}`}
            </span>
          </div>

          {user ? (
            <button
              onClick={onLogout}
              className="flex items-center gap-2 rounded-full bg-ink-800 hover:bg-ink-700 border border-white/10 pl-1 pr-3 py-1"
            >
              <span className="h-6 w-6 rounded-full bg-brand-grad flex items-center justify-center text-[10px] font-black">
                {user.name.charAt(0).toUpperCase()}
              </span>
              <span className="text-xs text-slate-300 max-w-[80px] truncate">{user.name}</span>
            </button>
          ) : (
            <button onClick={onLogin} className="grad-btn px-4 py-1.5 text-xs">
              Log in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}