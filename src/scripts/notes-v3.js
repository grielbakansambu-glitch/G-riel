/* G-RIEL IT Garden — page Notes (V3) : onglets de semestres, recherche + filtres, sommaire actif.
   Le HTML est complet sans JavaScript (semestres rendus au build) ; ce script ne fait que l'enrichir. */

const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
const EN = (document.documentElement.lang || "fr").startsWith("en");
const TXT = EN
  ? { res: (v, n) => `${v} result${v > 1 ? "s" : ""} of ${n}`, none: "No results.", items: (v, n) => `${v} item${v > 1 ? "s" : ""} of ${n}.` }
  : { res: (v, n) => `${v} résultat${v > 1 ? "s" : ""} sur ${n}`, none: "Aucun résultat.", items: (v, n) => `${v} élément${v > 1 ? "s" : ""} sur ${n}.` };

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
  if (updateHash) history.replaceState(null, "", `#${tab.id.replace("tab-", "")}`);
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
const hashTab = tabs.find((t) => `#${t.id.replace("tab-", "")}` === location.hash);
if (hashTab) {
  selectTab(hashTab, { animate: false, updateHash: false });
  $("#parcours")?.scrollIntoView();
}

/* ---------- Recherche + filtres combinés ---------- */
const form = $("#nt-tools");
const input = $("#nt-q");
const clearBtn = $("#nt-clear");
const chips = $$(".gi-chip[data-filter]");
const status = $("#nt-status");
const emptyMsg = $("#nt-empty");
const sections = $$("[data-section]");
const items = $$("[data-item]");
items.forEach((el) => (el.dataset.text = norm(el.textContent)));
panels.forEach((p) => (p.dataset.countDefault = $("[data-count]", p)?.textContent || ""));

let query = "";
let filter = "all";

function apply() {
  const q = norm(query);
  let shown = 0;

  items.forEach((el) => {
    const cats = (el.dataset.cat || "").split(/\s+/);
    const ok = (!q || el.dataset.text.includes(q)) && (filter === "all" || cats.includes(filter));
    el.hidden = !ok;
    if (ok) shown += 1;
  });

  /* Semestres : pendant une recherche, tous les panneaux concernés s'affichent (les onglets se masquent). */
  semWrap?.classList.toggle("is-searching", q !== "");
  panels.forEach((p) => {
    const rows = $$("[data-item]", p);
    const vis = rows.filter((r) => !r.hidden).length;
    p.classList.toggle("is-empty", vis === 0 && (q !== "" || filter !== "all"));
    const c = $("[data-count]", p);
    if (c) c.textContent = q || filter !== "all" ? TXT.res(vis, rows.length) : p.dataset.countDefault;
  });

  sections.forEach((s) => {
    const vis = $$("[data-item]", s).filter((r) => !r.hidden).length;
    s.classList.toggle("is-empty", vis === 0);
    const link = $(`#nt-toc a[href="#${s.id}"]`)?.closest("li");
    if (link) link.hidden = vis === 0;
  });

  clearBtn.hidden = query === "";
  emptyMsg.hidden = shown !== 0;
  const filtering = q !== "" || filter !== "all";
  status.textContent = filtering ? (shown === 0 ? TXT.none : TXT.items(shown, items.length)) : "";
}

let timer;
input?.addEventListener("input", () => {
  query = input.value;
  clearTimeout(timer);
  timer = setTimeout(apply, 90);
});
form?.addEventListener("submit", (e) => e.preventDefault());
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
$("#nt-reset")?.addEventListener("click", () => {
  input.value = "";
  query = "";
  filter = "all";
  chips.forEach((c) => c.setAttribute("aria-pressed", c.dataset.filter === "all" ? "true" : "false"));
  apply();
  input.focus();
});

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

apply();
