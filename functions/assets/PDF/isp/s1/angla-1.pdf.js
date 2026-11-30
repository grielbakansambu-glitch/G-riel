// Sert l'original conservé dans R2 à l'URL historique (même chemin que les 49 PDF statiques).
const KEY = "isp/s1/angla-1.pdf";

export async function onRequest({ request, env }) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const url = new URL(request.url);
  const meta = await env.PDF_BUCKET.head(KEY);
  if (!meta) return new Response("Not Found", { status: 404 });

  const base = new Headers();
  meta.writeHttpMetadata(base);
  base.set("Content-Type", "application/pdf");
  base.set("Content-Disposition", `${url.searchParams.has("download") ? "attachment" : "inline"}; filename="angla-1.pdf"`);
  base.set("Accept-Ranges", "bytes");
  base.set("ETag", meta.httpEtag);
  base.set("Cache-Control", "public, max-age=3600, must-revalidate");

  if (request.method === "HEAD") {
    base.set("Content-Length", String(meta.size));
    return new Response(null, { status: 200, headers: base });
  }

  // Range : une plage syntaxiquement valide mais hors du fichier => 416 ; une plage invalide est ignorée (200).
  const rangeHeader = request.headers.get("Range");
  let useRange = false;
  if (rangeHeader) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (m && (m[1] !== "" || m[2] !== "")) {
      if (m[1] !== "" && Number(m[1]) >= meta.size) {
        base.set("Content-Range", `bytes */${meta.size}`);
        return new Response("Range Not Satisfiable", { status: 416, headers: base });
      }
      useRange = true;
    }
  }

  const obj = await env.PDF_BUCKET.get(KEY, {
    onlyIf: request.headers,
    ...(useRange ? { range: request.headers } : {}),
  });
  if (!obj) return new Response("Not Found", { status: 404 });
  if (!obj.body) {
    return new Response(null, { status: request.headers.has("If-None-Match") ? 304 : 412, headers: base });
  }
  if (useRange && obj.range) {
    const r = obj.range;
    const start = r.suffix !== undefined ? Math.max(meta.size - r.suffix, 0) : (r.offset ?? 0);
    const len = r.suffix !== undefined ? Math.min(r.suffix, meta.size) : (r.length ?? meta.size - start);
    base.set("Content-Range", `bytes ${start}-${start + len - 1}/${meta.size}`);
    base.set("Content-Length", String(len));
    return new Response(obj.body, { status: 206, headers: base });
  }
  base.set("Content-Length", String(meta.size));
  return new Response(obj.body, { status: 200, headers: base });
}
