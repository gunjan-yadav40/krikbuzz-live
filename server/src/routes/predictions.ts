import { Router, Response } from 'express';
import { z } from 'zod';
import { requireAuth, AuthedRequest } from '../middleware/auth';
import {
  createPrediction,
  BUCKETS,
  Bucket,
} from '../services/predictions';

const router = Router();

const bodySchema = z.object({
  innings: z.coerce.number().int().positive(),
  over: z.coerce.number().int().nonnegative(),
  bucket: z.enum(['0-5', '6-10', '11+']),
});

router.post(
  '/:id/predictions',
  requireAuth,
  async (req: AuthedRequest, res: Response) => {
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'invalid body', details: parsed.error.flatten() });
      return;
    }
    const bucket = parsed.data.bucket as Bucket;
    if (!BUCKETS.includes(bucket)) {
      res.status(400).json({ error: 'bad bucket' });
      return;
    }
    const result = await createPrediction({
      matchId: req.params.id,
      userId: req.user!.id,
      innings: parsed.data.innings,
      over: parsed.data.over,
      bucket,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ prediction: result.prediction });
  }
);

export default router;