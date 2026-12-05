# G-RIEL IT Garden — V2 (version finale)

Jardin numérique de Gabriel Bakansambu : notes, Home Lab, projets, publications, laboratoires, carte interactive.
Site statique **Astro 7** (FR + EN), recherche **Pagefind**, PWA, assistant G-RIEL.

> La page d'accueil (`/fr/`, `/en/`, `/`) est la référence visuelle du projet et n'a **pas** été modifiée dans cette mission
> (SHA-256 des trois fichiers construits identiques à l'état initial, 0 pixel de différence — voir `docs/V2-FINAL-RAPPORT.md`).

## Installation et lancement

Prérequis : **Node.js ≥ 22.12**.

```sh
npm ci            # installe exactement les dépendances du package-lock.json
npm run dev       # serveur de développement (http://localhost:4321)
npm run build     # build complet : astro build → pagefind → carte (FR+EN) → sitemap → service worker
npm run preview   # prévisualise dist/ (après npm run build)
```

Le dossier `dist/` est entièrement généré. Aucune variable d'environnement n'est nécessaire. Aucun secret n'est stocké dans le dépôt.

## Organisation

| Dossier | Contenu |
|---|---|
| `src/pages/fr`, `src/pages/en` | Routes (33 pages par langue). Les pages EN réutilisent les mêmes gabarits que les pages FR. |
| `src/data/pages/fr`, `src/data/pages/en` | Contenus HTML. **`fr` est la source** ; `en` est **généré** (voir `docs/I18N.md`). |
| `src/i18n/en-dict.json` | Dictionnaire FR → EN (1 050 chaînes) utilisé pour produire les contenus anglais. |
| `src/layouts` | `Layout.astro` (partagé avec l'accueil — non modifié), `DocLayout.astro` (pages internes), `ReadingLayout.astro` (Notes). |
| `src/styles` | `ui.css` + `pages.css` (système V3), `spaces/*.css` (une composition par espace), `notes.css`, `doc.css` (socle hérité). |
| `src/scripts` | `ui-enhance.js`, `reading-tools.js`, `notes-v3.js`, `garden-map-v3.js`, `labs.js`, … |
| `src/components` | `GardenMap`, `NotesPage` (bilingues), `ui/Icon`, `ui/Img`, … |
| `public/assets` | Images (+ `images/opt/` : dérivés WebP), PDF, diagrammes SVG. |
| `scripts/` | Outils de build et de production : carte, sitemap, service worker, traduction, optimisation d'images. |
| `functions/` | Fonctions Cloudflare Pages (non modifiées). |
| `docs/` | Rapports, conception, internationalisation, déploiement. |

## Points d'attention

- `public/assets/PDF/isp/s1/angla-1.pdf` (28 Mo) est servi par Cloudflare R2 via `functions/` : il n'existe pas dans `public/` (voir `docs/deployment-cloudflare.md`).
- Les labs enregistrent les avis via Supabase (service distant, non modifié).
- Régénérer les contenus anglais après toute modification d'un contenu français : `python3 scripts/i18n-extract.py build` (voir `docs/I18N.md`).
- Régénérer les images optimisées : `npm i --no-save sharp && node scripts/optimize-images.mjs`.
- Régénérer les diagrammes : `mmdc -i src/diagrams/architecture.fr.mmd -o public/assets/diagrams/architecture.fr.svg` (idem `en`).
