// ============================================
// QuantiquePrime API — Auth Middleware
// ============================================

import type { Request, Response, NextFunction } from 'express';

/** In-memory API keys (replace with database in production) */
const API_KEYS: Map<string, { plan: string; userId: string }> = new Map([
    ['qp_test_demo_key_12345', { plan: 'sandbox', userId: 'demo-user' }],
    ['qp_live_pro_key_67890', { plan: 'pro', userId: 'pro-user' }],
]);

export interface AuthenticatedRequest extends Request {
    apiKeyInfo?: { plan: string; userId: string; apiKey: string };
}

/**
 * API Key authentication middleware.
 * Validates the Bearer token from the Authorization header.
 */
export function authMiddleware(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
): void {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({
            error: 'unauthorized',
            message: 'Missing or invalid Authorization header. Use: Bearer <api_key>',
            code: 'missing_api_key',
        });
        return;
    }

    const apiKey = authHeader.slice(7); // Remove "Bearer "
    const keyInfo = API_KEYS.get(apiKey);

    if (!keyInfo) {
        res.status(401).json({
            error: 'unauthorized',
            message: 'Invalid API key.',
            code: 'invalid_api_key',
        });
        return;
    }

    req.apiKeyInfo = { ...keyInfo, apiKey };
    next();
}
