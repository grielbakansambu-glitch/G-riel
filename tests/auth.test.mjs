import test from "node:test"; import assert from "node:assert/strict";
import { onRequest as pages } from "../functions/admin/_middleware.js";
import { onRequest as api } from "../functions/api/admin/_middleware.js";
import { onRequest as auth } from "../functions/api/auth/[action].js";
const env = { SUPABASE_URL: "https://x.test", SUPABASE_PUBLISHABLE_KEY: "p", SUPABASE_SECRET_KEY: "s", IP_HASH_SALT: "h" };
const now = () => Math.floor(Date.now() / 1000);
const jwt = (aal = "aal2", age = 60) => `a.${btoa(JSON.stringify({ sub: "u", aal, amr: [{ timestamp: now() - age }] }))}.c`;
let role = "viewer", valid = true, limit = true, down = false;
globalThis.fetch = async (url) => {
  if (down) throw new Error("réseau");
  if (url.includes("/auth/v1/user")) return valid ? Response.json({ id: "u", email: "a@b.c", factors: [{ id: "f", status: "verified" }] }) : Response.json({}, { status: 401 });
  if (url.includes("admin_users")) return Response.json(role ? [{ role, active: true }] : []);
  if (url.includes("hit_limit")) return Response.json(limit);
  if (url.includes("grant_type=password")) return Response.json({ access_token: jwt("aal1"), refresh_token: "r" });
  return Response.json({}, { status: url.includes("refresh") ? 400 : 200 });
};
const req = (path, { token, method = "GET", origin = "https://s.test", body } = {}) =>
  new Request("https://s.test" + path, { method, body, headers: { Origin: origin, ...(token && { Cookie: `__Host-at=${token}` }) } });
const next = async () => new Response("ok");
const page = async (o, e = env) => (await pages({ request: req("/admin/", o), env: e, next })).status;
const call = async (path, o) => (await api({ request: req(path, o), env, next, data: {} })).status;
const login = (o = {}) => auth({ request: req("/api/auth/login", { method: "POST", body: '{"email":"a","password":"b"}', ...o }), env, params: { action: "login" } });

test("pages : seule une session aal2 récente et autorisée passe", async () => {
  assert.equal(await page(), 302);
  assert.equal(await page({ token: jwt() }), 200);
  assert.equal(await page({ token: jwt("aal1") }), 302);
  assert.equal(await page({ token: jwt("aal2", 13 * 3600) }), 302);
  assert.equal(await page({ token: jwt() }, {}), 302);
  role = null; assert.equal(await page({ token: jwt() }), 302); role = "viewer";
  valid = false; assert.equal(await page({ token: jwt() }), 302); valid = true;
  down = true; assert.equal(await page({ token: jwt() }), 302); down = false;
});
test("API : rôles et origine", async () => {
  const t = jwt();
  assert.equal(await call("/api/admin/me"), 401);
  assert.equal(await call("/api/admin/me", { token: t }), 200);
  assert.equal(await call("/api/admin/feedback", { token: t, method: "PATCH" }), 403);
  role = "editor";
  assert.equal(await call("/api/admin/feedback", { token: t, method: "PATCH" }), 200);
  assert.equal(await call("/api/admin/users", { token: t }), 403);
  assert.equal(await call("/api/admin/feedback", { token: t, method: "PATCH", origin: "https://evil.test" }), 403);
  role = "viewer";
});
test("connexion : cookies, refus, limite", async () => {
  const ok = await login();
  assert.equal(ok.status, 200); assert.match(ok.headers.get("Set-Cookie"), /HttpOnly; Secure; SameSite=Strict/);
  role = null; const no = await login(); assert.equal(no.status, 401); assert.equal(no.headers.get("Set-Cookie"), null); role = "viewer";
  limit = false; assert.equal((await login()).status, 429); limit = true;
  assert.equal((await login({ origin: "https://evil.test" })).status, 403);
});
