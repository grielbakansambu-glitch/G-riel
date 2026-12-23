(() => {
  const STATUS = { new: "Nouveau", in_progress: "En cours", done: "Traité", archived: "Archivé" };
  const SOURCE = { general: "Général", page: "Page", lab: "LABS" };
  const el = (tag, text, props) => Object.assign(document.createElement(tag), { textContent: text ?? "" }, props);
  const date = (v) => new Date(v).toLocaleString("fr-FR");
  const filters = $("filters"), list = $("list"), detail = $("detail");
  let page = 1, current = new URLSearchParams(location.search).get("id");
  async function call(path, method = "GET", body) {
    let r;
    try { r = await fetch("/api/admin/feedback" + path, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) }); }
    catch { throw new Error("Réseau indisponible"); }
    if (r.status === 401) location.replace("/admin/connexion/");
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error?.message ?? "Erreur du service");
    return data;
  }
  async function load() {
    say("Chargement…"); list.replaceChildren();
    const q = new URLSearchParams([...new FormData(filters)].filter(([, v]) => v));
    q.set("page", page);
    try {
      const r = await call("?" + q);
      const pages = Math.max(Math.ceil(r.total / r.size), 1);
      say(r.total ? `${r.total} retour(s)` : "Aucun retour ne correspond.");
      $("pageinfo").textContent = `Page ${page} sur ${pages}`;
      $("prev").disabled = page <= 1; $("next").disabled = page >= pages;
      for (const f of r.rows) {
        const b = el("button", "", { type: "button", onclick: () => open(f.id) });
        b.dataset.id = f.id; b.setAttribute("aria-current", f.id === current);
        b.append(el("small", `${SOURCE[f.source]} · ${STATUS[f.status]} · ${f.feedback_categories.label_fr} · ${f.locale.toUpperCase()}`), el("strong", f.message.slice(0, 110)), el("small", `${f.author_name ?? "Anonyme"} · ${date(f.created_at)}`));
        const li = el("li"); li.append(b); list.append(li);
      }
    } catch (e) { say(e.message); $("pageinfo").textContent = ""; $("prev").disabled = $("next").disabled = true; }
  }
  async function open(id, notice) {
    current = id; history.replaceState(null, "", "?id=" + encodeURIComponent(id));
    list.querySelectorAll("button").forEach((b) => b.setAttribute("aria-current", b.dataset.id === id));
    detail.replaceChildren(el("p", "Chargement…"));
    try {
      const { item: f, notes, history: log, canEdit } = await call("/" + encodeURIComponent(id));
      const message = el("p", f.message, { className: "message" }), info = el("dl"), out = el("p", notice, { role: "status" });
      for (const [k, v] of [["Origine", SOURCE[f.source]], ["Catégorie", f.feedback_categories.label_fr], ["Langue", f.locale], ["Reçu le", date(f.created_at)], ["Page", f.page_title], ["Adresse", f.page_path], ["Type de page", f.page_type], ["Nom", f.author_name], ["E-mail", f.author_email]])
        if (v) info.append(el("dt", k), el("dd", v));
      const run = async (button, path, method, body, done) => {
        button.disabled = true; out.textContent = "Enregistrement…";
        try { await call(path, method, body); await open(id, done); load(); }
        catch (e) { out.textContent = e.message; button.disabled = false; }
      };
      const select = el("select", "", { disabled: !canEdit });
      for (const [v, l] of Object.entries(STATUS)) select.add(new Option(l, v, false, v === f.status));
      select.onchange = () => run(select, "/" + id, "PATCH", { status: select.value }, "Statut enregistré.");
      const labelled = (text, field) => { const l = el("label", text); l.append(field); return l; };
      const draft = el("textarea", f.reply_draft, { rows: 5, maxLength: 4000, readOnly: !canEdit });
      const note = el("textarea", "", { rows: 3, maxLength: 4000 });
      const save = el("button", "Enregistrer le brouillon", { type: "button", onclick: () => run(save, "/" + id, "PATCH", { reply_draft: draft.value }, "Brouillon enregistré.") });
      const copy = el("button", "Copier", { type: "button", onclick: () => navigator.clipboard.writeText(draft.value).then(() => (out.textContent = "Copié."), () => (out.textContent = "Copie impossible.")) });
      const add = el("button", "Ajouter la note", { type: "button", onclick: () => run(add, `/${id}/notes`, "POST", { body: note.value }, "Note ajoutée.") });
      detail.replaceChildren(el("h2", "Détail du retour"), message, info, labelled("Statut", select), out,
        el("h3", "Brouillon de réponse"), el("p", "Aucun envoi d’e-mail n’est configuré : copiez le texte dans votre messagerie."), labelled("Texte", draft), ...(canEdit ? [save] : []), copy);
      if (f.author_email) detail.append(el("a", "Ouvrir ma messagerie", { href: `mailto:${encodeURIComponent(f.author_email).replace("%40", "@")}`, className: "mail" }));
      detail.append(el("h3", "Notes internes"), ...(notes.length ? notes.map((n) => el("p", `${date(n.at)} · ${n.by} : ${n.body}`, { className: "message" })) : [el("p", "Aucune note.")]));
      if (canEdit) detail.append(labelled("Nouvelle note", note), add);
      detail.append(el("h3", "Historique"), el("p", `${date(f.created_at)} · Retour reçu`), ...log.map((h) => el("p", `${date(h.at)} · ${h.by} : ` + ([h.changes?.status && `statut ${STATUS[h.changes.from]} → ${STATUS[h.changes.status]}`, h.changes?.draft && "brouillon modifié"].filter(Boolean).join(", ") || "mise à jour"))));
      detail.focus();
    } catch (e) { detail.replaceChildren(el("p", e.message)); }
  }
  for (const [v, l] of Object.entries(STATUS)) filters.status.add(new Option(l, v));
  call("/categories").then((c) => c.forEach((x) => filters.category.add(new Option(x.label_fr, x.id)))).catch(() => {});
  filters.onsubmit = (e) => { e.preventDefault(); page = 1; load(); };
  $("prev").onclick = () => { page--; load(); };
  $("next").onclick = () => { page++; load(); };
  load(); if (current) open(current);
})();
