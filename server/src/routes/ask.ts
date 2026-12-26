import { Router, Response } from 'express';
import { z } from 'zod';
import { requireAuth, AuthedRequest } from '../middleware/auth';
import { answer } from '../ai/ask';

const router = Router();

const bodySchema = z.object({ question: z.string().min(1).max(300) });

router.post(
  '/:id/ask',
  requireAuth,
  async (req: AuthedRequest, res: Response) => {
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'question required' });
      return;
    }
    const reply = await answer(req.params.id, parsed.data.question);
    res.json({ answer: reply });
  }
);

export default router;