import { type FormEvent, useState } from 'react';
import { api, type ApiError } from '../services/http';
import type { User } from '../types/api';

interface Props {
  matchId: string;
  user: User | null;
  onNeedAuth: () => void;
}

export function AskPanel({ matchId, user, onNeedAuth }: Props): JSX.Element {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!user) {
      onNeedAuth();
      return;
    }
    const q = question.trim();
    if (!q) return;
    setBusy(true);
    setError(null);
    setAnswer(null);
    try {
      const res = await api<{ answer: string }>(
        `/api/matches/${encodeURIComponent(matchId)}/ask`,
        { method: 'POST', body: JSON.stringify({ question: q }) }
      );
      setAnswer(res.answer);
      setQuestion('');
    } catch (err) {
      const e2 = err as ApiError;
      if (e2.status === 401) onNeedAuth();
      else setError(e2.message || 'failed to ask');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Ask the match" className="card p-5">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg">✨</span>
        <h2 className="card-title">Ask the match</h2>
      </div>

      <form onSubmit={(e) => void submit(e)} className="flex gap-2">
        <label htmlFor="ask-input" className="sr-only">
          Ask a question
        </label>
        <input
          id="ask-input"
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={busy}
          maxLength={300}
          placeholder="Who is the top scorer?"
          className="input flex-1"
        />
        <button
          type="submit"
          disabled={busy || !question.trim()}
          className="btn-primary px-4 py-2 text-sm"
        >
          {busy ? '…' : 'Ask'}
        </button>
      </form>

      {error && (
        <p className="mt-2 text-xs text-red-400" role="alert">
          {error}
        </p>
      )}

      {busy && (
        <div className="mt-3 space-y-2" aria-busy="true">
          <div className="skeleton h-4 w-3/4" />
          <div className="skeleton h-4 w-1/2" />
        </div>
      )}

      {answer && (
        <div className="mt-3 rounded-xl bg-pitch-950/70 border border-lime-400/20 p-3.5 text-sm text-slate-100 animate-riseIn">
          <span className="text-lime-400 text-xs font-bold mr-1.5">AI</span>
          {answer}
        </div>
      )}
    </section>
  );
}