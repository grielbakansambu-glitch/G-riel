// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://griel-it-garden.pages.dev",
  i18n: {
    locales: ["fr", "en"],
    defaultLocale: "fr",
    routing: {
      prefixDefaultLocale: true,
    },
  },
});
