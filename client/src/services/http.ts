const BASE: string = import.meta.env.VITE_API_URL ?? '';

export interface ApiError {
  status: number;
  message: string;
}

export function getToken(): string | null {
  return localStorage.getItem('kb_token');
}

export function setToken(t: string | null): void {
  if (t) localStorage.setItem('kb_token', t);
  else localStorage.removeItem('kb_token');
}

export async function api<T>(
  path: string,
  opts: RequestInit = {}
): Promise<T> {
  const headers = new Headers(opts.headers);
  headers.set('Content-Type', 'application/json');
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(`${BASE}${path}`, { ...opts, headers });
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    const errObj = data as { error?: string } | null;
    const err: ApiError = {
      status: res.status,
      message: errObj?.error ?? res.statusText,
    };
    throw err;
  }
  return data as T;
}

export function wsUrl(path: string): string {
  const base = import.meta.env.VITE_API_URL as string | undefined;
  if (base && base.length > 0) {
    const u = new URL(base);
    const proto = u.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${u.host}${path}`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}${path}`;
}