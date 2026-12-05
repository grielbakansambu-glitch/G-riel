# Page pilote — Notes techniques (FR) · à valider avant généralisation

## Fichiers créés
- src/layouts/ReadingLayout.astro — gabarit isolé (enveloppe Layout sans le modifier)
- src/styles/ui.css — système d'interface : boutons, puces, badges, média, cartes, mouvement
- src/styles/notes.css — composition propre à la page
- src/scripts/ui-enhance.js — progression, retour en haut, révélation, compteurs, parallaxe décorative
- src/scripts/notes-v3.js — onglets, recherche/filtres, sommaire actif
- src/components/ui/Icon.astro, Img.astro
- scripts/optimize-images.mjs + public/assets/images/opt/*.webp (17 dérivés ; originaux intacts)
## Fichiers modifiés
- src/pages/fr/notes.astro (réécrit). notes.html, notes.js, doc.css : conservés, plus utilisés par cette page.
## Non touchés : Layout, global.css, tokens.css, Header, Footer, composants et pages d'accueil.
