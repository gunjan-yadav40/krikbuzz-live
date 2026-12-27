import { useState } from 'react';
import { api, type ApiError } from '../services/http';
import type { Ball, User } from '../types/api';
import { currentOver, inningsBalls, latestInnings, totalRuns } from '../services/scoring';
import { useToast } from './Toasts';

interface Props {
  matchId: string;
  balls: Ball[];
  user: User | null;
  onNeedAuth: () => void;
}

const BUCKETS = ['0-5', '6-10', '11+'] as const;
type Bucket = (typeof BUCKETS)[number];

export function PredictionCard({ matchId, balls, user, onNeedAuth }: Props): JSX.Element {
  const [pending, setPending] = useState<Bucket | null>(null);
  const [picked, setPicked] = useState<Bucket | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const toast = useToast();

  const innings = latestInnings(balls);
  const ib = inningsBalls(balls, innings);
  const nextOver = currentOver(ib);
  const key = `${innings}-${nextOver}`;
  const already = done[key] === true;
  const prevOverRuns = ib.filter((b) => b.over === nextOver - 1 && b.extra !== 'wide' && b.extra !== 'noball');
  const runsSoFar = totalRuns(prevOverRuns);

  const submit = async (): Promise<void> => {
    if (!picked) return;
    if (!user) { onNeedAuth(); return; }
    setPending(picked);
    try {
      await api(`/api/matches/${encodeURIComponent(matchId)}/predictions`, {
        method: 'POST',
        body: JSON.stringify({ innings, over: nextOver, bucket: picked }),
      });
      setDone((p) => ({ ...p, [key]: true }));
      toast.push('success', `Locked ${picked} for over ${nextOver}`);
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 401) onNeedAuth();
      else toast.push('error', err.message || 'prediction failed');
    } finally {
      setPending(null);
    }
  };

  return (
    <section className="glass p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-black">
          Predict Over {nextOver} runs · Innings {innings}
        </h2>
        <span className="chip bg-ink-800 text-slate-400 border border-white/10">
          INNINGS {innings}
        </span>
      </div>
      <p className="mt-1 text-xs text-slate-400">
        10 pts exact · 3 pts neighbouring bucket · 0 otherwise. Locks before ball 1.
      </p>

      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {BUCKETS.map((b) => (
          <button
            key={b}
            disabled={already || pending !== null}
            onClick={() => setPicked(b)}
            className={`rounded-xl border py-3.5 text-center transition-all active:scale-95 ${
              picked === b
                ? 'bg-brand-cyan/15 border-brand-cyan/60 text-brand-cyan'
                : 'bg-ink-800/60 border-white/10 hover:border-white/20 text-slate-100'
            }`}
          >
            <div className="text-xl font-black num">{b}</div>
          </button>
        ))}
      </div>

      <button
        disabled={!picked || already || pending !== null}
        onClick={() => void submit()}
        className="grad-btn w-full mt-3 py-3 text-sm"
      >
        {already ? 'Prediction Locked' : pending ? 'Locking…' : 'Lock Prediction'}
      </button>

      {runsSoFar > 0 && (
        <div className="mt-3 text-[11px] text-slate-500">
          Over {nextOver - 1} scored {runsSoFar} runs.
        </div>
      )}
    </section>
  );
}