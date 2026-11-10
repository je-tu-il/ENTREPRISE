// ============================================
// QuantiquePrime SDK — Public Exports
// ============================================

// Main client
export { QuantiquePrime } from './client.js';

// Types
export type {
    QuantiquePrimeConfig,
    KEMAlgorithm,
    DSAAlgorithm,
    SymmetricAlgorithm,
    KeyPair,
    SigningKeyPair,
    GenerateKeyPairOptions,
    GenerateSigningKeyPairOptions,
    RegisterKeyOptions,
    RegisterKeyResponse,
    GetKeyOptions,
    RotateKeyOptions,
    EncapsulateResult,
    EncryptOptions,
    EncryptedData,
    DecryptOptions,
    SignOptions,
    SignatureResult,
    VerifyOptions,
    VaultStoreOptions,
    VaultStoreResponse,
    VaultGetResponse,
    UsageStats,
    PlanInfo,
} from './types.js';

// Error class
export { QuantiquePrimeError } from './types.js';

// Low-level crypto utilities (for advanced users)
export {
    generateKEMKeyPair,
    generateSigningKeyPair,
    encapsulate,
    decapsulate,
    aesEncrypt,
    aesDecrypt,
    computeFingerprint,
    randomBytes,
} from './crypto.js';
