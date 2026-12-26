import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db/pool';
import { env } from '../config/env';
import { User, Role } from '../types/domain';

export async function createUser(
  email: string,
  password: string,
  name: string
): Promise<{ user: User; token: string }> {
  const hash = await bcrypt.hash(password, 10);
  const role: Role = email === env.ADMIN_EMAIL ? 'admin' : 'fan';
  const { rows } = await pool.query(
    `INSERT INTO users (email, password_hash, name, role)
     VALUES ($1,$2,$3,$4)
     RETURNING id, email, name, role`,
    [email, hash, name, role]
  );
  const user: User = rows[0];
  return { user, token: signToken(user) };
}

export async function verifyLogin(
  email: string,
  password: string
): Promise<{ user: User; token: string } | null> {
  const { rows } = await pool.query(
    `SELECT id, email, name, role, password_hash FROM users WHERE email=$1`,
    [email]
  );
  const row = rows[0];
  if (!row) return null;
  const ok = await bcrypt.compare(password, row.password_hash);
  if (!ok) return null;
  const user: User = { id: row.id, email: row.email, name: row.name, role: row.role };
  return { user, token: signToken(user) };
}

export function signToken(user: User): string {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: '7d',
  });
}

export function verifyToken(token: string): { id: string; role: Role } | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as { sub: string; role: Role };
    return { id: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}
