// settings, users, audit : propriétaire (middleware + RLS). services : tout administrateur.
import { json, fail } from "../../_lib/auth.js";
export async function onRequest({ request, env, params, data: { user } }) {
  const api = (path, init = {}) => fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${user.token}`, "Content-Type": "application/json", ...init.headers } });
  const db = async (path, init) => { const r = await api(path, init); if (!r.ok) throw new Error("db"); const t = await r.text(); return t ? JSON.parse(t) : []; };
  const s = params.section, m = request.method, body = m === "GET" ? {} : (await request.json().catch(() => null)) ?? {};
  if (s === "settings") {
    if (m === "GET") return json(200, (await db("app_settings?select=value&key=eq.general"))[0]?.value ?? null);
    const int = (k, max) => Number.isInteger(body[k]) && body[k] >= 1 && body[k] <= max;
    if (m !== "PUT" || !int("contact_months", 60) || !int("feedback_months", 120) || !int("ai_days", 365) || !int("audit_months", 60) || body.contact_months > body.feedback_months) return fail(400, "invalid", "Valeurs invalides");
    const value = { feedback_enabled: body.feedback_enabled === true, contact_months: body.contact_months, feedback_months: body.feedback_months, ai_days: body.ai_days, audit_months: body.audit_months };
    await db("app_settings?on_conflict=key", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ key: "general", value }) });
    return json(200, { ok: true });
  }
  if (s === "users") {
    if (m === "GET") return json(200, { me: user.id, rows: await db("admin_users?select=*&order=created_at") });
    const id = String(body.user_id ?? "");
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return fail(400, "invalid", "Identifiant invalide");
    if (id === user.id) return fail(409, "self", "Vous ne pouvez pas modifier votre propre accès.");
    const patch = {};
    if (["owner", "editor", "viewer"].includes(body.role)) patch.role = body.role;
    if (typeof body.active === "boolean") patch.active = body.active;
    if (typeof body.label === "string") patch.label = body.label.slice(0, 80);
    if (body.revoke === true || body.active === false) patch.sessions_revoked_at = new Date().toISOString();
    if (m === "POST" && patch.role) {
      const r = await api("admin_users", { method: "POST", body: JSON.stringify({ user_id: id, role: patch.role, label: patch.label }) });
      return r.ok ? json(201, { ok: true }) : fail(409, "add", "Ajout refusé : compte inexistant dans Supabase ou déjà autorisé.");
    }
    if (m !== "PATCH" || !Object.keys(patch).length) return fail(400, "invalid", "Rien à modifier");
    const rows = await db(`admin_users?user_id=eq.${id}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(patch) });
    return rows.length ? json(200, { ok: true }) : fail(404, "missing", "Compte introuvable");
  }
  if (s === "audit" && m === "GET") {
    const page = Math.max(parseInt(new URL(request.url).searchParams.get("page")) || 1, 1);
    const names = Object.fromEntries((await db("admin_users?select=user_id,label")).map((u) => [u.user_id, u.label || u.user_id.slice(0, 8)]));
    const rows = await db(`audit_log?select=*&order=id.desc&limit=50&offset=${(page - 1) * 50}`);
    return json(200, { rows: rows.map((r) => ({ ...r, who: r.actor_id ? names[r.actor_id] ?? r.actor_id.slice(0, 8) : "Système ou visiteur" })) });
  }
  if (s === "services" && m === "GET") {
    const last = async (path) => { try { return { up: true, at: (await db(path))[0]?.created_at }; } catch { return { up: false }; } };
    const when = (x) => (x.at ? "Dernier succès : " + x.at.slice(0, 16).replace("T", " ") + " UTC" : "Non prouvé");
    const yes = (v) => (v ? "Oui" : "Non");
    const [base, fb, ai, gem, groq] = await Promise.all([last("feedback_categories?select=id&limit=1"), last("feedback?select=created_at&order=created_at.desc&limit=1"),
      ...["", "&provider=eq.gemini", "&provider=eq.groq"].map((f) => last(`ai_requests?select=created_at&ok=is.true${f}&order=created_at.desc&limit=1`))]);
    let r2 = [yes(env.PDF_BUCKET), "Non vérifié", "Non prouvé"];
    if (env.PDF_BUCKET) try { const found = await env.PDF_BUCKET.head("isp/s1/angla-1.pdf"); r2 = ["Oui", "Oui", found ? "Fichier présent" : "Fichier absent"]; } catch { r2 = ["Oui", "Non", "Non"]; }
    return json(200, { rows: [
      ["Supabase", "Oui", yes(base.up), base.up ? "Lecture réussie maintenant" : "Non"],
      ["Cloudflare Functions", "Oui", "Oui", "Cette réponse en provient"],
      ["Cloudflare R2", ...r2],
      ["API de retours", yes(env.SUPABASE_SECRET_KEY && env.IP_HASH_SALT), "Non vérifié", when(fb)],
      ["Passerelle IA", yes(env.SUPABASE_SECRET_KEY && env.IP_HASH_SALT), "Non vérifié", when(ai)],
      ["Gemini", yes(env.GEMINI_API_KEY), "Voir Assistant IA", when(gem)],
      ["Groq", yes(env.GROQ_API_KEY), "Voir Assistant IA", when(groq)],
      ["Turnstile", env.TURNSTILE_SECRET_KEY ? "Clé serveur présente" : "Non", "Non vérifié", "Non prouvé"],
    ] });
  }
  return fail(404, "route", "Introuvable");
}
