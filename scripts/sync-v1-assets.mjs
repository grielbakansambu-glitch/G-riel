#!/usr/bin/env node
/**
 * Copie les 50 PDF originaux de la V1 dans ce projet et vérifie leur intégrité (SHA-256).
 *   node scripts/sync-v1-assets.mjs "<dossier racine de la V1>"
 *
 * - 49 PDF  -> public/assets/PDF/<chemin>   (ressources statiques Cloudflare Pages)
 * - angla-1.pdf (> 25 MiB) -> migration-archive/r2-originals/isp/s1/angla-1.pdf (à téléverser dans R2, voir docs/deployment-cloudflare.md)
 * Les fichiers de la V1 ne sont jamais modifiés (lecture seule). Aucun PDF n'est recompressé.
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const v1 = process.argv[2];
if (!v1) { console.error('Usage : node scripts/sync-v1-assets.mjs "<dossier racine de la V1>"'); process.exit(2); }
const registry = JSON.parse(readFileSync(join(process.cwd(), "src", "data", "pdf-registry.json"), "utf8"));
const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
let ok = 0, bad = 0;
for (const f of registry.files) {
  const src = join(v1, f.path);
  const dst = f.storage === "r2"
    ? join(process.cwd(), "migration-archive", "r2-originals", f.path.replace(/^assets\/PDF\//, ""))
    : join(process.cwd(), "public", f.path);
  if (!existsSync(src)) { console.error(`ABSENT dans la V1 : ${f.path}`); bad++; continue; }
  if (sha(src) !== f.sha256) { console.error(`EMPREINTE DIFFÉRENTE (source modifiée ?) : ${f.path}`); bad++; continue; }
  mkdirSync(dirname(dst), { recursive: true });
  copyFileSync(src, dst);
  if (sha(dst) !== f.sha256) { console.error(`COPIE CORROMPUE : ${f.path}`); bad++; continue; }
  ok++;
}
console.log(`${ok}/${registry.files.length} PDF copiés et vérifiés, ${bad} problème(s).`);
process.exit(bad ? 1 : 0);
