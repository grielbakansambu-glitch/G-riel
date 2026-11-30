# Registre de migration — G-RIEL IT Garden V1 → V2 (Astro)

Document vivant. États utilisés : **Migré et testé** · **Migré, test partiel** · **Non migré** · **Bloqué par dépendance externe**.
Seul ce qui a été réellement vérifié est marqué « testé ». Les tests décrits ont été exécutés dans un Chromium réel (sans interface) contre le build `dist/` servi par l'émulateur local de Cloudflare Pages ; les détails figurent dans `docs/rapport-final-migration.md`.

- Référence V2 : commit `1722657` (tag `v2-baseline`), puis Lot 0 (fondations).
- Référence V1 : branche `main` du même dépôt (GitHub Pages) — **non modifiée**.
- Hébergement cible : Cloudflare Pages, `https://griel-it-garden.pages.dev` (voir `docs/deployment-cloudflare.md`). **Aucun déploiement effectué.**

## 1. Décisions validées

| Sujet | Décision |
|---|---|
| Direction artistique | Palette A, style documentaire universitaire B, densité B ; accueil V2 strictement préservé |
| Langues | Français = référence ; anglais : pages « traduction en attente » tant que le texte n'est pas validé |
| Assistant | Widget conservé, Cloudflare Worker existant conservé (contrat d'API inchangé) |
| Carte | Dynamique, générée au build à partir des pages réelles |
| Supabase | Intégration conservée ; aucune modification distante |
| PDF | 50 originaux conservés ; `angla-1.pdf` (> 25 MiB) via R2 + fonction Pages |
| Animation `welcome-smoke` | Non réintroduite ; code archivé dans `migration-archive/v1-sources/` |
| Données personnelles | Aucun numéro de membre de Shadow Ops republié |

## 2. Matrice V1 → V2 : pages (32 fichiers HTML V1)

| Page V1 | Destination V2 (FR) | État | Remarque |
|---|---|---|---|
| `index.html` | `/fr/` (accueil V2 inchangé) | Accueil V2 conservé ; contenu réparti | Sections reprises dans `about`, `homelab`, `genesis`, `labs` ; projets/roadmap déjà couverts par leurs pages |
| `STAGE PÉDAGOGIQUE/documents/planification/activites-et-taches-stage-ii.html` | `/fr/publications/stage-pedagogique-ii/activites-et-taches/` | Migré et testé | filtre et fenêtre du document original |
| `STAGE PÉDAGOGIQUE/index.html` | `/fr/publications/stage-pedagogique-ii/` | Migré et testé | 4 sections absentes de la V1 (liens désactivés) ; carrousel |
| `about.html` | `/fr/about/` | Migré et testé | + introduction reprise de l'accueil V1 |
| `certifications.html` | `/fr/certifications/` | Migré et testé |  |
| `contact.html` | `/fr/contact/` | Migré et testé |  |
| `documentation.html` | `/fr/documentation/` | Migré et testé | Diagramme Mermaid désormais chargé (absent en V1) |
| `genese.html` | `/fr/genesis/` | Migré et testé | + principes et citation repris de l'accueil V1 |
| `homelab.html` | `/fr/homelab/` | Migré et testé | + technologies et « Mon Homelab » repris de l'accueil V1 |
| `labs.html` | `/fr/labs/` | Migré et testé | + « Notes de laboratoire » repris de l'accueil V1 |
| `labs/TFC/presetation.html` | `/fr/publications/projet-tfc/` | Migré et testé | 5 laboratoires TFC absents de la V1 (liens désactivés) |
| `labs/bash.html` | `/fr/labs/bash/` | Migré et testé |  |
| `labs/bash/lab-1.html` | `/fr/labs/bash/lab-1/` | Migré, test partiel |  |
| `labs/linux.html` | `/fr/labs/linux/` | Migré et testé |  |
| `labs/linux/lab-1.html` | `/fr/labs/linux/lab-1/` | Migré, test partiel |  |
| `labs/network.html` | `/fr/labs/network/` | Migré et testé |  |
| `labs/network/lab-1.html` | `/fr/labs/network/lab-1/` | Migré, test partiel |  |
| `labs/python.html` | `/fr/labs/python/` | Migré et testé |  |
| `labs/python/lab-1.html` | `/fr/labs/python/lab-1/` | Migré, test partiel |  |
| `labs/security.html` | `/fr/labs/security/` | Migré et testé |  |
| `labs/security/lab-1.html` | `/fr/labs/security/lab-1/` | Migré, test partiel | Aucun slug d'enregistrement en V1 : feedback inactif (aucun slug inventé) |
| `labs/web.html` | `/fr/labs/web/` | Migré et testé |  |
| `labs/web/lab-1.html` | `/fr/labs/web/lab-1/` | Migré, test partiel |  |
| `labs/web/lab-2.html` | `/fr/labs/web/lab-2/` | Migré (page « en préparation ») | « En préparation » (aucun enregistrement Supabase, comme en V1) |
| `manifeste.html` | `/fr/manifesto/` | Migré et testé |  |
| `notes.html` | `/fr/notes/` | Migré et testé | 43 PDF via `src/data/isp-courses.json` ; recherche et semestres |
| `profil.html` | `/fr/profile/` | Migré et testé |  |
| `projects.html` | `/fr/projects/` | Migré et testé |  |
| `roadmap.html` | `/fr/roadmap/` | Migré et testé |  |
| `shadowops.html` | `/fr/shadowops/` | Migré et testé | Numéros WhatsApp et duplication animée retirés |
| `map.html` | `/fr/map/` | Migré et testé | Générée automatiquement (`/site-map.json`) |
| `(nouveau, à partir du PDF existant)` | `/fr/cv/` | Migré et testé | Route demandée ; aperçu et téléchargement du CV PDF de la V1 |
| `googlec9d8f6001a4262b8.html` | — | Non migré (volontaire) | Vérification Google liée à l'ancienne adresse ; la nouvelle origine doit être vérifiée séparément |

Anglais : **31 routes `/en/…`** existent et affichent « page disponible en français seulement » (`noindex`, sans `hreflang`). Aucune traduction n'est publiée ; liste dans `src/i18n/pages.ts` (`EN_PENDING`). Pour publier une traduction validée : créer la vraie page EN et retirer son slug de cette liste.

## 3. Contenu de l'accueil V1 : répartition

| Section de l'accueil V1 | Destination | État |
|---|---|---|
| Introduction « Construire des compétences par la pratique » | `/fr/about/` | Migré et testé |
| Technologies & outils | `/fr/homelab/` | Migré et testé |
| Mon Homelab | `/fr/homelab/` | Migré et testé |
| Principes du Garden et citation | `/fr/genesis/` | Migré et testé |
| Notes de laboratoire (3 cartes) | `/fr/labs/` | Migré et testé |
| Explorer le Garden, Projets, Feuille de route | Déjà couverts par l'accueil V2 et par `/fr/projects/`, `/fr/roadmap/` | Aucun contenu repris en double |
| Lien vers le CV | `/fr/cv/` | Migré et testé |
| Écran d'accueil animé (`welcome-smoke`) | Abandonné (décision) ; code archivé | — |

## 4. Pages et liens absents de la V1 (documentés, aucun contenu inventé)

Vérification dans l'historique Git de la V1 (82 commits) : ces éléments **n'ont jamais existé** dans le dépôt.

| Élément | Où il est référencé | Traitement V2 |
|---|---|---|
| `labs/tfc/lab-01.html` … `lab-05.html` | Page TFC | Liens affichés « Contenu non disponible » (désactivés) |
| `cahier/`, `journal/`, `preparations/`, `rapport/` (dossiers vides) | Page Stage | Cartes affichées « Contenu non disponible » |
| `labs/{bash,linux,network,python,security}/lab-2.html` | Anciennement en commentaire HTML dans les catalogues | Non repris |
| `labs/IT-MasterLab/it-masterlab.html` | Supprimée de la V1 (18/09/2026, remplacée par la page TFC) | Archivée dans `migration-archive/v1-sources/`, non publiée |

## 5. Inventaire des ressources

| Ressource | V1 | V2 | État |
|---|---|---|---|
| Images `assets/images/` | 76 | 76 (`public/assets/images/`, identiques octet pour octet) | Migré et testé (aucune image cassée sur 130 chargements) |
| Images du Stage | 7 + 1 PNG | `public/assets/stage/` | Migré et testé |
| PDF | 50 (118 Mo) | 49 en `public/assets/PDF/` + 1 en R2 | Voir ci-dessous |
| `griel-memory.json` | 1 | `public/griel-memory.json` | Migré et testé |
| `site-map.json` | 1 (statique, incomplet) | généré au build dans `dist/site-map.json` | Migré et testé |
| Manifest + icônes PWA | 1 + 2 | `public/manifest.webmanifest`, mêmes icônes | Migré, test partiel |
| CSS (9 feuilles) | 9 | Remplacées par `src/styles/doc.css` et `map.css` (tokens V2) ; `griel-assistant.css` repris tel quel dans `public/assistant/` | Migré (adaptation visuelle) |
| JS (5 + 1) | `navigation.js`, `welcome-smoke.js`, `labs.js`, `griel-assistant.js`, `stage.js`, `pwa-register.js` | `labs.js`, `griel-assistant.js`, `stage.js` portés ; `pwa-register.js` réécrit ; `navigation.js` remplacé par le Header V2 ; `welcome-smoke.js` archivé | — |

**PDF :** registre d'intégrité dans `src/data/pdf-registry.json` (chemin, taille, SHA-256, stockage). Les 50 fichiers ont été copiés et vérifiés **50/50 identiques** dans l'environnement de travail ; `node scripts/sync-v1-assets.mjs "<dossier V1>"` refait cette copie et cette vérification dans votre projet (les PDF ne sont pas inclus dans le patch à cause de leur poids). `angla-1.pdf` : `28053355` octets, SHA-256 `074f1c0bfd4b77b1aa692c68f434ae4f2c2f10ef5c42c3730d20b9b506503b5c`.

## 6. Matrice des fonctionnalités

| Fonctionnalité | État | Preuve / limite |
|---|---|---|
| Navigation, header/footer V2 | Migré et testé | Les 12 routes liées existent désormais ; 0 lien interne cassé sur 2 148 références ; menu mobile non testé au clic |
| Sélecteur de langue | Migré et testé | FR↔EN vers la page équivalente, accueil sinon |
| Digital Garden : Notes (semestres, recherche, 43 PDF) | Migré et testé | Navigateur réel |
| Carte automatique | Migré et testé | 82 nœuds / 109 liens affichés = `site-map.json` ; recherche et sélection ; glisser/zoom non testés |
| G-RIEL Assistant (widget) | Migré, test partiel | Testé avec un **Worker simulé** : requête `POST {message, context}` émise (≈ 34 Ko de contexte), réponse affichée. Le **vrai Worker n'a pas été testé** |
| Worker Cloudflare (code, CORS) | Bloqué par dépendance externe | Code non fourni ; liste CORS inconnue (voir `docs/deployment-cloudflare.md`) |
| Laboratoires : interface | Migré et testé | Sommaire, progression, copie, fenêtre d'avis |
| Laboratoires : Supabase | Migré, test partiel | Bibliothèque chargée (v2.118.0 épinglée) ; sans variables d'environnement l'envoi d'avis est désactivé avec message clair. **Aucun appel réel testé** ; RLS/schéma non vérifiables |
| Documents PDF statiques (49) | Migré et testé | SHA-256 50/50 ; liens du site vers leurs chemins vérifiés |
| `angla-1.pdf` via R2 | Migré, test partiel | Fonction `functions/assets/PDF/isp/s1/angla-1.pdf.js` testée dans l'**émulation locale** (200, 206/Range, 416, HEAD, ETag/304, MIME, téléchargement, SHA-256 identique) ; **R2 réel et liaison non configurés** |
| PWA | Migré, test partiel | Service worker enregistré, manifest, cache versionné, lecture hors ligne et page `/offline/` testés ; installation sur mobile et audit Lighthouse non réalisés ; pas d'icône « maskable » |
| SEO | Migré et testé (structure) | canonical, hreflang (accueil seulement), Open Graph, `sitemap.xml` (33 URL), `robots.txt` générés au build |
| Stage : carrousel, filtre, document original | Migré et testé | Navigateur réel |
| Documentation : diagramme Mermaid | Migré, test partiel | Rendu SVG vérifié avec la version épinglée servie localement ; chargement réel depuis le CDN non testé |
| Pages EN | Non migré | 31 pages en attente de traductions validées |
| Accessibilité | Migré, test partiel | axe-core : 0 violation dans le contenu migré après corrections ; violations du Header V2 existant signalées, non modifiées |

## 7. Journal

- **Lot 0** : fondations (i18n, SEO, `404`, configuration Cloudflare, archives V1).
- **Migration** (ce lot) : conversion de 29 pages, carte, notes, labs, Stage, assistant, PWA, SEO, PDF, tests navigateur, documentation.
