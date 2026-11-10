// ============================================
// QuantiquePrime API — Keys Routes
// /v1/keys — Public key registry
// ============================================

import { Router, type Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import type { AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();

/** In-memory key store (replace with PostgreSQL in production) */
const keyStore: Map<string, {
    keyId: string;
    userId: string;
    publicKey: number[];
    fingerprint: string;
    registeredAt: string;
    metadata?: Record<string, string>;
}> = new Map();

/**
 * POST /v1/keys/register
 * Register a public key for a user
 */
router.post('/register', (req: AuthenticatedRequest, res: Response) => {
    const { publicKey, userId, metadata } = req.body;

    if (!publicKey || !userId) {
        res.status(400).json({
            error: 'bad_request',
            message: 'publicKey and userId are required.',
            code: 'missing_fields',
        });
        return;
    }

    const keyId = `key_${uuidv4()}`;
    // Simple fingerprint (in production, use SHA-256)
    const fingerprint = Buffer.from(publicKey.slice(0, 32)).toString('hex');
    const registeredAt = new Date().toISOString();

    keyStore.set(userId, {
        keyId,
        userId,
        publicKey,
        fingerprint,
        registeredAt,
        metadata,
    });

    res.status(201).json({ keyId, fingerprint, registeredAt });
});

/**
 * GET /v1/keys/:userId
 * Get a user's public key
 */
router.get('/:userId', (req: AuthenticatedRequest, res: Response) => {
    const { userId } = req.params;
    const entry = keyStore.get(userId);

    if (!entry) {
        res.status(404).json({
            error: 'not_found',
            message: `No public key found for user: ${userId}`,
            code: 'key_not_found',
        });
        return;
    }

    res.json({
        keyId: entry.keyId,
        publicKey: entry.publicKey,
        fingerprint: entry.fingerprint,
        registeredAt: entry.registeredAt,
    });
});

/**
 * DELETE /v1/keys/:keyId
 * Revoke a key
 */
router.delete('/:keyId', (req: AuthenticatedRequest, res: Response) => {
    const { keyId } = req.params;
    let found = false;

    for (const [userId, entry] of keyStore) {
        if (entry.keyId === keyId) {
            keyStore.delete(userId);
            found = true;
            break;
        }
    }

    if (!found) {
        res.status(404).json({
            error: 'not_found',
            message: `Key not found: ${keyId}`,
            code: 'key_not_found',
        });
        return;
    }

    res.status(204).send();
});

/**
 * POST /v1/keys/rotate
 * Rotate a key pair
 */
router.post('/rotate', (req: AuthenticatedRequest, res: Response) => {
    const { oldKeyId, newPublicKey } = req.body;

    if (!oldKeyId || !newPublicKey) {
        res.status(400).json({
            error: 'bad_request',
            message: 'oldKeyId and newPublicKey are required.',
            code: 'missing_fields',
        });
        return;
    }

    // Find and update the key
    for (const [userId, entry] of keyStore) {
        if (entry.keyId === oldKeyId) {
            const newKeyId = `key_${uuidv4()}`;
            const fingerprint = Buffer.from(newPublicKey.slice(0, 32)).toString('hex');
            const registeredAt = new Date().toISOString();

            keyStore.set(userId, {
                keyId: newKeyId,
                userId,
                publicKey: newPublicKey,
                fingerprint,
                registeredAt,
                metadata: entry.metadata,
            });

            res.json({ keyId: newKeyId, fingerprint, registeredAt });
            return;
        }
    }

    res.status(404).json({
        error: 'not_found',
        message: `Old key not found: ${oldKeyId}`,
        code: 'key_not_found',
    });
});

export default router;
