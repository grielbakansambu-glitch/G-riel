import { configured, sameOrigin, sb, identify, read, claims, sessionCookies, clearCookies, withCookies, harden, json, fail, log } from "../../_lib/auth.js";
async function allowed(env, request, scope) {
  const raw = env.IP_HASH_SALT + scope + (request.headers.get("CF-Connecting-IP") ?? "local");
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const key = [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("");
  const r = await sb(env, "/rest/v1/rpc/hit_limit", { secret: true, body: { p_key: key, p_max: 8 } });
  if (!r.ok) throw new Error("limit");
  return r.data === true;
}
async function handle(action, request, env) {
  if (action === "logout") {
    const token = read(request, "at");
    if (token) {
      const r = await sb(env, "/auth/v1/logout?scope=local", { token, method: "POST" }).catch(() => null);
      if (r?.ok) await log(env, claims(token).sub, "logout"); // journalisé seulement si le jeton est authentique
    }
    return withCookies(json(200, { ok: true }), clearCookies());
  }
  const body = await request.json().catch(() => null);
  if (!body) return fail(400, "json", "Requête illisible");
  if (!(await allowed(env, request, action))) return fail(429, "rate_limited", "Trop d’essais, réessayez dans 10 minutes");
  if (action === "login") {
    const r = await sb(env, "/auth/v1/token?grant_type=password", { body: { email: String(body.email ?? ""), password: String(body.password ?? "") } });
    const user = r.ok ? await identify(env, r.data.access_token) : null;
    // Même réponse pour un mauvais mot de passe et un compte sans accès.
    if (!user?.role) { await log(env, user?.id ?? null, "login_failed"); return fail(401, "credentials", "Identifiants refusés"); }
    let factor = user.factors.find((f) => f.status === "verified"), enroll;
    if (!factor) {
      for (const f of user.factors) await sb(env, `/auth/v1/factors/${f.id}`, { token: user.token, method: "DELETE" });
      const e = await sb(env, "/auth/v1/factors", { token: user.token, body: { factor_type: "totp", friendly_name: "G-Riel Admin" } });
      if (!e.ok) return fail(502, "upstream", "Activation du second facteur impossible");
      factor = e.data; enroll = { qr: e.data.totp.qr_code, secret: e.data.totp.secret };
    }
    return withCookies(json(200, { factor: factor.id, enroll }), sessionCookies(r.data));
  }
  if (action === "mfa") {
    const token = read(request, "at"), id = String(body.factor ?? "");
    if (!token || !/^[0-9a-f-]{36}$/i.test(id) || !/^\d{6}$/.test(body.code ?? "")) return fail(400, "code", "Code invalide");
    const c = await sb(env, `/auth/v1/factors/${id}/challenge`, { token, method: "POST" });
    const v = c.ok && (await sb(env, `/auth/v1/factors/${id}/verify`, { token, body: { challenge_id: c.data.id, code: body.code } }));
    if (!v?.ok) return fail(401, "code", "Code refusé");
    await log(env, claims(v.data.access_token).sub, "login");
    return withCookies(json(200, { ok: true }), sessionCookies(v.data));
  }
  return fail(404, "route", "Introuvable");
}
export async function onRequest({ request, env, params }) {
  if (request.method !== "POST") return harden(fail(405, "method", "POST uniquement"));
  if (!sameOrigin(request)) return harden(fail(403, "origin", "Origine refusée"));
  if (!configured(env)) return harden(fail(503, "unconfigured", "Service non configuré"));
  try { return harden(await handle(params.action, request, env)); }
  catch { return harden(fail(502, "upstream", "Service indisponible")); }
}
