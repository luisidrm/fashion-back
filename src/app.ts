import express, { Application } from 'express';
import cors from 'cors';
import router from './routes/index';
import { errorHandler } from './middleware/error.middleware';
import stripeRouter from './routes/stripe.routes';

const app: Application = express();

// ── Middleware ──────────────────────────────────────────────
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
}));

// Stripe webhooks need raw body — must be registered BEFORE express.json()
app.use('/api/v1/stripe/webhook', express.raw({ type: 'application/json' }));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Routes ──────────────────────────────────────────────────
app.use('/api/v1', router);
app.use('/api/v1/stripe', stripeRouter);

// ── Health check ────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Global error handler (must be last) ─────────────────────
app.use(errorHandler);

export default app;