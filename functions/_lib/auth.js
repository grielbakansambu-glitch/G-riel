const RANK = { viewer: 1, editor: 2, owner: 3 };
export const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
export const fail = (status, code, message) => json(status, { error: { code, message } });
export const configured = (e) => !!(e.SUPABASE_URL && e.SUPABASE_PUBLISHABLE_KEY && e.SUPABASE_SECRET_KEY && e.IP_HASH_SALT);
export const sameOrigin = (r) => r.headers.get("Origin") === new URL(r.url).origin;
export const atLeast = (role, min) => (RANK[role] ?? 0) >= RANK[min];
const cookie = (n, v, age) => `__Host-${n}=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
export const read = (r, n) => r.headers.get("Cookie")?.match(new RegExp(`(?:^|; )__Host-${n}=([^;]*)`))?.[1];
export const sessionCookies = (s) => [cookie("at", s.access_token, s.expires_in ?? 3600), cookie("rt", s.refresh_token, 3600)];
export const clearCookies = () => [cookie("at", "", 0), cookie("rt", "", 0)];
export function withCookies(res, list = []) {
  const out = new Response(res.body, res);
  list.forEach((c) => out.headers.append("Set-Cookie", c));
  return out;
}
// À lire seulement après validation du jeton par Supabase.
export function claims(t) {
  try { return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); } catch { return {}; }
}
export async function sb(env, path, { token, secret, body, method } = {}) {
  const headers = { apikey: secret ? env.SUPABASE_SECRET_KEY : env.SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(env.SUPABASE_URL + path, { method: method ?? (body ? "POST" : "GET"), headers, body: body && JSON.stringify(body) });
  if (r.status >= 500) throw new Error("upstream");
  return { ok: r.ok, data: await r.json().catch(() => null) };
}
export async function identify(env, token) {
  const u = await sb(env, "/auth/v1/user", { token });
  if (!u.ok) return null;
  const a = await sb(env, `/rest/v1/admin_users?select=role,active,sessions_revoked_at&user_id=eq.${encodeURIComponent(u.data.id)}`, { token });
  const row = a.ok ? a.data?.[0] : null, c = claims(token);
  const revoked = row?.sessions_revoked_at && Math.min(...(c.amr ?? []).map((m) => m.timestamp)) * 1000 <= Date.parse(row.sessions_revoked_at);
  return { token, id: u.data.id, email: u.data.email, factors: u.data.factors ?? [], role: row?.active && !revoked ? row.role : null, aal: c.aal,
    started: Math.min(...(c.amr ?? []).map((m) => m.timestamp)) };
}
/** Session du cookie, renouvelée au besoin, refusée 12 h après la connexion. */
export async function session(request, env) {
  const token = read(request, "at"), rt = read(request, "rt");
  let user = token ? await identify(env, token) : null, cookies = [];
  if (!user && rt) {
    const r = await sb(env, "/auth/v1/token?grant_type=refresh_token", { body: { refresh_token: rt } });
    if (r.ok) { cookies = sessionCookies(r.data); user = await identify(env, r.data.access_token); }
  }
  if (!user || !(Date.now() / 1000 - user.started < 43200)) return { user: null, cookies: token || rt ? clearCookies() : [] };
  return { user, cookies };
}
export const log = (env, actor, action) =>
  sb(env, "/rest/v1/audit_log", { secret: true, body: { actor_id: actor, action, entity: "session" } }).catch(() => {});
export function harden(res) {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries({
    "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    "X-Frame-Options": "DENY", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow",
  })) out.headers.set(k, v);
  return out;
}
