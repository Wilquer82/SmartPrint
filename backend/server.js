import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import clientRoutes from './routes/clients.js';
import orderRoutes from './routes/orders.js';
import payableRoutes from './routes/payables.js';
import dashboardRoutes from './routes/dashboard.js';
import productRoutes from './routes/products.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function createApp({ demoMode = process.env.DEMO_MODE === 'true' } = {}) {
  const app = express();
  const allowedOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(cors({
    origin: allowedOrigins.length ? (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Origem não autorizada'));
    } : true,
  }));
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use(morgan('dev'));

  app.get('/api/health', (req, res) => res.json({
    ok: true,
    app: 'Demo API',
    mode: demoMode ? 'demo' : 'production',
  }));

  if (demoMode) {
    app.use('/api', (req, res) => res.status(404).json({ message: 'Rota indisponível no modo de demonstração.' }));
  } else {
    app.use('/api/auth', authRoutes);
    app.use('/api/clients', clientRoutes);
    app.use('/api/orders', orderRoutes);
    app.use('/api/payables', payableRoutes);
    app.use('/api/dashboard', dashboardRoutes);
    app.use('/api/products', productRoutes);
  }

  app.use((err, req, res, next) => {
    console.error(err);
    if (res.headersSent) return next(err);
    res.status(err.status || 500).json({ message: 'Erro interno do servidor' });
  });

  return app;
}

const isMainModule = process.argv[1]
  && fileURLToPath(import.meta.url).toLowerCase() === path.resolve(process.argv[1]).toLowerCase();

if (isMainModule) {
  const app = createApp();
  const port = process.env.PORT || 5000;
  const start = () => app.listen(port, () => console.log(`API rodando na porta ${port}`));

  if (process.env.DEMO_MODE === 'true') {
    start();
  } else {
    connectDB().then(start);
  }
}
