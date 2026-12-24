import cssUrl from "../styles/feedback.css?url";
document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: cssUrl }));
const en = document.documentElement.lang.startsWith("en"), t = (fr, english) => (en ? english : fr);
const KEY = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY;
// Libellés d’affichage seulement : les codes envoyés sont ceux de la base.
const CATS = [["error", t("Signaler une correction", "Report a correction"), "m14 6 4 4M4 20l1-5L15.5 4.5a2.8 2.8 0 0 1 4 4L9 19Z"],
  ["suggestion", t("Proposer une amélioration", "Suggest an improvement"), "M9 18h6m-5 3h4M12 3a6 6 0 0 0-3.5 11c.7.6.9 1.2.9 2h5.2c0-.8.2-1.4.9-2A6 6 0 0 0 12 3Z"],
  ["praise", t("Partager une appréciation", "Share appreciation"), "m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9Z"],
  ["question", t("Poser une question", "Ask a question"), "M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4m0 4v.1"],
  ["impression", t("Impression générale", "General impression"), "M20 4C9 4 4 9 4 20c11 0 16-5 16-16ZM4 20 14 10"],
  ["other", t("Autre message", "Other message"), "M5 12h.1M12 12h.1M19 12h.1"]];
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const BUBBLE = "M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2-5.4A8.5 8.5 0 1 1 21 11.5ZM8 11.5h.1m4 0h.1m4 0h.1";
const LEAF = "M2 22C3 10 10 3 22 2c-1 12-8 19-20 20Zm0 0L15 9";
const TITLES = { general: t("Votre avis sur le Garden", "Your feedback on the Garden"), page: t("Un retour sur cette page", "Feedback on this page"), lab: t("Un retour sur ce laboratoire", "Feedback on this lab") };
let count = 0;

export function renderForm(host, source) {
  const id = `fb${++count}`, form = document.createElement("form");
  const title = (document.querySelector("h1")?.textContent || document.title).trim().replace(/\s+/g, " ").slice(0, 200);
  form.className = "fb-form"; form.noValidate = true;
  const H = source === "general" ? "h1" : "h2";
  form.innerHTML = `<div class="fb-head"><span class="fb-badge">${icon(BUBBLE)}</span><div><${H} id="${id}-h">${TITLES[source]}</${H}><p>${t("Votre avis aide à faire grandir le Garden.", "Your feedback helps the Garden grow.")}</p></div><span class="fb-leaf">${icon(LEAF)}</span></div>
    <div class="fb-body"><p class="fb-context" ${source === "general" ? "hidden" : ""}></p>
    <fieldset><legend>${t("Quel message souhaitez-vous partager ?", "What would you like to share?")}</legend><div class="fb-chips">${CATS.map(([v, l, d]) => `<label><input type="radio" name="category" value="${v}" ${v === (source === "general" ? "impression" : "suggestion") ? "checked" : ""}><span>${icon(d)}${l}</span></label>`).join("")}</div></fieldset>
    <label class="fb-field" for="${id}-m">${t("Votre message", "Your message")} <span aria-hidden="true">*</span></label>
    <textarea id="${id}-m" name="message" rows="5" maxlength="4000" required aria-describedby="${id}-n ${id}-s" placeholder="${t("Partagez votre remarque, votre idée ou votre appréciation…", "Share your remark, idea or appreciation…")}"></textarea>
    <p class="fb-count" id="${id}-n">0 / 4000</p>
    <details><summary>${t("Me recontacter (facultatif)", "Contact me back (optional)")}</summary><div class="fb-contact">
      <label class="fb-field">${t("Nom", "Name")}<input name="name" maxlength="80" autocomplete="name"></label>
      <label class="fb-field">${t("E-mail", "Email")}<input name="email" type="email" maxlength="254" autocomplete="email"></label></div>
      <p class="fb-privacy">${t("Ces informations servent uniquement au suivi de ce retour.", "Only used to follow up on this feedback.")}</p></details>
    <div class="fb-trap" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div><div class="fb-challenge"></div>
    <p class="fb-status" id="${id}-s" role="status"></p>
    <div class="fb-actions"><button type="button" class="fb-cancel">${t("Annuler", "Cancel")}</button><button type="submit">${icon("M21 3 3 10.5l7 3 3 7ZM10 13.5 21 3")}<span>${t("Envoyer", "Send")}</span></button></div></div>
    <div class="fb-done" tabindex="-1" hidden><span class="fb-badge">${icon("m5 12 5 5L19 7")}</span><p>${t("Merci, votre retour a bien été envoyé.", "Thank you, your feedback has been sent.")}</p><button type="button" class="fb-cancel fb-again">${t("Envoyer un autre message", "Send another message")}</button></div>`;
    form.querySelector(".fb-context").textContent = `${title} · ${location.pathname}`;
  host.append(form);
  if (KEY) {
    const draw = () => window.turnstile.render(form.querySelector(".fb-challenge"), { sitekey: KEY });
    if (window.turnstile) draw();
    else document.head.append(Object.assign(document.createElement("script"), { src: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit", onload: draw }));
  }
  const status = form.querySelector(".fb-status"), button = form.querySelector("[type=submit]"), label = button.querySelector("span"), body = form.querySelector(".fb-body"), done = form.querySelector(".fb-done"), counter = form.querySelector(".fb-count");
  const view = (sent) => { body.hidden = sent; done.hidden = !sent; };
  const tally = () => { counter.textContent = `${form.message.value.length} / 4000`; };
  form.addEventListener("input", tally);
  form.querySelector(".fb-again").onclick = () => { view(false); say("", ""); form.message.focus(); };
  form.querySelector(".fb-cancel").onclick = () => {
    form.reset(); tally(); say("", "");
    const dialog = form.closest("dialog");
    if (dialog) dialog.close();
    else if (history.length > 1) history.back();
    else location.assign(en ? "/en/" : "/fr/");
  };
  form.reopen = () => view(false);
  const say = (text, state) => { status.textContent = text; status.dataset.state = state; };
  const invalid = (field, text) => { field.setAttribute("aria-invalid", "true"); field.focus(); say(text, "error"); };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    [...form.elements].forEach((f) => f.removeAttribute("aria-invalid"));
    const v = Object.fromEntries(new FormData(form));
    if (v.message.trim().length < 3) return invalid(form.message, t("Écrivez un message d’au moins 3 caractères.", "Write a message of at least 3 characters."));
    if (!form.email.validity.valid) return invalid(form.email, t("Cette adresse e-mail n’est pas valide.", "This email address is not valid."));
    button.disabled = true; label.textContent = t("Envoi…", "Sending…"); say(t("Envoi en cours…", "Sending…"), "busy");
    try {
      const context = source === "general" ? {} : { page_path: location.pathname, page_title: title, page_type: (({ dataset: d } = document.documentElement) => d.doc || d.page)(document.querySelector("[data-doc], [data-page]") ?? undefined) };
      const r = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...v, ...context, source, locale: en ? "en" : "fr", turnstile: v["cf-turnstile-response"] }) });
      if (r.ok) { form.reset(); tally(); view(true); say(t("Envoyé.", "Sent."), "ok"); done.focus(); }
      else say({ 429: t("Trop d’envois. Réessayez dans 10 minutes.", "Too many submissions. Try again in 10 minutes."), 503: t("L’envoi n’est pas encore disponible.", "Sending is not available yet."), 400: t("Envoi refusé : vérifiez les champs.", "Rejected: please check the fields.") }[r.status] ?? t("Envoi impossible pour le moment. Votre texte est conservé.", "Could not send right now. Your text is kept."), "error");
    } catch { say(t("Connexion impossible. Votre texte est conservé.", "Connection failed. Your text is kept."), "error"); }
    window.turnstile?.reset();
    button.disabled = false; label.textContent = t("Envoyer", "Send");
  });
  return id;
}

const dialogs = {};
export function openFeedback(source) {
  if (!dialogs[source]) {
    const d = (dialogs[source] = document.createElement("dialog"));
    d.className = "fb-dialog";
    const close = Object.assign(document.createElement("button"), { type: "button", className: "fb-close", innerHTML: icon("M6 6l12 12M18 6 6 18"), ariaLabel: t("Fermer", "Close"), onclick: () => d.close() });
    d.append(close); document.body.append(d);
    d.setAttribute("aria-labelledby", renderForm(d, source) + "-h");
  }
  dialogs[source].querySelector("form").reopen();
  dialogs[source].showModal();
}

const general = t("Avis général sur le Garden", "General feedback on the Garden");
const inline = document.querySelector("[data-feedback-form]");
if (inline) renderForm(inline, "general");
else {
  // Entrées discrètes ajoutées par script : ni accueil modifié, ni lien artificiel dans la carte.
  const entry = (text, run) => Object.assign(document.createElement("button"), { type: "button", className: "fb-link", innerHTML: icon(BUBBLE) + `<span>${text}</span>`, onclick: run });
  const host = document.querySelector(".doc-container") || document.querySelector(".gi-page"), kind = host?.closest("[data-doc]")?.dataset.doc;
  const menu = document.querySelector(".footer-nav ul");
  if (menu) {
    const generalItem = document.createElement("li");
    generalItem.append(entry(general, () => openFeedback("general")));
    menu.append(generalItem);

    if (host && kind !== "lab") {
      const pageItem = document.createElement("li");
      pageItem.append(entry(t("Donner un retour sur cette page", "Give feedback on this page"), () => openFeedback("page")));
      menu.append(pageItem);
    }
  } else if (host) host.append(entry(general, () => openFeedback("general")));
}
