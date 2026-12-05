/* G-RIEL IT Garden — améliorations communes des pages internes V3 (ReadingLayout uniquement).
   Amélioration progressive : sans JavaScript, tout le contenu reste visible et utilisable.
   Aucune dépendance. Chaque effet est neutralisé avec prefers-reduced-motion. */

const root = document.documentElement;
const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
const isEn = (root.lang || "fr").startsWith("en");
const T = isEn ? { top: "Back to top" } : { top: "Retour en haut" };
const page = document.querySelector(".gi-page");
/* Pages héritées (DocLayout) : la barre de progression est celle de doc-enhance.js / labs.js, le retour en haut celui de labs.js. */
const legacy = !!page && page.classList.contains("doc-page");
const hasOwnTop = () => !!document.querySelector("[data-lab-slug], #backToTop, .back-to-top");

/* 1. Hauteur réelle de l'en-tête → décalages des éléments collants et des ancres */
function initHeaderOffset() {
  const header = document.querySelector(".site-header");
  if (!header || !page) return;
  const set = () => page.style.setProperty("--gi-header-h", `${Math.round(header.getBoundingClientRect().height)}px`);
  set();
  if ("ResizeObserver" in window) new ResizeObserver(set).observe(header);
  else window.addEventListener("resize", set, { passive: true });
}

/* 2. Barre de progression de lecture + retour en haut + parallaxe décorative (un seul écouteur de défilement) */
function initScroll() {
  if (!page) return;
  const tall = () => document.documentElement.scrollHeight > window.innerHeight * 2;

  const bar = legacy ? { style: {} } : document.createElement("div");
  if (!legacy) {
    bar.className = "gi-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
  }

  const top = document.createElement("button");
  top.type = "button";
  top.className = "gi-iconbtn gi-totop";
  top.setAttribute("aria-label", T.top);
  top.title = T.top;
  top.innerHTML =
    '<svg class="gi-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="m6 11 6-6 6 6"/></svg>';
  top.addEventListener("click", () => window.scrollTo({ top: 0, behavior: motion.matches ? "smooth" : "auto" }));
  if (!hasOwnTop()) document.body.appendChild(top);

  const parallax = Array.from(document.querySelectorAll("[data-parallax]"));
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
    if (tall()) bar.style.transform = `scaleX(${ratio})`;
    top.classList.toggle("is-visible", y > window.innerHeight * 1.2);
    page.style.setProperty("--gi-read", String(Math.round(ratio * 100)));
    if (motion.matches) parallax.forEach((el) => el.style.setProperty("--nt-p", String(Math.min(y / 600, 1.5).toFixed(3))));
    document.dispatchEvent(new CustomEvent("gi:scroll", { detail: { ratio } }));
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  window.addEventListener("resize", update, { passive: true });
  update();
}

/* 3. Révélation douce au défilement (.gi-reveal) */
function initReveal() {
  const items = Array.from(document.querySelectorAll(".gi-reveal"));
  if (!items.length) return;
  if (!motion.matches || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      });
    },
    { rootMargin: "0px 0px -6% 0px", threshold: 0.06 },
  );
  items.forEach((el) => io.observe(el));
}

/* 4. Compteurs : la valeur finale est déjà dans le HTML ; l'animation ne part que si le mouvement est autorisé */
function initCounters() {
  const counters = Array.from(document.querySelectorAll("[data-target]"));
  if (!counters.length || !motion.matches || !("IntersectionObserver" in window)) return;
  const run = (el) => {
    const target = Number(el.getAttribute("data-target"));
    const start = performance.now();
    const dur = 900;
    const tick = (now) => {
      const t = Math.min((now - start) / dur, 1);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        run(e.target);
      });
    },
    { threshold: 0.6 },
  );
  counters.forEach((el) => {
    el.textContent = "0";
    io.observe(el);
  });
}

/* Champ de recherche de l'en-tête : aria-expanded/aria-controls exigent role="combobox" (WAI-ARIA 1.2).
   Correctif appliqué à l'exécution sur les pages internes uniquement : Header.astro (partagé avec l'accueil) n'est pas modifié. */
function fixHeaderSearchRole() {
  const input = document.getElementById("site-search");
  if (input && !input.hasAttribute("role")) input.setAttribute("role", "combobox");
}

function init() {
  fixHeaderSearchRole();
  initHeaderOffset();
  initScroll();
  initReveal();
  initCounters();
  root.dataset.giReady = "true";
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
