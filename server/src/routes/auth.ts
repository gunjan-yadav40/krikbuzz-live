import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { createUser, verifyLogin } from '../services/users';

const router = Router();

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/signup', async (req: Request, res: Response) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'invalid body', details: parsed.error.flatten() });
    return;
  }
  try {
    const { user, token } = await createUser(
      parsed.data.email,
      parsed.data.password,
      parsed.data.name
    );
    res.status(201).json({ token, user });
  } catch (e: unknown) {
    const err = e as { code?: string };
    if (err.code === '23505') {
      res.status(409).json({ error: 'email already exists' });
      return;
    }
    throw e;
  }
});

router.post('/login', async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'invalid body' });
    return;
  }
  const result = await verifyLogin(parsed.data.email, parsed.data.password);
  if (!result) {
    res.status(401).json({ error: 'invalid credentials' });
    return;
  }
  res.json(result);
});

export default router;
