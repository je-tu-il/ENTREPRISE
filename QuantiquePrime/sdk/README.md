# @quantiqueprime/sdk

> Post-Quantum Cryptography SDK — Chiffrez vos données avec les standards NIST ML-KEM & ML-DSA.

## Installation

```bash
npm install @quantiqueprime/sdk
```

## Démarrage rapide

```typescript
import { QuantiquePrime } from '@quantiqueprime/sdk';

// 1. Initialiser avec votre clé API
const qp = new QuantiquePrime({ apiKey: 'qp_live_xxxxxxxxxxxx' });

// 2. Générer une paire de clés (100% LOCAL — jamais transmise)
const alice = await qp.generateKeyPair({ algorithm: 'ML-KEM-1024' });

// 3. Publier la clé publique (la clé privée reste locale)
await qp.keys.register({ publicKey: alice.publicKey, userId: 'alice-123' });

// 4. Chiffrer pour Bob (100% LOCAL)
const bobPublicKey = await qp.keys.get('bob-456');
const encrypted = await qp.encrypt({
  data: 'Message ultra-confidentiel',
  recipientPublicKey: bobPublicKey,
});

// 5. Déchiffrer par Bob (100% LOCAL)
const decrypted = await qp.decrypt({
  ciphertext: encrypted,
  privateKey: bobPrivateKey,
});
```

## Architecture Zero-Knowledge

```
┌──────────────────────────────────┐
│        Votre Application         │
│                                  │
│  ┌────────────────────────────┐  │
│  │    SDK QuantiquePrime      │  │
│  │                            │  │
│  │  ✅ Génération de clés     │  │
│  │  ✅ Chiffrement ML-KEM    │  │
│  │  ✅ Signature ML-DSA      │  │
│  │  ✅ Chiffrement AES-GCM   │  │
│  │                            │  │
│  │  🔑 Clé privée = ICI      │  │
│  └────────────────────────────┘  │
│              │                   │
│    Seules les clés publiques     │
│    et données chiffrées sortent  │
└──────────────┼───────────────────┘
               │ HTTPS (TLS 1.3)
               ▼
┌──────────────────────────────────┐
│     API QuantiquePrime           │
│                                  │
│  ❌ Pas de clé privée           │
│  ❌ Pas de données en clair     │
│  ✅ Clés publiques uniquement   │
│  ✅ Blobs chiffrés (Vault)      │
│  ✅ Compteurs de facturation    │
└──────────────────────────────────┘
```

## API Reference

### `new QuantiquePrime(config)`

| Paramètre | Type | Défaut | Description |
|---|---|---|---|
| `apiKey` | `string` | - | Clé API (obligatoire) |
| `baseUrl` | `string` | `https://api.quantiqueprime.com` | URL de l'API |
| `defaultKEMAlgorithm` | `'ML-KEM-768' \| 'ML-KEM-1024'` | `'ML-KEM-1024'` | Algorithme KEM par défaut |
| `defaultDSAAlgorithm` | `'ML-DSA-65' \| 'ML-DSA-87'` | `'ML-DSA-87'` | Algorithme DSA par défaut |

### Opérations locales

| Méthode | Description |
|---|---|
| `generateKeyPair()` | Génère une paire de clés ML-KEM |
| `generateSigningKeyPair()` | Génère une paire de clés ML-DSA |
| `encrypt({ data, recipientPublicKey })` | Chiffre avec ML-KEM + AES-256-GCM |
| `decrypt({ ciphertext, privateKey })` | Déchiffre localement |
| `sign({ data, privateKey })` | Signe avec ML-DSA |
| `verify({ data, signature, publicKey })` | Vérifie une signature ML-DSA |

### Opérations API

| Méthode | Description |
|---|---|
| `keys.register({ publicKey, userId })` | Enregistre une clé publique |
| `keys.get(userId)` | Récupère la clé publique d'un utilisateur |
| `keys.revoke(keyId)` | Révoque une clé |
| `vault.store({ data, ttl })` | Stocke un blob chiffré |
| `vault.get(blobId)` | Récupère un blob chiffré |
| `account.usage()` | Statistiques d'utilisation |
| `account.plan()` | Informations sur le plan actuel |

## Algorithmes supportés

| Algorithme | Standard | Niveau NIST | Usage |
|---|---|---|---|
| ML-KEM-768 | FIPS 203 | Level 3 | Encapsulation de clé (plan Free) |
| ML-KEM-1024 | FIPS 203 | Level 5 | Encapsulation de clé (plan Pro+) |
| ML-DSA-65 | FIPS 204 | Level 3 | Signature numérique |
| ML-DSA-87 | FIPS 204 | Level 5 | Signature numérique |
| AES-256-GCM | — | — | Chiffrement symétrique authentifié |

## Licence

Propriétaire — © 2026 QuantiquePrime
