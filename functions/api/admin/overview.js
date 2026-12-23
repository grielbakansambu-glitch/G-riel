import { json } from "../../_lib/auth.js";
export async function onRequestGet({ env, data: { user } }) {
  const count = async (filter) => {
    const r = await fetch(`${env.SUPABASE_URL}/rest/v1/feedback?select=id${filter}`, { method: "HEAD", headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${user.token}`, Prefer: "count=exact" } });
    const n = Number(r.headers.get("Content-Range")?.split("/")[1]);
    if (!r.ok || !Number.isFinite(n)) throw new Error("db");
    return n;
  };
  let feedback = null;
  try {
    const group = async (col, keys) => Object.fromEntries(await Promise.all(keys.map(async (k) => [k, await count(`&${col}=eq.${k}`)])));
    feedback = { total: await count(""), status: await group("status", ["new", "in_progress", "done", "archived"]), source: await group("source", ["general", "page", "lab"]) };
  } catch {}
  let r2 = "Non configuré";
  if (env.PDF_BUCKET) try { r2 = (await env.PDF_BUCKET.head("isp/s1/angla-1.pdf")) ? "Disponible" : "Joignable, fichier absent"; } catch { r2 = "Indisponible"; }
  return json(200, { feedback, services: [
    ["Base de données (lecture)", feedback ? "Disponible" : "Indisponible"],
    ["Stockage R2 (PDF)", r2],
    ["Turnstile", env.TURNSTILE_SECRET_KEY ? "Configuré, non vérifié" : "Non configuré"],
    ["Assistant IA", "Voir la page Assistant IA"],
  ] });
}
