# Audit initial — G-RIEL IT Garden V2 (nouvelle base)

Date : 2 décembre 2026. Aucune modification de code effectuée à ce stade.

## Tests réellement exécutés
- `npm ci` : OK. `npm run build` : OK (69 pages, Pagefind 33 pages / 2 406 mots, site-map 82 nœuds, sitemap 33 URL, sw.js).
- Registre PDF : 49/49 fichiers présents, SHA-256 conformes. `angla-1.pdf` absent de `public/` par conception (R2 + fonction Pages).
- Liens/ressources internes dans `dist/` : 0 cassé.
- Hash de référence de l'accueil enregistrés (fr/en/racine).

## Non réalisés (à ce stade)
Rendu navigateur, mobile, console, recherche en conditions réelles, clavier, Lighthouse.

## Constats
- Pas de dépôt Git dans l'archive : branches `v2`/`main` invérifiables.
- EN : 31 pages sur 33 sont des coquilles « traduction en attente » (noindex, sans hreflang). `EN_PENDING` dans `src/i18n/pages.ts`.
- Images des pages FR : 32 `<img>` sans `width`/`height` ni `loading` (CLS). Homelab : liste d'icônes dupliquée (39 img, doublons pour défilement).
- Boutons : règle générique `.doc-container button` (min-height 2.5rem, padding 1.1rem) appliquée à tout `<button>` ; sélecteur `[class^="btn-"]` fragile ; plusieurs blocs redondants.
- `doc.css` : 1 911 lignes, 6 `!important`, correctifs empilés (« CORRECTIFS LABS »).
- Composants partagés avec l'accueil : Layout, global.css, tokens.css, Header, Footer, widget assistant. Les pages internes utilisent DocLayout + doc.css (isolé de l'accueil).
- Accessibilité : MIGRATION.md signale des violations axe dans le Header V2 (accueil, non modifiable sans accord).

## Risques de régression
Toute édition de Layout/Header/Footer/global.css/tokens.css touche l'accueil : interdite. Le travail se limite à DocLayout, doc.css, nouveaux composants et `src/data/pages`.
