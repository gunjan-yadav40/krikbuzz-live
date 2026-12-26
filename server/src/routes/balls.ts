import { Router, Request, Response } from 'express';
import { getBallsSince } from '../services/balls';
import { summarize } from '../services/scoring';

const router = Router();

router.get('/:id/balls', async (req: Request, res: Response) => {
  const sinceRaw = req.query.since;
  const since =
    typeof sinceRaw === 'string' && sinceRaw.length > 0
      ? Math.max(0, Number.parseInt(sinceRaw, 10) || 0)
      : 0;
  const balls = await getBallsSince(req.params.id, since);
  const scorecard = summarize(balls);
  res.json({ balls, scorecard });
});

export default router;
