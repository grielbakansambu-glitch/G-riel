// Inventaire admin, déduit du site construit. Écrit dist/admin/inventory.json (protégé). À lancer après sw.js.
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { execFileSync } from "node:child_process";
const ROOT = process.cwd(), DIST = join(ROOT, "dist"), read = (f) => (existsSync(f) ? readFileSync(f, "utf8") : "");
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const decode = (s) => s.replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const attr = (tag, name) => { const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag ?? ""); return m ? decode(m[1]) : null; };
const git = (...a) => { try { return execFileSync("git", a, { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch { return null; } };
const dated = git("rev-parse", "--is-shallow-repository") === "false"; // un clone partiel donnerait de fausses dates
const map = ["site-map.json", "site-map.en.json"].flatMap((f) => JSON.parse(read(join(DIST, f)) || '{"nodes":[]}').nodes);
const mapped = new Map(map.map((n) => [n.url, n]));
const sitemap = new Set([...read(join(DIST, "sitemap.xml")).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(decode(m[1])).pathname));

const pages = walk(DIST).filter((f) => f.endsWith("index.html")).map((f) => {
  const url = ("/" + relative(DIST, f).split(sep).slice(0, -1).join("/") + "/").replace("//", "/");
  return { url, html: read(f).replace(/<(script|style)\b[\s\S]*?<\/\1>/g, "") };
}).filter((p) => /^\/(fr|en)\//.test(p.url));
const html = new Map(pages.map((p) => [p.url, p.html]));
const origin = /rel="canonical" href="(https?:\/\/[^/"]+)/.exec(html.get("/fr/") ?? "")?.[1] ?? "https://site.invalid";

function target(href, from) {
  let u; try { u = new URL(href, origin + from); } catch { return { path: href, state: "broken" }; }
  if (u.origin !== origin || /^\/(admin|api)(\/|$)/.test(u.pathname)) return null;
  let path = u.pathname; try { path = decodeURI(path); } catch {}
  const file = join(DIST, path);
  if (existsSync(join(file, "index.html"))) path = path.replace(/\/?$/, "/");
  else if (!(existsSync(file) && statSync(file).isFile())) return { path, state: existsSync(join(ROOT, "functions", path + ".js")) ? "function" : "broken" };
  const anchor = u.hash.slice(1), page = html.get(path);
  return { path, state: "ok", anchor: anchor && page && !page.includes(`id="${anchor}"`) ? anchor : null };
}
const items = pages.map(({ url, html: h }) => {
  const [lang, ...seg] = url.split("/").filter(Boolean);
  const metas = h.match(/<meta\s[^>]*>/g) ?? [], links = h.match(/<link\s[^>]*>/g) ?? [];
  const meta = (n) => attr(metas.find((t) => attr(t, "name") === n), "content");
  const main = /<main[^>]*>([\s\S]*)<\/main>/.exec(h)?.[1] ?? "";
  const hrefs = (s) => [...s.matchAll(/<a\s[^>]*?href="([^"]*)"/g)].map((m) => decode(m[1])).filter((x) => !/^(mailto:|tel:|data:|javascript:|#$)/i.test(x));
  const all = hrefs(h).map((x) => target(x, url)).filter(Boolean);
  const src = [`src/pages/${lang}/${seg.join("/") || "index"}.astro`, `src/pages/${lang}/${seg.join("/")}/index.astro`].find((f) => existsSync(join(ROOT, f))) ?? null;
  const content = `src/data/pages/${lang}/${seg.join("/")}.html`;
  const type = !seg.length ? "accueil" : seg[0] === "labs" ? (seg.length > 2 ? "lab" : "catalogue de labs") : seg[0] === "publications" ? "publication"
    : seg[0] === "documentation" ? "documentation" : ["search", "map", "feedback"].includes(seg[0]) ? "utilitaire" : "espace";
  return {
    url, lang, type, category: seg[0] ?? "accueil", source: src, content: existsSync(join(ROOT, content)) ? content : null,
    title: decode(/<title>([\s\S]*?)<\/title>/.exec(h)?.[1].trim() ?? ""), description: meta("description"),
    canonical: attr(links.find((t) => attr(t, "rel") === "canonical"), "href"),
    alternates: links.filter((t) => attr(t, "hreflang")).map((t) => attr(t, "hreflang")),
    h1: (h.match(/<h1\b/g) ?? []).length, noindex: /noindex/i.test(meta("robots") ?? ""),
    images: (h.match(/<img\b[^>]*>/g) ?? []).filter((t) => !/\salt(=|\s|\/|>)/.test(t)).length,
    modified: dated && src ? git("log", "-1", "--format=%cI", "--", src, content) || null : null,
    inSitemap: sitemap.has(url), inMap: mapped.has(url), orphan: !!mapped.get(url)?.isOrphan,
    out: [...new Set(hrefs(main).map((x) => target(x, url)).filter((t) => t?.state === "ok" && t.path !== url).map((t) => t.path))],
    all,
  };
});
for (const p of items) {
  const issues = [], add = (level, code, text) => issues.push({ level, code, text });
  const problem = (c, t) => add("problem", c, t), info = (c, t) => add("info", c, t);
  if (!p.title) problem("title", "Titre absent");
  else if (items.some((o) => o !== p && o.lang === p.lang && o.title === p.title)) problem("duplicate", "Titre identique à une autre page de la même langue");
  if (!p.description) problem("description", "Description absente");
  else if (p.description === p.title) info("description-title", "La description répète le titre");
  if (!p.canonical) problem("canonical", "Canonical absent");
  else if (new URL(p.canonical, origin).pathname !== p.url) problem("canonical", "Canonical vers une autre adresse");
  if (!p.noindex && !p.inSitemap) problem("sitemap", "Page indexable absente du sitemap");
  if (p.noindex && p.inSitemap) problem("sitemap", "Page noindex présente dans le sitemap");
  if (p.images) problem("alt", `${p.images} image(s) sans attribut alt`);
  for (const path of new Set(p.all.filter((t) => t.state === "broken").map((t) => t.path))) problem("broken", `Lien cassé : ${path}`);
  for (const path of new Set(p.all.filter((t) => t.state === "function").map((t) => t.path))) info("function", `Servi par une Function, non vérifié au build : ${path}`);
  const anchors = [...new Set(p.all.filter((t) => t.anchor).map((t) => `${t.path}#${t.anchor}`))];
  if (anchors.length) info("anchor", `Ancres absentes du HTML (peut-être créées par script) : ${anchors.join(", ")}`);
  if (p.orphan) problem("orphan", "Page orpheline selon la carte du Garden");
  if (!p.inMap) info("map", "Hors de la carte du Garden");
  if (p.h1 !== 1) info("h1", `${p.h1} titre(s) h1`);
  if (!p.alternates.length) info("hreflang", "Aucune version linguistique déclarée");
  p.issues = issues;
  p.inbound = items.filter((o) => o.out.includes(p.url)).map((o) => o.url);
  delete p.all;
}
const documents = map.filter((n) => n.type === "pdf").filter((n, i, a) => a.findIndex((m) => m.url === n.url) === i)
  .map((n) => ({ url: n.url, title: n.title, orphan: n.isOrphan, inbound: items.filter((p) => p.out.includes(n.url)).map((p) => p.url) }));
const coherence = { mapWithoutPage: map.filter((n) => n.type === "html" && !html.has(n.url)).map((n) => n.url), sitemapWithoutPage: [...sitemap].filter((u) => !html.has(u)) };
mkdirSync(join(DIST, "admin"), { recursive: true });
writeFileSync(join(DIST, "admin", "inventory.json"), JSON.stringify({ generatedAt: new Date().toISOString(), datesAvailable: dated, pages: items, documents, coherence }));
console.log(`inventaire : ${items.length} pages, ${documents.length} documents, ${items.reduce((n, p) => n + p.issues.filter((i) => i.level === "problem").length, 0)} problème(s)`);
