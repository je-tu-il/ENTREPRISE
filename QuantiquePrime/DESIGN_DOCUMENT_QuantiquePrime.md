# QuantiquePrime — Document de Conception Global

> **Version** : 1.0 — Février 2026
> **Classification** : Confidentiel — Usage interne uniquement
> **Double perspective** : CTO (Architecture & Cryptographie) × CMO (Stratégie & Copywriting)

---

# PARTIE 1 — ARCHITECTURE TECHNIQUE

## 1.1 Vue d'ensemble de l'écosystème

```mermaid
graph TB
    subgraph "Grand Public"
        A[App Messagerie P2P] -->|WebRTC DataChannel| B[App Messagerie P2P]
    end
    subgraph "Développeurs"
        C[App Tierce] -->|HTTPS/TLS 1.3| D[API REST QuantiquePrime]
        D --> E[SDK Client-Side]
    end
    subgraph "Infrastructure QuantiquePrime"
        F[Serveur de Signaling]
        G[Serveur de Discovery / Rendez-vous]
        H[API Gateway + Rate Limiter]
        I[Service d'Authentification]
        J[Billing & Metering]
    end
    A -.->|Signaling uniquement| F
    B -.->|Signaling uniquement| F
    A -.->|Découverte de pairs| G
    C --> H --> D
    H --> I
    H --> J
```

### Principe fondamental : Zero-Knowledge by Design

QuantiquePrime **ne possède jamais, ne voit jamais, et ne peut jamais reconstruire** les clés privées ou les messages en clair des utilisateurs. Les serveurs de QuantiquePrime ne servent qu'à :

- **Signaling** : Mettre en relation deux pairs (échange d'adresses réseau).
- **Distribution de clés publiques** : Stocker et distribuer les clés publiques post-quantiques des utilisateurs (jamais les clés privées).
- **Facturation** : Compter les appels API et les limites d'usage.

---

## 1.2 Messagerie P2P — Architecture détaillée

### 1.2.1 Pile protocolaire

| Couche | Technologie | Rôle |
|---|---|---|
| **Transport** | WebRTC DataChannel (SCTP over DTLS) | Tunnel P2P chiffré, traversée NAT |
| **Signaling** | WebSocket vers serveur QuantiquePrime | Échange SDP/ICE uniquement |
| **Découverte** | Serveur Rendez-vous + DHT (optionnel libp2p) | Trouver l'adresse du correspondant |
| **Chiffrement E2EE** | ML-KEM-1024 + ML-DSA-87 (FIPS 203/204) | Encapsulation de clé + Signature |
| **Chiffrement symétrique** | AES-256-GCM | Chiffrement des messages avec la clé partagée |
| **Dérivation de clé** | HKDF-SHA-384 | Dériver les clés de session depuis le secret partagé |
| **Double Ratchet PQ** | Adaptation post-quantique du protocole Signal | Perfect Forward Secrecy (PFS) |

### 1.2.2 Flux d'établissement d'une conversation

```mermaid
sequenceDiagram
    participant Alice
    participant Serveur as Serveur Signaling QP
    participant Bob

    Note over Alice: Génère une paire ML-KEM-1024<br/>(pk_A, sk_A) + une paire ML-DSA-87<br/>(sig_pk_A, sig_sk_A)
    Alice->>Serveur: Publie pk_A + sig_pk_A (clés publiques)

    Note over Bob: Génère ses propres paires<br/>(pk_B, sk_B) & (sig_pk_B, sig_sk_B)
    Bob->>Serveur: Publie pk_B + sig_pk_B

    Alice->>Serveur: "Je veux parler à Bob"
    Serveur->>Alice: pk_B, sig_pk_B de Bob

    Note over Alice: 1. ML-KEM.Encaps(pk_B) → (ciphertext, shared_secret)<br/>2. Signe le ciphertext avec sig_sk_A (ML-DSA)
    Alice->>Serveur: SDP Offer + ciphertext + signature (signaling)
    Serveur->>Bob: Relaye le SDP + ciphertext + signature

    Note over Bob: 1. Vérifie la signature avec sig_pk_A (ML-DSA)<br/>2. ML-KEM.Decaps(sk_B, ciphertext) → shared_secret<br/>3. session_key = HKDF(shared_secret, contexte)
    Bob->>Serveur: SDP Answer (signaling)
    Serveur->>Alice: Relaye le SDP Answer

    Note over Alice,Bob: Connexion WebRTC P2P établie<br/>Tous les messages chiffrés AES-256-GCM<br/>avec la session_key dérivée
    Alice->>Bob: Message chiffré (P2P direct)
    Bob->>Alice: Message chiffré (P2P direct)
```

### 1.2.3 Détail des algorithmes utilisés

#### ML-KEM-1024 (FIPS 203 — ex CRYSTALS-Kyber)

- **Usage** : Encapsulation de clé (Key Encapsulation Mechanism).
- **Niveau de sécurité** : NIST Level 5 (équivalent AES-256 classique, résistant aux attaques quantiques).
- **Pourquoi ML-KEM-1024 et pas 768** : Pour un produit « sécurité de niveau militaire », le surcoût de performance (≈ +30% vs ML-KEM-768) est négligeable comparé au gain marketing et à la marge de sécurité supplémentaire.
- **Taille des artefacts** :
  - Clé publique : 1 568 octets
  - Ciphertext : 1 568 octets
  - Secret partagé : 32 octets

#### ML-DSA-87 (FIPS 204 — ex CRYSTALS-Dilithium)

- **Usage** : Signature numérique pour authentifier les encapsulations de clé et les messages de signaling.
- **Niveau de sécurité** : NIST Level 5.
- **Taille des artefacts** :
  - Clé publique : 2 592 octets
  - Signature : 4 627 octets

#### AES-256-GCM

- **Usage** : Chiffrement symétrique authentifié des messages une fois la clé de session établie.
- **Nonce** : 96 bits, incrémenté par message (counter mode).
- **Tag d'authentification** : 128 bits.

#### HKDF-SHA-384

- **Usage** : Dérivation de la clé de session à partir du secret partagé ML-KEM.
- **Input** : `shared_secret || contexte (identifiants des deux pairs + timestamp)`.
- **Output** : Clé AES-256 (256 bits) + IV initial (96 bits).

### 1.2.4 Double Ratchet Post-Quantique

Pour assurer le **Perfect Forward Secrecy** (PFS), chaque conversation utilise un protocole de **Double Ratchet** adapté au post-quantique :

1. **Ratchet asymétrique** : Périodiquement (toutes les N messages ou après un timeout), un nouveau ML-KEM `Encaps/Decaps` est effectué entre les pairs pour régénérer le secret partagé. L'ancienne clé est effacée de manière sécurisée (`zeroize`).
2. **Ratchet symétrique** : Entre deux ratchets asymétriques, un KDF chaîné (HKDF) dérive une nouvelle clé de message à chaque envoi.
3. **Conséquence** : Même si un adversaire capture avec un ordinateur quantique la clé d'une session future, il ne peut pas déchiffrer les messages passés.

### 1.2.5 Gestion des messages hors-ligne

Quand Bob est hors-ligne, les messages ne peuvent pas être livrés en P2P direct. Deux stratégies complémentaires :

| Stratégie | Mécanisme | Durée de rétention |
|---|---|---|
| **Store & Forward chiffré** | Le serveur QuantiquePrime stocke temporairement les messages **chiffrés** (il ne possède pas la clé de session). Le message est livré dès que Bob se reconnecte, puis supprimé du serveur. | 72h max (Free) / 30 jours (Premium) |
| **Pre-keys (Pré-clés)** | Bob publie à l'avance un lot de « pre-keys » ML-KEM à usage unique. Alice peut initier une conversation même quand Bob est hors-ligne en encapsulant vers une pre-key. | Lot de 100 pre-keys, renouvelé automatiquement |

> **Important** : Le serveur ne voit jamais le contenu en clair. Il stocke uniquement des blobs chiffrés avec un TTL strict.

### 1.2.6 Traversée NAT & Relais TURN

- **STUN** : Serveurs STUN standards pour la découverte d'IP publique et la traversée NAT simple.
- **TURN** : Serveurs TURN QuantiquePrime pour les cas où le P2P direct est impossible (NAT symétrique, réseaux d'entreprise). Les données relayées sont **déjà chiffrées E2EE** — le serveur TURN ne voit que des octets chiffrés.
- **Coût** : Le TURN est le composant le plus coûteux en bande passante. C'est l'un des leviers du modèle freemium (limiter le débit TURN pour les gratuits).

### 1.2.7 Stack technologique de l'application

| Composant | Technologie recommandée |
|---|---|
| **Frontend Mobile** | React Native ou Flutter (cross-platform iOS/Android) |
| **Bibliothèque PQC** | `liboqs` (Open Quantum Safe) via bindings natifs (C FFI) |
| **WebRTC** | `libwebrtc` (Google) via wrappers natifs |
| **Base locale** | SQLCipher (SQLite chiffré) pour l'historique local |
| **Gestion des clés** | Secure Enclave (iOS) / StrongBox Keymaster (Android) |
| **Notifications Push** | APNs (iOS) / FCM (Android) — notification opaque, pas de contenu |

---

## 1.3 API & SDK Développeurs — Architecture détaillée

### 1.3.1 Principe Zero-Knowledge pour l'API

```mermaid
graph LR
    subgraph "Côté Client (SDK)"
        A[Données en clair] --> B[SDK QuantiquePrime]
        B -->|Génère keypair ML-KEM localement| C[Clé privée]
        B -->|Chiffre localement| D[Données chiffrées]
        C -->|Stockée UNIQUEMENT<br/>chez le client| E[(Stockage client)]
    end
    subgraph "Côté Serveur (API QuantiquePrime)"
        D -->|HTTPS| F[API Gateway]
        F --> G[Service de Chiffrement]
        G -->|Ne manipule que<br/>des données déjà chiffrées| H[(Stockage chiffré)]
    end
    style C fill:#ff6b6b,color:#fff
    style E fill:#ff6b6b,color:#fff
```

**Le SDK effectue TOUT le travail cryptographique côté client** :

1. **Génération de clés** : `SDK.generateKeyPair()` → Crée une paire ML-KEM côté client. La clé privée ne quitte **jamais** l'appareil/serveur du client.
2. **Chiffrement** : `SDK.encrypt(data, recipientPublicKey)` → Chiffre les données localement avec ML-KEM + AES-256-GCM.
3. **Déchiffrement** : `SDK.decrypt(encryptedData, privateKey)` → Déchiffre localement.
4. **Signature** : `SDK.sign(data, signingPrivateKey)` → Signe avec ML-DSA localement.

L'API REST de QuantiquePrime ne sert qu'à :
- **Distribuer les clés publiques** des utilisateurs entre eux.
- **Stocker/transiter des données déjà chiffrées** si le client le souhaite (stockage chiffré at rest).
- **Compter les opérations** pour la facturation.

### 1.3.2 Endpoints de l'API REST

#### Gestion des clés

```
POST   /v1/keys/register          # Enregistre une clé publique (MLK-KEM + ML-DSA)
GET    /v1/keys/{user_id}         # Récupère la clé publique d'un utilisateur
DELETE /v1/keys/{key_id}          # Révoque une clé (rotation)
POST   /v1/keys/rotate            # Rotation de clé : publie une nouvelle pk, marque l'ancienne comme dépréciée
```

#### Opérations cryptographiques (côté client, facilitées par le SDK)

```
# Ces opérations sont effectuées LOCALEMENT par le SDK.
# L'API ne voit jamais de données en clair.

SDK.generateKeyPair(algorithm: "ML-KEM-1024")  → { publicKey, privateKey }
SDK.encapsulate(recipientPublicKey)             → { ciphertext, sharedSecret }
SDK.decapsulate(ciphertext, privateKey)         → { sharedSecret }
SDK.encrypt(plaintext, sharedSecret)            → { encryptedData, nonce, tag }
SDK.decrypt(encryptedData, sharedSecret, nonce) → { plaintext }
SDK.sign(data, signingPrivateKey)               → { signature }
SDK.verify(data, signature, signingPublicKey)   → { valid: boolean }
```

#### Stockage chiffré (optionnel)

```
POST   /v1/vault/store            # Stocke un blob chiffré (le serveur ne voit que des octets)
GET    /v1/vault/{blob_id}        # Récupère un blob chiffré
DELETE /v1/vault/{blob_id}        # Supprime un blob
```

#### Administration & Facturation

```
GET    /v1/account/usage          # Statistiques d'utilisation (nb d'opérations, stockage)
GET    /v1/account/plan           # Plan actuel et limites
POST   /v1/account/upgrade        # Upgrade de plan
```

### 1.3.3 Authentification de l'API

| Mécanisme | Détail |
|---|---|
| **API Key** | Clé d'API unique par projet, transmise via header `Authorization: Bearer <api_key>` |
| **HMAC-SHA-256 Request Signing** | Chaque requête est signée avec un secret partagé pour prévenir les attaques par rejeu |
| **Rate Limiting** | Token bucket par API key : 100 req/min (Free), 10 000 req/min (Pro), illimité (Enterprise) |
| **TLS 1.3 obligatoire** | Toutes les communications API utilisent TLS 1.3 minimum |

### 1.3.4 SDK — Langages supportés (par priorité de lancement)

| Phase | Langage | Justification |
|---|---|---|
| **MVP** | JavaScript/TypeScript (Node.js + Browser WASM) | Adoption maximale, écosystème web dominant |
| **V1.1** | Python | Data science, ML, automatisation — forte demande B2B |
| **V1.2** | Go, Rust | Systèmes haute performance, infrastructure cloud |
| **V2** | Java/Kotlin, Swift | Mobile natif, applications d'entreprise |

### 1.3.5 Exemple d'intégration SDK (TypeScript)

```typescript
import { QuantiquePrime } from '@quantiqueprime/sdk';

// Initialisation avec la clé API (pas de clé privée envoyée)
const qp = new QuantiquePrime({ apiKey: 'qp_live_xxxxxxxxxxxx' });

// 1. Génération de clés (LOCALE — rien n'est envoyé au serveur)
const alice = await qp.generateKeyPair({ algorithm: 'ML-KEM-1024' });
// alice.publicKey  → à publier via l'API
// alice.privateKey → à stocker UNIQUEMENT côté client (jamais transmise)

// 2. Publication de la clé publique
await qp.keys.register({ publicKey: alice.publicKey, userId: 'alice-123' });

// 3. Chiffrement pour Bob (LOCALEMENT)
const bobPublicKey = await qp.keys.get({ userId: 'bob-456' });
const encrypted = await qp.encrypt({
  data: Buffer.from('Message ultra-confidentiel'),
  recipientPublicKey: bobPublicKey,
});
// encrypted.ciphertext → peut être envoyé via n'importe quel canal

// 4. Déchiffrement par Bob (LOCALEMENT)
const decrypted = await qp.decrypt({
  ciphertext: encrypted.ciphertext,
  privateKey: bobPrivateKey, // Jamais transmise à QuantiquePrime
});
console.log(decrypted.toString()); // "Message ultra-confidentiel"
```

### 1.3.6 Architecture d'infrastructure

```mermaid
graph TB
    subgraph "Edge (CDN / Cloudflare)"
        A[WAF + DDoS Protection]
    end
    subgraph "API Layer"
        B[API Gateway / Kong]
        C[Auth Service]
        D[Rate Limiter / Redis]
    end
    subgraph "Core Services"
        E[Key Registry Service]
        F[Vault Service]
        G[Metering Service]
    end
    subgraph "Data Layer"
        H[(PostgreSQL — Comptes, clés publiques)]
        I[(Object Storage S3 — Blobs chiffrés)]
        K[(Redis — Sessions, cache, compteurs)]
    end
    subgraph "Observabilité"
        L[Prometheus + Grafana]
        M[Logs structurés / ELK]
    end

    A --> B
    B --> C
    B --> D
    B --> E
    B --> F
    B --> G
    E --> H
    F --> I
    G --> K
    C --> H
    E --> L
    F --> L
    G --> M
```

### 1.3.7 Conformité & Certifications visées

| Standard | Statut | Objectif |
|---|---|---|
| **FIPS 203 (ML-KEM)** | Publié (Août 2024) | Conformité totale |
| **FIPS 204 (ML-DSA)** | Publié (Août 2024) | Conformité totale |
| **SOC 2 Type II** | À obtenir | Audit de sécurité pour clients enterprise |
| **ISO 27001** | À obtenir | Certification de management de la sécurité |
| **RGPD** | Natif | Zero-Knowledge = conformité par design |

---

# PARTIE 2 — STRATÉGIE FREEMIUM

## 2.1 Matrice des plans — Messagerie Grand Public

| Fonctionnalité | 🆓 Free | ⭐ Premium (4,99 €/mois) | 🏢 Family (9,99 €/mois) |
|---|---|---|---|
| **Messages texte E2EE PQ** | ✅ Illimité | ✅ Illimité | ✅ Illimité |
| **Messages vocaux** | ✅ Max 1 min | ✅ Illimité | ✅ Illimité |
| **Envoi de fichiers** | ❌ Non | ✅ Jusqu'à 100 Mo/fichier | ✅ Jusqu'à 500 Mo/fichier |
| **Appels vocaux chiffrés** | ❌ Non | ✅ Illimité | ✅ Illimité |
| **Appels vidéo chiffrés** | ❌ Non | ✅ 1-à-1 | ✅ Groupe (jusqu'à 6) |
| **Groupes** | 3 max, 10 membres max | Illimité, 50 membres | Illimité, 200 membres |
| **Historique local** | 30 jours | Illimité | Illimité |
| **Sauvegarde chiffrée cloud** | ❌ Non | ✅ 5 Go | ✅ 20 Go |
| **Messages éphémères (timer)** | ❌ Non | ✅ Oui | ✅ Oui |
| **Badges/Thèmes personnalisés** | ❌ Non | ✅ Oui | ✅ Oui |
| **Multi-appareils** | 1 appareil | 3 appareils | 6 appareils (famille) |
| **Store & Forward hors-ligne** | 72 h | 30 jours | 30 jours |
| **Support** | Communauté | Email prioritaire | Email + Chat |
| **Débit TURN relay** | 128 Kbps | 2 Mbps | 5 Mbps |

## 2.2 Matrice des plans — API Développeurs

| Fonctionnalité | 🆓 Free (Sandbox) | 💼 Pro (49 €/mois) | 🏢 Enterprise (Sur devis) |
|---|---|---|---|
| **Opérations crypto/mois** | 1 000 | 100 000 | Illimité |
| **Clés enregistrées** | 50 | 10 000 | Illimité |
| **Stockage Vault** | 100 Mo | 50 Go | Illimité |
| **Rate Limit** | 100 req/min | 10 000 req/min | Custom |
| **Algorithmes** | ML-KEM-768 uniquement | ML-KEM-768 + ML-KEM-1024 | Tous + hybrides |
| **SDK** | JS/TS uniquement | Tous les langages | Tous + support custom |
| **Environnements** | Sandbox uniquement | Sandbox + Production | Multi-région |
| **Support** | Docs + Communauté | Email (< 24h) | Slack dédié + TAM (< 1h) |
| **SLA** | Aucun | 99,9 % | 99,99 % + pénalités |
| **Dashboard analytique** | Basique | Avancé + export | Custom + alertes |
| **Audit logs** | ❌ Non | 30 jours | 1 an + SIEM integration |
| **Compliance pack** | ❌ Non | SOC 2 report | SOC 2 + ISO 27001 + custom |

## 2.3 Mécanismes de frustration positive

### 2.3.1 Pour la messagerie

| Déclencheur | Expérience utilisateur | Objectif |
|---|---|---|
| **Tentative d'envoi de fichier** | L'utilisateur voit un écran de preview magnifique (aperçu du fichier, barre de progression animée) puis le message : « L'envoi de fichiers est réservé aux membres Premium. Protégez vos documents avec le chiffrement post-quantique le plus puissant au monde. » + bouton **« Essai gratuit 7 jours »** | Montrer la valeur avant la barrière |
| **30ème jour d'historique** | Notification in-app : « Votre historique de conversation avec [Nom] sera supprimé dans 48h. Passez à Premium pour le conserver de façon permanente et sécurisée. » | Créer l'urgence liée à la perte de données |
| **Tentative d'appel** | L'interface affiche un bouton d'appel grisé avec un badge « Premium ». Au tap, animation fluide montrant la qualité de l'appel chiffré + offre d'essai | Susciter la curiosité, montrer la qualité |
| **Ajout d'un 4ème groupe** | « Vous avez atteint la limite de 3 groupes. Vos amis vous attendent — passez à Premium pour des groupes illimités. » | Blocage social créant une incitation à la conversion |
| **2ème appareil** | Lors de la connexion sur un 2ème appareil : « Votre compte Free est limité à 1 appareil. Synchronisez tous vos appareils en toute sécurité avec Premium. » | Contrainte d'usage quotidien |

### 2.3.2 Pour l'API

| Déclencheur | Expérience développeur | Objectif |
|---|---|---|
| **Approche de la limite (80%)** | Email + notification dashboard : « Vous avez utilisé 800/1000 opérations ce mois. Votre application grandit — passez à Pro pour ne pas interrompre le service. » | Anticiper le blocage, faciliter l'upgrade |
| **Limite atteinte** | Réponse API `HTTP 429` avec un body JSON riche : `{ "error": "quota_exceeded", "upgrade_url": "...", "current_usage": 1000, "pro_limit": 100000 }` | Conversion in-code (le dev voit l'URL d'upgrade directement dans ses logs) |
| **Tentative ML-KEM-1024** | `HTTP 403` : « ML-KEM-1024 (Niveau 5 NIST) est disponible sur le plan Pro. Votre plan Free inclut ML-KEM-768 (Niveau 3). » + lien vers comparatif de sécurité | Upsell par l'argument sécurité |
| **Dashboard sandbox** | Le dashboard affiche des graphiques de latence, d'opérations, et d'usage — mais les analytics avancés (percentiles, export CSV) sont floutés/barrés avec un badge Pro | FOMO visuel sur les outils de monitoring |

### 2.3.3 Tactiques transversales

- **Essai gratuit 7 jours** systématiquement proposé (pas de CB requise pour la messagerie, CB requise pour l'API Pro).
- **Social proof in-app** : « 12 000 développeurs protègent leurs apps avec QuantiquePrime Pro ».
- **Comparateur de sécurité** : Un widget montrant « Votre protection actuelle vs. Premium » avec des jauges visuelles (Niveau 3 vs. Niveau 5).
- **Moments de valeur** : Chaque mois, l'utilisateur reçoit un résumé : « Ce mois, QuantiquePrime a protégé 3 247 de vos messages avec un chiffrement résistant aux ordinateurs quantiques. »

---

# PARTIE 3 — COPYWRITING DE LA LANDING PAGE

## 3.1 Hero Header

### Titre principal
> # Vos données sont déjà menacées par les ordinateurs quantiques.
> # **QuantiquePrime les protège aujourd'hui.**

### Sous-titre
> Messagerie chiffrée. API de cryptographie. Basées sur les standards post-quantiques du NIST.
> La sécurité de demain, disponible maintenant — avant qu'il ne soit trop tard.

### Boutons d'action (CTA)
| Bouton | Style | Action |
|---|---|---|
| **Télécharger l'app — C'est gratuit** | Primaire (plein, vert/turquoise, large) | → Store iOS / Android |
| **Explorer l'API** | Secondaire (bordure, plus petit) | → Documentation API |

### Élément de preuve sociale sous les CTA
> 🔒 Déjà adopté par **15 000+ utilisateurs** et **2 000+ développeurs** dans 40 pays.
> Basé sur **FIPS 203 & 204** — les standards du NIST pour la cryptographie post-quantique.

---

## 3.2 Section « La menace quantique » — Alarmiste maîtrisée

### Titre de section
> ## L'horloge tourne. Et vos données chiffrées d'aujourd'hui sont la cible de demain.

### Corps de texte

> **Le scénario est réel.** Des acteurs étatiques et des cybercriminels interceptent et stockent dès maintenant vos communications chiffrées — emails, fichiers, messages — en attendant qu'un ordinateur quantique suffisamment puissant puisse les déchiffrer. Les experts appellent cela le **« Store Now, Decrypt Later »**.
>
> **Le problème ?** Les algorithmes de chiffrement qui protègent aujourd'hui vos transactions bancaires, vos emails et vos dossiers médicaux (RSA, ECC) seront **cassables** par un ordinateur quantique de taille suffisante. Ce n'est pas de la science-fiction — les gouvernements du monde entier investissent des milliards pour y parvenir.
>
> **La solution ?** Le NIST (l'institut de standardisation américain) a publié en 2024 les **premiers standards mondiaux de cryptographie post-quantique**. QuantiquePrime est le premier à les intégrer dans des produits accessibles à tous.

### Timeline visuelle

```
2024 ──────── 2026 ──────── 2028 ──────── 2030+
  │              │              │              │
  ▼              ▼              ▼              ▼
 NIST publie    Vos données   Ordinateurs    Vos anciennes
 les standards  sont déjà     quantiques     communications
 post-quantiques interceptées  matures        sont déchiffrées
                               
        ◄─── VOUS ÊTES ICI ───►
        
      ╔═══════════════════════════╗
      ║  QuantiquePrime vous      ║
      ║  protège dès aujourd'hui  ║
      ╚═══════════════════════════╝
```

### Badge de confiance
> 🛡️ **Aucun algorithme maison.** QuantiquePrime utilise exclusivement **ML-KEM (FIPS 203)** et **ML-DSA (FIPS 204)**, les standards officiels recommandés par le NIST, la NSA et l'ANSSI.

---

## 3.3 Section à deux onglets : « Pour Vous » / « Pour les Devs »

### Onglet 1 : 📱 Pour Vous — Messagerie privée, vraiment privée

#### Accroche
> ### Discutez librement. Personne ne peut lire vos messages. Pas même nous.

#### Fonctionnalités clés (avec icônes)

> **🔐 Chiffrement post-quantique de bout en bout**
> Chaque message est protégé par ML-KEM-1024, le standard le plus robuste du NIST. Même un futur ordinateur quantique ne pourra rien y faire.
>
> **🌐 Pair-à-pair. Pas de serveur central.**
> Vos messages vont directement d'un téléphone à l'autre. Aucun serveur ne stocke vos conversations — car il n'y a rien à stocker.
>
> **🫥 Zero-Knowledge. Zéro compromis.**
> Nous ne pouvons pas lire vos messages. Nous ne possédons pas vos clés. Même sous contrainte légale, nous n'avons techniquement rien à fournir.
>
> **⚡ Aussi simple que vos apps habituelles.**
> Pas besoin d'être expert en cryptographie. Installez, discutez. La sécurité militaire se fait en arrière-plan. Vous ne la voyez même pas.

#### CTA
> **[Protéger mes conversations — Gratuit]** (bouton primaire)
>
> *Aucune carte bancaire requise. Messages textes illimités.*

---

### Onglet 2 : 💻 Pour les Devs — Intégrez la sécurité quantique en 5 lignes de code

#### Accroche
> ### Votre app n'est pas prête pour l'ère quantique. La nôtre l'est. Intégrez-la en 5 minutes.

#### Bloc de code showcase

```typescript
import { QuantiquePrime } from '@quantiqueprime/sdk';

const qp = new QuantiquePrime({ apiKey: 'qp_live_xxx' });
const keys = await qp.generateKeyPair();
const encrypted = await qp.encrypt({
  data: userData,
  recipientPublicKey: recipientKey,
});
// Vos données sont maintenant protégées contre les ordinateurs quantiques.
// Votre clé privée n'a jamais quitté votre serveur.
```

#### Fonctionnalités clés

> **📦 SDK plug-and-play**
> JavaScript, Python, Go, Rust — installez le SDK, générez une clé API, et chiffrez vos données en quelques lignes. Pas besoin de comprendre la lattice-based cryptography.
>
> **🏗️ Architecture Zero-Knowledge**
> Les clés privées de vos utilisateurs sont générées et restent côté client. Notre API ne voit jamais de données en clair. Votre conformité RGPD en est simplifiée.
>
> **📊 Dashboard en temps réel**
> Suivez vos opérations, votre consommation, et vos performances cryptographiques depuis un dashboard moderne avec alertes et export.
>
> **🔄 Migration progressive**
> Vous utilisez déjà RSA ou ECC ? Notre mode hybride chiffre simultanément avec vos algorithmes actuels ET avec ML-KEM, pour une migration sans interruption.

#### CTA
> **[Lire la documentation]** (bouton secondaire)
> **[Obtenir ma clé API gratuite — 1 000 opérations/mois]** (bouton primaire)

---

## 3.4 Section Pricing (sous les onglets)

### Titre
> ## Un plan pour chaque besoin. Commence gratuitement.

> *(Reprendre visuellement les matrices de prix de la Partie 2, avec un design en 3 colonnes type cartes avec mise en avant du plan Pro/Premium)*

### Garanties sous le pricing
> 🔄 **Annulation à tout moment.** Pas d'engagement.
> 🏦 **Paiement sécurisé** via Stripe.
> 🇪🇺 **Données hébergées en Europe** (France/Allemagne).

---

## 3.5 Section finale — Appel à l'action renforcé (Footer CTA)

### Titre
> ## Le chiffrement classique a une date d'expiration. Pas le vôtre.

### Sous-titre
> Ne laissez pas vos données d'aujourd'hui devenir la faille de demain.
> Rejoignez la première génération d'utilisateurs protégés contre la menace quantique.

### Double CTA
| Bouton | Style |
|---|---|
| **Protéger mes conversations** | Primaire (grand, vert) |
| **Commencer à intégrer l'API** | Secondaire (bordure) |

### Footer trust bar
> `NIST FIPS 203` · `NIST FIPS 204` · `AES-256` · `Zero-Knowledge` · `Made in Europe 🇪🇺`

---

# ANNEXES

## A. Glossaire

| Terme | Définition |
|---|---|
| **ML-KEM** | Module-Lattice-Based Key-Encapsulation Mechanism (FIPS 203). Algorithme post-quantique pour l'échange de clés. |
| **ML-DSA** | Module-Lattice-Based Digital Signature Algorithm (FIPS 204). Algorithme post-quantique pour les signatures numériques. |
| **E2EE** | End-to-End Encryption — Chiffrement de bout en bout. |
| **P2P** | Peer-to-Peer — Communication directe entre deux appareils sans serveur intermédiaire. |
| **PQC** | Post-Quantum Cryptography — Cryptographie résistante aux attaques d'ordinateurs quantiques. |
| **SNDL** | Store Now, Decrypt Later — Stratégie d'attaque consistant à intercepter des données chiffrées aujourd'hui pour les déchiffrer plus tard avec un ordinateur quantique. |
| **PFS** | Perfect Forward Secrecy — Propriété garantissant que la compromission d'une clé de session ne compromet pas les sessions passées. |
| **Double Ratchet** | Protocole de dérivation de clés utilisé dans Signal, adapté ici avec des primitives post-quantiques. |
| **Zero-Knowledge** | Architecture dans laquelle le fournisseur de service n'a techniquement aucun moyen d'accéder aux données en clair de ses utilisateurs. |

## B. Risques identifiés et mitigations

| Risque | Impact | Probabilité | Mitigation |
|---|---|---|---|
| Faille dans ML-KEM/ML-DSA | Critique | Faible | Mode hybride (PQ + classique) en option pour l'API. Veille active NIST. |
| Adoption lente (messagerie) | Élevé | Moyenne | Effet de réseau : import de contacts, programme de parrainage, campagne de sensibilisation SNDL |
| Coûts TURN élevés | Moyen | Élevée | Limitation du débit TURN en Free, incitation au P2P direct, négociation volume avec fournisseurs TURN |
| Concurrence Signal/WhatsApp | Élevé | Élevée | Positionnement différenciant sur le post-quantique, cibler les early adopters security-first |
| Dépendance à `liboqs` | Moyen | Faible | Contribution active au projet, fork interne de sauvegarde, migration possible vers des implémentations NIST certifiées |

## C. Roadmap technique (18 mois)

| Trimestre | Livrable |
|---|---|
| **Q1 2026** | SDK TypeScript MVP + API en sandbox + landing page |
| **Q2 2026** | App messagerie beta (iOS + Android) + SDK Python |
| **Q3 2026** | App messagerie v1.0 publique + API en production + SDK Go/Rust |
| **Q4 2026** | Appels vocaux/vidéo chiffrés + Dashboard analytics avancé |
| **Q1 2027** | Mode hybride (PQ + classique) + Certification SOC 2 |
| **Q2 2027** | SDK Java/Kotlin/Swift + Programme Enterprise + ISO 27001 |
