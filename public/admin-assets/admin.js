const $ = (id) => document.getElementById(id);
const say = (text) => { $("status").textContent = text; };
async function api(path, body) {
  let r;
  try { r = await fetch(path, body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); }
  catch { throw new Error("Réseau indisponible"); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error?.message ?? "Erreur"), { status: r.status });
  return data;
}
function onSubmit(form, run) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const button = form.querySelector("button");
    button.disabled = true; say("Vérification…");
    try { await run(Object.fromEntries(new FormData(form))); }
    catch (err) { say(err.message); }
    button.disabled = false;
  });
}
if ($("login")) {
  const state = new URLSearchParams(location.search).get("etat");
  if (state) say(state === "non-configure" ? "Le service n’est pas encore configuré." : "Service indisponible, réessayez plus tard.");
  let factor;
  onSubmit($("login"), async (values) => {
    const r = await api("/api/auth/login", values);
    factor = r.factor;
    if (r.enroll) {
      $("enroll").hidden = false;
      $("qr").src = r.enroll.qr.startsWith("data:") ? r.enroll.qr : "data:image/svg+xml;charset=utf-8," + encodeURIComponent(r.enroll.qr);
      $("secret").textContent = r.enroll.secret;
    }
    $("login").reset(); $("login").hidden = true; $("mfa").hidden = false; say("");
  });
  onSubmit($("mfa"), async ({ code }) => { await api("/api/auth/mfa", { factor, code }); location.replace("/admin/"); });
}
if ($("logout")) {
  const leave = () => location.replace("/admin/connexion/");
  api("/api/admin/me").then((me) => {
    if (!$("me")) return;
    $("email").textContent = me.email;
    $("role").textContent = { owner: "Propriétaire", editor: "Éditeur", viewer: "Lecteur" }[me.role];
    $("expires").textContent = new Date(me.expires * 1000).toLocaleString("fr-FR");
    $("me").hidden = false; say("");
  }).catch((e) => (e.status === 401 ? leave() : say(e.message)));
  $("logout").addEventListener("click", () => api("/api/auth/logout", {}).then(leave).catch((e) => say("Déconnexion impossible : " + e.message)));
}
