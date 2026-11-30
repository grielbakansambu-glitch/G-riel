/* Enregistrement du service worker (production uniquement, contexte sécurisé). */
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((error) => {
      console.warn("G-RIEL IT Garden : enregistrement du service worker impossible", error);
    });
  });
}
