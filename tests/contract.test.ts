import { describe, it, expect, beforeAll } from 'vitest';

const BASE = 'http://localhost:4000';

describe('contract', () => {
  beforeAll(async () => {
    const r = await fetch(`${BASE}/api/health`);
    expect(r.ok).toBe(true);
  });

  it('GET /api/health returns literally {"status":"ok"}', async () => {
    const r = await fetch(`${BASE}/api/health`);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ status: 'ok' });
  });

  it('signup returns token + user', async () => {
    const email = `t${Date.now()}@x.com`;
    const r = await fetch(`${BASE}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'secret1', name: 'Test' }),
    });
    expect(r.status).toBe(201);
    const body = await r.json();
    expect(typeof body.token).toBe('string');
    expect(body.user.email).toBe(email);
    expect(body.user.role).toBe('fan');
  });

  it('login fails on wrong password (401)', async () => {
    const r = await fetch(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@x.com', password: 'nope' }),
    });
    expect(r.status).toBe(401);
  });

  it('matches list contains demo', async () => {
    const r = await fetch(`${BASE}/api/matches`);
    const body = await r.json();
    expect(body.matches.some((m: { id: string }) => m.id === 'demo')).toBe(true);
  });

  it('balls endpoint returns { balls } with increasing seq', async () => {
    const r = await fetch(`${BASE}/api/matches/demo/balls?since=0`);
    const body = await r.json();
    expect(Array.isArray(body.balls)).toBe(true);
    const seqs = body.balls.map((b: { seq: number }) => b.seq);
    expect(seqs).toEqual([...seqs].sort((a, b) => a - b));
  });
});
