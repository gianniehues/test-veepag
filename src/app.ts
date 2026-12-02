import express from 'express';
import { z } from 'zod';
import { databaseRoundTrip } from './db/healthcheck.js';
import { apiRouter } from './routes.js';
import { errorHandler, notFoundHandler } from './shared/middlewares/error-handler.js';

// Mensagens de validação do zod em português.
z.config(z.locales.ptBR());

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/health/db', async (_req, res) => {
    try {
      res.json(await databaseRoundTrip());
    } catch (err) {
      res.status(503).json({ db: 'postgres', ok: false, error: (err as Error).message });
    }
  });

  app.use('/api', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
