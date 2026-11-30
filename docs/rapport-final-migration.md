# Rapport final — migration G-RIEL IT Garden V1 → V2 (Astro)

> Rapport de synthèse destiné à décider du passage à la préparation du déploiement. États : **Migré et testé**, **Migré, test partiel**, **Non migré**, **Bloqué par dépendance externe** (détails dans `MIGRATION.md`).

## 1. Résumé

- **29 pages V1 converties**, plus la carte (`/fr/map/`) et la route `/fr/cv/`, soit 32 pages françaises (accueil compris) ; les contenus de l'accueil V1 sont répartis dans `about`, `homelab`, `genesis` et `labs`. Aucun texte n'a été réécrit ; les liens et ressources ont été réécrits vers les routes V2.
- **31 pages anglaises « traduction en attente »** : aucune traduction approximative n'est publiée.
- **50 PDF** préservés (SHA-256 50/50 identiques) : 49 statiques + `angla-1.pdf` prévu sur R2 (fonction Pages fournie).
- **Fonctionnalités** portées : carte automatique, notes (semestres, recherche), laboratoires, Stage, assistant, PWA, SEO (sitemap, robots), PDF.
- **Accueil V2 préservé** : `<body>` HTML de `/fr/` et `/en/` identique octet pour octet à la référence, CSS identique (même règles, même ordre). Seuls changements : dans le `<head>`, le lien du manifest, un script module (PWA + assistant) et la répartition du même CSS en deux fichiers.
- **Rien n'est déployé, rien n'est modifié à distance** (Cloudflare, Supabase, Worker).

## 2. Résultats des tests (réellement exécutés)

Environnement : Chromium sans interface (réel) + `axe-core`, contre `dist/` servi par l'émulateur local de Cloudflare Pages. Les bibliothèques CDN épinglées (D3 7.9.0, supabase-js 2.118.0, Mermaid 11.17.2) ont été servies localement (mêmes versions) car le réseau sortant est restreint.

| Test | Résultat |
|---|---|
| `npm ci` + `npm run build` | Réussi : 67 pages HTML, `site-map.json` (82 nœuds, 109 liens, 0 orphelin), `sitemap.xml` (33 URL), `sw.js` |
| Chargement de chaque page FR/EN, bureau et mobile (65 pages × 2) | 0 erreur JavaScript, 0 erreur console, 0 réponse HTTP ≥ 400, 0 image cassée, aucun débordement horizontal (mobile compris), `lang` correct |
| Liens et ressources internes (tout `dist/`) | 2 148 références testées, 0 cible absente |
| Fonctionnel (35 contrôles) | 35 réussis : carte, notes, labs, Stage, Mermaid, assistant (Worker simulé), sélecteur de langue |
| PWA | Enregistrement et activation du service worker, manifest, cache unique versionné, aucun PDF en cache, **hors ligne réel** (serveur arrêté) : page visitée servie depuis le cache, page inconnue → `/offline/` |
| Accessibilité (axe-core) | Contenu migré : 0 violation après corrections (contrastes, nom accessible) sur les pages testées. Header V2 existant : violations signalées (voir §3), non modifié |
| Intégrité des 50 PDF | 50/50 SHA-256 identiques ; script de recopie vérifiée testé |
| Fonction R2 (`angla-1.pdf`) | Émulation locale : 200, 206/Range, 416, HEAD, 304, MIME, SHA-256 identique à l'original |
| Accueil | Corps identique, CSS identique (voir §1) |

Défauts découverts par les tests puis corrigés : fuite de `doc.css` dans le CSS de l'accueil, éléments interactifs situés hors de `<main>` dans les pages de labs (sommaire, fenêtre d'avis), liens fusionnés par balise fermante `</a\n>`, feuille de la carte non transmise, fonds de pastilles inadaptés (tokens sombres), contrastes insuffisants, recherche de la carte produisant des transformations `NaN` (défaut hérité de la V1).

Défauts hérités de la V1, corrigés dans la V2 : service worker jamais enregistré ; Mermaid jamais chargé ; `labs.js` plantant sans bibliothèque Supabase (`lab-2`) ; écouteurs du Stage non gardés (erreurs JS) ; `copyCode()` jamais défini ; image du document original mal référencée ; carte incomplète (5 pages et 43 PDF absents).

## 3. Limites et problèmes restant à résoudre

**Bloqués par une dépendance externe**
1. **Worker de l'assistant** : code, CORS et limites inconnus ; non testé. L'origine `https://griel-it-garden.pages.dev` doit être autorisée (commande de contrôle dans `docs/deployment-cloudflare.md`).
2. **Supabase** : aucun appel réel testé ; schéma et RLS non vérifiables. Variables `PUBLIC_SUPABASE_*` à définir pour activer l'envoi d'avis.
3. **R2** : bucket, liaison `PDF_BUCKET` et téléversement à réaliser ; fonctionnement réel non testé.
4. **Hébergement** : disponibilité de `griel-it-garden.pages.dev` à confirmer ; Search Console à revérifier.

**Décisions du propriétaire**
5. **Traductions anglaises** (31 pages) à fournir ou valider.
6. **Lab « security »** : aucun `data-lab-slug` en V1 ; choisir un slug créerait une ligne dans la base distante (non fait).
7. **Suppressions possibles, non effectuées** : `MainLayout.astro`, `HomeContent.astro` (vide), `TechnologyCarousel.astro`, `public/assets/images/hero/` (doublon). Les références de chacun ont été vérifiées : aucune.
8. **Icône « maskable »** et image Open Graph non fournies.

**Tests non réalisés**
9. Installation PWA sur mobile et audit Lighthouse ; clic sur le menu mobile ; glisser/zoom de la carte ; chargement réel des CDN ; rendu sous Safari/Firefox.
10. Violations d'accessibilité du **Header V2 existant** (contraste du texte « IT GARDEN », nom accessible du logo) : présentes aussi sur l'accueil validé ; non modifiées.

**Éléments absents de la V1** (jamais existé, documentés, non inventés) : labs TFC 01–05, sections `cahier`, `journal`, `preparations`, `rapport` du Stage.

**Base de travail** : le commit `b9d738a` n'étant pas publié, le patch est établi par rapport au Lot 0 tel que je l'ai livré. Si vos fichiers `Layout.astro`, `Header.astro`, `utils.ts` ou `MIGRATION.md` ont changé depuis, appliquer avec `git apply --3way` et vérifier les conflits.

## 4. Vulnérabilités npm (examinées, aucun correctif appliqué)

5 vulnérabilités (1 modérée, 4 élevées), toutes dans des dépendances de **build/développement** (aucune n'est livrée au navigateur ; site statique sans serveur Node) :
- `astro` ≤ 7.4.6 : XSS via noms de balises dynamiques (faible) et point d'accès image de `@astrojs/node` (non utilisé ici : aucun adaptateur).
- `vite` 8.3.0–8.3.2 : `launch-editor` (Windows) et serveur de développement ; concerne `astro dev` seulement.
- `undici` 8.0.0–8.12.1 : plusieurs avis (DoS, TLS, cache) ; client HTTP Node utilisé par les outils de build.
- `source-map-js` < 1.2.2 : déni de service par source map ; `zod` < 4.6.6 : épuisement mémoire sur collections surdimensionnées.

Mesure recommandée : après validation de la migration, mettre à jour dans la plage mineure (`npm update astro`), relancer `npm run build` et les contrôles, sans `npm audit fix --force` ni saut de version majeure. Ne pas exposer `astro dev` hors de la machine locale.

## 5. Prochaines étapes proposées

1. Intégrer le patch, exécuter `node scripts/sync-v1-assets.mjs "<dossier V1>"`, `npm ci`, `npm run build`, vérifier `dist/`.
2. Créer le projet Pages (branche `v2`), définir les variables d'environnement, déployer **en aperçu**.
3. Configurer R2 + liaison, vérifier `angla-1.pdf` (SHA-256, Range) ; autoriser l'origine dans le Worker ; tester l'assistant réel.
4. Vérifier Supabase (feedback) avec un compte de test, après accord.
5. Valider les traductions anglaises par lots ; retirer les slugs de `EN_PENDING`.
6. Audits Lighthouse/PWA et accessibilité du Header ; décider des suppressions et des icônes.
7. Bascule : Search Console, redirections depuis GitHub Pages.
