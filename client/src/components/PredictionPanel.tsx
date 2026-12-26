import { useState } from 'react';
import { api, type ApiError } from '../services/http';
import type { Ball, User } from '../types/api';
import { currentOver, inningsBalls, latestInnings } from '../services/scoring';
import { useToast } from './Toasts';

interface Props {
  matchId: string;
  balls: Ball[];
  user: User | null;
  onNeedAuth: () => void;
}

const BUCKETS = [
  { key: '0-5', label: '0–5', hint: 'Low' },
  { key: '6-10', label: '6–10', hint: 'Mid' },
  { key: '11+', label: '11+', hint: 'Big' },
] as const;

type Bucket = (typeof BUCKETS)[number]['key'];

export function PredictionPanel({
  matchId,
  balls,
  user,
  onNeedAuth,
}: Props): JSX.Element {
  const [pending, setPending] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const toast = useToast();

  const innings = latestInnings(balls);
  const ib = inningsBalls(balls, innings);
  const nextOver = currentOver(ib);
  const key = `${innings}-${nextOver}`;
  const already = done[key] === true;

  const submit = async (bucket: Bucket): Promise<void> => {
    if (!user) {
      onNeedAuth();
      return;
    }
    setPending(bucket);
    try {
      await api(`/api/matches/${encodeURIComponent(matchId)}/predictions`, {
        method: 'POST',
        body: JSON.stringify({ innings, over: nextOver, bucket }),
      });
      setDone((prev) => ({ ...prev, [key]: true }));
      toast.push('success', `Locked ${bucket} for over ${nextOver}`);
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 401) onNeedAuth();
      else toast.push('error', err.message || 'prediction failed');
    } finally {
      setPending(null);
    }
  };

  return (
    <section aria-label="Predict next over" className="card p-5">
      <div className="flex items-center justify-between">
        <h2 className="card-title">Predict over {nextOver}</h2>
        <span className="text-[10px] text-slate-500">10 pts exact · 3 pts near</span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {BUCKETS.map((b) => (
          <button
            key={b.key}
            type="button"
            disabled={already || pending !== null}
            onClick={() => void submit(b.key)}
            className="group rounded-xl bg-pitch-800 hover:bg-lime-500/10 border border-pitch-700 hover:border-lime-400/50 py-3 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <div className="text-lg font-black tabular text-slate-100 group-hover:text-lime-300">
              {pending === b.key ? '…' : b.label}
            </div>
            <div className="text-[10px] uppercase tracking-widest text-slate-500">
              {b.hint}
            </div>
          </button>
        ))}
      </div>

      {already && (
        <p className="mt-3 text-xs text-lime-400/80 flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-lime-400" />
          Prediction locked for this over
        </p>
      )}
    </section>
  );
}