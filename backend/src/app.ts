import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { getDatabaseStatus } from './config/database.js';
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
import { AppError } from './utils/apiResponse.js';

export function createApp() {
  const app = express();

  // Trust Render / Cloudflare reverse proxy so HTTPS headers and cookies behave accurately
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.frontendUrls.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new AppError(`Origin ${origin} not allowed by CORS`, 403));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );
  app.use(express.json({ limit: '5mb' }));
  app.use(cookieParser());

  // Lightweight liveness health check (no DB query, no secrets, no auth)
  app.get('/api/health', (_req, res) => {
    const timestamp = new Date().toISOString();
    console.log(`[HEALTH] Ping ok at ${timestamp}`);
    res.status(200).json({
      success: true,
      status: 'healthy',
      service: 'productivity-tracker-api',
      timestamp,
    });
  });

  // Separate readiness probe checking live MongoDB connection state
  app.get('/api/ready', (_req, res) => {
    const db = getDatabaseStatus();
    res.status(db.connected ? 200 : 503).json({
      success: db.connected,
      status: db.connected ? 'ready' : 'unavailable',
      database: db.state,
      timestamp: new Date().toISOString(),
    });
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

  console.log('[SERVER] Express application initialized.');
  return app;
}
