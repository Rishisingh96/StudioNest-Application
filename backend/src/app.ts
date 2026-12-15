import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import fs from 'fs';
import { env } from './config/env';
import { errorHandler } from './middleware/error.middleware';
import { apiLimiter } from './middleware/rateLimit.middleware';

// Import module routers
import authRoutes from './modules/auth/auth.routes';
import productRoutes from './modules/products/product.routes';
import orderRoutes from './modules/orders/order.routes';
import paymentRoutes from './modules/payments/payment.routes';
import analyticsRoutes from './modules/analytics/analytics.routes';
import studioRoutes from './modules/studio/studio.routes';
import albumRoutes from './modules/albums/album.routes';
import albumCheckoutRoutes from './modules/albums/albumCheckout.routes';
import albumOrderRoutes from './modules/albums/albumOrder.routes';
import albumImageRoutes from './modules/albums/albumImage.routes';
import albumJsonRoutes from './modules/albums/albumJson.routes';
import chatRoutes from './modules/chat/chat.routes';

const app: Application = express();

// Trust the CRA dev proxy / reverse proxy headers (required by express-rate-limit for X-Forwarded-For)
app.set('trust proxy', 1);

// Security HTTP headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS configuration
const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  env.FRONTEND_URL,
].filter(Boolean) as string[];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or same-origin)
      if (!origin || allowedOrigins.includes(origin) || env.NODE_ENV === 'development') {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: true,
  })
);

// Body parsers
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Serve static uploads
const uploadsPath = path.resolve(process.cwd(), 'uploads');
app.use('/uploads', express.static(uploadsPath));

// Global API rate limiter across all endpoints
app.use('/api', apiLimiter);

// API Route Mounts (100% backward compatible)
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders/document', studioRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/upload', studioRoutes);
app.use('/api/albums', albumRoutes);
app.use('/api/order', albumCheckoutRoutes);
app.use('/api/album-orders', albumOrderRoutes);
app.use('/api/album-images', albumImageRoutes);
app.use('/api/album-json', albumJsonRoutes);
app.use('/api/chat', chatRoutes);

// Health check / base route
if (env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), '../frontend/build/index.html'))) {
  const buildPath = path.resolve(process.cwd(), '../frontend/build');
  app.use(express.static(buildPath));

  app.get('/{*splat}', (_req: Request, res: Response) => {
    res.sendFile(path.resolve(buildPath, 'index.html'));
  });
} else {
  app.get('/', (_req: Request, res: Response) => {
    res.send('StudioNest API is running in Development mode...');
  });
}

// Global error handler (must be registered last)
app.use(errorHandler);

export default app;
