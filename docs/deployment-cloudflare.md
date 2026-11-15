# Déploiement sur Cloudflare Pages

> Document de configuration cible, rédigé au Lot 0. **Aucun déploiement n'a été effectué** : les éléments marqués « à valider » seront confirmés lors du premier déploiement d'aperçu.

## 1. Paramètres du projet

| Paramètre | Valeur |
|---|---|
| Hébergeur | Cloudflare Pages |
| URL cible | `https://griel-it-garden.pages.dev` (si indisponible, **ne pas choisir un autre nom sans décision du propriétaire**) |
| Dépôt de code | GitHub, dépôt `G-riel` |
| Branche de production | **`v2`** — la branche `main` contient la V1 destinée à GitHub Pages et ne doit pas être déployée sur ce projet |
| Framework | Astro, génération statique (mode par défaut, aucun adaptateur) |
| Commande de build | `npm run build` |
| Répertoire de sortie | `dist` |
| Préfixe (`base`) | Aucun : le site est servi à la racine |
| `site` (Astro) | `https://griel-it-garden.pages.dev` (`astro.config.mjs`) |

## 2. Version de Node.js

- La V2 (Astro 7) exige Node.js ≥ 22.12 (`package.json`, champ `engines`).
- Cloudflare Pages **ne lit pas** le champ `engines` : la version est fixée par le fichier `.node-version` (contenu : `22`).
- Une variable `NODE_VERSION` définie dans le tableau de bord aurait priorité sur ce fichier. Elle n'est volontairement pas définie, pour conserver une seule source.
- À valider : relever la version de Node affichée dans le journal du premier build (doit être ≥ 22.12).

## 3. Variables d'environnement

Les noms attendus figurent dans `.env.example` (aucune valeur dans le dépôt). Elles seront utilisées dans les lots Assistant et Laboratoires. Le préfixe `PUBLIC_` rend la valeur visible dans le navigateur : n'y placer que des valeurs publiques.

## 4. URL, barres obliques finales et canonical

- Astro génère des pages au format dossier (`/fr/about/index.html`).
- Cloudflare Pages sert ces pages à l'adresse avec barre finale et redirige l'adresse sans barre vers la version avec barre (à valider en aperçu).
- Les liens de l'accueil V2 sont écrits sans barre finale (`/fr/about`) : ils fonctionneront avec une redirection. Ils ne sont pas modifiés (accueil validé).
- Les balises `canonical`, `hreflang` et Open Graph utilisent la forme **avec** barre finale.
- Les `hreflang` ne sont émis que pour des routes réellement publiées dans les deux langues (découverte automatique à partir de `src/pages`, voir `src/i18n/utils.ts`).

## 5. En-têtes HTTP

Le fichier `public/_headers` est copié à la racine de `dist` au build. Il définit uniquement :
- `/sw.js` et `/manifest.webmanifest` : `Cache-Control: no-cache` (fichiers à créer au lot PWA) ;
- `/_astro/*` : cache long et immuable (fichiers à empreinte de contenu).

## 5 bis. Pages introuvables (404)

- Cloudflare Pages suppose une application monopage lorsqu'il n'existe pas de `404.html` à la racine : une route inconnue renvoie alors le contenu de la racine, avec un statut 200 (« soft 404 », défavorable au référencement).
- `src/pages/404.astro` génère `dist/404.html` : Pages renvoie alors un vrai statut 404 avec cette page.
- La page est autonome (sans Header ni Footer, dont le contenu dépend de la langue de la page) et bilingue : les deux versions sont dans le HTML ; un court script choisit la langue d'après l'adresse (`/en/…` → anglais, `/fr/…` → français), sinon d'après la langue du navigateur. Sans JavaScript, les deux versions s'affichent l'une sous l'autre.
- Elle ne contient que des liens vers les accueils `/fr/` et `/en/` : aucune page non migrée n'est proposée.
- Ses tokens et styles de base sont lus en texte brut (`?raw`) depuis `src/styles/` et injectés dans la page elle-même, et son CSS est en `<style is:inline>`. Cela évite qu'Astro modifie l'empaquetage CSS des accueils (vérifié : `/fr/` et `/en/` restent identiques octet pour octet).
- Vérifié en émulation locale de Pages : `/fr/about`, `/en/zzz/deep/path` et toute route inconnue répondent 404 avec cette page. À revalider sur le premier déploiement d'aperçu.

## 6. Stockage des PDF

- 50 PDF (≈ 119 Mo) à conserver intégralement.
- Cloudflare Pages limite un fichier de site à 25 MiB (26 214 400 octets) et le site à 20 000 fichiers.
- **49 PDF** respectent la limite et seront servis comme ressources statiques (`public/assets/PDF/…`).
- **`angla-1.pdf`** (28 053 355 octets) dépasse la limite : l'original sera conservé dans un bucket R2 et servi, à la même URL, par une fonction Pages liée à ce bucket. Ce PDF ne doit donc **pas** être placé dans `public/`.
  - SHA-256 de l'original : `074f1c0bfd4b77b1aa692c68f434ae4f2c2f10ef5c42c3730d20b9b506503b5c`.
  - Prototype testé en émulation locale (GET complet, plages d'octets, 416, HEAD, ETag, MIME, téléchargement). Non encore testé sur le vrai R2.
  - Mise en œuvre prévue au lot Notes/PDF : fonction, liaison R2 (tableau de bord : Settings > Bindings), vérification du SHA-256 en production.

## 7. Worker de G-RIEL Assistant et CORS

- Le widget envoie un `POST` JSON au Worker existant : le navigateur effectue donc une pré-vérification `OPTIONS`.
- Le Worker doit autoriser l'origine `https://griel-it-garden.pages.dev`, la méthode `POST` et l'en-tête `content-type`. Les URL d'aperçu (`<hash>.griel-it-garden.pages.dev`) devront suivre un motif strict.
- La liste d'origines actuellement autorisées est **inconnue** (code du Worker non fourni). Contrôle à effectuer depuis un poste ayant accès au Worker :

```
curl -i -X OPTIONS "<URL_DU_WORKER>" \
  -H "Origin: https://griel-it-garden.pages.dev" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: content-type"
```

## 8. Après la mise en ligne

- Google Search Console : la nouvelle origine doit être vérifiée séparément (le fichier de vérification V1 est lié à l'ancienne adresse).
- Anciennes URL GitHub Pages : prévoir des pages de redirection sur la V1 (table de correspondance au lot final).
- `sitemap.xml` et `robots.txt` : à créer une fois les pages migrées (lot de contrôle qualité).
