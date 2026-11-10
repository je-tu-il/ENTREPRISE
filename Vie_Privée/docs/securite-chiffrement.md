# 3 Règles d'Or du Chiffrement — Stockage des Données Sensibles

> Conformité RGPD (Art. 32) et recommandations CNIL/ANSSI pour le stockage de pièces d'identité et informations clients.

---

## Règle n°1 — Chiffrement au Repos (Data at Rest)

### Principe
Toute donnée personnelle stockée dans la base de données, les fichiers ou les sauvegardes **doit être chiffrée**.

### Implémentation

| Élément | Standard | Détail |
|---|---|---|
| **Base de données** | AES-256-GCM | Chiffrement au niveau des colonnes sensibles (nom, adresse, pièce d'identité) — pas seulement le disque |
| **Fichiers (pièces d'identité)** | AES-256-GCM | Chaque fichier chiffré individuellement avant stockage (pas de stockage en clair, même temporairement) |
| **Sauvegardes** | AES-256-GCM | Les sauvegardes (backups) doivent être chiffrées avec une clé distincte de la clé de production |

### Points clés
- ❌ **Ne jamais stocker une pièce d'identité en clair** (ni en base, ni en fichier temporaire)
- ✅ **Chiffrement côté application** (pas uniquement « Transparent Data Encryption » du SGBD, qui ne protège pas contre un accès SQL non autorisé)
- ✅ **Utiliser des enveloppes de chiffrement** : chaque document est chiffré avec une clé unique (DEK — Data Encryption Key), elle-même chiffrée par une clé maîtresse (KEK — Key Encryption Key)

---

## Règle n°2 — Chiffrement en Transit (Data in Transit)

### Principe
Toute donnée échangée entre le client et le serveur, ou entre services internes, **doit transiter via un canal chiffré**.

### Implémentation

| Canal | Standard | Détail |
|---|---|---|
| **Client ↔ Serveur** | TLS 1.3 | Certificat Let's Encrypt ou équivalent, HSTS activé, score A+ sur SSL Labs |
| **Serveur ↔ Base de données** | TLS 1.2+ | Connexion chiffrée obligatoire, vérification du certificat serveur |
| **API internes** | mTLS | Authentification mutuelle entre microservices (chaque service possède son propre certificat) |
| **E-mails transactionnels** | STARTTLS + DKIM + SPF + DMARC | Protection contre l'interception et l'usurpation d'identité |

### Points clés
- ❌ **Désactiver TLS 1.0 et 1.1** (vulnérables : POODLE, BEAST)
- ❌ **Interdire les cipher suites faibles** (RC4, DES, 3DES, MD5)
- ✅ **Certificate pinning** sur l'application mobile (si applicable)
- ✅ **Perfect Forward Secrecy (PFS)** activé pour empêcher le déchiffrement rétroactif

---

## Règle n°3 — Gestion des Clés et Contrôle d'Accès

### Principe
Le chiffrement n'a de valeur que si les **clés sont correctement gérées** et l'accès est strictement contrôlé.

### Implémentation

| Aspect | Standard | Détail |
|---|---|---|
| **Stockage des clés** | HSM / KMS cloud | Jamais en dur dans le code, jamais sur le même serveur que les données |
| **Rotation des clés** | Tous les 90 jours | Rotation automatique des KEK ; les DEK sont re-chiffrées avec la nouvelle KEK |
| **Accès aux données** | RBAC + principe du moindre privilège | Seuls les processus autorisés peuvent déchiffrer ; aucun humain n'a accès aux clés en clair |
| **Journalisation** | Audit trail immuable | Chaque accès à une donnée sensible est journalisé (qui, quand, quoi) — conservation 1 an minimum |

### Points clés
- ❌ **Ne jamais stocker les clés dans le code source** (utiliser des variables d'environnement ou un vault type HashiCorp Vault)
- ❌ **Ne jamais loguer des données personnelles en clair** dans les fichiers de log
- ✅ **Séparation des environnements** : clés de dev ≠ clés de staging ≠ clés de production
- ✅ **Procédure de compromission** : plan documenté de rotation d'urgence en cas de fuite de clé
- ✅ **Droit à l'oubli technique** : capacité de supprimer de manière irréversible les données d'un utilisateur (destruction de la DEK associée = données illisibles)

---

## Résumé Visuel

```
┌─────────────────────────────────────────────────┐
│                UTILISATEUR                       │
│              (navigateur / app)                  │
└──────────────────┬──────────────────────────────┘
                   │  TLS 1.3 (Règle 2)
                   ▼
┌─────────────────────────────────────────────────┐
│               SERVEUR API                        │
│  ┌─────────────────────────────────────────┐     │
│  │  Chiffrement applicatif (Règle 1)       │     │
│  │  AES-256-GCM par document               │     │
│  └─────────────────────────────────────────┘     │
└──────────────────┬──────────────────────────────┘
                   │  mTLS (Règle 2)
                   ▼
┌─────────────────────────────────────────────────┐
│          BASE DE DONNÉES                         │
│  Données chiffrées au repos (Règle 1)            │
│  Clés stockées dans KMS séparé (Règle 3)         │
└─────────────────────────────────────────────────┘
```

---

*Références : RGPD Art. 32, Recommandations CNIL sur le chiffrement, Guide ANSSI « Recommandations de sécurité relatives à TLS ».*
