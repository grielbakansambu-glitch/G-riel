(async () => {
  const el = (tag, text, props) => Object.assign(document.createElement(tag), { textContent: text ?? "" }, props);
  const form = $("filters"), list = $("list"), detail = $("detail"), query = new URLSearchParams(location.search);
  let data;
  try {
    const r = await fetch("/admin/inventory.json");
    if (!r.ok || r.redirected) throw 0;
    data = await r.json();
  } catch { return say("Inventaire indisponible : reconnectez-vous ou relancez le build."); }
  const problems = (p) => p.issues.filter((i) => i.level === "problem").length;
  for (const k of ["category", "type"]) for (const v of [...new Set(data.pages.map((p) => p[k]))].sort()) form[k].add(new Option(v, v));
  for (const [k, v] of query) if (form.elements[k]) form.elements[k].value = v;
  function show(p) {
    history.replaceState(null, "", "?url=" + encodeURIComponent(p.url));
    const dl = el("dl");
    for (const [k, v] of [["Adresse", p.url], ["Langue", p.lang], ["Espace", p.category], ["Type", p.type], ["Titre", p.title], ["Description", p.description], ["Canonical", p.canonical], ["Versions", p.alternates.join(", ")], ["Publication", p.noindex ? "Publiée, non indexable" : "Publiée et indexable"], ["Sitemap", p.inSitemap ? "Oui" : "Non"], ["Carte", p.inMap ? "Oui" : "Non"], ["Modification", p.modified ? new Date(p.modified).toLocaleDateString("fr-FR") : "Non disponible"], ["Fichier Astro", p.source], ["Contenu", p.content]])
      dl.append(el("dt", k), el("dd", v || "—"));
    const issues = (level, title) => {
      const found = p.issues.filter((i) => i.level === level), ul = el("ul");
      ul.append(...(found.length ? found : [{ text: "Aucun" }]).map((i) => el("li", i.text)));
      return [el("h3", title), ul];
    };
    const refs = (title, urls) => {
      const ul = el("ul");
      ul.append(...urls.map((u) => { const li = el("li"); li.append(el("a", u, { href: u })); return li; }));
      return [el("h3", `${title} (${urls.length})`), ul];
    };
    detail.replaceChildren(el("h2", p.title || p.url), el("a", "Voir la page publique", { href: p.url }), ...issues("problem", "Problèmes"), ...issues("info", "Informations"), dl, ...refs("Liens sortants", p.out), ...refs("Liens entrants", p.inbound));
    detail.focus();
  }
  function render() {
    const f = Object.fromEntries(new FormData(form)), q = f.q.trim().toLowerCase();
    const found = data.pages.filter((p) => (!q || `${p.title} ${p.url} ${p.description}`.toLowerCase().includes(q))
      && ["lang", "category", "type"].every((k) => !f[k] || p[k] === f[k])
      && (!f.state || (f.state === "problem" ? problems(p) : p.issues.some((i) => i.code === f.state))));
    found.sort((a, b) => (f.sort === "problems" ? problems(b) - problems(a) : 0) || (f.sort === "title" ? a.title.localeCompare(b.title, "fr") : 0) || a.url.localeCompare(b.url));
    say(found.length ? `${found.length} page(s) sur ${data.pages.length}` : "Aucune page ne correspond.");
    list.replaceChildren(...found.map((p) => {
      const li = el("li"), b = el("button", "", { type: "button", onclick: () => show(p) });
      b.append(el("strong", p.title || p.url), el("small", `${p.url} · ${p.type}` + (problems(p) ? ` · ${problems(p)} problème(s)` : "")));
      li.append(b); return li;
    }));
  }
  form.oninput = render; form.onsubmit = (e) => e.preventDefault();
  render();
  const open = data.pages.find((p) => p.url === query.get("url"));
  if (open) show(open);
})();
