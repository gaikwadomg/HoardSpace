import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { apiRateLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';

import authRoutes from './modules/auth/auth.routes';
import hoardingsRoutes from './modules/hoardings/hoardings.routes';
import contractsRoutes from './modules/contracts/contracts.routes';
import enquiriesRoutes from './modules/enquiries/enquiries.routes';
import bookingsRoutes from './modules/bookings/bookings.routes';
import paymentsRoutes from './modules/payments/payments.routes';
import reviewsRoutes from './modules/reviews/reviews.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import analyticsRoutes from './modules/analytics/analytics.routes';

export function createApp() {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: env.corsOrigin.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use('/api', apiRateLimiter);

  // Public hoarding image uploads only (private contract PDFs & KYC docs are NOT served statically)
  app.use('/uploads/hoardings', express.static(path.join(env.uploadDir, 'hoardings')));

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'hoardspace-api',
      timezone: env.timezone,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/hoardings', hoardingsRoutes);
  app.use('/api/v1/contracts', contractsRoutes);
  app.use('/api/v1/enquiries', enquiriesRoutes);
  app.use('/api/v1/bookings', bookingsRoutes);
  app.use('/api/v1/payments', paymentsRoutes);
  app.use('/api/v1/reviews', reviewsRoutes);
  app.use('/api/v1/notifications', notificationsRoutes);
  app.use('/api/v1/analytics', analyticsRoutes);

  app.use(errorHandler);
  return app;
}
