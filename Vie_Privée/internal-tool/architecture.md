# Architecture de l'Outil Interne Python — Broker Remover

---

## Vue d'ensemble

Application desktop semi-automatisée pour l'équipe interne. Elle combine navigation web automatisée (Playwright) avec intervention manuelle pour les CAPTCHA, lecture automatique des e-mails de confirmation (IMAP), et un presse-papier intelligent (Pyperclip) pour les codes de vérification.

---

## Architecture Modulaire

```
internal-tool/
├── broker_remover.py          # Point d'entrée principal
├── config.py                  # Configuration (brokers, identifiants IMAP, délais)
├── modules/
│   ├── __init__.py
│   ├── browser_engine.py      # Gestion Playwright (navigation, formulaires)
│   ├── mail_reader.py         # Lecture IMAP (confirmation, liens de validation)
│   ├── clipboard_watcher.py   # Surveillance presse-papier (Pyperclip)
│   └── logger.py              # Journalisation des actions
├── brokers/                   # Scripts spécifiques par broker
│   ├── __init__.py
│   ├── base_broker.py         # Classe abstraite commune
│   ├── spokeo.py              # Script Spokeo
│   ├── whitepages.py          # Script WhitePages
│   ├── beenverified.py        # Script BeenVerified
│   └── ...                    # Un fichier par broker
├── data/
│   ├── users.json             # File d'attente des utilisateurs à traiter
│   └── brokers_registry.json  # Registre des brokers connus + URL opt-out
└── logs/
    └── YYYY-MM-DD.log         # Logs journaliers
```

---

## Flux de Traitement

```
┌──────────┐    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│ Charger   │───▶│  Ouvrir le   │───▶│ Remplir le   │───▶│  CAPTCHA     │
│ utilisat. │    │  navigateur  │    │  formulaire  │    │  (manuel)    │
└──────────┘    └──────────────┘    └──────────────┘    └──────┬───────┘
                                                               │
                    ┌──────────────────────────────────────────┘
                    ▼
              ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
              │  Attendre    │───▶│  Lire le     │───▶│  Cliquer le  │
              │  l'e-mail    │    │  mail IMAP   │    │  lien confir.│
              └──────────────┘    └──────────────┘    └──────┬───────┘
                                                              │
                    ┌─────────────────────────────────────────┘
                    ▼
              ┌──────────────┐    ┌──────────────┐
              │  Code SMS ?  │───▶│  Clipboard   │──▶ Colle auto.
              │  (optionnel) │    │  Watcher     │    dans le champ
              └──────────────┘    └──────────────┘
```

---

## Modules Détaillés

### 1. `browser_engine.py` — Moteur Playwright

| Fonction | Rôle |
|---|---|
| `launch_browser()` | Ouvre Chromium en mode visible (headed) |
| `navigate_to(url)` | Navigation vers une URL |
| `fill_form(fields: dict)` | Remplit un formulaire (sélecteurs CSS → valeurs) |
| `wait_for_captcha()` | Pause et alerte sonore pour résolution manuelle |
| `click_button(selector)` | Clic sur un élément |
| `get_current_tab()` | Retourne l'onglet actif |
| `switch_to_tab(index)` | Bascule vers un onglet spécifique |
| `paste_in_field(selector, text)` | Colle un texte dans un champ (via Playwright, sans CTRL+V) |

### 2. `mail_reader.py` — Lecteur IMAP

| Fonction | Rôle |
|---|---|
| `connect(server, email, password)` | Connexion IMAP sécurisée (SSL) |
| `wait_for_email(from_addr, subject_contains, timeout)` | Polling jusqu'à réception d'un e-mail correspondant |
| `extract_confirmation_link(email)` | Parse le HTML et extrait le lien de confirmation |
| `extract_verification_code(email)` | Extrait un code numérique (regex) du corps de l'e-mail |
| `mark_as_read(email_id)` | Marque l'e-mail comme lu |

### 3. `clipboard_watcher.py` — Presse-papier Intelligent

| Fonction | Rôle |
|---|---|
| `start_watching()` | Démarre un thread de surveillance du presse-papier |
| `stop_watching()` | Arrête la surveillance |
| `on_clipboard_change(callback)` | Appelle le callback quand le contenu change |
| `is_verification_code(text)` | Vérifie si le texte ressemble à un code (4-8 chiffres) |

### 4. `logger.py` — Journal d'Actions

| Fonction | Rôle |
|---|---|
| `log_action(user, broker, action, result)` | Enregistre une action dans le journal |
| `get_daily_report()` | Génère un résumé du jour |
| `export_user_report(user_id)` | Exporte le rapport d'un utilisateur (pour le dashboard client) |

---

## Dépendances

```
playwright==1.49.0
pyperclip==1.9.0
python-dotenv==1.0.1
```

Installation :
```bash
pip install playwright pyperclip python-dotenv
playwright install chromium
```
