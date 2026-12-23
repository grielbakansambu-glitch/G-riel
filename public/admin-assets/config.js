(() => {
  const el = (tag, text, props) => Object.assign(document.createElement(tag), { textContent: text ?? "" }, props);
  const view = $("view"), section = view.dataset.section;
  const api = { services: "services", parametres: "settings", acces: "users", journal: "audit" }[section];
  const field = (text, input) => { const l = el("label", text); l.append(input); return l; };
  const table = (rows) => { const t = el("table"); for (const r of rows) { const tr = t.insertRow(); r.forEach((c) => tr.insertCell().append(c ?? "")); } return t; };
  const roles = (value) => { const s = el("select", "", { ariaLabel: "Rôle" }); [["viewer", "Lecteur"], ["editor", "Éditeur"], ["owner", "Propriétaire"]].forEach(([v, l]) => s.add(new Option(l, v, false, v === value))); return s; };
  let page = 1;
  async function call(method = "GET", body) {
    const r = await fetch(`/api/admin/${api}?page=${page}`, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) }).catch(() => { throw new Error("Réseau indisponible"); });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error?.message ?? "Service indisponible");
    return d;
  }
  const save = async (method, body, question) => {
    if (question && !confirm(question)) return;
    try { await call(method, body); await load(); say("Enregistré."); } catch (e) { say(e.message); }
  };
  async function load() {
    try {
      const d = await call();
      say("");
      if (section === "services") view.replaceChildren(table([["Service", "Configuré", "Joignable", "Opérationnel (preuve)"], ...d.rows]));
      if (section === "journal") {
        const nav = (text, step, off) => el("button", text, { disabled: off, onclick: () => { page += step; load(); } });
        view.replaceChildren(d.rows.length ? table([["Date", "Auteur", "Action", "Objet", "Détail"], ...d.rows.map((r) => [new Date(r.created_at).toLocaleString("fr-FR"), r.who, r.action, r.entity, r.changes ? JSON.stringify(r.changes) : ""])]) : el("p", "Aucune entrée."), nav("Précédent", -1, page === 1), nav("Suivant", 1, d.rows.length < 50));
      }
      if (section === "parametres") {
        if (!d) return say("Paramètres absents : exécutez la migration 005.");
        const form = el("form"), open = el("input", "", { type: "checkbox", name: "feedback_enabled", checked: d.feedback_enabled });
        form.append(field("Accepter les nouveaux retours ", open), ...[["contact_months", "Nom et e-mail conservés (mois)"], ["feedback_months", "Retours conservés (mois)"], ["ai_days", "Métriques IA (jours)"], ["audit_months", "Journal (mois)"]].map(([name, text]) => field(text, el("input", "", { name, type: "number", min: 1, required: true, value: d[name] }))), el("button", "Enregistrer"));
        form.onsubmit = (e) => { e.preventDefault(); const v = Object.fromEntries([...new FormData(form)].map(([k, x]) => [k, Number(x)])); save("PUT", { ...v, feedback_enabled: open.checked }, "Les durées plus courtes suppriment définitivement des données à la prochaine purge. Continuer ?"); };
        view.replaceChildren(form);
      }
      if (section === "acces") {
        const list = table(d.rows.map((u) => {
          const self = u.user_id === d.me, role = roles(u.role);
          role.disabled = self;
          role.onchange = () => save("PATCH", { user_id: u.user_id, role: role.value }, "Changer ce rôle ?");
          const button = (text, body) => el("button", text, { disabled: self, onclick: () => save("PATCH", { user_id: u.user_id, ...body }, text + " : confirmer ?") });
          return [(u.label || u.user_id.slice(0, 8)) + (self ? " (vous)" : ""), role, u.active ? "Actif" : "Désactivé", button(u.active ? "Désactiver" : "Activer", { active: !u.active }), button("Révoquer les sessions", { revoke: true })];
        }));
        const form = el("form"), id = el("input", "", { required: true }), label = el("input", "", { maxLength: 80 }), role = roles("viewer");
        form.append(el("h2", "Autoriser un compte"), el("p", "Créez d’abord le compte dans Supabase (Authentication, Users), puis collez son identifiant."), field("Identifiant du compte", id), field("Nom affiché", label), field("Rôle", role), el("button", "Autoriser"));
        form.onsubmit = (e) => { e.preventDefault(); save("POST", { user_id: id.value.trim(), label: label.value, role: role.value }); };
        view.replaceChildren(list, form);
      }
    } catch (e) { say(e.message); }
  }
  load();
})();
