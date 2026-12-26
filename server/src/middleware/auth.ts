import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../services/users';
import { Role } from '../types/domain';

export interface AuthedRequest extends Request {
  user?: { id: string; role: Role };
}

export function requireAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): void {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'invalid token' });
    return;
  }
  req.user = payload;
  next();
}

export function requireAdmin(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): void {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ error: 'admin only' });
    return;
  }
  next();
}
