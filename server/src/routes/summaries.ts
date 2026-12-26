import { Router, Request, Response, NextFunction } from 'express';
import { getSummaries } from '../services/summaries';

const router = Router();

router.get('/:id/summaries', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const summaries = await getSummaries(req.params.id);
    res.json({ summaries });
  } catch (err) {
    next(err);
  }
});

export default router;
