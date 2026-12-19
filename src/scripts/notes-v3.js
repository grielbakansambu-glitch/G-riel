/* G-RIEL IT Garden — page Notes & Cours (V3) : espaces ouverts à la demande, onglets de semestres,
   recherche + filtres, sommaire actif.
   Le HTML est complet sans JavaScript (tous les espaces rendus au build, visibles à la suite) ; ce script ne fait que l'enrichir :
   il affiche la vue d'ensemble par défaut et n'ouvre un espace que sur demande (carte, domaine, sommaire, lien #parcours…).
   Vues : « home » (vue d'ensemble) · « space » (un espace ouvert) · « results » (recherche ou filtre lancé depuis la vue d'ensemble). */

const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
const EN = (document.documentElement.lang || "fr").startsWith("en");
const TXT = EN
  ? {
      res: (v, n) => `${v} result${v > 1 ? "s" : ""} of ${n}`,
      none: "No results.",
      items: (v, n) => `${v} item${v > 1 ? "s" : ""} of ${n}.`,
      backAll: "All spaces",
      closeSearch: "Close search",
      results: "Search results",
    }
  : {
      res: (v, n) => `${v} résultat${v > 1 ? "s" : ""} sur ${n}`,
      none: "Aucun résultat.",
      items: (v, n) => `${v} élément${v > 1 ? "s" : ""} sur ${n}.`,
      backAll: "Tous les espaces",
      closeSearch: "Fermer la recherche",
      results: "Résultats de la recherche",
    };

const root = $("#nt-root");
const stage = $("#nt-stage");
const bar = $("#nt-bar");
const backBtn = $("#nt-back");
const backLabel = $("#nt-back-l");
const crumb = $("#nt-crumb");
const homeBlocks = $$("[data-home]");
const spaces = $$("[data-space]"); /* parcours · ressources · rapports (aussi les sections du sommaire) */
const spaceIds = spaces.map((s) => s.id);

let view = "home";
let spaceId = null;
let lastOpener = null; /* lien qui a ouvert l'espace : le focus y revient à la fermeture */

/* ---------- Onglets des semestres (WAI-ARIA : activation automatique, flèches, Début/Fin) ---------- */
const semWrap = $("#nt-sem");
const tabs = $$('[role="tab"]', semWrap || document);
const panels = $$(".nt-panel", semWrap || document);

function selectTab(tab, { focus = false, animate = true, updateHash = true } = {}) {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute("aria-selected", on ? "true" : "false");
    t.tabIndex = on ? 0 : -1;
  });
  panels.forEach((p) => {
    const on = p.id === tab.getAttribute("aria-controls");
    p.classList.toggle("is-active", on);
    p.classList.remove("is-entering");
    if (on && animate && motion.matches) {
      void p.offsetWidth; /* relance l'animation d'entrée */
      p.classList.add("is-entering");
    }
  });
  if (focus) tab.focus();
  if (updateHash) history.replaceState(history.state, "", `#${tab.id.replace("tab-", "")}`);
  /* Sur petit écran, centre l'onglet actif dans la rangée défilante (sans faire défiler la page). */
  const row = tab.parentElement;
  if (row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: motion.matches ? "smooth" : "auto" });
}
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", (e) => {
    const k = e.key;
    let n = null;
    if (k === "ArrowRight") n = (i + 1) % tabs.length;
    else if (k === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
    else if (k === "Home") n = 0;
    else if (k === "End") n = tabs.length - 1;
    if (n === null) return;
    e.preventDefault();
    selectTab(tabs[n], { focus: true });
  });
});

/* ---------- Recherche + filtres combinés ---------- */
const form = $("#nt-tools");
const input = $("#nt-q");
const clearBtn = $("#nt-clear");
const chips = $$(".gi-chip[data-filter]");
const status = $("#nt-status");
const emptyMsg = $("#nt-empty");
const widenBtn = $("#nt-widen");
const items = $$("[data-item]");
items.forEach((el) => (el.dataset.text = norm(el.textContent)));
panels.forEach((p) => (p.dataset.countDefault = $("[data-count]", p)?.textContent || ""));

let query = "";
let filter = "all";

/* Affiche la vue courante : vue d'ensemble, un espace, ou les résultats de tous les espaces. */
function renderView(filtering) {
  view = spaceId ? "space" : filtering ? "results" : "home";
  root.dataset.view = view;
  homeBlocks.forEach((b) => (b.hidden = view !== "home"));
  stage.hidden = view === "home";
  bar.hidden = view === "home";
  spaces.forEach((s) => (s.hidden = !(view === "results" || (view === "space" && s.id === spaceId))));
  if (view === "space") {
    crumb.textContent = $(`#${spaceId}`).dataset.title || "";
    backLabel.textContent = TXT.backAll;
  } else if (view === "results") {
    crumb.textContent = TXT.results;
    backLabel.textContent = TXT.closeSearch;
  }
}

function apply() {
  const q = norm(query);
  const filtering = q !== "" || filter !== "all";
  renderView(filtering);

  items.forEach((el) => {
    const cats = (el.dataset.cat || "").split(/\s+/);
    const ok = (!q || el.dataset.text.includes(q)) && (filter === "all" || cats.includes(filter));
    el.hidden = !ok;
  });

  /* Semestres : pendant une recherche (ou dans la vue « résultats »), tous les panneaux concernés s'affichent (les onglets se masquent). */
  semWrap?.classList.toggle("is-searching", q !== "" || view === "results");
  panels.forEach((p) => {
    const rows = $$("[data-item]", p);
    const vis = rows.filter((r) => !r.hidden).length;
    p.classList.toggle("is-empty", vis === 0 && filtering);
    const c = $("[data-count]", p);
    if (c) c.textContent = filtering ? TXT.res(vis, rows.length) : p.dataset.countDefault;
  });

  const scope = view === "space" ? spaces.filter((s) => s.id === spaceId) : spaces;
  const scopeItems = scope.flatMap((s) => $$("[data-item]", s));
  const shown = scopeItems.filter((r) => !r.hidden).length;

  spaces.forEach((s) => {
    const vis = $$("[data-item]", s).filter((r) => !r.hidden).length;
    s.classList.toggle("is-empty", vis === 0);
    const link = $(`#nt-toc a[href="#${s.id}"]`)?.closest("li");
    if (link) link.hidden = vis === 0;
  });

  clearBtn.hidden = query === "";
  emptyMsg.hidden = shown !== 0 || view === "home";
  if (widenBtn) widenBtn.hidden = view !== "space";
  status.textContent = filtering ? (shown === 0 ? TXT.none : TXT.items(shown, scopeItems.length)) : "";

  /* Sommaire : l'espace ouvert est l'entrée active ; sur la vue d'ensemble et les résultats, le défilement prend le relais. */
  if (view === "space") setCurrent(spaceId);
  else if (view === "home") setCurrent("accueil");
  else setCurrent(spaces.find((s) => !s.classList.contains("is-empty"))?.id || "accueil");
}

function resetAll({ focus = false } = {}) {
  input.value = "";
  query = "";
  filter = "all";
  chips.forEach((c) => c.setAttribute("aria-pressed", c.dataset.filter === "all" ? "true" : "false"));
  apply();
  if (focus) input.focus();
}

let timer;
input?.addEventListener("input", () => {
  query = input.value;
  clearTimeout(timer);
  timer = setTimeout(apply, 90);
});
form?.addEventListener("submit", (e) => {
  e.preventDefault();
  clearTimeout(timer);
  query = input.value;
  apply();
  if (view !== "home") showTop();
});
input?.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && input.value) {
    input.value = "";
    query = "";
    apply();
  }
});
clearBtn?.addEventListener("click", () => {
  input.value = "";
  query = "";
  apply();
  input.focus();
});
chips.forEach((chip) =>
  chip.addEventListener("click", () => {
    filter = chip.dataset.filter || "all";
    chips.forEach((c) => c.setAttribute("aria-pressed", c === chip ? "true" : "false"));
    apply();
  }),
);
$("#nt-reset")?.addEventListener("click", () => resetAll({ focus: true }));

/* ---------- Navigation : espaces, semestres et ancres via l'adresse (#parcours, #s3, #chiffres…) ---------- */
/* Place la recherche juste sous le sommaire : le champ reste visible au-dessus de l'espace ouvert. */
function showTop() {
  form.scrollIntoView();
}
function goHome() {
  history.pushState(history.state, "", location.pathname + location.search);
  route();
}
backBtn?.addEventListener("click", () => {
  if (spaceId) goHome();
  else resetAll({ focus: true });
});
widenBtn?.addEventListener("click", () => {
  goHome(); /* la recherche en cours est conservée : elle s'applique alors à tous les espaces */
  input.focus();
});
document.addEventListener("click", (e) => {
  const a = e.target instanceof Element ? e.target.closest("a[data-open]") : null;
  if (a) lastOpener = a;
});

function route({ initial = false } = {}) {
  const id = decodeURIComponent(location.hash.replace(/^#/, ""));
  const semTab = tabs.find((t) => t.id.replace("tab-", "") === id);
  const prev = spaceId;
  let target = null;

  if (spaceIds.includes(id)) spaceId = id;
  else if (semTab) {
    spaceId = "parcours";
    selectTab(semTab, { animate: false, updateHash: false });
  } else {
    spaceId = null;
    if (id && id !== "accueil") target = document.getElementById(id);
  }
  apply();

  if (spaceId) {
    if (spaceId !== prev && motion.matches) {
      stage.classList.remove("is-entering");
      void stage.offsetWidth;
      stage.classList.add("is-entering");
    }
    showTop();
    if (!initial) {
      const h = $("h2", $(`#${spaceId}`));
      if (h) {
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
      }
    }
  } else if (target) {
    target.scrollIntoView();
  } else if (prev) {
    /* Fermeture d'un espace : retour à la carte d'origine, sinon en haut de page. */
    if (!id && lastOpener && lastOpener.isConnected && !lastOpener.closest("[hidden]")) {
      lastOpener.scrollIntoView({ block: "center" });
      lastOpener.focus({ preventScroll: true });
    } else window.scrollTo(0, 0);
  }
}
window.addEventListener("hashchange", () => route());

/* ---------- Sommaire actif (scrollspy) + pourcentage lu ---------- */
const links = $$("#nt-toc a");
const targets = links.map((a) => $(a.getAttribute("href"))).filter(Boolean);
const readEl = $("#nt-read");
function setCurrent(id) {
  links.forEach((a) => {
    const on = a.getAttribute("href") === `#${id}`;
    if (on) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
    if (on) {
      const row = a.closest("ol");
      if (row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: a.offsetLeft - (row.clientWidth - a.offsetWidth) / 2, behavior: motion.matches ? "smooth" : "auto" });
    }
  });
}
if ("IntersectionObserver" in window && targets.length) {
  const visible = new Map();
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => visible.set(e.target.id, e.isIntersecting ? e.boundingClientRect.top : null));
      if (view === "space") return; /* un seul espace affiché : l'entrée active est déjà fixée */
      const inView = [...visible.entries()].filter(([, v]) => v !== null).sort((a, b) => a[1] - b[1]);
      if (inView.length) setCurrent(inView[0][0]);
    },
    { rootMargin: "-25% 0px -60% 0px" },
  );
  targets.forEach((t) => io.observe(t));
}
document.addEventListener("gi:scroll", (e) => {
  if (readEl) readEl.textContent = String(Math.round(e.detail.ratio * 100));
});

route({ initial: true });
