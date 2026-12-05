/* Optimisation des images des pages internes (hors accueil, hors pages Astro qui utilisent <Img>).
   1. génère des dérivés WebP 480/960 px dans public/assets/images/opt/ (les originaux ne sont jamais modifiés ni déplacés) ;
   2. réécrit les balises <img> des contenus src/data/pages/fr (tous les .html) : width/height intrinsèques (anti-CLS), srcset WebP,
      loading="lazy" + decoding="async" (la première image de chaque page est chargée en priorité).
   Idempotent. « sharp » n'est volontairement PAS une dépendance du projet : npm i --no-save sharp && node scripts/optimize-images.mjs
   Les chemins d'origine (src) restent la valeur de repli : aucune référence n'est déplacée. */
import sharp from "sharp";
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync } from "node:fs";
import { join, extname, basename } from "node:path";

const PAGES = "src/data/pages/fr";
const IMG_DIR = "public/assets/images";
const OPT = `${IMG_DIR}/opt`;
mkdirSync(OPT, { recursive: true });
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : n.endsWith(".html") ? [join(d, n)] : []));

const files = walk(PAGES).filter((f) => !f.endsWith("notes.html"));
/* Images utilisées par les composants Astro (<Img> dans NotesPage) : seulement les dérivés, pas de réécriture HTML. */
const COMPONENT_IMAGES = ["linux_web.jpg", "cisco_web.jpg", "kalilinux.png", "badika.png", "Kivuvu.png", "s1-lab.png", "s2-prog.png", "s3-db.jpg", "s4-web.png", "s5-cyber.jpg", "s6-network.jpg"];
const meta = new Map();
async function prepare(src) {
  if (meta.has(src)) return meta.get(src);
  const path = `public${src}`;
  if (!existsSync(path) || !/\.(png|jpe?g)$/i.test(src) || !src.startsWith("/assets/images/") || src.includes("/opt/")) return meta.set(src, null).get(src);
  const m = await sharp(path).metadata();
  const base = src.replace("/assets/images/", "").replace(/\.[a-z]+$/i, "").replace(/\//g, "__");
  const widths = [];
  for (const w of [480, 960]) {
    if (w > m.width && widths.length) continue;
    const width = Math.min(w, m.width);
    const out = `${OPT}/${base}-${w}.webp`;
    if (!existsSync(out)) await sharp(path).resize({ width }).webp({ quality: 78 }).toFile(out);
    widths.push({ w: width, url: `/assets/images/opt/${base}-${w}.webp` });
  }
  const r = { width: m.width, height: m.height, widths };
  meta.set(src, r);
  return r;
}

for (const n of COMPONENT_IMAGES) await prepare(`/assets/images/${n}`);
let changed = 0;
for (const f of files) {
  let html = readFileSync(f, "utf8");
  const crlf = html.includes("\r\n");
  let first = true;
  const tags = [...html.matchAll(/<img\b[^>]*>/g)];
  for (const t of tags.reverse()) {
    let tag = t[0];
    const src = /\bsrc="([^"]+)"/.exec(tag)?.[1];
    if (!src) continue;
    const info = await prepare(src);
    if (!info) continue;
    if (!/\bwidth=/.test(tag)) tag = tag.replace(/<img\b/, `<img width="${info.width}" height="${info.height}"`);
    if (!/\bsrcset=/.test(tag)) {
      const srcset = info.widths.map((x) => `${x.url} ${x.w}w`).join(", ");
      tag = tag.replace(/<img\b/, `<img srcset="${srcset}" sizes="(min-width: 60rem) 45vw, 92vw"`);
    }
    if (!/\bdecoding=/.test(tag)) tag = tag.replace(/<img\b/, '<img decoding="async"');
    if (!/\bloading=/.test(tag)) tag = tag.replace(/<img\b/, '<img loading="lazy"');
    html = html.slice(0, t.index) + tag + html.slice(t.index + t[0].length);
  }
  // première image de la page : priorité (LCP probable)
  const firstImg = /<img\b[^>]*>/.exec(html);
  if (firstImg && /loading="lazy"/.test(firstImg[0]) && !/fetchpriority/.test(firstImg[0]) && files.indexOf(f) >= 0 && !/stage-carousel|data-src/.test(firstImg[0]))
    html = html.replace(firstImg[0], firstImg[0].replace('loading="lazy"', 'loading="eager" fetchpriority="high"'));
  const before = readFileSync(f, "utf8");
  if (html !== before) { writeFileSync(f, html); changed++; }
}
console.log(`pages mises à jour : ${changed}; images dérivées : ${[...meta.values()].filter(Boolean).length}`);
