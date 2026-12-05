# Journal des fichiers — mission V2 FINAL

Base : `G-RIEL-V2-NOUVELLE-BASE-CLAUDE.zip` (301 fichiers hors dépendances). État final : 453 fichiers. **Créés : 152 · modifiés : 59 · supprimés : 0.**

Aucun fichier de la base n'a été supprimé ni déplacé. Les originaux d'images ne sont ni modifiés ni renommés (les dérivés sont dans `public/assets/images/opt/`).

## Modifiés

- `README.md`
- `scripts/generate-site-map.mjs`
- `src/components/SearchPage.astro`
- `src/data/pages/fr/about.html`
- `src/data/pages/fr/certifications.html`
- `src/data/pages/fr/documentation.html`
- `src/data/pages/fr/genesis.html`
- `src/data/pages/fr/homelab.html`
- `src/data/pages/fr/labs.html`
- `src/data/pages/fr/labs/bash/lab-1.html`
- `src/data/pages/fr/labs/linux/lab-1.html`
- `src/data/pages/fr/labs/network/lab-1.html`
- `src/data/pages/fr/labs/python/lab-1.html`
- `src/data/pages/fr/labs/security/lab-1.html`
- `src/data/pages/fr/labs/web/lab-1.html`
- `src/data/pages/fr/labs/web/lab-2.html`
- `src/data/pages/fr/manifesto.html`
- `src/data/pages/fr/profile.html`
- `src/data/pages/fr/projects.html`
- `src/data/pages/fr/shadowops.html`
- `src/i18n/pages.ts`
- `src/layouts/DocLayout.astro`
- `src/pages/en/about.astro`
- `src/pages/en/certifications.astro`
- `src/pages/en/contact.astro`
- `src/pages/en/cv.astro`
- `src/pages/en/documentation.astro`
- `src/pages/en/genesis.astro`
- `src/pages/en/homelab.astro`
- `src/pages/en/labs.astro`
- `src/pages/en/labs/bash.astro`
- `src/pages/en/labs/bash/lab-1.astro`
- `src/pages/en/labs/linux.astro`
- `src/pages/en/labs/linux/lab-1.astro`
- `src/pages/en/labs/network.astro`
- `src/pages/en/labs/network/lab-1.astro`
- `src/pages/en/labs/python.astro`
- `src/pages/en/labs/python/lab-1.astro`
- `src/pages/en/labs/security.astro`
- `src/pages/en/labs/security/lab-1.astro`
- `src/pages/en/labs/web.astro`
- `src/pages/en/labs/web/lab-1.astro`
- `src/pages/en/labs/web/lab-2.astro`
- `src/pages/en/manifesto.astro`
- `src/pages/en/map.astro`
- `src/pages/en/notes.astro`
- `src/pages/en/profile.astro`
- `src/pages/en/projects.astro`
- `src/pages/en/publications/projet-tfc.astro`
- `src/pages/en/publications/stage-pedagogique-ii.astro`
- `src/pages/en/publications/stage-pedagogique-ii/activites-et-taches.astro`
- `src/pages/en/roadmap.astro`
- `src/pages/en/shadowops.astro`
- `src/pages/fr/documentation.astro`
- `src/pages/fr/map.astro`
- `src/pages/fr/notes.astro`
- `src/scripts/doc-enhance.js`
- `src/scripts/labs.js`
- `src/styles/doc.css`

## Créés

### `docs` (11)
- `docs/AUDIT-INITIAL.md`
- `docs/I18N.md`
- `docs/PILOTE-NOTES.md`
- `docs/pilote-captures/d-0.png`
- `docs/pilote-captures/d-1.png`
- `docs/pilote-captures/lap1280-top.png`
- `docs/pilote-captures/m-0.png`
- `docs/pilote-captures/m-1.png`
- `docs/pilote-captures/m-3.png`
- `docs/pilote-captures/m-5.png`
- `docs/pilote-captures/tab-dt-3.png`

### `public/assets` (84)
- `public/assets/images/opt/*.webp` (82 dérivés), `public/assets/diagrams/architecture.{fr,en}.svg`

### `scripts` (3)
- `scripts/gen-en-pages.py`
- `scripts/i18n-extract.py`
- `scripts/optimize-images.mjs`

### `src/components` (4)
- `src/components/GardenMap.astro`
- `src/components/NotesPage.astro`
- `src/components/ui/Icon.astro`
- `src/components/ui/Img.astro`

### `src/data` (29)
- `src/data/isp-i18n.en.json`
- `src/data/pages/en/about.html`
- `src/data/pages/en/certifications.html`
- `src/data/pages/en/contact.html`
- `src/data/pages/en/documentation.html`
- `src/data/pages/en/genesis.html`
- `src/data/pages/en/homelab.html`
- `src/data/pages/en/labs.html`
- `src/data/pages/en/labs/bash.html`
- `src/data/pages/en/labs/bash/lab-1.html`
- `src/data/pages/en/labs/linux.html`
- `src/data/pages/en/labs/linux/lab-1.html`
- `src/data/pages/en/labs/network.html`
- `src/data/pages/en/labs/network/lab-1.html`
- `src/data/pages/en/labs/python.html`
- `src/data/pages/en/labs/python/lab-1.html`
- `src/data/pages/en/labs/security.html`
- `src/data/pages/en/labs/security/lab-1.html`
- `src/data/pages/en/labs/web.html`
- `src/data/pages/en/labs/web/lab-1.html`
- `src/data/pages/en/labs/web/lab-2.html`
- `src/data/pages/en/manifesto.html`
- `src/data/pages/en/profile.html`
- `src/data/pages/en/projects.html`
- `src/data/pages/en/publications/projet-tfc.html`
- `src/data/pages/en/publications/stage-pedagogique-ii.html`
- `src/data/pages/en/publications/stage-pedagogique-ii/activites-et-taches.html`
- `src/data/pages/en/roadmap.html`
- `src/data/pages/en/shadowops.html`

### `src/diagrams` (2)
- `src/diagrams/architecture.en.mmd`
- `src/diagrams/architecture.fr.mmd`

### `src/i18n` (1)
- `src/i18n/en-dict.json`

### `src/layouts` (1)
- `src/layouts/ReadingLayout.astro`

### `src/scripts` (4)
- `src/scripts/garden-map-v3.js`
- `src/scripts/notes-v3.js`
- `src/scripts/reading-tools.js`
- `src/scripts/ui-enhance.js`

### `src/styles` (13)
- `src/styles/notes.css`
- `src/styles/pages.css`
- `src/styles/search-contrast.css`
- `src/styles/spaces/about.css`
- `src/styles/spaces/certifications.css`
- `src/styles/spaces/homelab.css`
- `src/styles/spaces/lab.css`
- `src/styles/spaces/labs.css`
- `src/styles/spaces/map.css`
- `src/styles/spaces/projects.css`
- `src/styles/spaces/publication.css`
- `src/styles/spaces/roadmap.css`
- `src/styles/ui.css`
