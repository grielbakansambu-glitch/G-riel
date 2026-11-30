/**
 * Utilitaires i18n — routes réellement publiées.
 * Les routes sont découvertes automatiquement à partir de src/pages :
 * une page ajoutée (ou retirée) est prise en compte sans liste manuelle.
 */
import { EN_PENDING } from "./pages";

export const LOCALES = ["fr", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";

// Pages statiques uniquement (les routes dynamiques [param] ne sont pas résolues ici).
const pageModules = import.meta.glob("/src/pages/**/*.astro");

function fileToRoute(file: string): string | null {
  const rel = file.replace("/src/pages/", "").replace(/\.astro$/, "");
  if (rel.includes("[")) return null;
  const parts = rel.split("/").filter(Boolean);
  if (parts[parts.length - 1] === "index") parts.pop();
  if (parts.length === 0) return null; // redirection racine
  return "/" + parts.join("/") + "/";
}

const PUBLISHED = new Set(
  Object.keys(pageModules)
    .map(fileToRoute)
    .filter((r): r is string => r !== null),
);

export function withTrailingSlash(pathname: string): string {
  return pathname.endsWith("/") ? pathname : pathname + "/";
}

export function localeFromPath(pathname: string): Locale | undefined {
  const first = pathname.split("/").filter(Boolean)[0];
  return (LOCALES as readonly string[]).includes(first) ? (first as Locale) : undefined;
}

export function swapLocale(pathname: string, target: Locale): string | undefined {
  const current = localeFromPath(pathname);
  if (!current) return undefined;
  const rest = withTrailingSlash(pathname).slice(current.length + 1); // "/fr/xxx/" -> "/xxx/"
  return `/${target}${rest}`;
}

export function isPublished(pathname: string): boolean {
  return PUBLISHED.has(withTrailingSlash(pathname));
}

const EN_PENDING_ROUTES = new Set(EN_PENDING.map((slug) => `/${slug}/`));

/** Vrai si la page (quelle que soit la langue) n'a pas de traduction anglaise validée. */
export function isEnglishPending(pathname: string): boolean {
  const current = localeFromPath(pathname);
  if (!current) return false;
  return EN_PENDING_ROUTES.has(withTrailingSlash(pathname).slice(current.length + 1));
}

/** Alternatives linguistiques : uniquement les routes publiées ET traduites (validées). */
export function getAlternates(pathname: string): { hreflang: string; path: string }[] {
  if (isEnglishPending(pathname)) return [];
  const published = LOCALES.map((l) => ({ hreflang: l as string, path: swapLocale(pathname, l) })).filter(
    (a): a is { hreflang: string; path: string } => !!a.path && isPublished(a.path),
  );
  if (published.length < 2) return []; // pas d'hreflang sans alternative réelle
  const def = published.find((a) => a.hreflang === DEFAULT_LOCALE);
  return def ? [...published, { hreflang: "x-default", path: def.path }] : published;
}

/** Cible du sélecteur de langue : page équivalente si publiée, sinon accueil de la langue. */
export function getLanguageSwitchHref(pathname: string, target: Locale): string {
  const equivalent = swapLocale(pathname, target);
  return equivalent && isPublished(equivalent) ? equivalent : `/${target}/`;
}
