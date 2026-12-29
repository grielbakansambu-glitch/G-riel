/* ==========================================================================
   G-RIEL IT Garden - Script Interactif des Laboratoires
   labs.js - v2.0
   ========================================================================== */

/* Langue de la page (<html lang>) : libellés visibles localisés (FR/EN). */
const GI_EN = (document.documentElement.lang || "fr").startsWith("en");



import { openFeedback } from "./feedback-form.js";

/* ==========================================================================
   INITIALISATION
   ========================================================================== */

document.addEventListener("DOMContentLoaded", async () => {

    // Fonctionnalités existantes
    initReadingProgress();
    initActiveSidebar();
    initCopyButtons();
    initBackToTop();
    initImageLightbox();
    initLabV2();
});


/* ==========================================================================
   1. BARRE DE PROGRESSION
   ========================================================================== */

function initReadingProgress() {

    let progressBar = document.getElementById('reading-progress');

    if (!progressBar) {

        progressBar = document.createElement('div');
        progressBar.id = 'reading-progress';

        document.body.prepend(progressBar);
    }

    window.addEventListener('scroll', () => {

        const winScroll =
            document.documentElement.scrollTop;

        const height =
            document.documentElement.scrollHeight -
            document.documentElement.clientHeight;

        const scrolled =
            height > 0
                ? (winScroll / height) * 100
                : 0;

        progressBar.style.width =
            scrolled + '%';
    });
}


/* ==========================================================================
   2. SOMMAIRE ACTIF
   ========================================================================== */

function initActiveSidebar() {

    const sections =
        document.querySelectorAll('section[id]');

    const navLinks =
        document.querySelectorAll('.lab-sidebar a');

    if (
        sections.length === 0 ||
        navLinks.length === 0
    ) {
        return;
    }

    const observerOptions = {

        root: null,

        rootMargin:
            '-20% 0px -60% 0px',

        threshold: 0
    };

    const observer =
        new IntersectionObserver(
            (entries) => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {

                        const id =
                            entry.target.getAttribute('id');

                        navLinks.forEach(link => {

                            link.classList.remove('active');

                            if (
                                link.getAttribute('href') ===
                                `#${id}`
                            ) {
                                link.classList.add('active');
                            }

                        });
                    }

                });

            },
            observerOptions
        );

    sections.forEach(section =>
        observer.observe(section)
    );
}


/* ==========================================================================
   3. COPIE DU CODE
   ========================================================================== */

function initCopyButtons() {

    const copyButtons =
        document.querySelectorAll('.copy-btn');

    copyButtons.forEach(button => {

        button.addEventListener('click', () => {

            const codeWrapper =
                button.closest('.code-wrapper');

            const codeBlock =
                codeWrapper
                    ? codeWrapper.querySelector('pre code, pre')
                    : null;

            if (!codeBlock) return;

            const textToCopy =
                codeBlock.innerText;

            navigator.clipboard
                .writeText(textToCopy)
                .then(() => {

                    const originalText =
                        button.innerText;

                    button.innerText =
                        (GI_EN ? '✅ Copied!' : '✅ Copié !');

                    button.style.backgroundColor =
                        '#10b981';

                    button.style.borderColor =
                        '#10b981';

                    button.style.color =
                        '#ffffff';

                    setTimeout(() => {

                        button.innerText =
                            originalText;

                        button.style.backgroundColor =
                            '';

                        button.style.borderColor =
                            '';

                        button.style.color =
                            '';

                    }, 2000);

                })
                .catch(error => {

                    console.error(
                        'Erreur lors de la copie :',
                        error
                    );

                });
        });
    });
}


/* ==========================================================================
   4. RETOUR EN HAUT
   ========================================================================== */

function initBackToTop() {

    if (
        document.querySelector('.back-to-top-btn')
    ) {
        return;
    }

    const backToTopBtn =
        document.createElement('button');

    backToTopBtn.innerText = '↑';

    backToTopBtn.setAttribute(
        'aria-label',
        GI_EN ? 'Back to top' : 'Retour en haut'
    );

    backToTopBtn.className =
        'back-to-top-btn';

    Object.assign(
        backToTopBtn.style,
        {
            position: 'fixed',
            bottom: '2rem',
            right: '2rem',
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: 'var(--color-brand-blue)',
            color: '#ffffff',
            border: 'none',
            fontSize: '1.2rem',
            cursor: 'pointer',
            display: 'none',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: '999',
            transition: 'opacity 0.3s, transform 0.3s'
        }
    );

    document.body.appendChild(
        backToTopBtn
    );

    window.addEventListener('scroll', () => {

        backToTopBtn.style.display =
            window.scrollY > 400
                ? 'flex'
                : 'none';

    });

    backToTopBtn.addEventListener(
        'click',
        () => {

            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });

        }
    );
}


/* ==========================================================================
   5. LIGHTBOX
   ========================================================================== */

function initImageLightbox() {

    const images =
        document.querySelectorAll(
            '.lab-image-container img'
        );

    images.forEach(img => {

        img.style.cursor = 'zoom-in';

        img.addEventListener('click', () => {

            if (
                document.querySelector(
                    '.lab-lightbox'
                )
            ) {
                return;
            }

            const overlay =
                document.createElement('div');

            overlay.className =
                'lab-lightbox';

            Object.assign(
                overlay.style,
                {
                    position: 'fixed',
                    top: '0',
                    left: '0',
                    width: '100vw',
                    height: '100vh',
                    backgroundColor:
                        'rgba(0, 0, 0, 0.85)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: '2000',
                    cursor: 'zoom-out',
                    padding: '2rem'
                }
            );

            const zoomedImg =
                document.createElement('img');

            zoomedImg.src =
                img.src;

            zoomedImg.alt =
                img.alt;

            Object.assign(
                zoomedImg.style,
                {
                    maxWidth: '90%',
                    maxHeight: '90%',
                    borderRadius: '8px',
                    boxShadow:
                        '0 10px 30px rgba(0,0,0,0.5)'
                }
            );

            overlay.appendChild(
                zoomedImg
            );

            document.body.appendChild(
                overlay
            );

            overlay.addEventListener(
                'click',
                () => overlay.remove()
            );
        });
    });

    document.addEventListener(
        "keydown",
        e => {

            if (e.key === "Escape") {

                document
                    .querySelector(
                        ".lab-lightbox"
                    )
                    ?.remove();

            }

        }
    );
}


/* ==========================================================================
   8. TÉLÉCHARGEMENT DE SCRIPT
   ========================================================================== */

function downloadScript(
    filename = "script.sh",
    content = "#!/bin/bash\n# G-RIEL IT Garden"
) {

    const element =
        document.createElement('a');

    const file =
        new Blob(
            [content],
            { type: 'text/plain' }
        );

    element.href =
        URL.createObjectURL(file);

    element.download =
        filename;

    document.body.appendChild(
        element
    );

    element.click();

    document.body.removeChild(
        element
    );
}


/* Bouton « Donner une remarque » du contenu migré */
window.openModal = () => openFeedback("lab");
window.downloadScript = downloadScript;

/* Laboratoires V2 (.lx) : section active, remarque, plein écran */
function initLabV2() {
    const root = document.querySelector('.lx');
    if (!root) return;
    const sections = [...root.querySelectorAll('.lx-content section[id]')];
    const links = [...root.querySelectorAll('a[href^="#"]')];
    let current;
    const update = () => {
        const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
        const active = atEnd ? sections.at(-1) : sections.filter(s => s.getBoundingClientRect().top < 180).at(-1) || sections[0];
        if (!active || active.id === current) return;
        current = active.id;
        links.forEach(a => {
            const on = a.hash === '#' + current;
            a.classList.toggle('active', on);
            on ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current');
            const bar = a.closest('.lx-tabs');
            if (on && bar) bar.scrollTo({ left: a.offsetLeft - 24, behavior: 'smooth' });
        });
    };
    addEventListener('scroll', update, { passive: true });
    update();
    root.querySelector('[data-lx-feedback]')?.addEventListener('click', () => openFeedback('lab'));
    root.querySelectorAll('[data-lx-zoom]').forEach(button => button.addEventListener('click', () => {
        const dialog = Object.assign(document.createElement('dialog'), { className: 'lx-dialog' });
        const close = Object.assign(document.createElement('button'), { textContent: GI_EN ? 'Close' : 'Fermer', onclick: () => dialog.close() });
        dialog.append(button.closest('.lx-panel').querySelector('.lx-flow').cloneNode(true), close);
        dialog.addEventListener('close', () => dialog.remove());
        root.append(dialog);
        dialog.showModal();
    }));
}
