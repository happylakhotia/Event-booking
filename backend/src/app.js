import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { cache } from './lib/redis.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { bookingsRouter } from './modules/bookings/bookings.routes.js';
import { eventsRouter } from './modules/events/events.routes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());

  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.use(
    cors({
      origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
    })
  );

  app.use(express.json());

  app.get('/', (_req, res) => {
    res.status(200).json({
      data: {
        service: 'Event Booking REST API',
        status: 'ok',
        health: '/health',
      },
    });
  });

  app.get('/health', (_req, res) => {
    res.status(200).json({
      data: {
        status: 'ok',
        cache: cache.isEnabled ? 'enabled' : 'disabled',
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/events', eventsRouter);
  app.use('/api/bookings', bookingsRouter);

  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
        details: [],
      },
    });
  });

  app.use(errorHandler);

  return app;
}

const app = createApp();

export default app;
