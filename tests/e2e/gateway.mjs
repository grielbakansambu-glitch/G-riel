// Passerelle locale : joue le rôle de la passerelle Supabase (apikey -> rôle service_role).
import http from "node:http"; import crypto from "node:crypto";
const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"), h = b({ alg: "HS256" }) + "." + b({ role: "service_role" });
const jwt = h + "." + crypto.createHmac("sha256", "local-test-secret-local-test-secret-123").update(h).digest("base64url");
const sign = (c) => { const x = b({ alg: "HS256" }) + "." + b(c); return x + "." + crypto.createHmac("sha256", "local-test-secret-local-test-secret-123").update(x).digest("base64url"); };
const token = (sub, aal) => sign({ sub, aal, role: "authenticated", amr: [{ timestamp: Math.floor(Date.now() / 1000) }] });
const USERS = { "o@x.test": "00000000-0000-0000-0000-000000000001", "v@x.test": "00000000-0000-0000-0000-000000000002" };
http.createServer(async (q, s) => {
  const chunks = []; for await (const c of q) chunks.push(c);
  const send = (code, body) => s.writeHead(code, { "Content-Type": "application/json" }).end(JSON.stringify(body));
  const bearer = q.headers.authorization?.slice(7), who = bearer && JSON.parse(Buffer.from(bearer.split(".")[1], "base64url"));
  const input = () => JSON.parse(Buffer.concat(chunks));
  if (q.url.startsWith("/auth/v1/token")) { const id = USERS[input().email]; return id ? send(200, { access_token: token(id, "aal1"), refresh_token: "r" }) : send(400, {}); }
  if (q.url === "/auth/v1/user") return send(200, { id: who.sub, email: "admin@x.test", factors: [{ id: "00000000-0000-0000-0000-0000000000ff", status: "verified" }] });
  if (q.url.endsWith("/challenge")) return send(200, { id: "c" });
  if (q.url.endsWith("/verify")) return send(200, { access_token: token(who.sub, "aal2"), refresh_token: "r" });
  if (q.url.startsWith("/auth/")) return send(200, {});
  const secret = q.headers.apikey === "sb_secret_local";
  if (!secret && !bearer) return send(401, {});
  const r = await fetch("http://127.0.0.1:3999" + q.url.replace("/rest/v1", ""), { method: q.method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + (secret ? jwt : bearer), ...(q.headers.prefer && { Prefer: q.headers.prefer }) }, body: chunks.length ? Buffer.concat(chunks) : undefined });
  s.writeHead(r.status, { "Content-Type": "application/json", ...(r.headers.get("content-range") && { "Content-Range": r.headers.get("content-range") }) }).end(await r.text());
}).listen(4999);
