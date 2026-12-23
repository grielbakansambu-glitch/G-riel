const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const fail = (status, code, message) => json(status, { error: { code, message } });
const clean = (v) => (typeof v === "string" ? v.trim() : "");

export async function onRequest({ request, env }) {
  if (request.method !== "POST") return fail(405, "method", "POST uniquement");
  if (request.headers.get("Origin") !== new URL(request.url).origin) return fail(403, "origin", "Origine refusée");
  if (!request.headers.get("Content-Type")?.startsWith("application/json")) return fail(415, "type", "JSON attendu");
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY || !env.IP_HASH_SALT) return fail(503, "unconfigured", "Service non configuré");

  let b;
  try {
    const text = await request.text();
    if (text.length > 20000) return fail(413, "size", "Message trop long");
    b = JSON.parse(text);
  } catch { return fail(400, "json", "Requête illisible"); }
  if (!b || typeof b !== "object") return fail(400, "json", "Requête illisible");
  if (b.website) return json(201, { ok: true }); // champ piège : ne rien enregistrer

  const p = Object.fromEntries(["source", "category", "locale", "page_path", "page_title", "page_type", "message", "name", "email"].map((k) => [k, clean(b[k]) || null]));
  if (!["general", "page", "lab"].includes(p.source) || !["fr", "en"].includes(p.locale) || !p.category) return fail(400, "invalid", "Champs invalides");
  if (!p.message || p.message.length < 3 || p.message.length > 4000) return fail(400, "message", "Message : 3 à 4000 caractères");
  p.page_title = p.page_title?.slice(0, 200) ?? null;
  p.page_type = p.page_type?.slice(0, 40) ?? null;
  if (p.name?.length > 80 || p.email?.length > 254) return fail(400, "invalid", "Champs trop longs");
  if (p.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email)) return fail(400, "email", "Adresse e-mail invalide");
  if (p.source !== "general" && !/^\/[^?#]{0,299}$/.test(p.page_path ?? "")) return fail(400, "page", "Page manquante");

  const ip = request.headers.get("CF-Connecting-IP") ?? "local";
  try {
    if (env.TURNSTILE_SECRET_KEY) {
      const v = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: clean(b.turnstile), remoteip: ip }) });
      if (!(await v.json()).success) return fail(400, "challenge", "Vérification anti-spam échouée");
    }
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(env.IP_HASH_SALT + ip));
    const key = [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, "0")).join("");
    // Clé sb_secret_ : en-tête apikey seul.
    const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/submit_feedback`, { method: "POST", headers: { apikey: env.SUPABASE_SECRET_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ p, p_key: key }) });
    if (r.ok) return json(201, { ok: true });
    const msg = (await r.json().catch(() => ({}))).message ?? "";
    if (msg.includes("rate_limited")) return fail(429, "rate_limited", "Trop d’envois, réessayez dans 10 minutes");
    if (msg.includes("invalid_category")) return fail(400, "category", "Catégorie inconnue");
    if (msg.includes("feedback_closed")) return fail(503, "closed", "Les retours sont fermés");
    return fail(502, "upstream", "Enregistrement impossible");
  } catch { return fail(502, "upstream", "Service injoignable"); }
}
