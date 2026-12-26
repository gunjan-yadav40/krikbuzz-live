import { Router, Response } from 'express';
import { pool } from '../db/pool';
import { requireAuth, AuthedRequest } from '../middleware/auth';
import { moderate } from '../ai/moderation';
import { chatRateLimiter } from '../services/rateLimit';
import { broadcastChat } from '../ws/hub';
import { z } from 'zod';

const router = Router();

const bodySchema = z.object({ text: z.string().min(1).max(500) });

router.post(
  '/:id/chat',
  requireAuth,
  async (req: AuthedRequest, res: Response) => {
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'invalid body' });
      return;
    }
    const text = parsed.data.text.trim();
    if (!text) {
      res.status(400).json({ error: 'empty message' });
      return;
    }

    if (!chatRateLimiter.allow(req.user!.id)) {
      res.status(429).json({ error: 'rate limited' });
      return;
    }

    const ok = await moderate(text);
    if (!ok) {
      res.status(422).json({ error: 'blocked by moderation' });
      return;
    }

    const { rows } = await pool.query(
      `INSERT INTO chat_messages (match_id, user_id, text)
       VALUES ($1,$2,$3)
       RETURNING id, match_id, user_id, text, created_at`,
      [req.params.id, req.user!.id, text]
    );
    const message = rows[0];
    broadcastChat(req.params.id, message);
    res.status(201).json({ message });
  }
);

export default router;