#!/usr/bin/env node
/**
 * Génère dist/sitemap.xml et dist/robots.txt à partir des pages réellement construites.
 * - Inclus : pages indexables (ni 404, ni hors ligne, ni redirection racine, ni page <meta robots noindex>).
 * - hreflang : repris tels quels des balises <link rel="alternate"> de chaque page (donc uniquement les traductions validées).
 * - L'origine du site est lue dans le canonical de /fr/ (défini par `site` dans astro.config.mjs).
 */
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const DIST = join(process.cwd(), "dist");
const walk = (d, o = []) => { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p, o) : o.push(p); } return o; };
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const home = readFileSync(join(DIST, "fr", "index.html"), "utf8");
const origin = /<link rel="canonical" href="(https?:\/\/[^/"]+)/.exec(home)?.[1];
if (!origin) throw new Error("Origine introuvable : `site` doit être défini dans astro.config.mjs.");

const urls = [];
for (const file of walk(DIST).filter((f) => f.endsWith(`${sep}index.html`) || f.endsWith(`${sep}404.html`))) {
  const route = "/" + relative(DIST, file).split(sep).slice(0, -1).join("/");
  const path = route === "/" ? "/" : route + "/";
  if (path === "/" || path === "/offline/" || file.endsWith(`${sep}404.html`)) continue;
  const html = readFileSync(file, "utf8");
  if (/<meta name="robots" content="[^"]*noindex/i.test(html)) continue;
  const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1] ?? origin + path;
  const alternates = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => ({ lang: m[1], href: m[2] }));
  urls.push({ loc: canonical, alternates });
}
urls.sort((a, b) => a.loc.localeCompare(b.loc));

const body = urls.map((u) =>
  `  <url>\n    <loc>${esc(u.loc)}</loc>\n` +
  u.alternates.map((a) => `    <xhtml:link rel="alternate" hreflang="${a.lang}" href="${esc(a.href)}" />\n`).join("") +
  `  </url>`).join("\n");
writeFileSync(join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`);
writeFileSync(join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
console.log(`sitemap.xml : ${urls.length} URL (origine ${origin}) ; robots.txt écrit`);
