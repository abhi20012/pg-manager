import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.js';
import { requireAuth } from './middleware/auth.js';
import buildingRoutes from './routes/buildings.js';
import roomRoutes from './routes/rooms.js';
import tenantRoutes from './routes/tenants.js';
import paymentRoutes from './routes/payments.js';
import dashboardRoutes from './routes/dashboard.js';

const app = express();
app.set('trust proxy', 1); // one proxy (nginx) in front of the API

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);

// Everything below this line requires a logged-in owner
app.use('/api', requireAuth);
app.use('/api/buildings', buildingRoutes);
app.use('/api', roomRoutes);
app.use('/api', tenantRoutes);
app.use('/api', paymentRoutes);
app.use('/api', dashboardRoutes);

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'That value already exists' });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error' }); // never leak stack traces
});

export default app;
