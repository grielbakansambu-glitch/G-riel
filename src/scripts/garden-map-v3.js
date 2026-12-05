/* G-RIEL IT Garden — Carte du jardin (V3).
   Carte radiale SVG sans dépendance : données = /site-map.json | /site-map.en.json (générées au build à partir des pages
   et des liens réellement présents). Deux notions distinctes, jamais confondues :
     • STRUCTURE (traits gris) : hiérarchie des URL + regroupement éditorial en 5 domaines (défini dans DOMAINS ci-dessous) ;
     • LIENS (traits colorés, visibles à la sélection) : liens <a> réellement présents dans le contenu des pages.
   Aucune relation n'est inventée. Vue « Liste » équivalente et accessible au clavier, utilisée par défaut sur mobile. */

const root = document.documentElement;
const EN = (root.lang || "fr").startsWith("en");
const L = EN
  ? {
      garden: "Garden", domains: { explore: "Explore", understand: "Understand", learn: "Learn", present: "About me", proof: "Evidence" },
      domainHint: { explore: "Practice: Home Lab, labs, projects", understand: "Documentation, philosophy, publications", learn: "Notes, roadmap, certifications, profile", present: "Who I am and how to reach me", proof: "PDF documents behind the notes and reports" },
      page: "Page", lab: "Lab", pdf: "Document", folder: "Folder", open: "Open", openDoc: "Open document", showOnMap: "Show on map", outgoing: "Links from this page", incoming: "Linked from",
      none: "None", expand: "Expand all", collapse: "Collapse all", fit: "Fit view", zoomIn: "Zoom in", zoomOut: "Zoom out", clear: "Clear selection",
      all: "All", pages: "Pages", labs: "Labs", docs: "Documents", search: "Search a page, a lab, a PDF…", noResult: "No result.", results: (n) => `${n} result${n > 1 ? "s" : ""}`,
      navOnly: "Reachable through the site navigation only", revealLinked: (n) => `Show ${n} linked item${n > 1 ? "s" : ""} on the map`, hiddenLinked: (n) => `${n} hidden in collapsed branches`,
      items: (n) => `${n} item${n > 1 ? "s" : ""}`, error: "The map data could not be loaded. Use the list view or the Documentation page.", listTitle: "Garden outline", mapView: "Map", listView: "List",
      stats: (p, d, l) => `${p} pages · ${d} documents · ${l} links`, tap: "Select a node to see its real links.", struct: "Structure", link: "Link in content", expandBranch: "Expand", collapseBranch: "Collapse",
      docFolders: { "": "Other documents" }, legendRoot: "Garden", legendDomain: "Domain", legendPage: "Page", legendLab: "Lab", legendDoc: "Document", legendOut: "Outgoing link", legendIn: "Incoming link", legendStruct: "Structure",
    }
  : {
      garden: "Garden", domains: { explore: "Explorer", understand: "Comprendre", learn: "Apprendre", present: "Me présenter", proof: "Preuves" },
      domainHint: { explore: "Pratique : Home Lab, labs, projets", understand: "Documentation, philosophie, publications", learn: "Notes, roadmap, certifications, profil", present: "Qui je suis et comment me joindre", proof: "Les documents PDF derrière les notes et rapports" },
      page: "Page", lab: "Lab", pdf: "Document", folder: "Dossier", open: "Ouvrir", openDoc: "Ouvrir le document", showOnMap: "Voir sur la carte", outgoing: "Liens depuis cette page", incoming: "Liée depuis",
      none: "Aucun", expand: "Tout déplier", collapse: "Tout replier", fit: "Recentrer", zoomIn: "Zoom avant", zoomOut: "Zoom arrière", clear: "Effacer la sélection",
      all: "Tout", pages: "Pages", labs: "Labs", docs: "Documents", search: "Rechercher une page, un lab, un PDF…", noResult: "Aucun résultat.", results: (n) => `${n} résultat${n > 1 ? "s" : ""}`,
      navOnly: "Accessible uniquement par la navigation du site", revealLinked: (n) => `Afficher les ${n} élément${n > 1 ? "s" : ""} lié${n > 1 ? "s" : ""} sur la carte`, hiddenLinked: (n) => `${n} masqué${n > 1 ? "s" : ""} dans des branches repliées`,
      items: (n) => `${n} élément${n > 1 ? "s" : ""}`, error: "Les données de la carte n'ont pas pu être chargées. Utilisez la vue liste ou la page Documentation.", listTitle: "Plan du Garden", mapView: "Carte", listView: "Liste",
      stats: (p, d, l) => `${p} pages · ${d} documents · ${l} liens`, tap: "Sélectionnez un nœud pour voir ses liens réels.", struct: "Structure", link: "Lien dans le contenu", expandBranch: "Déplier", collapseBranch: "Replier",
      docFolders: { "": "Autres documents" }, legendRoot: "Garden", legendDomain: "Domaine", legendPage: "Page", legendLab: "Lab", legendDoc: "Document", legendOut: "Lien sortant", legendIn: "Lien entrant", legendStruct: "Structure",
    };

/* Regroupement éditorial des pages en domaines (première partie de l'URL après la langue). Une page inconnue (future) → « Comprendre ». */
const DOMAINS = {
  explore: ["homelab", "labs", "projects"],
  understand: ["documentation", "genesis", "manifesto", "shadowops", "publications", "map"],
  learn: ["notes", "roadmap", "certifications", "profile"],
  present: ["about", "contact", "cv"],
};
const DOMAIN_ORDER = ["learn", "explore", "understand", "present", "proof"];
const DOMAIN_COLOR = { learn: "#0368cd", explore: "#1c8d06", understand: "#032a7b", present: "#64748b", proof: "#b07d00" };

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const motionOK = () => window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
const NS = "http://www.w3.org/2000/svg";
const el = (name, attrs = {}, parent) => {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent?.appendChild(n);
  return n;
};
const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const host = $("#gm");
if (host) start().catch((e) => { console.error(e); $("#gm-status").textContent = L.error; });

async function start() {
  const res = await fetch(EN ? "/site-map.en.json" : "/site-map.json");
  if (!res.ok) throw new Error("site-map " + res.status);
  const data = await res.json();

  /* ------------------------------------------------ 1. Construction de l'arbre */
  const lang = EN ? "en" : "fr";
  const nodes = new Map();
  const add = (n) => (nodes.set(n.id, n), n);
  add({ id: "root", kind: "root", title: L.garden, url: `/${lang}/`, children: [], depth: 0, domain: null });
  for (const d of DOMAIN_ORDER) add({ id: "d:" + d, kind: "domain", domain: d, title: L.domains[d], hint: L.domainHint[d], children: [], depth: 1, parent: "root" });
  nodes.get("root").children = DOMAIN_ORDER.map((d) => "d:" + d);

  const pageNodes = data.nodes.filter((n) => n.type === "html" && n.group !== "root");
  const domainOfPage = (id) => {
    const seg = id.split("/").filter(Boolean)[1];
    return Object.keys(DOMAINS).find((k) => DOMAINS[k].includes(seg)) || "understand";
  };
  for (const p of pageNodes) add({ id: p.id, kind: p.group === "lab" ? "lab" : "page", title: p.title, url: p.url, children: [], domain: domainOfPage(p.id), isOrphan: p.isOrphan, ref: p });
  // parent = plus long préfixe d'URL existant, sinon le domaine
  for (const p of pageNodes) {
    const n = nodes.get(p.id);
    let parent = null;
    const parts = p.id.split("/").filter(Boolean);
    for (let i = parts.length - 1; i >= 2; i--) {
      const cand = "/" + parts.slice(0, i).join("/") + "/";
      if (nodes.has(cand) && cand !== p.id) { parent = cand; break; }
    }
    n.parent = parent || "d:" + n.domain;
    nodes.get(n.parent).children.push(n.id);
  }
  // documents : dossiers réels sous /assets/PDF/
  const pdfs = data.nodes.filter((n) => n.type === "pdf");
  const folders = new Map();
  for (const f of pdfs) {
    const dir = f.id.replace("/assets/PDF/", "").split("/").slice(0, -1).join("/");
    if (!folders.has(dir)) {
      const label = dir ? dir.split("/").map((s) => s.toUpperCase()).join(" · ") : L.docFolders[""];
      folders.set(dir, add({ id: "f:" + dir, kind: "folder", title: label, children: [], domain: "proof", parent: "d:proof" }));
      nodes.get("d:proof").children.push("f:" + dir);
    }
    const n = add({ id: f.id, kind: "pdf", title: f.title, url: f.url, children: [], domain: "proof", parent: "f:" + dir, ref: f });
    folders.get(dir).children.push(n.id);
  }
  // tri stable : dossiers par nom (S1…S6), pages par URL
  for (const n of nodes.values()) if (n.kind !== "root" && n.children.length && n.kind !== "domain") n.children.sort();
  nodes.get("d:proof").children.sort((a, b) => (a === "f:" ? 1 : b === "f:" ? -1 : a.localeCompare(b)));
  for (const n of nodes.values()) if (n.kind === "domain" && n.domain !== "proof") n.children.sort();

  const depthOf = (id) => { const n = nodes.get(id); if (n.depth === undefined) n.depth = depthOf(n.parent) + 1; return n.depth; };
  nodes.forEach((n) => depthOf(n.id));
  const leaves = (id) => { const n = nodes.get(id); return n.leaves ?? (n.leaves = n.children.length ? n.children.reduce((s, c) => s + leaves(c), 0) : 1); };
  leaves("root");

  /* ------------------------------------------------ 2. Mise en page radiale (angle par domaine ∝ poids, rayon par profondeur) */
  const R = [0, 150, 285, 385, 450];
  const weight = (id) => 1.1 + 0.19 * leaves(id);
  const totalW = DOMAIN_ORDER.reduce((s, d) => s + weight("d:" + d), 0);
  let a0 = -Math.PI / 2;
  const place = (id, s0, s1, idx = 0) => {
    const n = nodes.get(id);
    n.angle = (s0 + s1) / 2;
    // les pages d'un même domaine sont décalées en alternance pour que leurs étiquettes ne se recouvrent pas
    n.r = R[Math.min(n.depth, R.length - 1)] + (n.depth === 2 && n.kind !== "folder" ? (idx % 2) * 38 : 0);
    n.x = 500 + n.r * Math.cos(n.angle);
    n.y = 500 + n.r * Math.sin(n.angle);
    const tot = n.children.reduce((s, c) => s + leaves(c), 0) || 1;
    let a = s0;
    n.children.forEach((c, i) => { const span = ((s1 - s0) * leaves(c)) / tot; place(c, a, a + span, i); a += span; });
  };
  const nodeR = { root: 34, domain: 25, page: 11.5, lab: 8.5, folder: 10, pdf: 6 };
  nodes.get("root").x = nodes.get("root").y = 500;
  nodes.get("root").r = 0;
  for (const d of DOMAIN_ORDER) {
    const span = (2 * Math.PI * weight("d:" + d)) / totalW;
    place("d:" + d, a0, a0 + span);
    a0 += span;
  }

  /* ------------------------------------------------ 3. Liens réels */
  const out = new Map(), inn = new Map();
  for (const l of data.links) {
    if (!nodes.has(l.source) || !nodes.has(l.target)) continue;
    (out.get(l.source) ?? out.set(l.source, []).get(l.source)).push(l.target);
    (inn.get(l.target) ?? inn.set(l.target, []).get(l.target)).push(l.source);
  }
  const ancestors = (id) => { const a = []; let n = nodes.get(id); while (n && n.parent) { a.push(n.parent); n = nodes.get(n.parent); } return a; };

  /* ------------------------------------------------ 4. Rendu SVG */
  const svg = $("#gm-svg");
  const gStruct = el("g", { class: "gm-struct" }, svg);
  const gLinks = el("g", { class: "gm-links" }, svg);
  const gNodes = el("g", { class: "gm-nodes" }, svg);
  const gLabels = el("g", { class: "gm-labels", "aria-hidden": "true" }, svg);
  const expanded = new Set();
  let selected = null, hover = null, filter = "all", query = "";
  const view = { x: 0, y: 0, w: 1000, h: 1000 };
  const applyView = () => svg.setAttribute("viewBox", `${view.x} ${view.y} ${view.w} ${view.h}`);

  const isVisible = (id) => ancestors(id).every((a) => a === "root" || expanded.has(a));
  const kindLabel = (n) => ({ root: L.garden, domain: L.legendDomain, page: L.page, lab: L.lab, folder: L.folder, pdf: L.pdf }[n.kind]);
  const nodeColor = (n) => (n.kind === "root" ? "#012448" : n.kind === "domain" ? DOMAIN_COLOR[n.domain] : n.kind === "pdf" ? "#dba10f" : n.kind === "folder" ? "#b07d00" : n.kind === "lab" ? "#1c8d06" : DOMAIN_COLOR[n.domain] || "#012448");
  const matches = (n) => {
    if (filter === "pages" && !(n.kind === "page" || n.kind === "domain")) return false;
    if (filter === "labs" && n.kind !== "lab" && n.id !== `/${lang}/labs/`) return false;
    if (filter === "docs" && !(n.kind === "pdf" || n.kind === "folder")) return false;
    if (query && !norm(n.title + " " + (n.url || "")).includes(norm(query))) return false;
    return true;
  };

  const els = new Map();
  for (const n of nodes.values()) {
    const g = el("g", { transform: `translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})`, class: `gm-node gm-${n.kind}`, "data-id": n.id, tabindex: "0", role: "button", "aria-label": `${n.title} — ${kindLabel(n)}${n.children.length ? ", " + L.items(n.leaves) : ""}` });
    el("circle", { class: "gm-hit", r: Math.max(nodeR[n.kind] + 7, 14) }, g);
    const c = el("circle", { class: "gm-dot", r: nodeR[n.kind], fill: nodeColor(n) }, g);
    if (n.isOrphan) c.setAttribute("stroke-dasharray", "3 2");
    if (n.kind === "root" || n.kind === "domain") {
      const t = el("text", { class: "gm-core", "text-anchor": "middle", dy: "0.35em" }, g);
      t.textContent = n.kind === "root" ? "G" : n.leaves > 99 ? "99+" : n.leaves;
      if (n.kind === "domain") { t.textContent = n.leaves; }
    } else if (n.children.length) {
      const b = el("text", { class: "gm-badge", "text-anchor": "middle", dy: "0.35em" }, g);
      b.textContent = "+";
    }
    gNodes.appendChild(g);
    els.set(n.id, { g, dot: c, label: null });
    g.addEventListener("click", (e) => { if (!dragMoved) onNode(n.id, e); });
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onNode(n.id, e); } });
    g.addEventListener("pointerenter", () => { hover = n.id; renderLabels(); });
    g.addEventListener("pointerleave", () => { hover = null; renderLabels(); });
    g.addEventListener("focus", () => { hover = n.id; renderLabels(); });
    g.addEventListener("blur", () => { hover = null; renderLabels(); });
  }
  // traits de structure
  const structEls = new Map();
  for (const n of nodes.values()) if (n.parent) {
    const p = nodes.get(n.parent);
    structEls.set(n.id, el("line", { class: "gm-edge", x1: p.x, y1: p.y, x2: n.x, y2: n.y }, gStruct));
  }

  function renderLabels() {
    gLabels.textContent = "";
    const zoomed = view.w < 620;
    // taille d'écran constante : k = unités de carte par pixel ; zones tactiles ≥ 44 px (≥ 24 px à la souris)
    const bw = svg.getBoundingClientRect().width || 1000;
    const k = view.w / bw;
    const coarse = matchMedia("(pointer: coarse)").matches;
    const hitPx = coarse ? 22 : 13;
    for (const n of nodes.values()) els.get(n.id).g.firstChild.setAttribute("r", Math.max(nodeR[n.kind] + 7, hitPx * k).toFixed(1));
    for (const n of nodes.values()) {
      const vis = isVisible(n.id);
      const showAlways = n.kind === "domain" || n.kind === "root" || n.kind === "page" || (n.kind === "folder" && vis);
      const show = vis && (showAlways || n.id === hover || n.id === selected || (zoomed && n.kind !== "pdf") || (view.w < 400 && n.kind === "pdf"));
      if (!show || n.kind === "root") continue;
      const dx = Math.cos(n.angle), dy = Math.sin(n.angle);
      const off = nodeR[n.kind] + (n.kind === "domain" ? 14 : 8) * Math.max(k, 0.8);
      const x = n.x + dx * off, y = n.y + dy * off;
      const anchor = n.kind === "domain" ? "middle" : dx > 0.25 ? "start" : dx < -0.25 ? "end" : "middle";
      const px = n.kind === "domain" ? 14 : 12;
      const t = el("text", { style: `font-size:${(px * k).toFixed(1)}px;stroke-width:${(4 * k).toFixed(1)}px`, class: `gm-label gm-label-${n.kind}${n.id === selected ? " is-sel" : ""}`, x: n.kind === "domain" ? n.x : x, y: n.kind === "domain" ? n.y + 26 + 14 * k : y + (Math.abs(dx) <= 0.25 ? (dy > 0 ? 10 : -3) : 4), "text-anchor": n.kind === "domain" ? "middle" : anchor }, gLabels);
      const maxLen = n.kind === "page" || n.kind === "lab" ? 26 : 30;
      t.textContent = n.title.length > maxLen ? n.title.slice(0, maxLen - 1) + "…" : n.title;
    }
  }

  function refresh() {
    const nb = new Set(selected ? [selected, ...(out.get(selected) ?? []), ...(inn.get(selected) ?? [])] : []);
    for (const n of nodes.values()) {
      const e = els.get(n.id);
      const vis = isVisible(n.id);
      const dim = (selected && !nb.has(n.id) && n.kind !== "domain" && n.kind !== "root") || ((query || filter !== "all") && !matches(n) && n.kind !== "root");
      e.g.classList.toggle("is-hidden", !vis);
      e.g.classList.toggle("is-dim", !!dim && vis);
      e.g.classList.toggle("is-sel", n.id === selected);
      e.g.classList.toggle("is-open", expanded.has(n.id));
      e.g.setAttribute("aria-hidden", vis ? "false" : "true");
      e.g.tabIndex = vis ? 0 : -1;
      e.g.setAttribute("aria-expanded", n.children.length ? String(expanded.has(n.id)) : "");
      if (!n.children.length) e.g.removeAttribute("aria-expanded");
      const s = structEls.get(n.id);
      if (s) s.classList.toggle("is-hidden", !vis);
      const badge = $(".gm-badge", e.g);
      if (badge) badge.textContent = expanded.has(n.id) ? "−" : "+";
    }
    // liens réels du nœud sélectionné
    gLinks.textContent = "";
    if (selected) {
      const draw = (a, b, cls) => {
        const A = nodes.get(a), B = nodes.get(b);
        if (!isVisible(a) || !isVisible(b)) return;
        const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
        const cx = mx + (500 - mx) * 0.35, cy = my + (500 - my) * 0.35;
        const path = el("path", { class: `gm-link ${cls}`, d: `M${A.x},${A.y} Q${cx},${cy} ${B.x},${B.y}` }, gLinks);
        if (motionOK()) { const len = path.getTotalLength(); path.style.strokeDasharray = len; path.style.strokeDashoffset = len; path.getBoundingClientRect(); path.style.transition = "stroke-dashoffset .7s ease"; path.style.strokeDashoffset = 0; setTimeout(() => (path.style.strokeDasharray = ""), 750); }
      };
      (out.get(selected) ?? []).forEach((t) => draw(selected, t, "is-out"));
      (inn.get(selected) ?? []).forEach((s) => draw(s, selected, "is-in"));
    }
    renderLabels();
    renderDetails();
    renderList();
    syncStats();
  }

  /* ------------------------------------------------ 5. Interactions */
  function fit(ids, pad = 90, minSize = 380) {
    const pts = ids.map((i) => nodes.get(i)).filter(Boolean);
    if (!pts.length) return;
    let x0 = Math.min(...pts.map((p) => p.x)) - pad, x1 = Math.max(...pts.map((p) => p.x)) + pad;
    let y0 = Math.min(...pts.map((p) => p.y)) - pad, y1 = Math.max(...pts.map((p) => p.y)) + pad;
    let w = Math.max(x1 - x0, minSize), h = Math.max(y1 - y0, minSize);
    const box = svg.getBoundingClientRect();
    if (!box.width || !box.height) return; /* carte masquée (vue Liste) : le cadrage se fera à l'affichage */
    const ratio = box.width / box.height;
    if (w / h < ratio) w = h * ratio; else h = w / ratio;
    animateTo({ x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w, h });
  }
  let anim = 0;
  function animateTo(t) {
    cancelAnimationFrame(anim);
    if (!motionOK()) { Object.assign(view, t); applyView(); renderLabels(); return; }
    const f = { ...view }, t0 = performance.now(), dur = 520;
    const step = (now) => {
      const k = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - k, 3);
      for (const key of ["x", "y", "w", "h"]) view[key] = f[key] + (t[key] - f[key]) * e;
      applyView();
      if (k < 1) anim = requestAnimationFrame(step); else renderLabels();
    };
    anim = requestAnimationFrame(step);
  }
  const visibleIds = () => [...nodes.keys()].filter(isVisible).concat("root");
  const resetView = () => { const box = svg.getBoundingClientRect(); fit(visibleIds(), 70, 600); };

  function toggle(id, force) {
    const n = nodes.get(id);
    if (!n.children.length) return;
    const open = force ?? !expanded.has(id);
    if (open) expanded.add(id);
    else { const kill = (x) => { expanded.delete(x); nodes.get(x).children.forEach(kill); }; kill(id); }
  }
  function reveal(id) { ancestors(id).forEach((a) => a !== "root" && expanded.add(a)); }

  function onNode(id, ev) {
    const n = nodes.get(id);
    if (n.kind === "root") { selected = null; resetView(); refresh(); return; }
    if (n.children.length && !expanded.has(id)) toggle(id, true);
    selected = n.kind === "domain" ? null : id;
    refresh();
    if (n.kind === "domain") { if (ev?.type === "click" && expanded.has(id) && ev.detail === 0) {} fit([id, ...subtree(id).filter(isVisible)]); showDomain(id); }
    else fit([id, ...(out.get(id) ?? []).filter(isVisible), ...(inn.get(id) ?? []).filter(isVisible)].slice(0, 60), 110, 420);
    if (matchMedia("(max-width: 47.99rem)").matches) $("#gm-details")?.scrollIntoView({ block: "nearest", behavior: motionOK() ? "smooth" : "auto" });
  }
  const subtree = (id) => nodes.get(id).children.flatMap((c) => [c, ...subtree(c)]);
  let activeDomain = null;
  function showDomain(id) { activeDomain = id; renderDetails(); }

  /* Panoramique / zoom / pincement */
  let dragMoved = false;
  const pts = new Map();
  let startDist = 0, startW = 0;
  svg.addEventListener("pointerdown", (e) => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragMoved = false;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; startDist = Math.hypot(a.x - b.x, a.y - b.y); startW = view.w; }
  });
  svg.addEventListener("pointermove", (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const box = svg.getBoundingClientRect();
    if (pts.size === 2) {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (startDist) zoomTo(Math.min(Math.max(startW * (startDist / d), 160), 1100));
      dragMoved = true;
      return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (!dragMoved && Math.hypot(dx, dy) < 5) return;
    if (!dragMoved) { dragMoved = true; svg.classList.add("is-drag"); }
    view.x -= (dx * view.w) / box.width; view.y -= (dy * view.h) / box.height;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    applyView();
  });
  const endPtr = (e) => { pts.delete(e.pointerId); svg.classList.remove("is-drag"); setTimeout(() => (dragMoved = false), 0); renderLabels(); };
  svg.addEventListener("pointerup", endPtr);
  svg.addEventListener("pointercancel", endPtr);
  svg.addEventListener("pointerleave", (e) => pts.has(e.pointerId) && e.pointerType === "mouse" && endPtr(e));
  function zoomTo(w) { const cx = view.x + view.w / 2, cy = view.y + view.h / 2, k = w / view.w; view.w = w; view.h *= k; view.x = cx - view.w / 2; view.y = cy - view.h / 2; applyView(); }
  svg.addEventListener("wheel", (e) => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); zoomTo(Math.min(Math.max(view.w * (e.deltaY > 0 ? 1.15 : 0.87), 160), 1100)); renderLabels(); }, { passive: false });
  $("#gm-zin").addEventListener("click", () => { animateTo({ ...view, ...scaled(0.7) }); });
  $("#gm-zout").addEventListener("click", () => { animateTo({ ...view, ...scaled(1.4) }); });
  function scaled(k) { const w = Math.min(Math.max(view.w * k, 160), 1100), h = view.h * (w / view.w); return { x: view.x + (view.w - w) / 2, y: view.y + (view.h - h) / 2, w, h }; }
  $("#gm-fit").addEventListener("click", resetView);
  $("#gm-expand").addEventListener("click", () => { nodes.forEach((n) => n.children.length && n.kind !== "root" && expanded.add(n.id)); refresh(); fit([...nodes.keys()], 40, 700); });
  $("#gm-collapse").addEventListener("click", () => { expanded.clear(); selected = null; activeDomain = null; refresh(); resetView(); });
  $("#gm-clear").addEventListener("click", () => { selected = null; activeDomain = null; refresh(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && (selected || activeDomain)) { selected = null; activeDomain = null; refresh(); } });

  /* Recherche + filtres */
  const input = $("#gm-q");
  const resultsEl = $("#gm-results");
  input.placeholder = L.search;
  let timer;
  input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => { query = input.value.trim(); applySearch(); }, 120); });
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") { const f = resultsEl.querySelector("button"); f?.click(); } });
  function applySearch() {
    resultsEl.textContent = "";
    if (query) {
      const found = [...nodes.values()].filter((n) => n.kind !== "root" && n.kind !== "domain" && n.kind !== "folder" && matches(n));
      $("#gm-count").textContent = found.length ? L.results(found.length) : L.noResult;
      found.slice(0, 8).forEach((n) => {
        const li = document.createElement("li");
        const b = document.createElement("button");
        b.type = "button"; b.className = "gm-result";
        b.innerHTML = `<span class="gm-dotmini" style="background:${nodeColor(n)}"></span><span class="gm-result__t"></span><span class="gm-result__k">${kindLabel(n)}</span>`;
        $(".gm-result__t", b).textContent = n.title;
        b.addEventListener("click", () => { reveal(n.id); selected = n.id; refresh(); fit([n.id, ...(out.get(n.id) ?? []).filter(isVisible)].slice(0, 40), 110, 420); });
        li.appendChild(b); resultsEl.appendChild(li);
      });
    } else $("#gm-count").textContent = "";
    refresh();
  }
  $$("#gm-filters [data-filter]").forEach((b) => b.addEventListener("click", () => {
    filter = b.dataset.filter;
    $$("#gm-filters [data-filter]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    if (filter === "docs") toggle("d:proof", true);
    refresh();
  }));

  /* ------------------------------------------------ 6. Panneau de détails */
  const dEl = $("#gm-details");
  function renderDetails() {
    const n = selected ? nodes.get(selected) : activeDomain ? nodes.get(activeDomain) : null;
    dEl.textContent = "";
    if (!n) { const p = document.createElement("p"); p.className = "gm-hint"; p.textContent = L.tap; dEl.appendChild(p); return; }
    const h = document.createElement("h2"); h.textContent = n.title; dEl.appendChild(h);
    const meta = document.createElement("p"); meta.className = "gm-meta";
    meta.innerHTML = `<span class="gm-pill" style="--c:${nodeColor(n)}">${kindLabel(n)}</span>`;
    if (n.url) { const s = document.createElement("span"); s.className = "gm-path"; s.textContent = n.url; meta.appendChild(s); }
    dEl.appendChild(meta);
    if (n.hint) { const p = document.createElement("p"); p.textContent = n.hint; dEl.appendChild(p); }
    if (n.isOrphan) { const p = document.createElement("p"); p.className = "gm-note"; p.textContent = L.navOnly; dEl.appendChild(p); }
    const actions = document.createElement("div"); actions.className = "gm-actions";
    if (n.url) { const a = document.createElement("a"); a.className = "gi-btn gi-btn--primary gi-btn--sm"; a.href = n.url; a.textContent = n.kind === "pdf" ? L.openDoc : L.open; if (n.kind === "pdf") { a.target = "_blank"; a.rel = "noopener"; } actions.appendChild(a); }
    if (n.children.length) { const b = document.createElement("button"); b.type = "button"; b.className = "gi-btn gi-btn--secondary gi-btn--sm"; b.textContent = expanded.has(n.id) ? L.collapseBranch : L.expandBranch; b.addEventListener("click", () => { toggle(n.id); refresh(); fit([n.id, ...subtree(n.id).filter(isVisible)]); }); actions.appendChild(b); }
    dEl.appendChild(actions);
    const group = (title, ids) => {
      const uniq = [...new Set(ids)];
      const h3 = document.createElement("h3"); h3.textContent = `${title} (${uniq.length})`; dEl.appendChild(h3);
      if (!uniq.length) { const p = document.createElement("p"); p.className = "gm-none"; p.textContent = L.none; dEl.appendChild(p); return; }
      const ul = document.createElement("ul"); ul.className = "gm-linklist";
      uniq.slice(0, 12).forEach((id) => {
        const t = nodes.get(id); const li = document.createElement("li"); const b = document.createElement("button"); b.type = "button";
        b.innerHTML = `<span class="gm-dotmini" style="background:${nodeColor(t)}"></span><span></span>`; $("span:last-child", b).textContent = t.title;
        b.addEventListener("click", () => { reveal(id); selected = id; refresh(); fit([id, ...(out.get(id) ?? []).filter(isVisible)].slice(0, 40), 110, 420); });
        li.appendChild(b); ul.appendChild(li);
      });
      dEl.appendChild(ul);
      if (uniq.length > 12) { const p = document.createElement("p"); p.className = "gm-none"; p.textContent = `+ ${uniq.length - 12}`; dEl.appendChild(p); }
      const hidden = uniq.filter((i) => !isVisible(i)).length;
      if (hidden) {
        const b = document.createElement("button"); b.type = "button"; b.className = "gi-btn gi-btn--ghost gi-btn--sm"; b.textContent = L.revealLinked(hidden);
        b.addEventListener("click", () => { uniq.forEach(reveal); refresh(); fit([selected, ...uniq].filter(isVisible), 60, 600); });
        dEl.appendChild(b);
      }
    };
    if (selected) { group(L.outgoing, out.get(selected) ?? []); group(L.incoming, inn.get(selected) ?? []); }
  }

  /* ------------------------------------------------ 7. Vue liste (accessible, défaut sur mobile) */
  const listEl = $("#gm-list");
  function renderList() {
    if (!listEl) return;
    const openSet = new Set($$("details[open]", listEl).map((d) => d.dataset.id));
    listEl.textContent = "";
    const build = (id, parentUl) => {
      const n = nodes.get(id);
      if ((query || filter !== "all") && !subtree(id).concat(id).some((x) => matches(nodes.get(x)) && nodes.get(x).kind !== "domain")) return;
      const li = document.createElement("li");
      if (n.children.length) {
        const d = document.createElement("details"); d.dataset.id = id;
        if (openSet.has(id) || query || filter !== "all" || n.kind === "domain" && openSet.size === 0 && id === "d:" + DOMAIN_ORDER[0]) d.open = true;
        const s = document.createElement("summary");
        s.innerHTML = `<span class="gm-dotmini" style="background:${nodeColor(n)}"></span><span class="gm-li-t"></span><span class="gm-li-k"></span>`;
        $(".gm-li-t", s).textContent = n.title; $(".gm-li-k", s).textContent = L.items(n.leaves);
        d.appendChild(s);
        if (n.url && n.kind !== "domain") { const a = document.createElement("a"); a.className = "gm-li-open"; a.href = n.url; a.textContent = L.open + " →"; a.setAttribute("aria-label", `${L.open} : ${n.title}`); d.appendChild(a); }
        const ul = document.createElement("ul"); n.children.forEach((c) => build(c, ul)); d.appendChild(ul); li.appendChild(d);
      } else {
        const row = document.createElement("div"); row.className = "gm-li-row";
        const a = document.createElement("a"); a.href = n.url; if (n.kind === "pdf") { a.target = "_blank"; a.rel = "noopener"; }
        a.innerHTML = `<span class="gm-dotmini" style="background:${nodeColor(n)}"></span><span class="gm-li-t"></span><span class="gm-li-k"></span>`;
        $(".gm-li-t", a).textContent = n.title; $(".gm-li-k", a).textContent = kindLabel(n);
        row.appendChild(a);
        const nb = (out.get(id)?.length ?? 0) + (inn.get(id)?.length ?? 0);
        if (nb) { const sp = document.createElement("span"); sp.className = "gm-li-n"; sp.textContent = `${nb} ⇄`; sp.title = `${out.get(id)?.length ?? 0} → / ${inn.get(id)?.length ?? 0} ←`; row.appendChild(sp); }
        li.appendChild(row);
      }
      parentUl.appendChild(li);
    };
    const ul = document.createElement("ul"); DOMAIN_ORDER.forEach((d) => build("d:" + d, ul)); listEl.appendChild(ul);
  }

  /* ------------------------------------------------ 8. Bascule Carte / Liste, statistiques, démarrage */
  const modeBtns = $$("[data-view]");
  const setMode = (m) => { host.dataset.mode = m; modeBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === m))); if (m === "map") setTimeout(() => { if (![view.x, view.y, view.w, view.h].every(Number.isFinite)) Object.assign(view, { x: 0, y: 0, w: 1000, h: 1000 }); resetView(); }, 30); };
  modeBtns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.view)));
  function syncStats() { const s = data.stats; $("#gm-stats").textContent = L.stats(nodes.size ? pageNodes.length : 0, pdfs.length, data.links.length); }
  $("#gm-status").hidden = true;
  setMode(matchMedia("(max-width: 47.99rem)").matches ? "list" : "map");
  refresh();
  resetView();
  // arrivée directe : /fr/map/#/fr/notes/  (hash = id d'un nœud)
  const h = decodeURIComponent(location.hash.slice(1));
  if (h && nodes.has(h)) { reveal(h); selected = h; refresh(); fit([h, ...(out.get(h) ?? []).filter(isVisible)].slice(0, 40), 110, 420); }
  window.addEventListener("resize", () => host.dataset.mode === "map" && renderLabels());
}
