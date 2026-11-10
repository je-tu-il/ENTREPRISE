# Tableau de Bord : PixelThings

## 1. Identité de l'Entreprise
*   **Dénomination :** PixelThings (Jules Reymond)
*   **SIREN :** 106497381
*   **Date de création :** 17/06/2026 (ou 05/03/2026 selon URSSAF)
*   **Forme juridique :** Entrepreneur Individuel (EI)
*   **Régime :** Micro-entreprise
*   **Fiscalité :** Impôt sur le Revenu (IR) / Régime Micro-BIC
*   **TVA :** Franchise en base (Pas de TVA à facturer ni à récupérer)
*   **Domiciliation :** 1 C, Chemin du Poirier de la Mariée, 54250 Champigneulles (Hébergement à titre gratuit).

---

## 2. Démarches Administratives : Plan d'Action

### A. Les Impôts (CFE - Formulaire 751-SD) - *En cours d'envoi*
*   **Action :** Renvoyer les pages 3 et 4 numérisées via la messagerie sécurisée de ton espace professionnel `impots.gouv.fr`.
*   **Points clés remplis :**
    *   Activité à domicile (cadre 3, 1ère case). Surface : 1 à 3 m².
    *   Statut (cadre 4) : En domiciliation à titre gratuit.
    *   Option IS : **NON**.
    *   Signature : Avec la qualité "Entrepreneur individuel".
*   **Pièces jointes obligatoires à envoyer avec le formulaire :**
    1.  Attestation d'hébergement manuscrite (signée par ton père/belle-mère).
    2.  Copie recto-verso de la pièce d'identité de l'hébergeant.
    3.  Justificatif de domicile (facture) au nom de l'hébergeant.

### B. L'URSSAF (Cotisations et Chiffre d'Affaires) - *Priorité Haute*
*   **Problème :** Réception d'un appel forfaitaire car aucun CA n'a été déclaré, couplé à un bug de connexion FranceConnect.
*   **Action :** 
    1.  Appeler le **3698** pour faire débloquer ton accès à l'espace `autoentrepreneur.urssaf.fr`.
    2.  Une fois connecté, déclarer **0 €** pour les périodes passées.
    3.  *Résultat :* L'échéancier forfaitaire s'annulera de lui-même. Tu ne paies des cotisations que sur ce que tu gagnes réellement.

---

## 3. Sécurité et Vigilance
*   **Arnaque identifiée :** Le courrier "Registre des sociétés européennes" réclamant 92,00 €.
*   **Statut :** **SCAM TOTAL**. Ce n'est pas un document officiel.
*   **Action :** Ne rien payer, ne pas scanner le QR code, ignorer et détruire le document.

---

## 4. Projets Techniques & Créatifs

### A. Modélisation 3D (Place Stanislas)
*   **Objectif :** Récupérer la place ou la statue pour de l'impression 3D ou de l'animation.
*   **Méthode 1 (Environnement global) :** Extraction via Google Maps 3D.
    *   *Workflow :* Chrome (lancé avec `--disable-gpu-sandbox --gpu-startup-dialog`) + RenderDoc + Blender (plugin MapsModelsImporter).
    *   *Attention :* Il faut impérativement que l'accélération matérielle soit activée dans Chrome et que le mode "Globe 3D" de Maps soit enclenché, sinon RenderDoc ne capture rien d'exploitable.
*   **Méthode 2 (Détail / Statue) :** Génération via IA ou Photogrammétrie.
    *   *Workflow IA :* Utilisation d'images parfaitement isolées et éclairées passées dans SAM3D.

### B. Animation du Logo "PixelThings"
*   **Concept 1 : "Assemblage Gravitaire / Voxel"**
    *   Des cubes (voxels) tombent et s'assemblent comme par magnétisme pour former le grand cube isométrique bleu/sarcelle. Pensé pour une boucle GIF parfaite.
*   **Concept 2 : "Construction Organique"**
    *   Le socle solide est extrudé (comme une impression 3D réelle), puis la structure filaire se dessine point par point, sans texte autour.