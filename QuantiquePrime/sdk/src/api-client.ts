// ============================================
// QuantiquePrime SDK — API Client
// HTTP client for the QuantiquePrime REST API
// ============================================

import {
    QuantiquePrimeError,
    type RegisterKeyOptions,
    type RegisterKeyResponse,
    type VaultStoreOptions,
    type VaultStoreResponse,
    type VaultGetResponse,
    type UsageStats,
    type PlanInfo,
} from './types.js';

const DEFAULT_BASE_URL = 'https://api.quantiqueprime.com';
const DEFAULT_TIMEOUT = 30_000;

export interface ApiClientConfig {
    apiKey: string;
    baseUrl?: string;
    timeout?: number;
}

export class ApiClient {
    private readonly apiKey: string;
    private readonly baseUrl: string;
    private readonly timeout: number;

    constructor(config: ApiClientConfig) {
        this.apiKey = config.apiKey;
        this.baseUrl = (config.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
        this.timeout = config.timeout ?? DEFAULT_TIMEOUT;
    }

    // ── Generic request method ──

    private async request<T>(
        method: string,
        path: string,
        body?: unknown,
    ): Promise<T> {
        const url = `${this.baseUrl}${path}`;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), this.timeout);

        try {
            const headers: Record<string, string> = {
                'Authorization': `Bearer ${this.apiKey}`,
                'Content-Type': 'application/json',
                'User-Agent': 'QuantiquePrime-SDK/0.1.0',
                'X-SDK-Version': '0.1.0',
            };

            const response = await fetch(url, {
                method,
                headers,
                body: body ? JSON.stringify(body) : undefined,
                signal: controller.signal,
            });

            const data = await response.json() as Record<string, unknown>;

            if (!response.ok) {
                throw new QuantiquePrimeError(
                    (data.message as string) ?? 'Unknown API error',
                    (data.code as string) ?? 'unknown_error',
                    response.status,
                    data,
                );
            }

            return data as T;
        } finally {
            clearTimeout(timer);
        }
    }

    // ── Key Management ──

    readonly keys = {
        /** Register a public key on the server */
        register: async (options: RegisterKeyOptions): Promise<RegisterKeyResponse> => {
            return this.request<RegisterKeyResponse>('POST', '/v1/keys/register', {
                publicKey: Array.from(options.publicKey),
                userId: options.userId,
                metadata: options.metadata,
            });
        },

        /** Get a user's public key */
        get: async (userId: string): Promise<Uint8Array> => {
            const response = await this.request<{ publicKey: number[] }>(
                'GET',
                `/v1/keys/${encodeURIComponent(userId)}`,
            );
            return new Uint8Array(response.publicKey);
        },

        /** Revoke a key */
        revoke: async (keyId: string): Promise<void> => {
            await this.request('DELETE', `/v1/keys/${encodeURIComponent(keyId)}`);
        },

        /** Rotate a key pair */
        rotate: async (oldKeyId: string, newPublicKey: Uint8Array): Promise<RegisterKeyResponse> => {
            return this.request<RegisterKeyResponse>('POST', '/v1/keys/rotate', {
                oldKeyId,
                newPublicKey: Array.from(newPublicKey),
            });
        },
    };

    // ── Vault (Encrypted Storage) ──

    readonly vault = {
        /** Store an encrypted blob */
        store: async (options: VaultStoreOptions): Promise<VaultStoreResponse> => {
            return this.request<VaultStoreResponse>('POST', '/v1/vault/store', {
                data: Array.from(options.data),
                metadata: options.metadata,
                ttl: options.ttl,
            });
        },

        /** Retrieve an encrypted blob */
        get: async (blobId: string): Promise<VaultGetResponse> => {
            const response = await this.request<{ data: number[]; metadata: Record<string, string>; storedAt: string; sizeBytes: number }>(
                'GET',
                `/v1/vault/${encodeURIComponent(blobId)}`,
            );
            return {
                ...response,
                data: new Uint8Array(response.data),
            };
        },

        /** Delete an encrypted blob */
        delete: async (blobId: string): Promise<void> => {
            await this.request('DELETE', `/v1/vault/${encodeURIComponent(blobId)}`);
        },
    };

    // ── Account ──

    readonly account = {
        /** Get current usage statistics */
        usage: async (): Promise<UsageStats> => {
            return this.request<UsageStats>('GET', '/v1/account/usage');
        },

        /** Get current plan information */
        plan: async (): Promise<PlanInfo> => {
            return this.request<PlanInfo>('GET', '/v1/account/plan');
        },
    };
}
