import test from "node:test"; import assert from "node:assert/strict";
import { onRequest } from "../functions/api/assistant.js";
const env = { SUPABASE_URL: "https://db.test", SUPABASE_SECRET_KEY: "s", IP_HASH_SALT: "h", GEMINI_API_KEY: "g", GROQ_API_KEY: "q" };
const cfg = () => ({ primary: { provider: "gemini", model: "m1" }, secondary: { provider: "groq", model: "m2", enabled: true }, timeout_ms: 30, daily_limit: 5 });
const res = (b, status = 200) => () => Response.json(b, { status });
const G = res({ steps: [{ type: "model_output", content: [{ type: "text", text: "G" }] }] }), Q = res({ choices: [{ message: { content: "Q" } }] });
let conf, gem, groq, logs, used, models;
globalThis.fetch = async (url, init = {}) => {
  if (url.includes("hit_limit")) return Response.json(true);
  if (url.includes("app_settings")) return Response.json([{ value: conf }]);
  if (url.includes("ai_requests")) { if (init.method === "HEAD") return new Response(null, { headers: { "Content-Range": `*/${used}` } }); logs.push(JSON.parse(init.body)); return Response.json({}); }
  models.push(JSON.parse(init.body).model);
  return (url.includes("googleapis") ? gem : groq)(init);
};
const hang = ({ signal }) => new Promise((_, no) => { const t = setTimeout(() => {}, 1000); signal.addEventListener("abort", () => { clearTimeout(t); no(signal.reason); }); });
async function run({ g = G, q = Q, e = env, c = cfg(), n = 0 } = {}) {
  [conf, gem, groq, used, logs, models] = [c, g, q, n, [], []];
  const r = await onRequest({ env: e, request: new Request("https://s.test/api/assistant", { method: "POST", headers: { Origin: "https://s.test" }, body: '{"message":"secret-question"}' }) });
  return { status: r.status, body: await r.json(), codes: logs.map((l) => l.error_code) };
}
test("Gemini disponible, sans contenu journalisé", async () => {
  const r = await run(); assert.equal(r.body.provider, "gemini"); assert.equal(logs.length, 1); assert.ok(!JSON.stringify(logs).includes("secret-question"));
});
for (const [name, g, code] of [["panne", res({}, 503), "server"], ["quota", res({}, 429), "quota"], ["vide", res({ steps: [] }), "empty"], ["illisible", () => new Response("<html>"), "malformed"], ["délai", hang, "timeout"], ["réseau", () => { throw new TypeError(); }, "network"]])
  test(`bascule : ${name}`, async () => { const r = await run({ g }); assert.equal(r.body.provider, "groq"); assert.deepEqual(r.codes, [code, null]); assert.equal(logs[1].fallback, true); });
test("deux pannes, clé, secondaire coupé, limite, changement de modèle", async () => {
  let r = await run({ g: res({}, 503), q: res({}, 429) }); assert.equal(r.status, 502); assert.equal(typeof r.body.error, "string"); assert.deepEqual(r.codes, ["server", "quota"]);
  r = await run({ g: res({}, 401) }); assert.deepEqual(r.codes, ["auth"]);
  r = await run({ g: res({ error: { details: [{ reason: "API_KEY_INVALID" }] } }, 400) }); assert.deepEqual(r.codes, ["auth"]);
  r = await run({ e: { ...env, GEMINI_API_KEY: "" } }); assert.deepEqual(r.codes, ["missing_key"]);
  const off = cfg(); off.secondary.enabled = false; r = await run({ g: res({}, 503), c: off }); assert.equal(logs.length, 1);
  r = await run({ n: 5 }); assert.equal(r.status, 429); assert.equal(models.length, 0);
  const other = cfg(); other.primary.model = "nouveau"; await run({ c: other }); assert.equal(models[0], "nouveau");
});
