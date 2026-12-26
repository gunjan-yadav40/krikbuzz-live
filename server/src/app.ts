import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import healthRouter from './routes/health';
import authRouter from './routes/auth';
import matchesRouter from './routes/matches';
import ballsRouter from './routes/balls';
import predictionsRouter from './routes/predictions';
import leaderboardRouter from './routes/leaderboard';
import chatRouter from './routes/chat';
import askRouter from './routes/ask';
import summariesRouter from './routes/summaries';
import { notFound } from './middleware/notFound';
import { errorHandler } from './middleware/errorHandler';

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/matches', matchesRouter);
  app.use('/api/matches', ballsRouter);
  app.use('/api/matches', predictionsRouter);
  app.use('/api/matches', leaderboardRouter);
  app.use('/api/matches', chatRouter);
  app.use('/api/matches', askRouter);
  app.use('/api/matches', summariesRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
