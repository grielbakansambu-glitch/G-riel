const initGenesisCarousel = () => {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const carousels = Array.from(
    document.querySelectorAll("[data-genesis-carousel]"),
  );
  if (!carousels.length) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  carousels.forEach((root) => {
    if (!(root instanceof HTMLElement)) return;
    if (root.dataset.genesisCarouselBound === "true") return;

    const stage = root.querySelector("[data-carousel-stage]");
    const slides = Array.from(root.querySelectorAll("[data-slide]")).filter(
      (el) => el instanceof HTMLElement,
    );
    const prevBtn = root.querySelector("[data-carousel-prev]");
    const nextBtn = root.querySelector("[data-carousel-next]");
    const dotsContainer = root.querySelector("[data-carousel-dots]");
    const counter = root.querySelector("[data-carousel-counter]");

    if (!stage || slides.length < 2) return;
    root.dataset.genesisCarouselBound = "true";
    if (!stage.id) stage.id = "gn-generations-stage";

    const rawDelay = Number(root.dataset.interval);
    const intervalMs =
      Number.isFinite(rawDelay) && rawDelay >= 2000 ? rawDelay : 7000;

    const rawThreshold = Number(root.dataset.swipeThreshold);
    const swipeThreshold =
      Number.isFinite(rawThreshold) && rawThreshold >= 24 ? rawThreshold : 48;

    let currentIndex = 0;
    let timerId;
    let pointerInside = false;
    let focusInside = false;
    let startX = null;
    let startY = null;
    let paused = false;
    const pauseBtn = root.querySelector("[data-carousel-pause]");

    const dotButtons = [];

    const updateSlideAccess = (slide, active) => {
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
      if ("inert" in slide) {
        slide.inert = !active;
      }

      const interactiveEls = slide.querySelectorAll(
        'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      interactiveEls.forEach((node) => {
        if (!(node instanceof HTMLElement)) return;
        if (active) {
          if (node.dataset.savedTabindex !== undefined) {
            node.setAttribute("tabindex", node.dataset.savedTabindex);
            delete node.dataset.savedTabindex;
          } else {
            node.removeAttribute("tabindex");
          }
        } else {
          const prevTab = node.getAttribute("tabindex");
          if (prevTab !== null && node.dataset.savedTabindex === undefined) {
            node.dataset.savedTabindex = prevTab;
          }
          node.setAttribute("tabindex", "-1");
        }
      });
    };

    if (dotsContainer instanceof HTMLElement) {
      dotsContainer.replaceChildren();
      slides.forEach((slide, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "genesis-carousel__dot";
        const label = slide.dataset.label || String(idx + 1).padStart(2, "0");
        btn.textContent = label;
        const language = root.closest("[lang]")?.getAttribute("lang");
        btn.setAttribute(
          "aria-label",
          language === "en" ? `Show generation ${label}` : `Afficher la génération ${label}`,
        );
        btn.setAttribute("aria-controls", stage.id);
        btn.addEventListener("click", () => {
          selectSlide(idx, true);
          btn.focus();
        });
        dotsContainer.appendChild(btn);
        dotButtons.push(btn);
      });
    }

    const clearTimer = () => {
      if (timerId !== undefined) {
        window.clearInterval(timerId);
        timerId = undefined;
      }
    };

    const shouldAutoplay = () =>
      !paused &&
      !reducedMotion.matches &&
      !document.hidden &&
      !pointerInside &&
      !focusInside &&
      slides.length > 1;

    const scheduleTimer = () => {
      clearTimer();
      if (!shouldAutoplay()) return;

      timerId = window.setInterval(() => {
        selectSlide(currentIndex + 1, false);
      }, intervalMs);
    };

    const selectSlide = (targetIdx, resetTimer) => {
      const total = slides.length;
      currentIndex = ((targetIdx % total) + total) % total;
      // Announce manual changes only, and keep focus from being lost in a hidden slide.
      stage.setAttribute("aria-live", resetTimer ? "polite" : "off");
      const focused = document.activeElement;
      const moveFocus =
        dotButtons.includes(focused) ||
        (stage.contains(focused) && !slides[currentIndex].contains(focused));

      slides.forEach((slide, idx) => {
        updateSlideAccess(slide, idx === currentIndex);
      });

      dotButtons.forEach((dot, idx) => {
        const active = idx === currentIndex;
        dot.setAttribute("aria-current", active ? "true" : "false");
      });

      if (counter instanceof HTMLElement) {
        const cur = String(currentIndex + 1).padStart(2, "0");
        const tot = String(total).padStart(2, "0");
        counter.textContent = `${cur} / ${tot}`;
      }

      if (moveFocus) dotButtons[currentIndex]?.focus();

      // A manual choice stops the automatic rotation; the Play button resumes it.
      if (resetTimer) {
        paused = true;
        syncPause();
        clearTimer();
      }
    };

    if (prevBtn instanceof HTMLButtonElement) {
      prevBtn.addEventListener("click", () => {
        selectSlide(currentIndex - 1, true);
      });
    }

    if (nextBtn instanceof HTMLButtonElement) {
      nextBtn.addEventListener("click", () => {
        selectSlide(currentIndex + 1, true);
      });
    }

    root.addEventListener("keydown", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        selectSlide(currentIndex - 1, true);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        selectSlide(currentIndex + 1, true);
      } else if (event.key === "Home") {
        event.preventDefault();
        selectSlide(0, true);
      } else if (event.key === "End") {
        event.preventDefault();
        selectSlide(slides.length - 1, true);
      }
    });

    root.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      pointerInside = true;
      clearTimer();
    });

    root.addEventListener("pointerleave", () => {
      pointerInside = false;
      scheduleTimer();
    });

    root.addEventListener("focusin", () => {
      focusInside = true;
      clearTimer();
    });

    root.addEventListener("focusout", (event) => {
      const nextEl = event.relatedTarget;
      if (!(nextEl instanceof Node) || !root.contains(nextEl)) {
        focusInside = false;
        scheduleTimer();
      }
    });

    stage.addEventListener(
      "touchstart",
      (event) => {
        if (event.touches.length !== 1) return;
        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
      },
      { passive: true },
    );

    stage.addEventListener(
      "touchend",
      (event) => {
        if (startX === null || startY === null) return;
        const touch = event.changedTouches[0];
        if (!touch) return;

        const dx = touch.clientX - startX;
        const dy = touch.clientY - startY;
        startX = null;
        startY = null;

        if (Math.abs(dx) >= swipeThreshold && Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0) {
            selectSlide(currentIndex + 1, true);
          } else {
            selectSlide(currentIndex - 1, true);
          }
        }
      },
      { passive: true },
    );

    const onVisibility = () => {
      if (document.hidden) clearTimer();
      else scheduleTimer();
    };

    const syncPause = () => {
      if (!(pauseBtn instanceof HTMLButtonElement)) return;
      pauseBtn.hidden = reducedMotion.matches;
      pauseBtn.textContent = paused ? pauseBtn.dataset.play : pauseBtn.dataset.pause;
      pauseBtn.setAttribute("aria-pressed", String(paused));
    };
    pauseBtn?.addEventListener("click", () => {
      paused = !paused;
      syncPause();
      scheduleTimer();
    });
    syncPause();

    const onMotionPref = () => {
      syncPause();
      if (reducedMotion.matches) clearTimer();
      else scheduleTimer();
    };

    const onBeforeSwap = () => {
      clearTimer();
      document.removeEventListener("visibilitychange", onVisibility);
      if (typeof reducedMotion.removeEventListener === "function") {
        reducedMotion.removeEventListener("change", onMotionPref);
      } else {
        reducedMotion.removeListener?.(onMotionPref);
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    if (typeof reducedMotion.addEventListener === "function") {
      reducedMotion.addEventListener("change", onMotionPref);
    } else {
      reducedMotion.addListener?.(onMotionPref);
    }
    document.addEventListener("astro:before-swap", onBeforeSwap, {
      once: true,
    });

    selectSlide(0, false);
    scheduleTimer();
  });
};

if (typeof document !== "undefined") {
  document.addEventListener("astro:page-load", initGenesisCarousel);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initGenesisCarousel, {
      once: true,
    });
  } else {
    initGenesisCarousel();
  }
}

/**
 * Progressive reveal on scroll.
 * Elements are visible by default if IntersectionObserver is unavailable,
 * and reduced-motion users never receive entrance animations.
 */
const initGenesisReveal = () => {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const targets = Array.from(
    document.querySelectorAll(".genesis-page .gn-reveal, .genesis-page .gn-reveal-group"),
  );
  if (!targets.length) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedMotion.matches || !("IntersectionObserver" in window)) {
    targets.forEach((target) => target.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      currentObserver.unobserve(entry.target);
    });
  }, {
    root: null,
    rootMargin: "0px 0px -9% 0px",
    threshold: 0.12,
  });

  targets.forEach((target) => {
    if (target.classList.contains("is-visible")) return;
    observer.observe(target);
  });

  document.addEventListener("astro:before-swap", () => observer.disconnect(), {
    once: true,
  });
};


if (typeof document !== "undefined") {
  document.addEventListener("astro:page-load", initGenesisReveal);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initGenesisReveal, { once: true });
  } else {
    initGenesisReveal();
  }
}
