import { env } from '../config/env';

export interface ChatOpts {
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

async function chatGroq(prompt: string, opts: ChatOpts): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    opts.timeoutMs ?? 8000
  );
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.LLM_MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: opts.temperature ?? 0.4,
        max_tokens: opts.maxTokens ?? 80,
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`groq ${res.status}`);
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return data.choices?.[0]?.message?.content?.trim() ?? '';
  } finally {
    clearTimeout(timeout);
  }
}

async function chatGemini(prompt: string, opts: ChatOpts): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    opts.timeoutMs ?? 8000
  );
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.LLM_MODEL}:generateContent?key=${env.LLM_API_KEY}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: opts.temperature ?? 0.4,
          maxOutputTokens: opts.maxTokens ?? 80,
        },
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`gemini ${res.status}`);
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
  } finally {
    clearTimeout(timeout);
  }
}

export function isLlmEnabled(): boolean {
  return env.LLM_PROVIDER !== 'none' && env.LLM_API_KEY.length > 0;
}

export async function chat(prompt: string, opts: ChatOpts = {}): Promise<string> {
  if (!isLlmEnabled()) throw new Error('llm disabled');
  if (env.LLM_PROVIDER === 'groq') return chatGroq(prompt, opts);
  if (env.LLM_PROVIDER === 'gemini') return chatGemini(prompt, opts);
  throw new Error('unknown llm provider');
}