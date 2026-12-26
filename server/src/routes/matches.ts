import { Router, Request, Response } from 'express';
import { listMatches } from '../services/balls';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  const matches = await listMatches();
  res.json({ matches });
});

export default router;
