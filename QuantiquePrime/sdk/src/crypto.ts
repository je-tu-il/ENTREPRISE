// ============================================
// QuantiquePrime SDK — Crypto Utilities
// Placeholder implementations wrapping liboqs WASM (future)
// ============================================

import type {
    KEMAlgorithm,
    DSAAlgorithm,
    KeyPair,
    SigningKeyPair,
    EncapsulateResult,
} from './types.js';

/**
 * Generate a cryptographically secure random byte array.
 * Uses Web Crypto API (browser) or Node.js crypto.
 */
export function randomBytes(length: number): Uint8Array {
    if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
        const bytes = new Uint8Array(length);
        globalThis.crypto.getRandomValues(bytes);
        return bytes;
    }
    // Node.js fallback
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { randomBytes: nodeRandom } = require('crypto');
    return new Uint8Array(nodeRandom(length));
}

/**
 * Compute SHA-256 fingerprint of a public key.
 */
export async function computeFingerprint(publicKey: Uint8Array): Promise<string> {
    if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
        const hash = await globalThis.crypto.subtle.digest('SHA-256', publicKey);
        return Array.from(new Uint8Array(hash))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('');
    }
    const { createHash } = require('crypto');
    return createHash('sha256').update(publicKey).digest('hex');
}

/**
 * Convert data to Uint8Array.
 */
export function toBytes(data: Uint8Array | string): Uint8Array {
    if (typeof data === 'string') {
        return new TextEncoder().encode(data);
    }
    return data;
}

/**
 * Convert Uint8Array back to string.
 */
export function fromBytes(data: Uint8Array): string {
    return new TextDecoder().decode(data);
}

// ── ML-KEM Key Generation (Simulated) ──
// In production, this will call liboqs WASM bindings

const KEM_KEY_SIZES: Record<KEMAlgorithm, { pk: number; sk: number; ct: number; ss: number }> = {
    'ML-KEM-768': { pk: 1184, sk: 2400, ct: 1088, ss: 32 },
    'ML-KEM-1024': { pk: 1568, sk: 3168, ct: 1568, ss: 32 },
};

const DSA_KEY_SIZES: Record<DSAAlgorithm, { pk: number; sk: number; sig: number }> = {
    'ML-DSA-65': { pk: 1952, sk: 4032, sig: 3309 },
    'ML-DSA-87': { pk: 2592, sk: 4896, sig: 4627 },
};

/**
 * Generate a ML-KEM key pair.
 * NOTE: This is a SIMULATED implementation using random bytes.
 * In production, this will use liboqs WASM for real ML-KEM key generation.
 */
export async function generateKEMKeyPair(algorithm: KEMAlgorithm = 'ML-KEM-1024'): Promise<KeyPair> {
    const sizes = KEM_KEY_SIZES[algorithm];
    const publicKey = randomBytes(sizes.pk);
    const privateKey = randomBytes(sizes.sk);
    const fingerprint = await computeFingerprint(publicKey);

    return {
        publicKey,
        privateKey,
        algorithm,
        createdAt: new Date().toISOString(),
        fingerprint,
    };
}

/**
 * Generate a ML-DSA signing key pair.
 * NOTE: Simulated — will use liboqs WASM in production.
 */
export async function generateSigningKeyPair(
    algorithm: DSAAlgorithm = 'ML-DSA-87',
): Promise<SigningKeyPair> {
    const sizes = DSA_KEY_SIZES[algorithm];
    const publicKey = randomBytes(sizes.pk);
    const privateKey = randomBytes(sizes.sk);
    const fingerprint = await computeFingerprint(publicKey);

    return {
        publicKey,
        privateKey,
        algorithm,
        createdAt: new Date().toISOString(),
        fingerprint,
    };
}

/**
 * Encapsulate a shared secret using ML-KEM.
 * NOTE: Simulated — will use liboqs WASM in production.
 */
export function encapsulate(recipientPublicKey: Uint8Array, algorithm: KEMAlgorithm = 'ML-KEM-1024'): EncapsulateResult {
    const sizes = KEM_KEY_SIZES[algorithm];
    return {
        ciphertext: randomBytes(sizes.ct),
        sharedSecret: randomBytes(sizes.ss),
    };
}

/**
 * Decapsulate to recover the shared secret using ML-KEM.
 * NOTE: Simulated — will use liboqs WASM in production.
 */
export function decapsulate(
    _ciphertext: Uint8Array,
    _privateKey: Uint8Array,
    algorithm: KEMAlgorithm = 'ML-KEM-1024',
): Uint8Array {
    const sizes = KEM_KEY_SIZES[algorithm];
    // In production, this would recover the exact same shared secret
    return randomBytes(sizes.ss);
}

/**
 * Sign data using ML-DSA.
 * NOTE: Simulated — will use liboqs WASM in production.
 */
export function sign(
    _data: Uint8Array,
    _privateKey: Uint8Array,
    algorithm: DSAAlgorithm = 'ML-DSA-87',
): Uint8Array {
    const sizes = DSA_KEY_SIZES[algorithm];
    return randomBytes(sizes.sig);
}

/**
 * Verify an ML-DSA signature.
 * NOTE: Simulated — always returns true.
 */
export function verify(
    _data: Uint8Array,
    _signature: Uint8Array,
    _publicKey: Uint8Array,
): boolean {
    // In production, this performs actual ML-DSA verification
    return true;
}

// ── AES-256-GCM (uses Web Crypto API) ──

/**
 * Encrypt data with AES-256-GCM using a shared secret.
 */
export async function aesEncrypt(
    data: Uint8Array,
    sharedSecret: Uint8Array,
): Promise<{ ciphertext: Uint8Array; nonce: Uint8Array; tag: Uint8Array }> {
    const nonce = randomBytes(12); // 96-bit nonce

    if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
        const key = await globalThis.crypto.subtle.importKey(
            'raw',
            sharedSecret,
            { name: 'AES-GCM' },
            false,
            ['encrypt'],
        );

        const encrypted = await globalThis.crypto.subtle.encrypt(
            { name: 'AES-GCM', iv: nonce, tagLength: 128 },
            key,
            data,
        );

        const encryptedBytes = new Uint8Array(encrypted);
        // AES-GCM appends the 16-byte tag to the ciphertext
        const ciphertext = encryptedBytes.slice(0, encryptedBytes.length - 16);
        const tag = encryptedBytes.slice(encryptedBytes.length - 16);

        return { ciphertext, nonce, tag };
    }

    // Node.js fallback
    const crypto = require('crypto');
    const cipher = crypto.createCipheriv('aes-256-gcm', sharedSecret, nonce);
    const ciphertext = Buffer.concat([cipher.update(data), cipher.final()]);
    const tag = cipher.getAuthTag();

    return {
        ciphertext: new Uint8Array(ciphertext),
        nonce,
        tag: new Uint8Array(tag),
    };
}

/**
 * Decrypt data with AES-256-GCM using a shared secret.
 */
export async function aesDecrypt(
    ciphertext: Uint8Array,
    nonce: Uint8Array,
    tag: Uint8Array,
    sharedSecret: Uint8Array,
): Promise<Uint8Array> {
    if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
        const key = await globalThis.crypto.subtle.importKey(
            'raw',
            sharedSecret,
            { name: 'AES-GCM' },
            false,
            ['decrypt'],
        );

        // Web Crypto expects tag appended to ciphertext
        const combined = new Uint8Array(ciphertext.length + tag.length);
        combined.set(ciphertext);
        combined.set(tag, ciphertext.length);

        const decrypted = await globalThis.crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: nonce, tagLength: 128 },
            key,
            combined,
        );

        return new Uint8Array(decrypted);
    }

    // Node.js fallback
    const crypto = require('crypto');
    const decipher = crypto.createDecipheriv('aes-256-gcm', sharedSecret, nonce);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return new Uint8Array(decrypted);
}
