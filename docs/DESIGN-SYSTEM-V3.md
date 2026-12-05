# Système d'interface V3 des pages internes

Principe : **l'accueil est la seule référence esthétique et n'est pas touché.** Tout le V3 est chargé uniquement par les pages internes
(`DocLayout`, `ReadingLayout`) sous forme de feuilles séparées (`?url`) ; aucun sélecteur global ; `Layout.astro`, `global.css`, `tokens.css`,
`Header`, `Footer` et les composants de l'accueil n'ont pas été modifiés.

## Couches
1. `doc.css` — socle hérité (composition des pages spécialisées). Conservé ; une règle ajoutée (diagramme SVG).
2. `ui.css` — jetons locaux, boutons, puces, badges, média, cartes, mouvement, progression, retour en haut.
3. `pages.css` — adaptation des pages héritées : boutons compacts, étiquettes, médias, bandeaux, tableaux, sommaire flottant, visionneuse, synthèse d'avancement.
4. `spaces/<espace>.css` — une composition par espace : `projects`, `homelab`, `roadmap`, `certifications`, `about`, `labs`, `lab`, `publication`, `map`
   (chargée selon l'identifiant d'espace calculé dans `DocLayout`).
5. `notes.css` — page Notes (gabarit `ReadingLayout`).

## Boutons (4 niveaux, taille 36 px — 32 px en liste — 40 px sur écran tactile)
| Niveau | Classe | Usage |
|---|---|---|
| Primaire | `.gi-btn--primary` (+ `.btn`, `.btn-primary`, `.btn-consult` hérités) | une action principale par carte |
| Secondaire | `.gi-btn--secondary` (+ `.btn-secondary`, `.btn-download`, `.action-btn`) | action alternative |
| Discret | `.gi-btn--ghost` (+ `.btn-lab`, `.note-link`) | lien d'action avec flèche |
| Icône | `.gi-iconbtn` | télécharger, effacer, zoom ; `aria-label` obligatoire |
Variantes de taille : `--sm`. États : hover, `:focus-visible` (anneau 2 px), active, disabled. Puces de filtre : `.gi-chip[aria-pressed]`.
Les boutons de la page Projets d'origine n'ont pas servi de référence.

## Images
- Zone média à proportions déclarées (`.gi-media`, `--ratio`, `--fit`, `--pos`) pour Notes ; règles `object-fit` par type d'image pour les pages héritées :
  logos et documents en `contain` sur fond clair, photographies et captures en `cover` avec point d'ancrage choisi.
- Dérivés WebP 480/960 px, `width`/`height` intrinsèques, `loading="lazy"` (la première image de chaque page est prioritaire), `decoding="async"`.

## Immersion — ce qui a été retenu
Barre de progression de lecture · révélation douce des sections · compteurs animés (valeurs calculées au build) · sommaire actif ·
sommaire flottant avec temps de lecture · onglets avec transition courte · synthèse d'avancement (Roadmap, Certifications) ·
visionneuse d'images (`<dialog>`) · retour en haut · parallaxe décorative légère (Notes) · zoom d'image au survol (souris uniquement) · carte interactive.
Tout est neutralisé par `prefers-reduced-motion` ; sans JavaScript, tout le contenu reste visible.

## Non retenu (et pourquoi)
Astro View Transitions (exige de modifier `Layout.astro`, donc l'accueil — décision réservée) · modèle 3D, vue éclatée, simulation de terminal,
comparaison d'images, infobulles de glossaire, notes de bas de page, numéros de ligne de code : aucune page n'a le contenu qui les justifierait.
