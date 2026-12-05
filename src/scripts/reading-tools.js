/* G-RIEL IT Garden — outils de lecture des pages internes (DocLayout) :
   sommaire flottant avec section active et temps de lecture, agrandissement des images (lightbox <dialog>).
   Amélioration progressive, sans dépendance. Textes selon <html lang>. */

const root = document.documentElement;
const en = (root.lang || "fr").startsWith("en");
const T = en
  ? { toc: "Contents", tocTitle: "On this page", min: "min read", close: "Close", zoom: "Enlarge image", prev: "Previous image", next: "Next image", of: "of" }
  : { toc: "Sommaire", tocTitle: "Sur cette page", min: "min de lecture", close: "Fermer", zoom: "Agrandir l'image", prev: "Image précédente", next: "Image suivante", of: "sur" };
const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
const page = document.querySelector(".doc-page");
const container = document.querySelector(".doc-container");
const kind = page?.dataset.doc || "";

const slug = (s) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "section";

/* ------------------------------------------------------------------ 1. Sommaire flottant */
const OUTLINE_KINDS = ["documentation", "manifesto", "shadowops", "about", "genesis", "publication", "homelab", "profile"];
function initOutline() {
  if (!container || !OUTLINE_KINDS.includes(kind)) return;
  if (container.querySelector(".lab-sidebar")) return;
  const heads = Array.from(container.querySelectorAll("h2")).filter(
    (h) => h.textContent.trim() && !h.closest("[class*='hero'], .stage-carousel, .gi-lightbox, [hidden]"),
  );
  if (heads.length < 3) return;

  const used = new Set();
  heads.forEach((h) => {
    if (!h.id) {
      let id = slug(h.textContent);
      while (used.has(id) || document.getElementById(id)) id += "-2";
      h.id = id;
    }
    used.add(h.id);
  });

  const words = (container.textContent || "").trim().split(/\s+/).length;
  const minutes = Math.max(1, Math.round(words / 210));

  const wrap = document.createElement("div");
  wrap.className = "gi-outline";
  wrap.innerHTML = `
    <button type="button" class="gi-outline__btn" aria-expanded="false" aria-controls="gi-outline-panel">
      <svg class="gi-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>
      <span>${T.toc}</span><span class="gi-outline__pct" aria-hidden="true">0&nbsp;%</span>
    </button>
    <nav class="gi-outline__panel" id="gi-outline-panel" aria-label="${T.tocTitle}" hidden>
      <p class="gi-outline__meta">${T.tocTitle} · ≈ ${minutes} ${T.min}</p>
      <ol>${heads.map((h) => `<li><a href="#${h.id}">${h.textContent.trim().replace(/\s+/g, " ").replace(/^\[\s*\d+\s*\]\s*/, "")}</a></li>`).join("")}</ol>
    </nav>`;
  document.body.appendChild(wrap);

  const btn = wrap.querySelector(".gi-outline__btn");
  const panel = wrap.querySelector(".gi-outline__panel");
  const pct = wrap.querySelector(".gi-outline__pct");
  const links = Array.from(panel.querySelectorAll("a"));
  const setOpen = (open, focusBtn = false) => {
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) links.find((a) => a.getAttribute("aria-current"))?.focus({ preventScroll: true }) ?? links[0].focus({ preventScroll: true });
    else if (focusBtn) btn.focus();
  };
  btn.addEventListener("click", () => setOpen(panel.hidden));
  panel.addEventListener("click", (e) => e.target.closest("a") && setOpen(false));
  document.addEventListener("keydown", (e) => e.key === "Escape" && !panel.hidden && setOpen(false, true));
  document.addEventListener("click", (e) => !wrap.contains(e.target) && !panel.hidden && setOpen(false));

  if ("IntersectionObserver" in window) {
    const visible = new Map();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => visible.set(e.target.id, e.isIntersecting ? e.boundingClientRect.top : null));
        const inView = [...visible.entries()].filter(([, v]) => v !== null).sort((a, b) => a[1] - b[1]);
        if (!inView.length) return;
        links.forEach((a) => (a.getAttribute("href") === `#${inView[0][0]}` ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
      },
      { rootMargin: "-20% 0px -65% 0px" },
    );
    heads.forEach((h) => io.observe(h));
  }
  document.addEventListener("gi:scroll", (e) => (pct.textContent = `${Math.round(e.detail.ratio * 100)}\u00a0%`));
}

/* ------------------------------------------------------------------ 2. Lightbox d'images */
const LIGHTBOX_SELECTOR =
  "figure img, .documentation-figure img, .genese-banner img, .stage-presentation img, .project-image img, [data-lightbox]";
function initLightbox() {
  if (!container || !("HTMLDialogElement" in window) || kind === "lab" || kind === "labs") return; /* labs.js a sa propre visionneuse */
  const imgs = Array.from(container.querySelectorAll(LIGHTBOX_SELECTOR)).filter(
    (img) => img.tagName === "IMG" && !img.closest("a, button, .stage-carousel, [data-no-lightbox]") && img.getAttribute("alt"),
  );
  if (!imgs.length) return;

  const dlg = document.createElement("dialog");
  dlg.className = "gi-lightbox";
  dlg.setAttribute("aria-label", T.zoom);
  dlg.innerHTML = `
    <div class="gi-lightbox__bar"><span class="gi-lightbox__count" aria-live="polite"></span>
      <button type="button" class="gi-iconbtn" data-act="close" aria-label="${T.close}"><svg class="gi-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <figure class="gi-lightbox__fig"><img alt="" /><figcaption></figcaption></figure>
    <div class="gi-lightbox__nav">
      <button type="button" class="gi-iconbtn" data-act="prev" aria-label="${T.prev}"><svg class="gi-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button type="button" class="gi-iconbtn" data-act="next" aria-label="${T.next}"><svg class="gi-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    </div>`;
  document.body.appendChild(dlg);
  const big = dlg.querySelector("img");
  const cap = dlg.querySelector("figcaption");
  const count = dlg.querySelector(".gi-lightbox__count");
  let idx = 0;
  let opener = null;
  const show = (i) => {
    idx = (i + imgs.length) % imgs.length;
    const src = imgs[idx];
    big.src = src.currentSrc || src.src;
    big.alt = src.alt;
    const fc = src.closest("figure")?.querySelector("figcaption");
    cap.textContent = (fc?.textContent || src.alt).trim();
    count.textContent = imgs.length > 1 ? `${idx + 1} ${T.of} ${imgs.length}` : "";
    dlg.querySelector(".gi-lightbox__nav").hidden = imgs.length < 2;
  };
  imgs.forEach((img, i) => {
    img.classList.add("gi-zoomable");
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", `${T.zoom} : ${img.alt}`);
    const open = () => {
      opener = img;
      show(i);
      dlg.showModal();
    };
    img.addEventListener("click", open);
    img.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), open()));
  });
  dlg.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "close" || e.target === dlg) dlg.close();
    else if (act === "prev") show(idx - 1);
    else if (act === "next") show(idx + 1);
  });
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(idx - 1);
    if (e.key === "ArrowRight") show(idx + 1);
  });
  dlg.addEventListener("close", () => opener?.focus({ preventScroll: true }));
}

/* ------------------------------------------------------------------ 3. Synthèse d'avancement (Roadmap, Certifications)
   Compte les états à partir des classes des étiquettes déjà présentes (tag-green / tag-orange / autre) : aucune donnée inventée. */
function initStatusSummary() {
  const cfg = {
    roadmap: { items: ".timeline-entry", host: ".timeline-vertical" },
    certifications: { items: ".certification-card", host: ".certification-grid" },
  }[kind];
  if (!cfg || !container) return;
  const host = container.querySelector(cfg.host);
  const items = Array.from(container.querySelectorAll(cfg.items));
  if (!host || items.length < 2) return;
  const labels =
    kind === "roadmap"
      ? en ? ["Completed", "In progress", "Upcoming"] : ["Acquis", "En cours", "À venir"]
      : en ? ["Obtained", "In progress", "Goals"] : ["Obtenues", "En cours", "Objectifs"];
  const n = [0, 0, 0];
  items.forEach((el) => (el.querySelector(".tag-green") ? n[0]++ : el.querySelector(".tag-orange") ? n[1]++ : n[2]++));
  const colors = ["#1c8d06", "#dba10f", "#b8c5d4"];
  const names = ["is-done", "is-doing", "is-next"];
  const box = document.createElement("div");
  box.className = "gi-status";
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", labels.map((l, i) => `${n[i]} ${l.toLowerCase()}`).join(", "));
  box.innerHTML =
    `<div class="gi-status__bar" aria-hidden="true">${n.map((v, i) => (v ? `<span class="${names[i]}" style="--n:${v}"></span>` : "")).join("")}</div>` +
    `<ul>${n.map((v, i) => `<li style="--c:${colors[i]}"><strong>${v}</strong>&nbsp;${labels[i]}</li>`).join("")}</ul>`;
  host.parentNode.insertBefore(box, host);
}

function init() {
  initStatusSummary();
  initOutline();
  initLightbox();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
