import { configured, session, sameOrigin, withCookies, harden, atLeast, fail } from "../../_lib/auth.js";
const OWNER = /^\/api\/admin\/(users|settings|audit|ai\/test)(\/|$)/;
export async function onRequest({ request, env, next, data }) {
  const write = !["GET", "HEAD"].includes(request.method);
  if (write && !sameOrigin(request)) return harden(fail(403, "origin", "Origine refusée"));
  if (!configured(env)) return harden(fail(503, "unconfigured", "Service non configuré"));
  try {
    const { user, cookies } = await session(request, env);
    const min = OWNER.test(new URL(request.url).pathname) ? "owner" : write ? "editor" : "viewer";
    let res;
    if (user?.aal !== "aal2") res = fail(401, "auth", "Connexion requise");
    else if (!atLeast(user.role, min)) res = fail(403, "role", "Droits insuffisants");
    else { data.user = user; res = await next(); }
    return withCookies(harden(res), cookies);
  } catch { return harden(fail(502, "upstream", "Service indisponible")); }
}
