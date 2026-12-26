import { api, setToken, getToken } from './http';
import type { AuthResponse, User } from '../types/api';

export async function signup(
  email: string,
  password: string,
  name: string
): Promise<AuthResponse> {
  const res = await api<AuthResponse>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  });
  setToken(res.token);
  localStorage.setItem('kb_user', JSON.stringify(res.user));
  return res;
}

export async function login(
  email: string,
  password: string
): Promise<AuthResponse> {
  const res = await api<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setToken(res.token);
  localStorage.setItem('kb_user', JSON.stringify(res.user));
  return res;
}

export function logout(): void {
  setToken(null);
  localStorage.removeItem('kb_user');
}

export function loadUser(): User | null {
  if (!getToken()) return null;
  const raw = localStorage.getItem('kb_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}