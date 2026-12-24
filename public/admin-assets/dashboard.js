(async () => {
  const el = (tag, text, props) => Object.assign(document.createElement(tag), { textContent: text ?? "" }, props);
  const get = async (url) => {
    const r = await fetch(url);
    if (!r.ok || r.redirected) throw new Error("Données indisponibles.");
    return r.json();
  };
  const rows = (entries, max, href) => {
    const table = el("table");
    for (const [label, n, query] of entries) {
      const tr = table.insertRow(), name = tr.insertCell();
      name.append(query === undefined || !href ? label : el("a", label, { href: href + query }));
      tr.insertCell().textContent = n;
      if (max) tr.insertCell().append(el("meter", "", { max, value: n, ariaHidden: "true" }));
    }
    return table;
  };
  get("/admin/inventory.json").then(({ pages, documents, generatedAt, coherence }) => {
    $("k-pages").textContent = pages.length; $("k-docs").textContent = documents.length;
    $("k-labs").textContent = pages.filter((p) => /lab/i.test(p.category)).length;
    const has = (code) => pages.reduce((n, p) => n + p.issues.filter((i) => i.code === code).length, 0);
    const problems = pages.filter((p) => p.issues.some((i) => i.level === "problem")).length;
    const gap = coherence.mapWithoutPage.length + coherence.sitemapWithoutPage.length;
    $("site").replaceChildren(
      rows([["Pages inventoriées", pages.length, ""], ["Documents PDF", documents.length]], 0, "/admin/inventaire/"),
      rows([["Français", pages.filter((p) => p.lang === "fr").length, "?lang=fr"], ["Anglais", pages.filter((p) => p.lang === "en").length, "?lang=en"]], pages.length, "/admin/inventaire/"),
      rows([["Pages avec problème", problems, "?state=problem"], ["Liens cassés", has("broken"), "?state=broken"], ["Pages orphelines", has("orphan"), "?state=orphan"], ["Écarts carte / sitemap", gap]], 0, "/admin/inventaire/"),
      el("p", "Inventaire du build du " + new Date(generatedAt).toLocaleString("fr-FR")));
  }).catch((e) => $("site").replaceChildren(e.message));
  get("/api/admin/overview").then(({ feedback: f, services }) => {
    $("services").replaceChildren(rows(services));
    if (f) $("k-fb").textContent = f.total;
    if (!f) return $("feedback").replaceChildren("Service indisponible.");
    if (!f.total) return $("feedback").replaceChildren("Aucun retour reçu pour le moment.");
    $("feedback").replaceChildren(el("p", `${f.total} retour(s) reçu(s)`),
      rows([["Nouveaux", f.status.new], ["En cours", f.status.in_progress], ["Traités", f.status.done], ["Archivés", f.status.archived]], f.total),
      rows([["Général", f.source.general], ["Page", f.source.page], ["LABS", f.source.lab]], f.total),
      el("a", "Ouvrir la boîte de réception", { href: "/admin/retours/" }));
  }).catch((e) => { $("services").replaceChildren(e.message); $("feedback").replaceChildren(e.message); });
  get("/api/admin/feedback?page=1").then(({ rows: list }) => {
    if (!list.length) return $("recent").replaceChildren("Aucun retour récent.");
    const ul = el("ul");
    for (const f of list.slice(0, 4)) {
      const li = el("li");
      li.append(el("a", f.message.slice(0, 60), { href: "/admin/retours/?id=" + encodeURIComponent(f.id) }), el("small", new Date(f.created_at).toLocaleString("fr-FR")));
      ul.append(li);
    }
    $("recent").replaceChildren(ul);
  }).catch((e) => $("recent").replaceChildren(e.message));
})();
