import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.js';
import instrumentsRoutes from './routes/instruments.js';
import tradingRoutes from './routes/trading.js';
import educationRoutes from './routes/education.js';
import adminRoutes from './routes/admin.js';
import profileRoutes from './routes/profile.js';
import journalRoutes from './routes/journal.js';
import challengesRoutes from './routes/challenges.js';
import calendarRoutes from './routes/calendar.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Security & middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: process.env.FRONTEND_URL || true,
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Health check for Railway
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'TradeBULL API', timestamp: new Date().toISOString() });
});

app.get('/api', (req, res) => {
  res.json({
    name: 'TradeBULL API',
    version: '1.0.0',
    description: 'Educational Trading Platform — virtual simulation only',
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/instruments', instrumentsRoutes);
app.use('/api/trading', tradingRoutes);
app.use('/api/education', educationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/journal', journalRoutes);
app.use('/api/challenges', challengesRoutes);
app.use('/api/calendar', calendarRoutes);

// Serve frontend in production if dist exists
if (process.env.NODE_ENV === 'production') {
  try {
    const { serveFrontend } = await import('./serve-frontend.js');
    serveFrontend(app);
  } catch (e) {
    console.log('Frontend dist not found, API-only mode');
  }
}

// 404 for API
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🐂 TradeBULL API running on port ${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
});
