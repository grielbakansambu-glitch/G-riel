import { json, fail, atLeast } from "../../../_lib/auth.js";
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const ONE = { source: ["general", "page", "lab"], status: ["new", "in_progress", "done", "archived"], locale: ["fr", "en"] };
const SORT = { recent: "created_at.desc", old: "created_at.asc", updated: "updated_at.desc" };
const SIZE = 20;
export async function onRequest({ request, env, params, data: { user } }) {
  // Jeton de l'administrateur : la RLS s'applique à chaque requête.
  const db = async (path, { method = "GET", body, prefer } = {}) => {
    const r = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, { method, body: body && JSON.stringify(body), headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${user.token}`, "Content-Type": "application/json", ...(prefer && { Prefer: prefer }) } });
    if (!r.ok) throw new Error("db");
    const text = await r.text();
    return { rows: text ? JSON.parse(text) : [], total: Number(r.headers.get("Content-Range")?.split("/")[1]) };
  };
  const [id, sub] = [params.path ?? []].flat();
  const q = new URL(request.url).searchParams, m = request.method;
  if (id === "categories" && m === "GET") return json(200, (await db("feedback_categories?select=id,label_fr&order=position")).rows);
  if (!id) {
    if (m !== "GET") return fail(405, "method", "Méthode refusée");
    const f = new URLSearchParams({ select: "id,source,status,locale,page_path,page_title,message,author_name,created_at,feedback_categories(label_fr)", order: `${SORT[q.get("sort")] ?? SORT.recent},id` });
    for (const [k, values] of Object.entries(ONE)) if (values.includes(q.get(k))) f.set(k, `eq.${q.get(k)}`);
    if (/^\d+$/.test(q.get("category") ?? "")) f.set("category_id", `eq.${q.get("category")}`);
    for (const [k, op, time] of [["from", "gte", "T00:00:00Z"], ["to", "lte", "T23:59:59.999Z"]]) if (/^\d{4}-\d\d-\d\d$/.test(q.get(k) ?? "")) f.append("created_at", `${op}.${q.get(k)}${time}`);
    const term = (q.get("q") ?? "").replace(/[,()"\\*%:]/g, " ").trim().slice(0, 80);
    if (term) f.set("or", `(${["message", "page_title", "page_path", "author_name", "author_email"].map((c) => `${c}.ilike."*${term}*"`).join(",")})`);
    const page = Math.min(Math.max(parseInt(q.get("page")) || 1, 1), 10000);
    f.set("limit", SIZE); f.set("offset", (page - 1) * SIZE);
    const r = await db(`feedback?${f}`, { prefer: "count=exact" });
    return json(200, { rows: r.rows, total: r.total, page, size: SIZE });
  }
  if (!UUID.test(id)) return fail(404, "missing", "Retour introuvable");
  const find = async () => (await db(`feedback?select=*,feedback_categories(label_fr)&id=eq.${id}`)).rows[0];
  if (sub === "notes" && m === "POST") {
    const body = String((await request.json().catch(() => null))?.body ?? "").trim();
    if (!body || body.length > 4000) return fail(400, "note", "Note : 1 à 4000 caractères");
    if (!(await find())) return fail(404, "missing", "Retour introuvable");
    await db("feedback_notes", { method: "POST", body: { feedback_id: id, body }, prefer: "return=minimal" });
    return json(201, { ok: true });
  }
  if (sub) return fail(404, "route", "Introuvable");
  if (m === "PATCH") {
    const b = (await request.json().catch(() => null)) ?? {}, patch = {};
    if (ONE.status.includes(b.status)) patch.status = b.status;
    if (typeof b.reply_draft === "string" && b.reply_draft.length <= 4000) patch.reply_draft = b.reply_draft || null;
    if (!Object.keys(patch).length) return fail(400, "invalid", "Rien de valide à modifier");
    const r = await db(`feedback?id=eq.${id}`, { method: "PATCH", body: patch, prefer: "return=representation" });
    return r.rows.length ? json(200, { ok: true }) : fail(404, "missing", "Retour introuvable");
  }
  if (m !== "GET") return fail(405, "method", "Méthode refusée");
  const item = await find();
  if (!item) return fail(404, "missing", "Retour introuvable");
  const notes = (await db(`feedback_notes?feedback_id=eq.${id}&order=created_at`)).rows;
  const history = (await db(`audit_log?entity=eq.feedback&entity_id=eq.${id}&order=created_at`)).rows;
  const who = (actor) => (actor === user.id ? "Vous" : actor ? "Autre administrateur" : "Système");
  return json(200, { item, canEdit: atLeast(user.role, "editor"), notes: notes.map((n) => ({ at: n.created_at, by: who(n.author_id), body: n.body })), history: history.map((h) => ({ at: h.created_at, by: who(h.actor_id), changes: h.changes })) });
}
