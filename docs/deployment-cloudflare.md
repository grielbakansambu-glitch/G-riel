# Déploiement sur Cloudflare Pages — préparation

> Documentation de configuration. **Aucun déploiement n'a été effectué** et aucune configuration distante (Cloudflare, Supabase, Worker) n'a été modifiée. Les éléments « à valider » le seront sur le premier déploiement d'aperçu.

## 1. Paramètres du projet Pages

| Paramètre | Valeur |
|---|---|
| URL cible | `https://griel-it-garden.pages.dev` (si indisponible : ne pas choisir un autre nom sans décision du propriétaire ; `site` dans `astro.config.mjs` devra alors être mis à jour) |
| Dépôt | GitHub, dépôt `G-riel` — branche de production **`v2`** (la branche `main` contient la V1 pour GitHub Pages et ne doit pas être déployée ici) |
| Framework | Astro, génération statique, aucun adaptateur |
| Commande de build | `npm run build` (voir §2) |
| Répertoire de sortie | `dist` |
| Préfixe `base` | Aucun : site servi à la racine |
| Node.js | `22` via `.node-version` (Pages ne lit pas `engines` ; Astro 7 exige ≥ 22.12) |

## 2. Ce que fait `npm run build`

`astro build` puis trois générateurs (sans dépendance supplémentaire) :
1. `scripts/generate-site-map.mjs` → `dist/site-map.json` : carte du Garden générée à partir des pages réellement construites (liens du contenu principal) + des PDF présents + des liens de la page Notes (issus de `src/data/isp-courses.json`).
2. `scripts/generate-sitemap.mjs` → `dist/sitemap.xml` et `dist/robots.txt` : uniquement les pages indexables ; `hreflang` repris des pages (donc uniquement les traductions validées).
3. `scripts/generate-sw.mjs` → `dist/sw.js` : service worker dont l'identifiant de cache change à chaque contenu différent.

Toute nouvelle page ajoutée dans `src/pages/fr/` est automatiquement prise en compte par la carte et le sitemap.

## 3. Variables d'environnement (noms uniquement)

À définir dans Cloudflare Pages (Settings > Variables and Secrets) — **jamais dans le dépôt**. Voir `.env.example`.

| Variable | Usage | Obligatoire |
|---|---|---|
| `PUBLIC_SUPABASE_URL` | URL du projet Supabase des laboratoires | Pour activer l'envoi d'avis |
| `PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clé **publishable** Supabase (jamais service_role) | Pour activer l'envoi d'avis |
| `PUBLIC_ASSISTANT_WORKER_URL` | URL du Worker de l'assistant | Non : la valeur de la V1 est utilisée par défaut |

Sans les variables Supabase, les laboratoires restent consultables ; l'envoi d'avis affiche « n'est pas disponible » et aucun appel distant n'est émis. Ces variables sont lues **au build** : un nouveau déploiement est nécessaire après modification.

## 4. URL, barres obliques finales, pages introuvables

- Pages au format dossier (`/fr/about/index.html`) ; Pages redirige l'adresse sans barre finale vers la version avec barre. `canonical`, `hreflang` et `sitemap.xml` utilisent la forme avec barre.
- `src/pages/404.astro` → `dist/404.html` : sans ce fichier, Pages renverrait la racine avec un statut 200 pour toute route inconnue. Vérifié en émulation locale : routes inconnues → 404 avec la page 404. À revalider en aperçu.

## 5. En-têtes HTTP (`public/_headers`)

`/sw.js` et `/manifest.webmanifest` : `Cache-Control: no-cache` ; `/_astro/*` : cache long immuable.

## 6. PDF et R2

- 49 PDF statiques dans `public/assets/PDF/` (≤ 25 MiB, limite de Pages par fichier).
- `angla-1.pdf` (28053355 octets > 26 214 400) **ne doit pas** se trouver dans `public/` (le déploiement échouerait). Original conservé dans `migration-archive/r2-originals/isp/s1/angla-1.pdf`, SHA-256 `074f1c0bfd4b77b1aa692c68f434ae4f2c2f10ef5c42c3730d20b9b506503b5c`.
- `functions/assets/PDF/isp/s1/angla-1.pdf.js` le sert à l'URL historique depuis R2 (type `application/pdf`, requêtes Range, ETag, téléchargement via `?download`).

**Configuration externe à réaliser (non faite) :**
1. Créer un bucket R2, par exemple `griel-pdf-originals` (tableau de bord Cloudflare > R2).
2. Téléverser l'original sans le modifier :
   `npx wrangler r2 object put griel-pdf-originals/isp/s1/angla-1.pdf --file migration-archive/r2-originals/isp/s1/angla-1.pdf --content-type application/pdf --remote`
3. Dans le projet Pages : Settings > Bindings > **R2 bucket** : nom de variable **`PDF_BUCKET`**, bucket `griel-pdf-originals` (Production et Preview). Puis redéployer.
4. Vérifier sur l'aperçu :
   - `curl -s https://<aperçu>/assets/PDF/isp/s1/angla-1.pdf | sha256sum` doit donner `074f1c0bfd4b77b1aa692c68f434ae4f2c2f10ef5c42c3730d20b9b506503b5c` ;
   - `curl -s -D - -o /dev/null -H "Range: bytes=0-99" <URL>` doit répondre `206` avec `Content-Range: bytes 0-99/28053355` ;
   - `curl -sI <URL>` : `Content-Type: application/pdf`.
5. Vérifier que `_routes.json` (généré par Pages) n'invoque la fonction que pour ce chemin.

Tests réalisés : émulation locale uniquement (voir `MIGRATION.md`). **Le fonctionnement sur le vrai R2 n'est pas vérifié.**
Sauvegarde/intégrité : `node scripts/sync-v1-assets.mjs "<dossier V1>"` recopie les 50 PDF et vérifie leur SHA-256 d'après `src/data/pdf-registry.json`.

## 7. G-RIEL Assistant : Worker et CORS (bloqué par dépendance externe)

- Le widget envoie un `POST` JSON `{message, context}` au Worker existant (réponse au format Gemini Interactions API). Contexte : `/griel-memory.json` + `/site-map.json` + page courante, servis à la racine.
- Le navigateur effectue une pré-vérification `OPTIONS` : le Worker doit autoriser l'origine `https://griel-it-garden.pages.dev`, la méthode `POST` et l'en-tête `content-type` ; les URL d'aperçu (`<hash>.griel-it-garden.pages.dev`) nécessitent un motif strict sur ce projet (pas de joker sur tout `pages.dev`).
- Code du Worker non fourni : sa liste d'origines, ses variables, son modèle, ses limites de débit et sa journalisation sont **inconnus** ; il n'est pas modifié.
- Contrôle à lancer depuis un poste qui atteint le Worker :
  `curl -i -X OPTIONS "<URL_DU_WORKER>" -H "Origin: https://griel-it-garden.pages.dev" -H "Access-Control-Request-Method: POST" -H "Access-Control-Request-Headers: content-type"`

## 8. Supabase (laboratoires)

Un seul projet partagé par les labs (RPC `get_or_create_laboratory`, tables `feedback_types` et `lab_feedbacks`, d'après le code client). Aucune modification distante. Le lab « security » n'a pas de `data-lab-slug` en V1 (aucun enregistrement) et `lab-2` est « en préparation » (aucun enregistrement) : **aucun slug n'a été inventé**, pour ne pas créer de lignes dans la base distante. Politiques RLS et schéma : non vérifiables sans accès.

## 9. PWA

Manifest `/manifest.webmanifest` (`start_url` `/fr/`, `scope` `/`) ; service worker `/sw.js` enregistré en production uniquement. Pages HTML : réseau d'abord (jamais de page obsolète en ligne), cache puis `/offline/` en secours ; `/_astro/*` : cache d'abord ; PDF, requêtes Range, autres origines : jamais interceptés. À valider après déploiement : installation sur mobile, audit Lighthouse, icône « maskable » (non fournie).

## 10. Après la mise en ligne

- Google Search Console : vérifier la nouvelle origine (le fichier de vérification V1 est lié à l'ancienne adresse) puis soumettre `/sitemap.xml`.
- Anciennes URL GitHub Pages : ajouter des pages de redirection sur la V1 (correspondances dans `MIGRATION.md` §2).
- Traductions anglaises : à fournir/valider page par page (31 pages en attente).
