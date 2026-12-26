import { type FormEvent, useEffect, useRef, useState } from 'react';
import { api, type ApiError } from '../services/http';
import type { ChatMessage, User } from '../types/api';

interface Props {
  matchId: string;
  chats: ChatMessage[];
  user: User | null;
  onNeedAuth: () => void;
}

export function ChatPanel({
  matchId,
  chats,
  user,
  onNeedAuth,
}: Props): JSX.Element {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // disabled viewport scrollIntoView to prevent hijacking scroll while reading/asking AI
  }, [chats.length]);

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!user) {
      onNeedAuth();
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) return;
    setBusy(true);
    setError(null);
    try {
      await api(`/api/matches/${encodeURIComponent(matchId)}/chat`, {
        method: 'POST',
        body: JSON.stringify({ text: trimmed }),
      });
      setText('');
    } catch (err) {
      const e2 = err as ApiError;
      if (e2.status === 401) onNeedAuth();
      else if (e2.status === 422) setError('Message blocked by moderation.');
      else if (e2.status === 429) setError('Slow down — max 5 messages per 10 seconds.');
      else setError(e2.message || 'failed to send');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Fan chat" className="card p-5">
      <h2 className="card-title mb-3">Fan chat</h2>

      <div className="max-h-64 overflow-y-auto space-y-2 mb-3 pr-1">
        {chats.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500">
            Be the first to chat.
          </div>
        ) : (
          chats.map((c) => (
            <div
              key={c.id}
              className="rounded-xl bg-pitch-950/60 px-3 py-2 text-sm animate-riseIn"
            >
              <span className="text-[10px] text-slate-500 tabular mr-2">
                {new Date(c.created_at).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              <span className="text-slate-200">{c.text}</span>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <p className="text-xs text-red-400 mb-2 flex items-center gap-1.5" role="alert">
          <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
          {error}
        </p>
      )}

      <form onSubmit={(e) => void submit(e)} className="flex gap-2">
        <label htmlFor="chat-input" className="sr-only">
          Chat message
        </label>
        <input
          id="chat-input"
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={busy}
          maxLength={500}
          placeholder={user ? 'Say something…' : 'Log in to chat'}
          className="input flex-1"
        />
        <button
          type="submit"
          disabled={busy || !text.trim()}
          className="btn-primary px-4 py-2 text-sm"
        >
          {busy ? '…' : 'Send'}
        </button>
      </form>
    </section>
  );
}