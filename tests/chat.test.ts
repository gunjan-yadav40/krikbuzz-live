import { describe, it, expect, beforeAll } from 'vitest';

const BASE = 'http://localhost:4000';
let token = '';

async function signup(): Promise<string> {
  const email = `chat${Date.now()}-${Math.floor(Math.random() * 1e6)}@x.com`;
  const r = await fetch(`${BASE}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'secret1', name: 'Chatter' }),
  });
  const body = await r.json();
  return body.token as string;
}

describe('chat', () => {
  beforeAll(async () => {
    token = await signup();
  });

  it('blocks abuse with 422', async () => {
    const r = await fetch(`${BASE}/api/matches/demo/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text: 'you are stupid' }),
    });
    expect(r.status).toBe(422);
  });

  it('rate limits after 5 messages in 10s', async () => {
    const t = await signup();
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const r = await fetch(`${BASE}/api/matches/demo/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${t}`,
        },
        body: JSON.stringify({ text: `clean message ${i}` }),
      });
      statuses.push(r.status);
    }
    expect(statuses.slice(0, 5).every((s) => s === 201)).toBe(true);
    expect(statuses[5]).toBe(429);
  });
});