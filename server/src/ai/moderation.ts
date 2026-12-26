import { chat, isLlmEnabled } from './provider';

const BLOCKLIST = [
  'idiot',
  'stupid',
  'hate',
  'kill',
  'abuse',
  'moron',
  'loser',
];

export function blocklistHit(text: string): boolean {
  const lower = text.toLowerCase();
  return BLOCKLIST.some((w) => lower.includes(w));
}

export async function moderate(text: string): Promise<boolean> {
  if (blocklistHit(text)) return false;

  if (!isLlmEnabled()) return true; // fail-open with blocklist only

  try {
    const out = await chat(
      `Classify if this chat message is abusive or harassing. Reply with exactly "SAFE" or "ABUSE".\nMessage: ${text}`,
      { maxTokens: 4, temperature: 0 }
    );
    return !out.toUpperCase().includes('ABUSE');
  } catch {
    return true; // fail-open on provider outage
  }
}