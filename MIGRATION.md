# Registre de migration — G-RIEL IT Garden V1 → V2 (Astro)

Document vivant, mis à jour à chaque lot. **Seul ce qui a été réellement vérifié est marqué comme tel.**

- Référence V2 : commit `1722657` (tag `v2-baseline`), branche `v2`.
- Référence V1 : branche `main` du même dépôt (GitHub Pages) — **non modifiée**.
- Hébergement cible : Cloudflare Pages, `https://griel-it-garden.pages.dev` (voir `docs/deployment-cloudflare.md`).

## 1. Décisions validées

| Sujet | Décision |
|---|---|
| Direction artistique | Palette A, style documentaire universitaire B, densité B |
| Accueil V2 | Validé, strictement préservé |
| Accueil V1 | Contenu réparti dans les pages spécialisées (aucune information importante supprimée) |
| Langues | Français = référence ; traductions anglaises proposées puis validées avant publication |
| PWA | À conserver ; corriger enregistrement, cache, chemins, routes bilingues |
| G-RIEL Assistant | Conserver le widget et le Cloudflare Worker existant |
| Carte du Garden | Dynamique, alimentée par les pages réelles |
| Supabase | Intégration conservée ; aucune modification distante sans autorisation |
| PDF | 50 originaux conservés ; `angla-1.pdf` via R2 + fonction Pages (autres PDF statiques) |
| Technologies | Destination `/homelab` |
| CV | Route `/cv` à créer |
| Shadow Ops | Aucun numéro personnel republié sans consentement |
| Animation `welcome-smoke` | Non réintroduite ; code archivé |
| Fichiers inutilisés V2 | Aucune suppression sans autorisation |

## 2. Archives de migration (`migration-archive/v1-sources/`)

| Fichier | Origine | SHA-256 |
|---|---|---|
| `welcome-smoke.js` | V1, `js/welcome-smoke.js`, branche `main` (fins de ligne LF) | `5f73970c97f21ed6a0ac78ed7fdf848a7f2e149633fe04214038c1149024daaf` |
| `it-masterlab.html` | V1, page supprimée au commit `e9d37fe` (18/09/2026, remplacée par la page TFC) ; extraite de `e9d37fe^` | `a68d6759538543f3dfded551c36758ebd98b35519b0b88ff0c63a1eb01128360` |

Ces fichiers sont conservés comme sources de référence. Ils ne sont pas servis par le site (hors de `src/` et `public/`).

## 3. Inventaire des 32 pages HTML de la V1

État : **Non commencé** pour toutes les pages (hors accueil, déjà refondu). Les destinations sont des propositions à valider lot par lot.

| # | Page V1 | Destination proposée | État |
|---|---|---|---|
| 1 | `index.html` | Accueil V2 (existant) ; contenu réparti (voir §4) | Accueil V2 validé |
| 2 | `about.html` | `/{fr,en}/about` | Non commencé |
| 3 | `certifications.html` | `/{fr,en}/certifications` | Non commencé |
| 4 | `contact.html` | `/{fr,en}/contact` | Non commencé |
| 5 | `documentation.html` | `/{fr,en}/documentation` (Mermaid à charger) | Non commencé |
| 6 | `genese.html` | `/{fr,en}/genesis` | Non commencé |
| 7 | `homelab.html` | `/{fr,en}/homelab` (+ technologies) | Non commencé |
| 8 | `labs.html` | `/{fr,en}/labs` | Non commencé |
| 9–14 | `labs/{bash,linux,network,python,security,web}.html` | `/{fr,en}/labs/[domaine]` | Non commencé |
| 15–20 | `labs/{bash,linux,network,python,security,web}/lab-1.html` | `/{fr,en}/labs/[domaine]/lab-1` | Non commencé |
| 21 | `labs/web/lab-2.html` (en préparation) | page « à venir » | Non commencé |
| 22 | `labs/TFC/presetation.html` | `/{fr,en}/publications/projet-tfc` | Non commencé |
| 23 | `manifeste.html` | `/{fr,en}/manifesto` | Non commencé |
| 24 | `map.html` | `/{fr,en}/map` | Non commencé |
| 25 | `notes.html` | `/{fr,en}/notes` | Non commencé |
| 26 | `profil.html` | `/{fr,en}/profile` | Non commencé |
| 27 | `projects.html` | `/{fr,en}/projects` | Non commencé |
| 28 | `roadmap.html` | `/{fr,en}/roadmap` | Non commencé |
| 29 | `shadowops.html` | `/{fr,en}/shadowops` (sans numéros personnels) | Non commencé |
| 30 | `STAGE PÉDAGOGIQUE/index.html` | `/{fr,en}/publications/stage-pedagogique-ii` | Non commencé |
| 31 | `STAGE …/documents/planification/activites-et-taches-stage-ii.html` | sous-page du Stage | Non commencé |
| 32 | `googlec9d8f6001a4262b8.html` | `public/` (à revérifier pour la nouvelle origine) | Non commencé |

## 4. Répartition du contenu de l'accueil V1

| Section V1 | Destination |
|---|---|
| Introduction « Construire des compétences par la pratique » | `/about` |
| Technologies (16 outils) | `/homelab` |
| Projets (G-Lisolo, SIGADP, Digital Campus) | `/projects` |
| Homelab, feuille de route | `/homelab`, `/roadmap` |
| Notes de laboratoire (3 cartes) | `/labs` |
| Principes du Garden et citation | `/genesis` |
| Lien vers le CV (PDF) | route `/cv` |

## 5. Références cassées héritées de la V1 (à signaler, sans inventer de contenu)

- `labs/{bash,linux,network,python,security}/lab-2.html` (5 liens)
- `labs/tfc/lab-01…05.html` (5 liens)
- Stage : `cahier/`, `journal/`, `preparations/`, `rapport/` (4 liens)
- Stage : image `assets/activites-taches-original.png` (fichier présent ailleurs)

## 6. Matrice de contrôle des fonctionnalités

| Fonctionnalité | Audit | Adaptation Astro | Test | Validation |
|---|---|---|---|---|
| PWA | Fait (service worker non enregistré en V1) | À réaliser | À réaliser | En attente |
| G-RIEL Assistant | Fait côté client ; Worker non fourni | À réaliser | À réaliser | En attente |
| Carte automatique | Fait (couverture V1 incomplète) | À réaliser | À réaliser | En attente |
| Supabase (labs) | Fait côté client ; backend inconnu | À réaliser | À réaliser | En attente |
| API externes / CDN | Fait | À réaliser | À réaliser | En attente |
| Recherche et filtres des notes | Fait | À réaliser | À réaliser | En attente |
| Écran d'accueil animé | Fait | Abandonné (code archivé) | — | Décidé |

## 7. Journal des lots

### Lot 0 — Fondations (préparé, en attente de validation et de commit par le propriétaire)

Modifié : `astro.config.mjs` (ajout de `site`), `src/layouts/Layout.astro` (lang, canonical, hreflang, Open Graph, theme-color), `src/components/Header.astro` (liens du sélecteur de langue).
Créé : `src/i18n/utils.ts`, `src/pages/404.astro`, `.node-version`, `public/_headers`, `.env.example`, `docs/deployment-cloudflare.md`, `MIGRATION.md`, `migration-archive/v1-sources/` (2 fichiers).
Non touchés : accueils FR/EN, composants d'accueil, styles, images, fichiers inutilisés, Supabase, branche `main`.

Fichiers V2 candidats à suppression (**aucune suppression effectuée**) : `src/layouts/MainLayout.astro`, `src/components/homepage/HomeContent.astro` (vide), `src/components/TechnologyCarousel.astro`, `public/assets/images/hero/` (doublon de `public/images/hero/`).

## 8. Points ouverts

- Page 404 : vérifiée en émulation locale de Pages ; à revalider au premier déploiement d'aperçu.
- Confirmer la disponibilité de `griel-it-garden.pages.dev` à la création du projet Pages.
- Fournir le code du Worker et le schéma/RLS Supabase (sans secrets) pour auditer l'Assistant et les labs.
- Écart « 40+ pages » : 32 pages existantes + 14 pages référencées mais absentes ; hypothèse à confirmer.
- Image Open Graph : à choisir ultérieurement.
- Consentement des membres de Shadow Ops avant toute republication de leurs données.
