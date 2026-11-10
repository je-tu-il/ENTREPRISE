# Arborescence de l'Espace Client — Dashboard Sécurisé

---

## Vue d'ensemble

```
🏠 Dashboard (page d'accueil après connexion)
│
├── 📊 Tableau de Bord (/dashboard)
│   ├── Score de confidentialité (jauge visuelle 0-100%)
│   ├── Résumé rapide (X brokers trouvés / X supprimés / X en cours)
│   ├── Dernière activité (3 actions les plus récentes)
│   └── CTA « Voir le rapport complet »
│
├── 🔍 Mon Scan (/scan)
│   ├── Résultat du dernier scan
│   │   ├── Liste des data brokers identifiés
│   │   ├── Statut par broker : 🟢 Supprimé / 🟡 En cours / 🔴 Trouvé
│   │   ├── Date de détection
│   │   └── Type de données exposées (nom, email, téléphone, adresse)
│   ├── Historique des scans
│   └── Bouton « Relancer un scan »
│
├── 📋 Journal d'Activité (/activity)
│   ├── Timeline chronologique (date + action + résultat)
│   │   ├── « Demande de suppression envoyée à [Broker] »
│   │   ├── « Confirmation de suppression reçue de [Broker] »
│   │   ├── « Nouveau broker détecté : [Broker] »
│   │   └── « Scan automatique effectué »
│   ├── Filtres : par type d'action / par statut / par date
│   └── Export PDF du journal
│
├── 📄 Rapports Mensuels (/reports)
│   ├── Rapport du mois en cours (prévisualisation)
│   ├── Archive des rapports passés
│   │   └── Chaque rapport contient :
│   │       ├── Nombre de brokers traités ce mois
│   │       ├── Nombre de suppressions confirmées
│   │       ├── Nouveaux brokers détectés
│   │       └── Évolution du score de confidentialité
│   └── Téléchargement PDF de chaque rapport
│
├── 🛡️ Dark Web Monitor (/darkweb) — Débloqué après 3 mois
│   ├── État : 🔒 Verrouillé (avec compteur de jours restants)
│   │   └── Message : « Cette fonctionnalité sera débloquée dans X jours.
│   │                   Merci pour votre fidélité ! »
│   ├── État : 🔓 Débloqué
│   │   ├── Alertes en temps réel
│   │   │   ├── E-mails détectés sur le dark web
│   │   │   ├── Mots de passe compromis (sans les afficher)
│   │   │   └── Numéros de téléphone exposés
│   │   ├── Recommandations de sécurité personnalisées
│   │   └── Historique des alertes
│
├── 📝 Mon Mandat (/mandate)
│   ├── Visualisation du mandat signé
│   ├── Statut du mandat : ✅ Actif / ❌ Révoqué
│   ├── Bouton « Révoquer mon mandat »
│   └── Téléchargement PDF du mandat signé
│
├── ⚙️ Paramètres (/settings)
│   ├── Sécurité
│   │   ├── Changer le mot de passe
│   │   ├── Configurer / Modifier la 2FA (TOTP ou SMS)
│   │   └── Sessions actives (avec bouton de déconnexion à distance)
│   ├── Notifications
│   │   ├── E-mail : activer/désactiver les alertes
│   │   ├── Fréquence des résumés : temps réel / quotidien / hebdomadaire
│   │   └── Notifications Dark Web (si débloqué)
│   ├── Abonnement
│   │   ├── Plan actuel : 3€/mois — Sans engagement
│   │   ├── Historique des paiements
│   │   ├── Modifier le moyen de paiement
│   │   └── Résilier l'abonnement
│   └── Données personnelles
│       ├── Modifier mes informations (nom, e-mail, téléphone)
│       ├── Télécharger mes données (export RGPD)
│       └── Supprimer mon compte (avec confirmation en 2 étapes)
│
└── ❓ Aide & Support (/help)
    ├── FAQ (questions fréquentes)
    ├── Guide : « Comment fonctionne la suppression ? »
    ├── Formulaire de contact / Chat en direct
    └── Statut du service (page de status)
```

---

## Navigation

| Élément | Position | Détail |
|---|---|---|
| **Sidebar** (desktop) | Gauche, fixe | Icônes + labels, section active surlignée |
| **Bottom bar** (mobile) | Bas, fixe | 5 onglets : Dashboard, Scan, Activité, Rapports, Plus (…) |
| **Header** | Haut | Logo + nom utilisateur + avatar + bouton déconnexion |
| **Notifications** | Header (cloche) | Badge avec nombre de nouvelles alertes |

---

## Principes UX

1. **Dashboard-first** : L'utilisateur voit immédiatement son score et l'état de sa protection à la connexion.
2. **Progression visible** : Jauges, pourcentages et compteurs animés pour rendre la protection tangible.
3. **Transparence totale** : Chaque action est tracée dans le journal d'activité — l'utilisateur voit exactement ce qui est fait en son nom.
4. **Gamification légère** : Le déblocage du Dark Web Monitor récompense la fidélité sans être intrusif.
5. **Mobile-first** : Interface responsive, tous les rapports téléchargeables en PDF pour consultation hors ligne.
6. **Accessibilité** : Contraste WCAG AA, navigation clavier complète, labels ARIA sur tous les éléments interactifs.
