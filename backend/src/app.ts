import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import analysisRoutes from './routes/analysisRoutes.js';
import authRoutes from './routes/authRoutes.js';
import bootstrapRoutes from './routes/bootstrapRoutes.js';
import calendarRoutes from './routes/calendarRoutes.js';
import dietRoutes from './routes/dietRoutes.js';
import fitnessRoutes from './routes/fitnessRoutes.js';
import groceriesRoutes from './routes/groceriesRoutes.js';
import {
  habitsRouter,
  remindersRouter,
  rulesRouter,
} from './routes/lifeRoutes.js';
import moneyRoutes from './routes/moneyRoutes.js';
import notebookRoutes from './routes/notebookRoutes.js';
import selfCareRoutes from './routes/selfCareRoutes.js';
import todayRoutes from './routes/todayRoutes.js';
import workRoutes from './routes/workRoutes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.frontendUrl,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '5mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({ success: true, message: 'API is healthy', data: { status: 'ok' } });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api', bootstrapRoutes);
  app.use('/api/today', todayRoutes);
  app.use('/api/work', workRoutes);
  app.use('/api/calendar', calendarRoutes);
  app.use('/api/groceries', groceriesRoutes);
  app.use('/api/diet', dietRoutes);
  app.use('/api/self-care', selfCareRoutes);
  app.use('/api/fitness', fitnessRoutes);
  app.use('/api/notebook', notebookRoutes);
  app.use('/api/money', moneyRoutes);
  app.use('/api/habits', habitsRouter);
  app.use('/api/reminders', remindersRouter);
  app.use('/api/rules', rulesRouter);
  app.use('/api/analysis', analysisRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
