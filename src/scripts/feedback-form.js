import cssUrl from "../styles/feedback.css?url";
document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: cssUrl }));
const en = document.documentElement.lang.startsWith("en"), t = (fr, english) => (en ? english : fr);
const KEY = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY;
const CATS = { suggestion: t("Suggestion d’amélioration", "Improvement suggestion"), error: t("Signalement d’erreur", "Error report"), question: t("Question", "Question"), impression: t("Impression générale", "General impression"), praise: t("Compliment ou appréciation", "Praise"), other: t("Autre", "Other") };
const TITLES = { general: t("Votre avis sur le Garden", "Your feedback on the Garden"), page: t("Un retour sur cette page", "Feedback on this page"), lab: t("Un retour sur ce laboratoire", "Feedback on this lab") };
let count = 0;

export function renderForm(host, source) {
  const id = `fb${++count}`, form = document.createElement("form");
  const title = (document.querySelector("h1")?.textContent || document.title).trim().replace(/\s+/g, " ").slice(0, 200);
  form.className = "fb-form"; form.noValidate = true;
  form.innerHTML = `<h${source === "general" ? 1 : 2} id="${id}-h">${TITLES[source]}</h${source === "general" ? 1 : 2}><p class="fb-context" ${source === "general" ? "hidden" : ""}></p>
    <label>${t("Catégorie", "Category")}<select name="category">${Object.entries(CATS).map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></label>
    <label>Message (${t("obligatoire", "required")})<textarea name="message" rows="5" maxlength="4000" required></textarea></label>
    <label>${t("Nom (facultatif)", "Name (optional)")}<input name="name" maxlength="80" autocomplete="name"></label>
    <label>${t("E-mail (facultatif)", "Email (optional)")}<input name="email" type="email" maxlength="254" autocomplete="email"></label>
    <div class="fb-trap" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div><div class="fb-challenge"></div>
    <p class="fb-privacy">${t("Aucun compte requis. Nom et e-mail servent uniquement au suivi de ce retour.", "No account needed. Name and email are only used to follow up on this feedback.")}</p>
    <p class="fb-status" role="status"></p><button>${t("Envoyer", "Send")}</button>`;
  if (source === "general") form.category.options[3].defaultSelected = true;
  form.querySelector(".fb-context").textContent = `${title} · ${location.pathname}`;
  host.append(form);
  if (KEY) {
    const draw = () => window.turnstile.render(form.querySelector(".fb-challenge"), { sitekey: KEY });
    if (window.turnstile) draw();
    else document.head.append(Object.assign(document.createElement("script"), { src: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit", onload: draw }));
  }
  const status = form.querySelector(".fb-status"), button = form.querySelector("button");
  const say = (text, state) => { status.textContent = text; status.dataset.state = state; };
  const invalid = (field, text) => { field.setAttribute("aria-invalid", "true"); field.focus(); say(text, "error"); };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    [...form.elements].forEach((f) => f.removeAttribute("aria-invalid"));
    const v = Object.fromEntries(new FormData(form));
    if (v.message.trim().length < 3) return invalid(form.message, t("Écrivez un message d’au moins 3 caractères.", "Write a message of at least 3 characters."));
    if (!form.email.validity.valid) return invalid(form.email, t("Cette adresse e-mail n’est pas valide.", "This email address is not valid."));
    button.disabled = true; say(t("Envoi en cours…", "Sending…"), "busy");
    try {
      const context = source === "general" ? {} : { page_path: location.pathname, page_title: title, page_type: (({ dataset: d } = document.documentElement) => d.doc || d.page)(document.querySelector("[data-doc], [data-page]") ?? undefined) };
      const r = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...v, ...context, source, locale: en ? "en" : "fr", turnstile: v["cf-turnstile-response"] }) });
      if (r.ok) { form.reset(); say(t("Merci, votre retour a bien été envoyé.", "Thank you, your feedback has been sent."), "ok"); }
      else say({ 429: t("Trop d’envois. Réessayez dans 10 minutes.", "Too many submissions. Try again in 10 minutes."), 503: t("L’envoi n’est pas encore disponible.", "Sending is not available yet."), 400: t("Envoi refusé : vérifiez les champs.", "Rejected: please check the fields.") }[r.status] ?? t("Envoi impossible pour le moment. Votre texte est conservé.", "Could not send right now. Your text is kept."), "error");
    } catch { say(t("Connexion impossible. Votre texte est conservé.", "Connection failed. Your text is kept."), "error"); }
    window.turnstile?.reset();
    button.disabled = false;
  });
  return id;
}

const dialogs = {};
export function openFeedback(source) {
  if (!dialogs[source]) {
    const d = (dialogs[source] = document.createElement("dialog"));
    d.className = "fb-dialog";
    const close = Object.assign(document.createElement("button"), { type: "button", className: "fb-close", textContent: t("Fermer", "Close"), onclick: () => d.close() });
    d.append(close); document.body.append(d);
    d.setAttribute("aria-labelledby", renderForm(d, source) + "-h");
  }
  dialogs[source].showModal();
}

const inline = document.querySelector("[data-feedback-form]");
if (inline) renderForm(inline, "general");
else {
  // Entrées ajoutées par script : aucun lien artificiel dans la carte du Garden.
  const host = document.querySelector(".doc-container, .gi-page"), kind = host?.closest("[data-doc]")?.dataset.doc;
  if (host && kind !== "lab") {
    const bar = Object.assign(document.createElement("aside"), { className: "fb-entry" });
    const button = Object.assign(document.createElement("button"), { type: "button", textContent: t("Donner un retour sur cette page", "Give feedback on this page"), onclick: () => openFeedback("page") });
    const link = Object.assign(document.createElement("a"), { href: `/${en ? "en" : "fr"}/feedback/`, textContent: t("Avis général sur le Garden", "General feedback on the Garden") });
    bar.append(button, link); host.append(bar);
  }
}
