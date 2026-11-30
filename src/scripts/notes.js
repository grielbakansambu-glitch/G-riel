/* G-RIEL IT Garden — page Notes : détail des semestres ISP, recherche et filtres.
   Données : src/data/isp-courses.json (43 supports PDF, chemins /assets/PDF/...). */
import ispCoursesData from "../data/isp-courses.json";

/* ================================
   OUVERTURE DU DÉTAIL D'UN SEMESTRE
   ================================ */
function openSemesterModal(semKey) {
    const container = document.getElementById('semesterDetailsContainer');
    const titleElement = document.getElementById('drawerTitle');
    const contentElement = document.getElementById('drawerContent');

    if (!container || !titleElement || !contentElement) return;

    if (!semKey) {
        container.style.display = 'none';
        return;
    }

    const data = ispCoursesData[semKey];
    if (!data) return;

    titleElement.innerText = data.title;

    let htmlList = '<ul class="drawer-course-list">';
    data.courses.forEach(c => {
        htmlList += `
            <li>
                <div class="course-info">
                    <span class="c-name">${c.name}</span>
                    <span class="c-teacher">Enseignant : ${c.teacher}</span>
                    <span class="c-source">Support : ${c.source}</span>
                </div>

                <div class="c-actions">
                    <span class="pdf-tag-label">PDF</span>
                    <a href="${c.pdf}" class="btn-consult-sm" target="_blank" rel="noopener">Voir</a>
                    <a href="${c.pdf}" class="btn-download-sm" download>Télécharger</a>
                </div>
            </li>
        `;
    });
    htmlList += '</ul>';

    contentElement.innerHTML = htmlList;
    container.style.display = 'block';

    container.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
    });
}

/* ================================
   RECHERCHE + FILTRAGE COMBINÉS
   ================================ */
document.addEventListener("DOMContentLoaded", () => {
    const searchInput = document.getElementById("notesSearchInput");
    const filterButtons = document.querySelectorAll(".cat-chip");
    const docCards = document.querySelectorAll(".doc-card");
    const semesterCards = document.querySelectorAll(".semester-card");

    let currentFilter = "all";
    let currentQuery = "";

    function applyFilters() {
        // Filtrage des cartes techniques
        docCards.forEach(card => {
            const text = card.textContent.toLowerCase();
            const categories = card.getAttribute("data-category") || "";

            const matchesSearch = text.includes(currentQuery);
            const matchesFilter =
                currentFilter === "all" ||
                categories
                    .toLowerCase()
                    .split(/\s+/)
                    .includes(currentFilter.toLowerCase());

            card.style.display = (matchesSearch && matchesFilter) ? "block" : "none";
        });

        // Filtrage des cartes de semestres ISP
        semesterCards.forEach(card => {
            const text = card.textContent.toLowerCase();

            const matchesSearch = text.includes(currentQuery);
            const matchesFilter =
                currentFilter === "all" ||
                currentFilter.toLowerCase() === "isp";

            card.style.display = (matchesSearch && matchesFilter) ? "block" : "none";
        });
    }

    if (searchInput) {
        searchInput.addEventListener("input", event => {
            currentQuery = event.target.value.toLowerCase().trim();
            applyFilters();
        });
    }

    filterButtons.forEach(button => {
        button.addEventListener("click", () => {
            filterButtons.forEach(btn => btn.classList.remove("active"));
            button.classList.add("active");

            currentFilter = button.getAttribute("data-filter") || "all";
            applyFilters();
        });
    });

    applyFilters();
});

/* ================================
   ANIMATION DES COMPTEURS AU SCROLL
   ================================ */

document.addEventListener("DOMContentLoaded", () => {
    const statsSection = document.getElementById("statsCounterSection");

    let animated = false;

    const animateCounters = () => {
        const counters = document.querySelectorAll(".stat-number");

        counters.forEach(counter => {
            const target = +counter.getAttribute("data-target");

            let count = 0;
            const speed = target / 30;

            const updateCount = () => {
                count += speed;

                if (count < target) {
                    counter.innerText = Math.ceil(count);
                    setTimeout(updateCount, 40);
                } else {
                    counter.innerText = target;
                }
            };

            updateCount();
        });
    };

    if (statsSection) {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting && !animated) {
                        animateCounters();
                        animated = true;
                    }
                });
            },
            { threshold: 0.5 }
        );

        observer.observe(statsSection);
    }
});

/* Handler appelé par les attributs onclick du contenu migré */
window.openSemesterModal = openSemesterModal;
