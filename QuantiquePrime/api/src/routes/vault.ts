// ============================================
// QuantiquePrime API — Vault Routes
// /v1/vault — Encrypted blob storage
// ============================================

import { Router, type Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import type { AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();

/** In-memory vault store (replace with S3/object storage in production) */
const vaultStore: Map<string, {
  blobId: string;
  data: number[];
  metadata: Record<string, string>;
  storedAt: string;
  sizeBytes: number;
  ownerId: string;
  ttl?: number;
}> = new Map();

/**
 * POST /v1/vault/store
 * Store an encrypted blob
 */
router.post('/store', (req: AuthenticatedRequest, res: Response) => {
  const { data, metadata = {}, ttl } = req.body;

  if (!data) {
    res.status(400).json({
      error: 'bad_request',
      message: 'data is required.',
      code: 'missing_fields',
    });
    return;
  }

  const blobId = `blob_${uuidv4()}`;
  const storedAt = new Date().toISOString();
  const sizeBytes = data.length;

  vaultStore.set(blobId, {
    blobId,
    data,
    metadata,
    storedAt,
    sizeBytes,
    ownerId: req.apiKeyInfo!.userId,
    ttl,
  });

  res.status(201).json({ blobId, storedAt, sizeBytes });
});

/**
 * GET /v1/vault/:blobId
 * Retrieve an encrypted blob
 */
router.get('/:blobId', (req: AuthenticatedRequest, res: Response) => {
  const { blobId } = req.params;
  const entry = vaultStore.get(blobId);

  if (!entry) {
    res.status(404).json({
      error: 'not_found',
      message: `Blob not found: ${blobId}`,
      code: 'blob_not_found',
    });
    return;
  }

  // Access control
  if (entry.ownerId !== req.apiKeyInfo!.userId) {
    res.status(403).json({
      error: 'forbidden',
      message: 'You do not have access to this blob.',
      code: 'access_denied',
    });
    return;
  }

  res.json({
    data: entry.data,
    metadata: entry.metadata,
    storedAt: entry.storedAt,
    sizeBytes: entry.sizeBytes,
  });
});

/**
 * DELETE /v1/vault/:blobId
 * Delete an encrypted blob
 */
router.delete('/:blobId', (req: AuthenticatedRequest, res: Response) => {
  const { blobId } = req.params;
  const entry = vaultStore.get(blobId);

  if (!entry) {
    res.status(404).json({
      error: 'not_found',
      message: `Blob not found: ${blobId}`,
      code: 'blob_not_found',
    });
    return;
  }

  if (entry.ownerId !== req.apiKeyInfo!.userId) {
    res.status(403).json({
      error: 'forbidden',
      message: 'You do not have access to this blob.',
      code: 'access_denied',
    });
    return;
  }

  vaultStore.delete(blobId);
  res.status(204).send();
});

export default router;
