"""
Broker Remover — Outil Interne Semi-Automatisé
===============================================
Combine Playwright (navigation web) et Pyperclip (presse-papier intelligent)
pour automatiser la suppression de données personnelles chez les data brokers.

Usage :
    python broker_remover.py

Dépendances :
    pip install playwright pyperclip
    playwright install chromium
"""

import asyncio
import threading
import time
import re
from datetime import datetime

import pyperclip
from playwright.async_api import async_playwright


# ──────────────────────────────────────────────
# CONFIGURATION
# ──────────────────────────────────────────────

BROKER_OPTOUT_URL = "https://www.example-broker.com/optout"
USER_DATA = {
    "first_name": "Jean",
    "last_name": "Dupont",
    "email": "jean.dupont@example.com",
    "city": "Paris",
}


# ──────────────────────────────────────────────
# MODULE 1 : Clipboard Watcher (Pyperclip)
# ──────────────────────────────────────────────

class ClipboardWatcher:
    """
    Surveille le presse-papier en continu dans un thread séparé.
    Quand un changement est détecté et que le contenu ressemble
    à un code de vérification (4-8 chiffres), appelle le callback.
    """

    def __init__(self):
        self._running = False
        self._thread = None
        self._callback = None
        self._last_value = ""

    def start(self, callback):
        """Démarre la surveillance du presse-papier."""
        self._callback = callback
        self._running = True
        self._last_value = pyperclip.paste()
        self._thread = threading.Thread(target=self._watch_loop, daemon=True)
        self._thread.start()
        print("[CLIPBOARD] 📋 Surveillance du presse-papier activée.")
        print("[CLIPBOARD]    Copiez un code de vérification pour qu'il soit")
        print("[CLIPBOARD]    automatiquement collé dans le formulaire.")

    def stop(self):
        """Arrête la surveillance."""
        self._running = False
        if self._thread:
            self._thread.join(timeout=2)
        print("[CLIPBOARD] 🛑 Surveillance du presse-papier arrêtée.")

    def _watch_loop(self):
        """Boucle de polling du presse-papier (toutes les 500ms)."""
        while self._running:
            try:
                current_value = pyperclip.paste()
                if current_value != self._last_value:
                    self._last_value = current_value
                    if self._is_verification_code(current_value):
                        print(f"[CLIPBOARD] ✅ Code détecté : {current_value}")
                        if self._callback:
                            self._callback(current_value)
                    else:
                        print(f"[CLIPBOARD] ℹ️  Changement ignoré (pas un code) : "
                              f"{current_value[:30]}...")
            except Exception as e:
                print(f"[CLIPBOARD] ⚠️  Erreur : {e}")
            time.sleep(0.5)

    @staticmethod
    def _is_verification_code(text: str) -> bool:
        """Vérifie si le texte ressemble à un code de vérification (4-8 chiffres)."""
        cleaned = text.strip()
        return bool(re.fullmatch(r"\d{4,8}", cleaned))


# ──────────────────────────────────────────────
# MODULE 2 : Browser Engine (Playwright)
# ──────────────────────────────────────────────

class BrokerFormFiller:
    """
    Gère la navigation web via Playwright en mode visible (headed).
    Permet de remplir les formulaires d'opt-out des data brokers
    et de recevoir les codes de vérification via le presse-papier.
    """

    def __init__(self):
        self.browser = None
        self.page = None
        self.context = None
        self._clipboard_watcher = ClipboardWatcher()
        self._verification_code_received = asyncio.Event()
        self._received_code = None

    async def launch(self):
        """Lance le navigateur Chromium en mode visible."""
        self._playwright = await async_playwright().start()
        self.browser = await self._playwright.chromium.launch(
            headless=False,       # Mode visible pour voir ce qui se passe
            slow_mo=300,          # Ralentir les actions pour lisibilité
        )
        self.context = await self.browser.new_context(
            viewport={"width": 1280, "height": 800},
            locale="fr-FR",
        )
        self.page = await self.context.new_page()
        print("[BROWSER] 🌐 Navigateur lancé en mode visible.")

    async def navigate(self, url: str):
        """Navigue vers une URL."""
        print(f"[BROWSER] 🔗 Navigation vers : {url}")
        await self.page.goto(url, wait_until="domcontentloaded")
        await self.page.wait_for_timeout(1000)

    async def fill_form(self, fields: dict):
        """
        Remplit un formulaire HTML.
        
        Args:
            fields: Dictionnaire {sélecteur CSS : valeur}
                    Exemple : {"#first_name": "Jean", "#email": "jean@mail.com"}
        """
        print(f"[BROWSER] 📝 Remplissage de {len(fields)} champ(s)...")
        for selector, value in fields.items():
            try:
                await self.page.wait_for_selector(selector, timeout=5000)
                await self.page.fill(selector, value)
                print(f"  ✓ {selector} → {value}")
            except Exception as e:
                print(f"  ✗ {selector} → Erreur : {e}")

    async def click(self, selector: str):
        """Clique sur un élément."""
        try:
            await self.page.wait_for_selector(selector, timeout=5000)
            await self.page.click(selector)
            print(f"[BROWSER] 🖱️  Clic sur : {selector}")
        except Exception as e:
            print(f"[BROWSER] ⚠️  Erreur clic sur {selector} : {e}")

    async def wait_for_captcha(self):
        """
        Pause le script et alerte l'opérateur pour résoudre un CAPTCHA.
        L'opérateur résout le CAPTCHA manuellement dans le navigateur visible,
        puis appuie sur Entrée dans le terminal pour continuer.
        """
        print("\n" + "=" * 60)
        print("  🤖 CAPTCHA DÉTECTÉ — Résolvez-le dans le navigateur")
        print("  puis appuyez sur [ENTRÉE] pour continuer...")
        print("=" * 60)
        await asyncio.get_event_loop().run_in_executor(None, input)
        print("[BROWSER] ▶️  Reprise après CAPTCHA.")

    async def paste_code_in_field(self, selector: str, code: str):
        """
        Colle un code de vérification dans un champ du formulaire.
        Utilise Playwright (fill) au lieu de CTRL+V pour plus de fiabilité.
        """
        try:
            await self.page.wait_for_selector(selector, timeout=5000)
            await self.page.fill(selector, code)
            print(f"[BROWSER] 📋→ Code '{code}' collé dans : {selector}")
        except Exception as e:
            print(f"[BROWSER] ⚠️  Erreur collage dans {selector} : {e}")

    async def wait_for_verification_code(self, field_selector: str, timeout: int = 120):
        """
        Active la surveillance du presse-papier et attend qu'un code soit copié.
        Quand un code est détecté, il est automatiquement collé dans le champ spécifié.
        
        Args:
            field_selector: Sélecteur CSS du champ où coller le code
            timeout: Temps d'attente maximum en secondes
        """
        self._verification_code_received.clear()
        self._received_code = None

        def on_code_detected(code: str):
            self._received_code = code
            self._verification_code_received.set()

        # Démarrer la surveillance du presse-papier
        self._clipboard_watcher.start(callback=on_code_detected)

        print(f"\n[WATCHER] ⏳ En attente d'un code (timeout: {timeout}s)...")
        print(f"[WATCHER]    Copiez le code reçu par SMS/Email (CTRL+C)")
        print(f"[WATCHER]    Il sera automatiquement collé dans le formulaire.\n")

        try:
            # Attendre que le code soit détecté (via le thread)
            start = time.time()
            while not self._verification_code_received.is_set():
                if time.time() - start > timeout:
                    print("[WATCHER] ⏰ Timeout — aucun code reçu.")
                    break
                await asyncio.sleep(0.5)

            if self._received_code:
                # Coller automatiquement le code dans le champ
                await self.paste_code_in_field(field_selector, self._received_code)
                return self._received_code
        finally:
            self._clipboard_watcher.stop()

        return None

    async def close(self):
        """Ferme le navigateur proprement."""
        if self.browser:
            await self.browser.close()
        if self._playwright:
            await self._playwright.stop()
        print("[BROWSER] 🔒 Navigateur fermé.")


# ──────────────────────────────────────────────
# MODULE 3 : Orchestrateur Principal
# ──────────────────────────────────────────────

async def process_broker_optout(user_data: dict, broker_url: str):
    """
    Workflow complet de suppression pour un broker :
    1. Ouvrir le navigateur
    2. Naviguer vers la page d'opt-out
    3. Remplir le formulaire avec les données utilisateur
    4. Attendre le CAPTCHA (résolution manuelle)
    5. Soumettre le formulaire
    6. Attendre le code de vérification (presse-papier intelligent)
    7. Coller le code et valider
    """
    filler = BrokerFormFiller()
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    print(f"\n{'─' * 60}")
    print(f"  BROKER REMOVER — {timestamp}")
    print(f"  Utilisateur : {user_data['first_name']} {user_data['last_name']}")
    print(f"  Broker : {broker_url}")
    print(f"{'─' * 60}\n")

    try:
        # Étape 1 : Lancer le navigateur
        await filler.launch()

        # Étape 2 : Naviguer vers la page d'opt-out du broker
        await filler.navigate(broker_url)

        # Étape 3 : Remplir le formulaire d'opt-out
        #   (adapter les sélecteurs CSS selon le broker ciblé)
        await filler.fill_form({
            "#first_name":  user_data["first_name"],
            "#last_name":   user_data["last_name"],
            "#email":       user_data["email"],
            "#city":        user_data.get("city", ""),
        })

        # Étape 4 : Résoudre le CAPTCHA manuellement
        await filler.wait_for_captcha()

        # Étape 5 : Soumettre le formulaire
        await filler.click('button[type="submit"]')
        print("[FLOW] 📨 Formulaire soumis. En attente du code de vérification...")

        # Étape 6 : Attendre et coller le code de vérification
        #   L'opérateur copie le code reçu par SMS/Email dans son presse-papier
        #   → Le script le détecte et le colle automatiquement
        code = await filler.wait_for_verification_code(
            field_selector="#verification_code",
            timeout=120,
        )

        if code:
            # Étape 7 : Valider le code
            await filler.click("#confirm_button")
            print(f"\n[FLOW] 🎉 Suppression confirmée avec le code : {code}")
            print(f"[FLOW]    Broker : {broker_url}")
            print(f"[FLOW]    Utilisateur : {user_data['email']}")
        else:
            print("\n[FLOW] ❌ Échec : aucun code de vérification reçu.")

    except Exception as e:
        print(f"\n[FLOW] 💥 Erreur inattendue : {e}")

    finally:
        await filler.close()


# ──────────────────────────────────────────────
# POINT D'ENTRÉE
# ──────────────────────────────────────────────

if __name__ == "__main__":
    print("""
    ╔══════════════════════════════════════════════════╗
    ║         BROKER REMOVER — Outil Interne          ║
    ║                                                  ║
    ║   Suppression semi-automatisée des données       ║
    ║   personnelles chez les data brokers.             ║
    ║                                                  ║
    ║   📋 Clipboard Watcher : Copiez un code de       ║
    ║      vérification → il est collé tout seul !     ║
    ╚══════════════════════════════════════════════════╝
    """)

    asyncio.run(process_broker_optout(USER_DATA, BROKER_OPTOUT_URL))
