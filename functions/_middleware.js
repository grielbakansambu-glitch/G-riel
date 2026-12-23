// Refuse les écritures détournées de /admin (ex. /%61dmin/, //admin/) qui éviteraient sa protection.
export async function onRequest({ request, next }) {
  const path = new URL(request.url).pathname;
  let p = path;
  try { for (let i = 0; i < 3; i++) p = decodeURIComponent(p); } catch { return new Response("Not Found", { status: 404 }); }
  p = new URL(p.replace(/\\/g, "/").replace(/\/{2,}/g, "/"), "https://x").pathname.toLowerCase();
  if (/^\/admin(\/|$)/.test(p) && !/^\/admin(\/|$)/.test(path)) return new Response("Not Found", { status: 404 });
  return next();
}
