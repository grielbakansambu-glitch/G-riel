# G-RIEL IT Garden V2 — Rapport final

Archive de livraison : `G-RIEL-IT-Garden-V2-FINAL.zip` (code source complet, ressources, traductions, documentation).
Travail réalisé exclusivement sur une copie de `G-RIEL-V2-NOUVELLE-BASE-CLAUDE.zip`. Aucun push, commit, déploiement, ni accès à un service distant.
L'archive ne contenait pas de dépôt Git : les branches `v2` / `main` n'ont donc pas pu être vérifiées (je n'y ai pas touché).

## 0. L'accueil est intact
| Contrôle | Résultat |
|---|---|
| SHA-256 de `dist/fr/index.html`, `dist/en/index.html`, `dist/index.html` (état initial vs final) | **identiques** (3/3) |
| CSS / JS référencés par l'accueil | **tous identiques** à l'état initial |
| Rendu pleine page FR et EN à 320, 375, 768, 1280, 1920 px (Chromium, mouvement réduit) | **0 pixel de différence** sur 10 comparaisons (bruit de mesure de la référence : 0) |
| Sources partagées (`Layout.astro`, `global.css`, `tokens.css`, `Header`, `Footer`, composants et pages d'accueil) | **non modifiées** |

Un incident a été détecté puis corrigé en cours de route : un correctif de contraste placé dans `SearchPage.astro` était inliné par le bundler dans le HTML
de l'accueil (sans effet visuel mais hash différent). Il a été retiré de ce fichier et déplacé dans une feuille séparée (`search-contrast.css`) ; l'accueil est redevenu identique.
Les correctifs d'en-tête/pied (contrastes) ne s'appliquent que sous `body:has(.gi-page)`, jamais chargés par l'accueil.

## 1. Erreurs identifiées et corrigées
| Domaine | Constat | Correction |
|---|---|---|
| i18n | 31 pages anglaises = coquilles « traduction en attente » (`noindex`, sans `hreflang`) | 31 vraies pages traduites, `hreflang`, sitemap, recherche EN |
| Carte | Dépendance à d3 via CDN : carte **vide** hors connexion ; erreur JS (`reading 'json'`) | Carte réécrite sans dépendance (SVG), données FR + EN |
| Documentation | Mermaid chargé depuis un CDN (décalage de mise en page CLS 0,195, bonnes pratiques 96) | Diagramme pré-rendu en SVG (FR et EN), CLS 0, bonnes pratiques 100 |
| Notes | Compteurs affichant 0 sans JavaScript ; filtres vers zéro résultat (Arch, Python, Docker, SQL) ; bouton « Explorer » pointant vers la page elle-même ; tiroir inaccessible au clavier (`div onclick`) | Valeurs rendues au build, filtres issus des données, onglets WAI-ARIA, recherche indexée |
| Notes | Compteurs : valeurs codées en dur | Calculés au build (6 semestres, 43 cours, 47 PDF, heures de labo = somme des durées des labs publiés), animés au chargement. Vérifiés contre les données. |
| Home Lab | Liste de technologies **dupliquée** (copie de défilement : 32 cartes pour 16 technologies) | Dédoublonnée, grille compacte |
| À propos | Bouton « En savoir plus » pointant vers la page elle-même | Pointe vers la feuille de route |
| Images | 32+ `<img>` sans dimensions ; PNG de 1,9 à 2,6 Mo affichés à < 500 px ; LCP jusqu'à 11,5 s | Dérivés WebP (82 fichiers, originaux intacts), dimensions, lazy ; LCP Projets 11,5 s → 2,0 s |
| Accessibilité | Ordre des titres (h1→h3/h4), `role=tabpanel` sur `article`, contrastes (numéros, accroches, en-tête/pied internes), `aria-expanded` sans `combobox` sur la recherche d'en-tête | Corrigés (en-tête/pied : uniquement sur pages internes) |
| Boutons | Règle générique appliquée à tout `<button>` ; tailles hétérogènes | Système à 4 niveaux (voir `docs/DESIGN-SYSTEM-V3.md`) |
| Labs | Messages d'interface en français seulement | Libellés FR/EN selon `<html lang>` |

## 2. Pages internes reconçues
Niveau de transformation, par espace (je distingue la recomposition complète de l'application du système V3) :

| Espace | Niveau | Ce qui a changé |
|---|---|---|
| Notes techniques | **Reconception complète** (gabarit dédié) | Ouverture marine + compteurs, sommaire latéral actif, recherche/filtres, semestres en onglets, cartes à média déclaré |
| Carte du jardin | **Reconception complète** (nouveau composant) | voir §5 |
| Projets | **Recomposition** | Projet à la une + grille, médias contenus/recadrés par type, étiquettes et piles techniques, boutons compacts |
| Home Lab | **Recomposition** | Bento d'équipements, évolution en étapes numérotées, tuiles de labs, grille de technologies dédoublonnée, motif « grille » |
| Roadmap | **Recomposition** | Rail qui se remplit avec la lecture, nœuds colorés par état, synthèse d'avancement calculée |
| Certifications | **Recomposition** | Cartes « justificatif », liseré d'état, synthèse, preuve en lien compact |
| À propos | **Recomposition** | Portrait cadré, colonne de lecture, valeurs numérotées, parcours, boîte à outils en pastilles |
| Labs (index, catégories) | **Recomposition** | Tuiles à média cadré, liste numérotée |
| Labs (pages de lab), Publications, Documentation, Genèse, Manifeste, Profil, Shadow Ops, Contact, CV | **Système V3 appliqué** | Boutons, étiquettes, images, tableaux, sommaire flottant, visionneuse, progression, contrastes, bandeau d'ouverture. Composition d'origine conservée (déjà spécifique à chaque page) |

Je n'ai pas réécrit de zéro les pages à composition très spécifique (Publications, Documentation, Labs) : leur structure documentaire existait et fonctionnait
(`labs.js` : progression, sommaire actif, copie de code, avis). Je les ai élevées au système V3 plutôt que reconstruites.

## 3. Pages anglaises (33 routes, 31 à produire)
| # | Route FR | Route EN | Mode de réalisation | État réel | Build EN |
|---|---|---|---|---|---|
| 1 | `/fr/about/` | `/en/about/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 2 | `/fr/certifications/` | `/en/certifications/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 3 | `/fr/contact/` | `/en/contact/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 4 | `/fr/cv/` | `/en/cv/` | traduit à la main (CV) | créée, traduite, vérifiée | ✔ |
| 5 | `/fr/documentation/` | `/en/documentation/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 6 | `/fr/genesis/` | `/en/genesis/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 7 | `/fr/homelab/` | `/en/homelab/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 8 | `/fr/` | `/en/` | composant bilingue | existante (inchangée) | ✔ |
| 9 | `/fr/labs/` | `/en/labs/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 10 | `/fr/labs/bash/` | `/en/labs/bash/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 11 | `/fr/labs/bash/lab-1/` | `/en/labs/bash/lab-1/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 12 | `/fr/labs/linux/` | `/en/labs/linux/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 13 | `/fr/labs/linux/lab-1/` | `/en/labs/linux/lab-1/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 14 | `/fr/labs/network/` | `/en/labs/network/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 15 | `/fr/labs/network/lab-1/` | `/en/labs/network/lab-1/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 16 | `/fr/labs/python/` | `/en/labs/python/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 17 | `/fr/labs/python/lab-1/` | `/en/labs/python/lab-1/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 18 | `/fr/labs/security/` | `/en/labs/security/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 19 | `/fr/labs/security/lab-1/` | `/en/labs/security/lab-1/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 20 | `/fr/labs/web/` | `/en/labs/web/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 21 | `/fr/labs/web/lab-1/` | `/en/labs/web/lab-1/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 22 | `/fr/labs/web/lab-2/` | `/en/labs/web/lab-2/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 23 | `/fr/manifesto/` | `/en/manifesto/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 24 | `/fr/map/` | `/en/map/` | composant bilingue | créée, traduite, vérifiée | ✔ |
| 25 | `/fr/notes/` | `/en/notes/` | composant bilingue | créée, traduite, vérifiée | ✔ |
| 26 | `/fr/profile/` | `/en/profile/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 27 | `/fr/projects/` | `/en/projects/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 28 | `/fr/publications/projet-tfc/` | `/en/publications/projet-tfc/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 29 | `/fr/publications/stage-pedagogique-ii/` | `/en/publications/stage-pedagogique-ii/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 30 | `/fr/publications/stage-pedagogique-ii/activites-et-taches/` | `/en/publications/stage-pedagogique-ii/activites-et-taches/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 31 | `/fr/roadmap/` | `/en/roadmap/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |
| 32 | `/fr/search/` | `/en/search/` | composant bilingue | existante (composant bilingue) | ✔ |
| 33 | `/fr/shadowops/` | `/en/shadowops/` | contenu traduit (28 pages) + page générée | créée, traduite, vérifiée | ✔ |

Vérifications : 0 reste de français détecté dans le texte principal des 31 pages (hors nom propre « Lycée ») ; `hreflang` fr/en/x-default et sélecteur de langue corrects
sur 64 routes ; liens `/fr/…` → `/en/…` ; code, commandes, identifiants et noms techniques préservés ; recherche EN fonctionnelle (« static routing » → lab réseau).
Dictionnaire : 1050 chaînes. Voir `docs/I18N.md`. **Relecture par un anglophone recommandée** (traductions rédigées par l'assistant).

## 4. Immersion et interactivité
Barre de progression, révélation douce, compteurs animés, sommaire actif et flottant (temps de lecture), onglets animés, synthèses d'avancement, visionneuse d'images
(`<dialog>`, clavier, légendes), retour en haut, parallaxe décorative légère, zoom au survol (souris), carte interactive. Tout respecte `prefers-reduced-motion`
(testé) et fonctionne sans JavaScript pour le contenu. Non retenus : voir `docs/DESIGN-SYSTEM-V3.md`.

## 5. Carte du jardin
- **Structure** : racine → 5 domaines (Apprendre · Explorer · Comprendre · Me présenter · Preuves) → pages → sous-pages / labs → dossiers de documents → 50 PDF. 82 éléments.
- **Aucune relation inventée** : les traits gris = hiérarchie d'URL + regroupement éditorial (défini dans `garden-map-v3.js`, constante `DOMAINS`) ; les courbes colorées
  (apparaissent à la sélection) = **110 liens réellement présents** dans le contenu, générés à chaque build (`site-map.json`, `site-map.en.json`).
- **Exploration progressive** : départ = racine + domaines ; clic/Entrée déplie une branche et cadre la vue ; « Tout déplier/replier » ; sélection → détails, liens sortants/entrants cliquables,
  bouton « afficher les éléments liés » ; recherche, filtres (Pages, Labs, Documents) ; zoom (boutons, Ctrl+molette, pincement), panoramique.
- **Mobile et accessibilité** : vue Liste équivalente (par défaut sur petits écrans), zones tactiles ≥ 44 px, nœuds focalisables, Échap pour effacer, étiquettes à taille d'écran constante.
- **Sans CDN**, FR et EN, 0 erreur JS, score Lighthouse 98.

## 6. Composants créés ou corrigés
Créés : `ReadingLayout`, `GardenMap`, `NotesPage`, `ui/Icon`, `ui/Img`, `ui.css`, `pages.css`, 9 feuilles `spaces/*`, `notes.css`, `ui-enhance.js`, `reading-tools.js`, `notes-v3.js`, `garden-map-v3.js`,
outils `i18n-extract.py`, `gen-en-pages.py`, `optimize-images.mjs`. Corrigés : `DocLayout` (couche V3, feuille par espace), `doc-enhance.js` (carrousel Projets retiré), `labs.js` (FR/EN),
`generate-site-map.mjs` (FR + EN), `SearchPage` (lien de feuille séparée), `doc.css` (diagramme SVG).

## 7. Tests réellement exécutés
Environnement : Chromium (Playwright) sur Linux, serveur statique local, Lighthouse 12 (mobile simulé par défaut), axe-core.

| Test | Résultat |
|---|---|
| `npm ci` + `npm run build` (dossier propre) | **réussi** — 69 pages, Pagefind 64 pages / 2 langues, sitemap 64 URL, carte FR et EN : 82 nœuds, 110 liens, 0 orphelin |
| Liens, images, ressources, ancres (69 pages HTML) | **0 cassé**, 0 ancre manquante — seule exception voulue : `angla-1.pdf` (R2) |
| Routes FR et EN, `hreflang`, sélecteur de langue (64 routes) | **réussi** |
| Reste de français dans les 31 pages EN | **aucun** |
| Responsive : 64 routes × 7 largeurs (320, 360, 414, 768, 1024, 1440, 1920 px) | **0 débordement horizontal**, 0 erreur JS |
| axe-core WCAG 2.0/2.1/2.2 A-AA + bonnes pratiques, 64 pages internes | **0 violation** (l'accueil, non modifiable, en conserve 10 sur des contrastes) |
| Interactions : onglets (flèches, Début, Fin), recherche et filtres, sommaire, lightbox, carte FR/EN, recherche du site FR/EN | **réussi** |
| Clavier : 40 tabulations sur Projets, indicateur de focus partout | **réussi** |
| Mouvement réduit (Notes, Projets) | **réussi** |
| Cibles tactiles ≥ 40 px (Notes, 320 px) | **réussi** |
| Accueil (SHA-256 + pixels) | **identique** |

Lighthouse (mobile simulé, serveur local mono-thread — les valeurs de performance varient de ±10 points d'un passage à l'autre) :

| Page | Perf | A11y | BP | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| fr/notes | 74–86 | 100 | 100 | 100 | 1,8–1,9 s | 0 | 490–1 260 ms |
| fr/map · en/map | 98 | 100 | 100 | 100 | 1,9 s | 0 · 0,043 | 70 ms |
| fr/projects | 98 | 100 | 100 | 100 | 2,0 s | 0 | 70 ms |
| fr/homelab | 76 | 100 | 100 | 100 | 2,5 s | 0 | 910 ms |
| fr/roadmap | 84 | 100 | 100 | 100 | 1,9 s | 0 | 590 ms |
| fr/labs/bash/lab-1 | 98 | 100 | 96 | 100 | 1,9 s | 0 | 20 ms |
| en/documentation | 58 | 100 | 100 | 100 | 4,6 s | 0 | 1 210 ms |
| Bureau : fr/notes · fr/projects | 100 · 98 | — | — | — | 0,5 s | 0 | 60 · 130 ms |

## 8. Limites restantes (non cachées)
1. **Navigateurs** : seul Chromium était disponible. **Non testés** : Firefox, Safari/WebKit, appareils réels (iOS/Android), lecteur d'écran.
2. **Éléments partagés avec l'accueil, non modifiables sans votre accord** : `logo.png` (277 Ko), `favicon.ico` (277 Ko) et `griel-assistant.png` (195 Ko) sont chargés sur toutes les pages
   et pèsent sur le LCP/TBT (mobile) ; le champ de recherche d'en-tête a un `aria-expanded` sans `role` (corrigé à l'exécution sur les pages internes seulement) ;
   l'accueil a 10 contrastes insuffisants (`section-eyebrow`, `section-tag`, `small`).
3. **Performance mobile** de quelques pages denses (Documentation, À propos) : 58–73 en simulation 4× ralentie — dominée par le CSS bloquant du socle `doc.css` et par les éléments partagés ci-dessus.
4. **Services distants non testés** : Supabase (avis des labs), Cloudflare Worker (assistant), R2 (`angla-1.pdf`) — non modifiés, injoignables depuis l'environnement.
5. **Contenu daté** : la page Documentation décrit encore l'architecture V1 (`map.html`, etc.) ; traduite fidèlement mais à actualiser par vous. Le journal des labs et certaines dates (2026) sont repris tels quels.
6. **Traduction** : rédigée par l'assistant ; relecture native conseillée. Grades académiques congolais (Ass., CT) volontairement non traduits.
7. **Non réalisés (décision de conception, voir `docs/DESIGN-SYSTEM-V3.md`)** : Astro View Transitions (impose de modifier `Layout.astro`), modèles 3D, simulation de terminal, comparaison d'images, infobulles de glossaire.
8. **Fichiers hérités conservés mais non référencés** : `src/styles/map.css`, `src/scripts/garden-map.js` (ancienne carte d3), `src/data/pages/fr/notes.html`, `src/scripts/notes.js`, `src/components/TranslationPending.astro`.
   Conservés pour ne rien supprimer sans votre accord.
9. **Git** : aucune branche vérifiable ; aucun commit effectué.

## 9. Installation et lancement
Voir `README.md` : Node ≥ 22.12 · `npm ci` · `npm run dev` · `npm run build` · `npm run preview`.
Journal complet des fichiers : `docs/CHANGELOG-FICHIERS.md` (152 créés, 59 modifiés, 0 supprimé).
