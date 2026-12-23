/* G-RIEL IT Garden — service worker (généré au build par scripts/generate-sw.mjs).
 *
 * Objectif : application installable + lecture hors ligne SANS servir de pages obsolètes.
 *  - Pages HTML : réseau d'abord (toujours la version à jour en ligne), cache puis /offline/ en secours.
 *  - /_astro/* (fichiers à empreinte de contenu) : cache d'abord (immuables).
 *  - JSON de données (site-map, mémoire de l'assistant) : réseau d'abord.
 *  - Autres ressources du même site (images, CSS) : cache avec revalidation en arrière-plan.
 *  - Jamais interceptés : PDF, requêtes Range, requêtes non-GET, autres origines (Worker, Supabase, CDN).
 *  - Le nom du cache contient l'identifiant du build : chaque déploiement invalide l'ancien cache.
 */
const BUILD_ID = "__BUILD_ID__";
const CACHE = `griel-${BUILD_ID}`;
const PRECACHE = __PRECACHE__;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("griel-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected) cache.put(request, response.clone());
    return response;
  } catch (error) {
    return (await cache.match(request)) || (fallbackUrl ? await cache.match(fallbackUrl) : undefined) || Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const refresh = fetch(request)
    .then((response) => { if (response.ok) cache.put(request, response.clone()); return response; })
    .catch(() => undefined);
  return cached || (await refresh) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (/^\/(admin|api)(\/|$)/.test(url.pathname)) return; // privé : jamais mis en cache
  if (url.pathname === "/sw.js" || url.pathname.toLowerCase().endsWith(".pdf")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, "/offline/"));
  } else if (url.pathname.startsWith("/_astro/")) {
    event.respondWith(cacheFirst(request));
  } else if (/\/(site-map|griel-memory)\.json$/.test(url.pathname)) {
    event.respondWith(networkFirst(request));
  } else {
    event.respondWith(staleWhileRevalidate(request));
  }
});
