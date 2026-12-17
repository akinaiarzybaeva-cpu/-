import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { env } from './config/env.js';
import { storageMode, UPLOADS_DIR } from './services/storage.service.js';
import routes from './routes/index.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  // Сколько прокси стоит перед сервером: 1 — один (Render); 2 — Vercel (/api) + Render
  app.set('trust proxy', env.TRUST_PROXY);

  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
  app.use(express.json({ limit: '1mb' }));

  // Общее ограничение частоты запросов к API
  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 500,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { message: 'Слишком много запросов. Повторите попытку позже.' },
    }),
  );

  // Локальные загрузки (только в разработке без Cloudinary). Файлы — только изображения, без листинга каталогов.
  if (storageMode === 'local') {
    app.use(
      '/uploads',
      helmet.crossOriginResourcePolicy({ policy: 'cross-origin' }),
      express.static(UPLOADS_DIR, { index: false, dotfiles: 'deny', maxAge: '7d' }),
    );
  }

  app.use('/api', routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
