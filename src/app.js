import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { createBroadcastRouter } from './routes/broadcast.js';
import { authRouter } from './routes/auth.js';

/**
 * @param {import('socket.io').Server} io
 */
export function createApp(io) {
  const app = express();

  app.use(
    cors({
      origin: config.corsOrigin,
      credentials: true,
    }),
  );
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
  });

  app.get('/api/stats', (_req, res) => {
    res.json({
      activeConnections: io.engine.clientsCount,
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/broadcast', createBroadcastRouter(io));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  return app;
}
