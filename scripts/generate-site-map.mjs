#!/usr/bin/env node
/**
 * Génération automatique de la carte du Garden (exécutée après `astro build`).
 *
 * Découverte : toutes les pages françaises présentes dans dist/fr/**\/index.html (aucune liste manuelle).
 * Relations  : liens <a> trouvés dans le contenu principal (<main>) de chaque page — la navigation commune
 *              (Header/Footer) est ignorée pour ne représenter que les liens éditoriaux.
 * Documents  : tous les PDF de public/assets/PDF (+ originaux conservés hors public, ex. angla-1.pdf).
 *              La page Notes construit ses liens PDF en JavaScript : ils sont ajoutés à partir de la même
 *              source de données (src/data/isp-courses.json), car ils ne figurent pas dans son HTML.
 * Orphelins  : nœuds sans lien entrant éditorial ni accès par la navigation commune (hors racine).
 * Sortie     : dist/site-map.json (FR, contrat V1 inchangé : utilisé par G-RIEL Assistant) et
 *              dist/site-map.en.json (même structure, pages anglaises) — consommés par la Carte du Garden.
 *
 * Aucune dépendance : analyse HTML volontairement simple (regex sur <title>, <main>, <a href>).
 */
import { readdirSync, readFileSync, writeFileSync, statSync, existsSync } from "node:fs";
import { join, relative, sep, basename, extname } from "node:path";

const ROOT = process.cwd();
const DIST = join(ROOT, "dist");
const SUFFIX = /\s*[—-]\s*G-RIEL IT Garden\s*$/;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    statSync(p).isDirectory() ? walk(p, out) : out.push(p);
  }
  return out;
}

const decode = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

function build(LANG) {
  /* ---- Nœuds : pages ---- */
  const frDir = join(DIST, LANG);
  if (!existsSync(frDir)) throw new Error(`dist/${LANG} introuvable : exécuter \`astro build\` d'abord.`);
  const pages = walk(frDir).filter((f) => f.endsWith(`${sep}index.html`));
  const nodes = new Map();
  const htmlByRoute = new Map();

  for (const file of pages) {
    const rel = relative(DIST, file).split(sep).slice(0, -1).join("/");
    const route = `/${rel}/`;
    // La page de recherche est une page utilitaire, pas un contenu du Garden.
    if (route === `/${LANG}/search/`) continue;
    const html = readFileSync(file, "utf8");
    htmlByRoute.set(route, html);
    const t = /<title>([\s\S]*?)<\/title>/.exec(html);
    const title = decode((t ? t[1] : route).replace(/\s+/g, " ").trim()).replace(SUFFIX, "") || route;
    const group = route === `/${LANG}/` ? "root" : route.startsWith(`/${LANG}/labs/`) ? "lab" : "page";
    nodes.set(route, { id: route, title, group, url: route, path: route, type: "html", isOrphan: false });
  }

  /* ---- Nœuds : documents PDF ---- */
  const pdfRoots = [
    [join(ROOT, "public", "assets", "PDF"), "/assets/PDF/"],
    [join(ROOT, "migration-archive", "r2-originals"), "/assets/PDF/"],
  ];
  for (const [dir, prefix] of pdfRoots) {
    if (!existsSync(dir)) continue;
    for (const f of walk(dir).filter((x) => x.toLowerCase().endsWith(".pdf"))) {
      const id = prefix + relative(dir, f).split(sep).join("/");
      nodes.set(id, { id, title: basename(id, extname(id)), group: "project", url: id, path: id, type: "pdf", isOrphan: false });
    }
  }

  /* ---- Relations ---- */
  const links = new Set();
  const addLink = (s, t) => { if (s !== t && nodes.has(s) && nodes.has(t)) links.add(`${s}\u0000${t}`); };

  function normalize(href) {
    if (!href || /^(https?:|mailto:|tel:|#|data:|javascript:|\/\/)/i.test(href)) return null;
    let p = href.split("#")[0].split("?")[0];
    try { p = decodeURI(p); } catch { /* conserve tel quel */ }
    if (!p.startsWith("/")) return null;
    if (!p.toLowerCase().endsWith(".pdf") && !p.endsWith("/")) p += "/";
    return p;
  }

  for (const [route, html] of htmlByRoute) {
    const main = /<main[^>]*>([\s\S]*?)<\/main>/.exec(html);
    if (!main) continue;
    for (const m of main[1].matchAll(/<a\s[^>]*href="([^"]*)"/g)) addLink(route, normalize(decode(m[1])));
  }

  const coursesFile = join(ROOT, "src", "data", "isp-courses.json");
  if (existsSync(coursesFile) && nodes.has(`/${LANG}/notes/`)) {
    const data = JSON.parse(readFileSync(coursesFile, "utf8"));
    for (const sem of Object.values(data)) for (const c of sem.courses) addLink(`/${LANG}/notes/`, normalize(c.pdf));
  }

  /* ---- Orphelins et sortie ---- */
  const linkList = [...links].map((k) => { const [source, target] = k.split("\u0000"); return { source, target }; });
  const inbound = new Set(linkList.map((l) => l.target));
  // Une page accessible depuis la navigation commune (Header/Footer) n'est pas orpheline, même sans lien éditorial.
  const chrome = htmlByRoute.get(`/${LANG}/`) ?? "";
  for (const part of chrome.matchAll(/<(header|footer)[\s\S]*?<\/\1>/g))
    for (const m of part[0].matchAll(/<a\s[^>]*href="([^"]*)"/g)) { const t = normalize(decode(m[1])); if (t) inbound.add(t); }
  // Ouverte par script depuis les pages internes : accessible, mais sans lien éditorial à dessiner.
  inbound.add(`/${LANG}/feedback/`);
  for (const n of nodes.values()) n.isOrphan = n.group !== "root" && !inbound.has(n.id);

  const nodeList = [...nodes.values()].sort((a, b) => a.id.localeCompare(b.id));
  const output = {
    generatedAt: new Date().toISOString(),
    stats: { totalNodes: nodeList.length, totalLinks: linkList.length, totalOrphans: nodeList.filter((n) => n.isOrphan).length },
    nodes: nodeList,
    links: linkList,
  };
  writeFileSync(join(DIST, LANG === "fr" ? "site-map.json" : `site-map.${LANG}.json`), JSON.stringify(output, null, 2));
  console.log(`site-map${LANG === "fr" ? "" : "." + LANG}.json : ${output.stats.totalNodes} nœuds (${[...htmlByRoute.keys()].length} pages), ${output.stats.totalLinks} liens, ${output.stats.totalOrphans} orphelin(s)`);
}

build("fr");
if (existsSync(join(DIST, "en"))) build("en");
