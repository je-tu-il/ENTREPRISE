// ============================================
// QuantiquePrime API — Account Routes
// /v1/account — Usage stats and plan info
// ============================================

import { Router, type Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();

/** Plan definitions */
const PLANS: Record<string, {
    name: string;
    displayName: string;
    priceMonthly: number;
    operationsLimit: number;
    keysLimit: number;
    vaultStorageLimit: number;
    features: string[];
}> = {
    sandbox: {
        name: 'sandbox',
        displayName: 'Sandbox (Free)',
        priceMonthly: 0,
        operationsLimit: 1_000,
        keysLimit: 50,
        vaultStorageLimit: 100 * 1024 * 1024, // 100 MB
        features: ['ML-KEM-768', 'JS/TS SDK', 'Basic dashboard'],
    },
    pro: {
        name: 'pro',
        displayName: 'Pro',
        priceMonthly: 4_900, // €49.00 in cents
        operationsLimit: 100_000,
        keysLimit: 10_000,
        vaultStorageLimit: 50 * 1024 * 1024 * 1024, // 50 GB
        features: [
            'ML-KEM-768', 'ML-KEM-1024',
            'All SDKs', 'Advanced dashboard',
            'Sandbox + Production', 'SLA 99.9%',
            'Audit logs 30d',
        ],
    },
    enterprise: {
        name: 'enterprise',
        displayName: 'Enterprise',
        priceMonthly: -1, // Custom
        operationsLimit: Infinity,
        keysLimit: Infinity,
        vaultStorageLimit: Infinity,
        features: [
            'All algorithms + hybrids',
            'Multi-region', 'Custom SDKs',
            'SLA 99.99% + penalties',
            'Dedicated Slack + TAM',
            'SOC 2 + ISO 27001',
        ],
    },
};

/**
 * GET /v1/account/usage
 * Get usage statistics for the current billing period
 */
router.get('/usage', (req: AuthenticatedRequest, res: Response) => {
    const plan = PLANS[req.apiKeyInfo!.plan] ?? PLANS.sandbox;
    const now = new Date();
    const periodStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString();

    res.json({
        periodStart,
        periodEnd,
        operationsUsed: 42, // Simulated
        operationsLimit: plan.operationsLimit,
        keysRegistered: 3, // Simulated
        keysLimit: plan.keysLimit,
        vaultStorageUsed: 1024 * 512, // Simulated: 512 KB
        vaultStorageLimit: plan.vaultStorageLimit,
    });
});

/**
 * GET /v1/account/plan
 * Get current plan information
 */
router.get('/plan', (req: AuthenticatedRequest, res: Response) => {
    const plan = PLANS[req.apiKeyInfo!.plan] ?? PLANS.sandbox;

    res.json({
        name: plan.name,
        displayName: plan.displayName,
        priceMonthly: plan.priceMonthly,
        features: plan.features,
    });
});

export default router;
