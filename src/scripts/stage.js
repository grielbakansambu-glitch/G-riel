/* G-RIEL IT Garden — Stage pédagogique : carrousel (navigation manuelle uniquement), filtre du planning, fenêtre du document original.
   Chaque fonctionnalité est conditionnée à la présence de ses éléments dans la page. */
document.addEventListener("DOMContentLoaded", () => {
  const carousels = document.querySelectorAll("[data-carousel]");

  carousels.forEach((carousel) => {
    const hero = carousel.closest(".stage-hero");
    if (!hero) return;

    const slides = Array.from(carousel.querySelectorAll("[data-slide]"));

    const indicators = Array.from(hero.querySelectorAll("[data-slide-to]"));

    const previousButton = hero.querySelector("[data-carousel-prev]");
    const nextButton = hero.querySelector("[data-carousel-next]");

    if (slides.length < 2) return;

    let currentIndex = slides.findIndex((slide) =>
      slide.classList.contains("is-active"),
    );

    if (currentIndex < 0) currentIndex = 0;

    let touchStartX = 0;

    function showSlide(index) {
      currentIndex = (index + slides.length) % slides.length;

      slides.forEach((slide, i) => {
        const active = i === currentIndex;

        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", String(!active));
      });

      indicators.forEach((indicator, i) => {
        const active = i === currentIndex;

        indicator.classList.toggle("is-active", active);
        indicator.setAttribute("aria-current", String(active));
        indicator.setAttribute("aria-pressed", String(active));
      });
    }

    function nextSlide() {
      showSlide(currentIndex + 1);
    }

    function previousSlide() {
      showSlide(currentIndex - 1);
    }

    nextButton?.addEventListener("click", nextSlide);
    previousButton?.addEventListener("click", previousSlide);

    indicators.forEach((indicator) => {
      indicator.addEventListener("click", () => {
        const index = Number(indicator.dataset.slideTo);

        if (index >= 0 && index < slides.length) {
          showSlide(index);
        }
      });
    });

    /* Flèches du clavier lorsque le carrousel a le focus. */
    hero.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") nextSlide();
      if (event.key === "ArrowLeft") previousSlide();
    });

    carousel.addEventListener(
      "touchstart",
      (event) => {
        touchStartX = event.changedTouches[0].screenX;
      },
      { passive: true },
    );

    carousel.addEventListener(
      "touchend",
      (event) => {
        const touchEndX = event.changedTouches[0].screenX;
        const distance = touchStartX - touchEndX;

        if (Math.abs(distance) > 50) {
          distance > 0 ? nextSlide() : previousSlide();
        }
      },
      { passive: true },
    );

    showSlide(currentIndex);
  });
});

// 1. Filtrage instantané conservant les lignes d'en-tête de section
const searchInput = document.getElementById("search-input");
searchInput?.addEventListener("input", function (e) {
  const query = e.target.value.toLowerCase().trim();
  const rows = document.querySelectorAll("#planning-table tbody tr");

  if (query === "") {
    rows.forEach((row) => row.classList.remove("hidden-row"));
    return;
  }

  rows.forEach((row) => {
    // Conserver toujours visibles les lignes de totaux et les en-têtes de section pour ne pas casser la structure
    if (
      row.classList.contains("section-row") ||
      row.classList.contains("total-row")
    ) {
      row.classList.remove("hidden-row");
      return;
    }

    const text = row.textContent.toLowerCase();
    if (text.includes(query)) {
      row.classList.remove("hidden-row");
    } else {
      row.classList.add("hidden-row");
    }
  });
});

// 2. Gestion de la fenêtre modale PNG
function openOriginalModal() {
  const modal = document.getElementById("original-modal");
  if (modal) modal.style.display = "flex";
}

function closeOriginalModal() {
  const modal = document.getElementById("original-modal");
  if (modal) modal.style.display = "none";
}

// Fermeture avec la touche Échap
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") {
    closeOriginalModal();
  }
});

// Fermeture en cliquant en dehors du contenu
document
  .getElementById("original-modal")
  ?.addEventListener("click", function (e) {
    if (e.target === this) {
      closeOriginalModal();
    }
  });

window.openOriginalModal = openOriginalModal;
window.closeOriginalModal = closeOriginalModal;
