import test from "node:test"; import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os"; import { join, resolve } from "node:path";
test("détecte lien cassé, description absente et orpheline", () => {
  const d = mkdtempSync(join(tmpdir(), "inv-"));
  const put = (f, s) => { mkdirSync(join(d, f, ".."), { recursive: true }); writeFileSync(join(d, f), s); };
  put("dist/fr/index.html", '<title>A</title><main><h1>A</h1><a href="/fr/rien/">x</a><a href="b/">b</a></main>');
  put("dist/fr/b/index.html", '<title>B</title><meta name="description" content="d"><main><img src="x"></main>');
  put("dist/site-map.json", JSON.stringify({ nodes: [{ url: "/fr/b/", type: "html", isOrphan: true }] }));
  execFileSync("node", [resolve("scripts/generate-admin-inventory.mjs")], { cwd: d });
  const { pages } = JSON.parse(readFileSync(join(d, "dist/admin/inventory.json")));
  const codes = (u) => pages.find((p) => p.url === u).issues.map((i) => i.code);
  for (const c of ["broken", "description"]) assert.ok(codes("/fr/").includes(c), c);
  for (const c of ["orphan", "alt"]) assert.ok(codes("/fr/b/").includes(c), c);
  assert.deepEqual(pages.find((p) => p.url === "/fr/b/").inbound, ["/fr/"]);
});
