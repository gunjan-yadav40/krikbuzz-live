import { Router, Request, Response } from 'express';
import { getLeaderboard } from '../services/predictions';

const router = Router();

router.get('/:id/leaderboard', async (req: Request, res: Response) => {
  const leaderboard = await getLeaderboard(req.params.id);
  res.json({ leaderboard });
});

export default router;