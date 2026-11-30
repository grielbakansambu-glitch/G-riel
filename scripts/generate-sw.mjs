#!/usr/bin/env node
/**
 * Génère dist/sw.js à partir de src/pwa/sw.template.js.
 * L'identifiant de build est une empreinte des fichiers publiés : tout changement de contenu
 * produit un nouveau service worker et un nouveau cache (aucune page obsolète conservée).
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const DIST = join(process.cwd(), "dist");
const walk = (d, o = []) => { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p, o) : o.push(p); } return o; };

const files = walk(DIST).map((f) => relative(DIST, f).split(sep).join("/"))
  .filter((f) => f !== "sw.js" && f !== "site-map.json")  // site-map contient un horodatage
  .sort();
const hash = createHash("sha256");
for (const f of files) hash.update(f + "\0" + readFileSync(join(DIST, f)));
const buildId = hash.digest("hex").slice(0, 12);

const precache = ["/offline/", "/fr/", "/en/", "/favicon.svg", "/manifest.webmanifest", "/assets/images/pwa-icon-192.png"];
const template = readFileSync(join(process.cwd(), "src", "pwa", "sw.template.js"), "utf8");
writeFileSync(join(DIST, "sw.js"), template.replace("__BUILD_ID__", buildId).replace("__PRECACHE__", JSON.stringify(precache)));
console.log(`sw.js : build ${buildId}, ${precache.length} ressources pré-cachées, ${files.length} fichiers hachés`);
