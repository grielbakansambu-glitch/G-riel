import { configured, session, withCookies, harden, atLeast } from "../_lib/auth.js";
export async function onRequest({ request, env, next }) {
  if (/^\/admin\/connexion\/?$/.test(new URL(request.url).pathname)) return harden(await next());
  const to = (q) => harden(new Response(null, { status: 302, headers: { Location: "/admin/connexion/" + q } }));
  if (!configured(env)) return to("?etat=non-configure");
  try {
    const { user, cookies } = await session(request, env);
    if (user?.aal !== "aal2" || !atLeast(user.role, "viewer")) return withCookies(to(""), cookies);
    return withCookies(harden(await next()), cookies);
  } catch { return to("?etat=indisponible"); }
}
