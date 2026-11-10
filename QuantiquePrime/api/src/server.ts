// ============================================
// QuantiquePrime API — Express Server
// ============================================

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { authMiddleware } from './middleware/auth.js';
import keysRouter from './routes/keys.js';
import vaultRouter from './routes/vault.js';
import accountRouter from './routes/account.js';

const app = express();
const PORT = process.env.PORT || 4000;

// ── Security middleware ──
app.use(helmet());
app.use(cors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-SDK-Version'],
}));

// ── Body parsing ──
app.use(express.json({ limit: '10mb' }));

// ── Rate limiting ──
const limiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 100, // 100 requests per minute (Free tier default)
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: 'quota_exceeded',
        message: 'Rate limit exceeded. Upgrade to Pro for 10,000 req/min.',
        code: 'rate_limit',
        upgrade_url: 'https://quantiqueprime.com/pricing',
    },
});
app.use('/v1', limiter);

// ── Health check (no auth required) ──
app.get('/health', (_req, res) => {
    res.json({
        status: 'ok',
        service: 'QuantiquePrime API',
        version: '0.1.0',
        timestamp: new Date().toISOString(),
    });
});

// ── API Info (no auth required) ──
app.get('/v1', (_req, res) => {
    res.json({
        name: 'QuantiquePrime API',
        version: '0.1.0',
        description: 'Post-Quantum Cryptography API — Zero-Knowledge Architecture',
        documentation: 'https://docs.quantiqueprime.com',
        endpoints: {
            keys: '/v1/keys',
            vault: '/v1/vault',
            account: '/v1/account',
        },
        algorithms: ['ML-KEM-768', 'ML-KEM-1024', 'ML-DSA-65', 'ML-DSA-87', 'AES-256-GCM'],
        standards: ['FIPS 203', 'FIPS 204'],
    });
});

// ── Authenticated routes ──
app.use('/v1/keys', authMiddleware, keysRouter);
app.use('/v1/vault', authMiddleware, vaultRouter);
app.use('/v1/account', authMiddleware, accountRouter);

// ── 404 handler ──
app.use((_req, res) => {
    res.status(404).json({
        error: 'not_found',
        message: 'Endpoint not found. See /v1 for available endpoints.',
        code: 'endpoint_not_found',
    });
});

// ── Error handler ──
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[API Error]', err.message);
    res.status(500).json({
        error: 'internal_error',
        message: 'An internal error occurred.',
        code: 'server_error',
    });
});

// ── Start server ──
app.listen(PORT, () => {
    console.log(`
  ╔══════════════════════════════════════════════╗
  ║          QuantiquePrime API v0.1.0           ║
  ║                                              ║
  ║  🔐  Post-Quantum Cryptography API           ║
  ║  📡  Running on http://localhost:${PORT}        ║
  ║  📖  API Info:  http://localhost:${PORT}/v1     ║
  ║  💚  Health:    http://localhost:${PORT}/health  ║
  ╚══════════════════════════════════════════════╝
  `);
});

export default app;
