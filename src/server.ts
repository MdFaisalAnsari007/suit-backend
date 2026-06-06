import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import connectDB from './config/db';
import errorHandler from './middleware/error.middleware';
import User from './models/User';

import authRoutes from './routes/auth.routes';
import productRoutes from './routes/product.routes';
import orderRoutes from './routes/order.routes';
import userRoutes from './routes/user.routes';
import uploadRoutes from './routes/upload.routes';
import postRoutes from './routes/post.routes';
import cartRoutes from './routes/cart.routes';

// ─── Seed admin user on first cold start ──────────────────────────
const seedAdmin = async () => {
  try {
    const adminExists = await User.findOne({ email: 'admin@anaida.com' });
    if (!adminExists) {
      await User.create({
        name: 'Master Curator',
        email: 'admin@anaida.com',
        password: process.env.ADMIN_PASSWORD || 'adminpassword123',
        role: 'admin',
      });
      console.log('✅ Default curator account established.');
    }
  } catch (error) {
    console.error('❌ Curator seeding failed:', error);
  }
};

// ─── Express App ──────────────────────────────────────────────────
const app = express();

// ── DB Middleware (serverless-safe: connects once per container) ──
app.use(async (_req, res, next) => {
  try {
    await connectDB();
    next();
  } catch {
    res.status(503).json({ success: false, message: 'Service temporarily unavailable.' });
  }
});

// ── Core Middlewares ──────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:3000',
  /\.vercel\.app$/,          // allow any *.vercel.app preview URL
].filter(Boolean) as (string | RegExp)[];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server / curl (no origin)
      if (!origin) return callback(null, true);
      const allowed = allowedOrigins.some((o) =>
        typeof o === 'string' ? o === origin : o.test(origin)
      );
      if (allowed) return callback(null, true);
      callback(new Error(`CORS: Origin ${origin} not allowed`));
    },
    credentials: true,
  })
);

// ── Health Check ──────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'Anaida Collections API is running 🌸' });
});

// ── Routes ────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/users', userRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/cart', cartRoutes);

// ── 404 Handler ───────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' });
});

// ── Global Error Handler ──────────────────────────────────────────
app.use(errorHandler);

// ── Local Dev Server (not used on Vercel) ────────────────────────
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  connectDB()
    .then(() => {
      seedAdmin();
      app.listen(PORT, () => {
        console.log(`\n🌸 Anaida Collections API running on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}

export default app;
