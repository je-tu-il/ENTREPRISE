// ============================================
// QuantiquePrime SDK — Type Definitions
// ============================================

/** Supported key encapsulation algorithms */
export type KEMAlgorithm = 'ML-KEM-768' | 'ML-KEM-1024';

/** Supported digital signature algorithms */
export type DSAAlgorithm = 'ML-DSA-65' | 'ML-DSA-87';

/** Supported symmetric encryption algorithms */
export type SymmetricAlgorithm = 'AES-256-GCM';

// ── Configuration ──

export interface QuantiquePrimeConfig {
    /** Your API key (get one at https://quantiqueprime.com/dashboard) */
    apiKey: string;
    /** API base URL (defaults to production) */
    baseUrl?: string;
    /** Request timeout in ms (default: 30000) */
    timeout?: number;
    /** Default KEM algorithm (default: ML-KEM-1024) */
    defaultKEMAlgorithm?: KEMAlgorithm;
    /** Default DSA algorithm (default: ML-DSA-87) */
    defaultDSAAlgorithm?: DSAAlgorithm;
}

// ── Key Management ──

export interface KeyPair {
    /** Public key (can be shared safely) */
    publicKey: Uint8Array;
    /** Private key (NEVER leave the client) */
    privateKey: Uint8Array;
    /** Algorithm used to generate this key pair */
    algorithm: KEMAlgorithm | DSAAlgorithm;
    /** Creation timestamp (ISO 8601) */
    createdAt: string;
    /** Key fingerprint (SHA-256 of public key, hex) */
    fingerprint: string;
}

export interface SigningKeyPair {
    /** Public signing key */
    publicKey: Uint8Array;
    /** Private signing key */
    privateKey: Uint8Array;
    /** Algorithm used */
    algorithm: DSAAlgorithm;
    /** Creation timestamp */
    createdAt: string;
    /** Key fingerprint */
    fingerprint: string;
}

export interface GenerateKeyPairOptions {
    /** KEM algorithm to use (default: ML-KEM-1024) */
    algorithm?: KEMAlgorithm;
}

export interface GenerateSigningKeyPairOptions {
    /** DSA algorithm to use (default: ML-DSA-87) */
    algorithm?: DSAAlgorithm;
}

export interface RegisterKeyOptions {
    /** The public key to register */
    publicKey: Uint8Array;
    /** User identifier */
    userId: string;
    /** Optional metadata */
    metadata?: Record<string, string>;
}

export interface RegisterKeyResponse {
    /** Server-assigned key ID */
    keyId: string;
    /** Key fingerprint */
    fingerprint: string;
    /** Registration timestamp */
    registeredAt: string;
}

export interface GetKeyOptions {
    /** User ID to fetch the public key for */
    userId: string;
}

export interface RotateKeyOptions {
    /** The old key ID to deprecate */
    oldKeyId: string;
    /** The new public key */
    newPublicKey: Uint8Array;
}

// ── Encryption ──

export interface EncapsulateResult {
    /** Ciphertext to send to the recipient */
    ciphertext: Uint8Array;
    /** Shared secret (use this to derive session keys) */
    sharedSecret: Uint8Array;
}

export interface EncryptOptions {
    /** Data to encrypt (string or binary) */
    data: Uint8Array | string;
    /** Recipient's public key (ML-KEM) */
    recipientPublicKey: Uint8Array;
}

export interface EncryptedData {
    /** Encrypted payload */
    ciphertext: Uint8Array;
    /** KEM ciphertext (for key encapsulation) */
    kemCiphertext: Uint8Array;
    /** AES-GCM nonce */
    nonce: Uint8Array;
    /** AES-GCM authentication tag */
    tag: Uint8Array;
    /** Algorithm used for KEM */
    algorithm: KEMAlgorithm;
}

export interface DecryptOptions {
    /** The encrypted data object */
    ciphertext: EncryptedData;
    /** Your private key (ML-KEM) */
    privateKey: Uint8Array;
}

// ── Signing ──

export interface SignOptions {
    /** Data to sign */
    data: Uint8Array | string;
    /** Your private signing key (ML-DSA) */
    privateKey: Uint8Array;
}

export interface SignatureResult {
    /** Digital signature */
    signature: Uint8Array;
    /** Algorithm used */
    algorithm: DSAAlgorithm;
}

export interface VerifyOptions {
    /** Original data */
    data: Uint8Array | string;
    /** Signature to verify */
    signature: Uint8Array;
    /** Signer's public key */
    publicKey: Uint8Array;
}

// ── Vault (Encrypted Storage) ──

export interface VaultStoreOptions {
    /** Encrypted data blob */
    data: Uint8Array;
    /** Optional metadata (NOT encrypted — don't put sensitive data here) */
    metadata?: Record<string, string>;
    /** Time-to-live in seconds (0 = permanent) */
    ttl?: number;
}

export interface VaultStoreResponse {
    /** Server-assigned blob ID */
    blobId: string;
    /** Storage timestamp */
    storedAt: string;
    /** Size in bytes */
    sizeBytes: number;
}

export interface VaultGetResponse {
    /** The encrypted data blob */
    data: Uint8Array;
    /** Metadata */
    metadata: Record<string, string>;
    /** Storage timestamp */
    storedAt: string;
    /** Size in bytes */
    sizeBytes: number;
}

// ── Account & Usage ──

export interface UsageStats {
    /** Current billing period start */
    periodStart: string;
    /** Current billing period end */
    periodEnd: string;
    /** Total operations in current period */
    operationsUsed: number;
    /** Operations limit for current plan */
    operationsLimit: number;
    /** Registered keys count */
    keysRegistered: number;
    /** Keys limit for current plan */
    keysLimit: number;
    /** Vault storage used (bytes) */
    vaultStorageUsed: number;
    /** Vault storage limit (bytes) */
    vaultStorageLimit: number;
}

export interface PlanInfo {
    /** Plan name */
    name: 'sandbox' | 'pro' | 'enterprise';
    /** Display name */
    displayName: string;
    /** Monthly price in cents (EUR) */
    priceMonthly: number;
    /** Available features */
    features: string[];
}

// ── API Error ──

export class QuantiquePrimeError extends Error {
    constructor(
        message: string,
        public readonly code: string,
        public readonly status: number,
        public readonly details?: Record<string, unknown>,
    ) {
        super(message);
        this.name = 'QuantiquePrimeError';
    }
}
