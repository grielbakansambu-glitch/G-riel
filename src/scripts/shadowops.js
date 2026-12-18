// Carrousel des membres de 0x430 Shadow Ops.
// La barre de progression (animation CSS) sert de minuteur.
function initShadowOps() {
  document.querySelectorAll("[data-shadowops-carousel]:not(.is-ready)").forEach((root) => {
    const q = (s) => root.querySelector(s);
    const slides = [...root.querySelectorAll("[data-member]")];
    const bar = q(".so-progress span"), count = q("[data-count]"), toggle = q("[data-toggle]");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const hold = { hover: false, focus: false, away: false };
    let active = 0;
    let playing = !reduce.matches;

    const refresh = () => {
      root.classList.toggle("is-playing", playing);
      root.classList.toggle("is-held", Object.values(hold).some(Boolean) || document.hidden);
      toggle.setAttribute("aria-label", toggle.dataset[playing ? "pause" : "play"]);
      count.setAttribute("aria-live", playing ? "off" : "polite");
    };
    const show = (i) => {
      active = (i + slides.length) % slides.length;
      const total = slides.length, half = total / 2;
      slides.forEach((slide, n) => {
        // écart circulaire au membre actif, de -6 à +5
        const d = ((n - active + total + half) % total) - half;
        const far = Math.abs(d) > 2;
        const y = d === 0 ? "0px" : `calc(${Math.sign(d)} * var(--y${Math.min(Math.abs(d), 2)}))`;
        slide.style.setProperty("--y", y);
        slide.classList.toggle("is-active", d === 0);
        slide.classList.toggle("is-far", far);
      });
      const name = document.createElement("span");
      name.className = "so-name";
      name.textContent = slides[active].querySelector("h3").textContent;
      count.replaceChildren(name, ` ${active + 1} / ${total}`);
      bar.style.animation = "none";
      void bar.offsetWidth; // relance la progression
      bar.style.animation = "";
    };

    let dragged = false;
    slides.forEach((slide, i) => slide.addEventListener("click", () => { if (!dragged) show(i); }));

    q("[data-prev]").addEventListener("click", () => show(active - 1));
    q("[data-next]").addEventListener("click", () => show(active + 1));
    toggle.addEventListener("click", () => {
      playing = !playing;
      // un appui sur « Lecture » doit démarrer malgré le focus ou le survol
      hold.focus = hold.hover = false;
      refresh();
    });
    bar.addEventListener("animationend", () => show(active + 1));

    root.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { hold.hover = true; refresh(); } });
    root.addEventListener("pointerleave", () => { hold.hover = false; refresh(); });
    root.addEventListener("focusin", (e) => { hold.focus = e.target.matches(":focus-visible"); refresh(); });
    root.addEventListener("focusout", (e) => { if (!root.contains(e.relatedTarget)) { hold.focus = false; refresh(); } });
    root.addEventListener("keydown", (e) => {
      if (e.key.startsWith("Arrow")) e.preventDefault();
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") show(active - 1);
      if (e.key === "ArrowRight" || e.key === "ArrowDown") show(active + 1);
    });

    let startX = null;
    const stage = q(".so-slides");
    stage.addEventListener("pointerdown", (e) => { startX = e.clientX; dragged = false; });
    stage.addEventListener("pointerup", (e) => {
      const dx = startX === null ? 0 : e.clientX - startX;
      dragged = Math.abs(dx) > 50;
      if (dragged) show(active - Math.sign(dx));
      startX = null;
    });

    new IntersectionObserver(([entry]) => { hold.away = !entry.isIntersecting; refresh(); }).observe(root);
    document.addEventListener("visibilitychange", refresh);
    reduce.addEventListener("change", () => { playing = !reduce.matches; refresh(); });

    root.classList.add("is-ready");
    q(".so-controls").hidden = false;
    show(0);
    refresh();
  });
}

initShadowOps();
document.addEventListener("astro:page-load", initShadowOps);
