import express from 'express';
import { ENV } from './config/env.ts';
import { getDbMode } from './db/store.ts';
import { authRouter } from './routes/authRoutes.ts';
import { listingRouter } from './routes/listingRoutes.ts';
import { inquiryRouter } from './routes/inquiryRoutes.ts';
import { uploadRouter } from './routes/uploadRoutes.ts';
import { auctionRouter } from './routes/auctionRoutes.ts';
import { adminRouter } from './routes/adminRoutes.ts';
import { contactRouter } from './routes/contactRoutes.ts';
import { catalogueRouter } from './routes/catalogueRoutes.ts';
import { enterpriseRouter } from './routes/enterpriseRoutes.ts';
import { monetizationRouter } from './routes/monetizationRoutes.ts';
import { ecosystemRouter } from './routes/ecosystemRoutes.ts';

export function createApiApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '18mb' }));

  // Basic CSRF origin guard for cookie-authenticated state-changing requests
  app.use('/api', (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      next();
      return;
    }
    const hasBearer =
      typeof req.headers.authorization === 'string' &&
      req.headers.authorization.startsWith('Bearer ');
    const hasCookie =
      typeof req.headers.cookie === 'string' && req.headers.cookie.includes('gea_session=');
    if (!hasBearer && hasCookie) {
      const origin = req.headers.origin || req.headers.referer;
      const host = req.headers.host;
      if (origin && host) {
        try {
          const originHost = new URL(origin).host;
          if (originHost !== host) {
            res.status(403).json({ message: 'Cross-origin mutation blocked.' });
            return;
          }
        } catch {
          res.status(403).json({ message: 'Invalid request origin.' });
          return;
        }
      }
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'global-e-auction',
      mode: ENV.isProd ? 'production' : 'development',
      dbMode: getDbMode(),
      freeMarketplaceLaunch: ENV.freeMarketplaceLaunch,
    });
  });

  app.use('/api', authRouter);
  app.use('/api', listingRouter);
  app.use('/api', inquiryRouter);
  app.use('/api', uploadRouter);
  app.use('/api', auctionRouter);
  app.use('/api', adminRouter);
  app.use('/api', contactRouter);
  app.use('/api', catalogueRouter);
  app.use('/api', enterpriseRouter);
  app.use('/api', monetizationRouter);
  app.use('/api', ecosystemRouter);

  return app;
}
