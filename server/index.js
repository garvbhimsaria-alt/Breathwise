/**
 * BreatheWise Backend Server
 *
 * Lightweight Express proxy that:
 *  1. Keeps API credentials server-side (never sent to the browser).
 *  2. Fetches AQI only from CPCB-source stations through OpenAQ v3.
 *  3. Normalises readings into a single format the React frontend understands.
 *  4. Implements caching and freshness validation.
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import aqiRoutes from './routes/aqi.js';
import assistantRoutes from './routes/assistant.js';
import { isGeminiConfigured, getGeminiModel } from './services/geminiService.js';

dotenv.config();                // loads .env from project root

const app = express();

// ── Security Headers Middleware ───────────────────────────────
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  next();
});

// ── Lightweight In-Memory Rate Limiter (no npm package needed) ─
const rateLimitMap = new Map();
function rateLimit(maxRequests, windowMs) {
  return (req, res, next) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const entry = rateLimitMap.get(key) || { count: 0, start: now };
    if (now - entry.start > windowMs) { entry.count = 0; entry.start = now; }
    entry.count++;
    rateLimitMap.set(key, entry);
    if (entry.count > maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
    }
    next();
  };
}

// Secure, configurable CORS
const allowedOrigins = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(',').map(s => s.trim())
  : '*';

app.use(cors({
  origin: allowedOrigins,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '100kb' }));

// ── Health check ──────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    providers: {
      openAQ:    process.env.OPENAQ_API_KEY       ? 'key_configured' : 'key_missing',
      gemini:    isGeminiConfigured()             ? 'key_configured' : 'key_missing'
    },
    geminiModel: getGeminiModel()
  });
});

// ── Routes ───────────────────────────────────────────────────
app.use('/api/aqi',       rateLimit(60, 60_000), aqiRoutes);
app.use('/api/assistant', rateLimit(30, 60_000), assistantRoutes);

// ── Start ─────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n  🌿 BreatheWise backend running on http://localhost:${PORT}`);
  console.log(`     OpenAQ v3 key:          ${process.env.OPENAQ_API_KEY ? '✓ configured' : '✗ missing'}`);
  console.log(`     Gemini AI key:          ${isGeminiConfigured() ? `✓ configured (${getGeminiModel()})` : '✗ missing (set GEMINI_API_KEY in server environment)'}\n`);
});
