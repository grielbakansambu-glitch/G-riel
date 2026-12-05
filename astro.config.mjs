// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://g-riel.pages.dev",
  i18n: {
    locales: ["fr", "en"],
    defaultLocale: "fr",
    routing: {
      prefixDefaultLocale: true,
    },
  },
});
