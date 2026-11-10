// ============================================
// QuantiquePrime SDK — Main Client
// ============================================

import type {
    QuantiquePrimeConfig,
    KEMAlgorithm,
    DSAAlgorithm,
    KeyPair,
    SigningKeyPair,
    EncryptOptions,
    EncryptedData,
    DecryptOptions,
    SignOptions,
    SignatureResult,
    VerifyOptions,
    GenerateKeyPairOptions,
    GenerateSigningKeyPairOptions,
} from './types.js';

import { ApiClient } from './api-client.js';
import {
    generateKEMKeyPair,
    generateSigningKeyPair,
    encapsulate,
    decapsulate,
    sign as mldsaSign,
    verify as mldsaVerify,
    aesEncrypt,
    aesDecrypt,
    toBytes,
} from './crypto.js';

/**
 * QuantiquePrime SDK Client
 *
 * Post-quantum cryptography made simple.
 * All cryptographic operations happen locally on the client.
 * Private keys NEVER leave your application.
 *
 * @example
 * ```ts
 * import { QuantiquePrime } from '@quantiqueprime/sdk';
 *
 * const qp = new QuantiquePrime({ apiKey: 'qp_live_xxx' });
 *
 * // Generate keys locally
 * const keys = await qp.generateKeyPair();
 *
 * // Encrypt data (locally)
 * const encrypted = await qp.encrypt({
 *   data: 'Hello, quantum-safe world!',
 *   recipientPublicKey: recipientKey,
 * });
 *
 * // Decrypt data (locally)
 * const decrypted = await qp.decrypt({
 *   ciphertext: encrypted,
 *   privateKey: keys.privateKey,
 * });
 * ```
 */
export class QuantiquePrime {
    private readonly config: Required<QuantiquePrimeConfig>;
    private readonly api: ApiClient;

    constructor(config: QuantiquePrimeConfig) {
        if (!config.apiKey) {
            throw new Error('QuantiquePrime: apiKey is required');
        }

        this.config = {
            apiKey: config.apiKey,
            baseUrl: config.baseUrl ?? 'https://api.quantiqueprime.com',
            timeout: config.timeout ?? 30_000,
            defaultKEMAlgorithm: config.defaultKEMAlgorithm ?? 'ML-KEM-1024',
            defaultDSAAlgorithm: config.defaultDSAAlgorithm ?? 'ML-DSA-87',
        };

        this.api = new ApiClient({
            apiKey: this.config.apiKey,
            baseUrl: this.config.baseUrl,
            timeout: this.config.timeout,
        });
    }

    // ── Key Generation (100% LOCAL) ──

    /**
     * Generate a ML-KEM key pair for encryption/decryption.
     * The private key is generated locally and NEVER transmitted.
     */
    async generateKeyPair(options?: GenerateKeyPairOptions): Promise<KeyPair> {
        const algorithm = options?.algorithm ?? this.config.defaultKEMAlgorithm;
        return generateKEMKeyPair(algorithm);
    }

    /**
     * Generate a ML-DSA signing key pair.
     * The private signing key is generated locally and NEVER transmitted.
     */
    async generateSigningKeyPair(options?: GenerateSigningKeyPairOptions): Promise<SigningKeyPair> {
        const algorithm = options?.algorithm ?? this.config.defaultDSAAlgorithm;
        return generateSigningKeyPair(algorithm);
    }

    // ── Encryption (100% LOCAL) ──

    /**
     * Encrypt data for a recipient using ML-KEM + AES-256-GCM.
     *
     * How it works:
     * 1. ML-KEM.Encaps(recipientPublicKey) → ciphertext + sharedSecret
     * 2. AES-256-GCM.Encrypt(data, sharedSecret) → encryptedData
     * 3. Return both ciphertexts (KEM + AES) bundled together
     *
     * All operations happen LOCALLY. Nothing is sent to QuantiquePrime servers.
     */
    async encrypt(options: EncryptOptions): Promise<EncryptedData> {
        const data = toBytes(options.data);
        const algorithm = this.config.defaultKEMAlgorithm;

        // Step 1: ML-KEM key encapsulation
        const { ciphertext: kemCiphertext, sharedSecret } = encapsulate(
            options.recipientPublicKey,
            algorithm,
        );

        // Step 2: AES-256-GCM encryption with the shared secret
        const { ciphertext, nonce, tag } = await aesEncrypt(data, sharedSecret);

        return {
            ciphertext,
            kemCiphertext,
            nonce,
            tag,
            algorithm,
        };
    }

    /**
     * Decrypt data using your private key.
     *
     * How it works:
     * 1. ML-KEM.Decaps(kemCiphertext, privateKey) → sharedSecret
     * 2. AES-256-GCM.Decrypt(ciphertext, sharedSecret) → plaintext
     *
     * All operations happen LOCALLY. Your private key NEVER leaves the client.
     */
    async decrypt(options: DecryptOptions): Promise<Uint8Array> {
        const { ciphertext: encrypted } = options;

        // Step 1: Recover the shared secret via ML-KEM decapsulation
        const sharedSecret = decapsulate(
            encrypted.kemCiphertext,
            options.privateKey,
            encrypted.algorithm,
        );

        // Step 2: AES-256-GCM decryption
        return aesDecrypt(encrypted.ciphertext, encrypted.nonce, encrypted.tag, sharedSecret);
    }

    // ── Digital Signatures (100% LOCAL) ──

    /**
     * Sign data using ML-DSA.
     * Your signing private key NEVER leaves the client.
     */
    sign(options: SignOptions): SignatureResult {
        const data = toBytes(options.data);
        const algorithm = this.config.defaultDSAAlgorithm;
        const signature = mldsaSign(data, options.privateKey, algorithm);

        return { signature, algorithm };
    }

    /**
     * Verify a ML-DSA signature.
     */
    verify(options: VerifyOptions): boolean {
        const data = toBytes(options.data);
        return mldsaVerify(data, options.signature, options.publicKey);
    }

    // ── API Methods (interact with QuantiquePrime servers) ──

    /** Key management via the API (register, get, rotate public keys) */
    get keys() {
        return this.api.keys;
    }

    /** Encrypted vault storage via the API */
    get vault() {
        return this.api.vault;
    }

    /** Account information and usage stats */
    get account() {
        return this.api.account;
    }
}
