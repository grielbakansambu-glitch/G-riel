/* G-RIEL IT Garden — améliorations d'expérience des pages internes (DocLayout uniquement).
   Principe : amélioration progressive. Sans JavaScript, tout le contenu reste visible et utilisable ;
   les états « masqué avant révélation » n'existent que si la classe html.doc-js a été posée.
   Aucune dépendance : IntersectionObserver, scroll-snap natif, requestAnimationFrame. */

const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const isEnglish = (root.lang || "fr").startsWith("en");
const LABELS = isEnglish
  ? { prev: "Previous", next: "Next", goTo: "Go to item", region: "Horizontal carousel" }
  : { prev: "Précédent", next: "Suivant", goTo: "Aller à l'élément", region: "Carrousel horizontal" };

const container = document.querySelector(".doc-container");

/* ------------------------------------------------------------------
   1. Révélation progressive des sections et des cartes
   ------------------------------------------------------------------ */
function initReveal() {
  if (!container || !("IntersectionObserver" in window)) return;

  const sections = Array.from(container.children).filter(
    (el, i) => i > 0 && !el.matches("[class*='hero']"),
  );
  const cardSelector =
    "[class$='-card'], .timeline-entry, .timeline-item, .lab-list-item, .summary-item, .documentation-fact";

  const targets = [];
  sections.forEach((section) => {
    section.classList.add("doc-reveal");
    targets.push(section);

    /* Échelonnement léger des cartes d'une même grille (6 niveaux maximum). */
    const cards = Array.from(section.querySelectorAll(cardSelector)).filter(
      (card) => !card.closest(".is-carousel"),
    );
    cards.forEach((card) => {
      const siblings = Array.from(card.parentElement.children).filter((s) => s.matches(cardSelector));
      card.style.setProperty("--doc-i", String(Math.min(siblings.indexOf(card), 5)));
      card.classList.add("doc-reveal-item");
      targets.push(card);
    });
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );
  targets.forEach((el) => observer.observe(el));
}

/* ------------------------------------------------------------------
   2. Indicateur de progression de lecture (pages longues)
      Les pages de laboratoire disposent déjà de #reading-progress (labs.js).
   ------------------------------------------------------------------ */
function initProgress() {
  if (document.getElementById("reading-progress")) return;
  if (document.documentElement.scrollHeight < window.innerHeight * 2.2) return;

  const bar = document.createElement("div");
  bar.className = "doc-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);

  let ticking = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
    bar.style.transform = `scaleX(${ratio})`;
    ticking = false;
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

/* ------------------------------------------------------------------
   3. Frises : la ligne se remplit avec la lecture
   ------------------------------------------------------------------ */
function initTimelines() {
  const timelines = Array.from(document.querySelectorAll(".timeline-vertical, .timeline-container"));
  if (!timelines.length) return;

  let ticking = false;
  const update = () => {
    const mid = window.innerHeight * 0.6;
    timelines.forEach((tl) => {
      const rect = tl.getBoundingClientRect();
      const ratio = Math.min(Math.max((mid - rect.top) / Math.max(rect.height, 1), 0), 1);
      tl.style.setProperty("--doc-tl", ratio.toFixed(3));
    });
    ticking = false;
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
  update();
}

/* ------------------------------------------------------------------
   4. Carrousels natifs (scroll-snap) — jamais de défilement automatique
   ------------------------------------------------------------------ */
function initCarousels() {
  /* Opt-in par page : la galerie de projets (cartes hautes, 5 éléments) gagne à être explorée horizontalement. */
  document
    .querySelectorAll('.doc-page[data-doc="projects"] .projects-grid')
    .forEach((grid) => grid.setAttribute("data-doc-carousel", ""));

  document.querySelectorAll("[data-doc-carousel]").forEach((track, index) => {
    const items = Array.from(track.children);
    if (items.length < 2) return;

    const wrapper = document.createElement("div");
    wrapper.className = "doc-carousel";
    track.parentNode.insertBefore(wrapper, track);
    wrapper.appendChild(track);

    track.classList.add("is-carousel");
    track.setAttribute("tabindex", "0");
    track.setAttribute("role", "group");
    track.setAttribute("aria-roledescription", "carousel");
    if (!track.id) track.id = `doc-carousel-${index}`;
    const heading = track.closest("section")?.querySelector("h1, h2");
    track.setAttribute("aria-label", heading ? heading.textContent.trim() : LABELS.region);

    const controls = document.createElement("div");
    controls.className = "doc-carousel__controls";

    const prev = document.createElement("button");
    prev.type = "button";
    prev.className = "doc-carousel__btn";
    prev.setAttribute("aria-label", LABELS.prev);
    prev.setAttribute("aria-controls", track.id);
    prev.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    const next = document.createElement("button");
    next.type = "button";
    next.className = "doc-carousel__btn";
    next.setAttribute("aria-label", LABELS.next);
    next.setAttribute("aria-controls", track.id);
    next.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    const dots = document.createElement("div");
    dots.className = "doc-carousel__dots";
    const dotButtons = items.map((item, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "doc-carousel__dot";
      dot.setAttribute("aria-label", `${LABELS.goTo} ${i + 1} / ${items.length}`);
      dot.addEventListener("click", () => scrollToItem(i));
      dots.appendChild(dot);
      return dot;
    });

    controls.append(prev, dots, next);
    wrapper.appendChild(controls);

    const behavior = () => (reduceMotion.matches ? "auto" : "smooth");
    function scrollToItem(i) {
      const target = items[Math.max(0, Math.min(i, items.length - 1))];
      track.scrollTo({ left: target.offsetLeft - items[0].offsetLeft, behavior: behavior() });
    }
    function currentIndex() {
      const origin = track.scrollLeft + items[0].offsetLeft;
      let best = 0;
      let bestDistance = Infinity;
      items.forEach((item, i) => {
        const distance = Math.abs(item.offsetLeft - origin);
        if (distance < bestDistance) {
          best = i;
          bestDistance = distance;
        }
      });
      return best;
    }
    function sync() {
      const i = currentIndex();
      const atStart = track.scrollLeft <= 6; /* tolérance : padding de la piste */
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
      prev.disabled = atStart;
      next.disabled = atEnd;
      dotButtons.forEach((dot, d) => {
        const active = atEnd ? d === items.length - 1 : d === i;
        dot.classList.toggle("is-active", active);
        if (active) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
    }

    prev.addEventListener("click", () => scrollToItem(currentIndex() - 1));
    next.addEventListener("click", () => scrollToItem(currentIndex() + 1));
    track.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        scrollToItem(currentIndex() + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        scrollToItem(currentIndex() - 1);
      }
    });

    let ticking = false;
    track.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(() => {
            sync();
            ticking = false;
          });
        }
      },
      { passive: true },
    );
    window.addEventListener("resize", sync, { passive: true });
    sync();
  });
}

function init() {
  initCarousels();
  initProgress();
  initTimelines();
  if (!reduceMotion.matches) initReveal();
  root.dataset.docReady = "true";
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
