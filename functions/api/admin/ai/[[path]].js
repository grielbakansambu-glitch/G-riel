import { json, fail, atLeast } from "../../../_lib/auth.js";
import { providers } from "../../../_lib/ai/providers.js";
const MODEL = /^[\w.\/-]{1,100}$/;
export async function onRequest({ request, env, params, data: { user } }) {
  const db = async (path, init = {}) => {
    const r = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${user.token}`, "Content-Type": "application/json", ...init.headers } });
    if (!r.ok) throw new Error("db");
    const t = await r.text(); return t ? JSON.parse(t) : [];
  };
  const config = async () => (await db("app_settings?select=value&key=eq.ai"))[0]?.value ?? null;
  const sub = [params.path ?? []].flat().join("/"), m = request.method;
  if (sub === "test" && m === "POST") {
    const cfg = await config();
    const results = await Promise.all([cfg?.primary, cfg?.secondary].filter(Boolean).map(async (c) => {
      const p = providers[c.provider];
      if (!env[p.keyName]) return { provider: c.provider, state: "missing_key" };
      try { await p.probe(c.model, env[p.keyName], cfg.timeout_ms); return { provider: c.provider, state: "ok" }; }
      catch (e) { return { provider: c.provider, state: e.code ?? "malformed" }; }
    }));
    return json(200, { results });
  }
  if (sub) return fail(404, "route", "Introuvable");
  if (m === "PUT") {
    if (!atLeast(user.role, "owner")) return fail(403, "role", "Droits insuffisants");
    const b = (await request.json().catch(() => null)) ?? {};
    const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
    const price = (v) => v === null || (typeof v === "number" && v >= 0 && v < 1000);
    if (![b.primary, b.secondary].every((c) => c && MODEL.test(c.model) && price(c.price_in) && price(c.price_out)) || !int(b.timeout_ms, 1000, 60000) || !int(b.daily_limit, 0, 100000))
      return fail(400, "invalid", "Configuration invalide");
    const pick = (provider, c) => ({ provider, model: c.model, price_in: c.price_in, price_out: c.price_out });
    const value = { primary: pick("gemini", b.primary), secondary: { ...pick("groq", b.secondary), enabled: b.secondary.enabled === true }, timeout_ms: b.timeout_ms, daily_limit: b.daily_limit };
    await db("app_settings?on_conflict=key", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ key: "ai", value, updated_at: new Date().toISOString() }) });
    return json(200, { ok: true });
  }
  if (m !== "GET") return fail(405, "method", "Méthode refusée");
  const days = [1, 7, 30].find((d) => String(d) === new URL(request.url).searchParams.get("days")) ?? 7;
  const rows = await db(`ai_requests?select=*&created_at=gte.${new Date(Date.now() - days * 864e5).toISOString()}&order=created_at.desc,id.desc&limit=1000`);
  return json(200, { config: await config(), owner: atLeast(user.role, "owner"), keys: Object.fromEntries(Object.entries(providers).map(([n, p]) => [n, !!env[p.keyName]])), rows, truncated: rows.length === 1000 });
}
