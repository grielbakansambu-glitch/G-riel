/**
 * G-RIEL IT Garden — recherche Pagefind.
 * Le moteur est chargé à la demande, au premier usage de la recherche.
 */
let pagefindPromise;

async function getPagefind() {
  if (!pagefindPromise) {
    pagefindPromise = import(/* @vite-ignore */ "/pagefind/pagefind.js")
      .then(async (pagefind) => {
        await pagefind.init();
        return pagefind;
      })
      .catch((error) => {
        pagefindPromise = undefined;
        throw error;
      });
  }
  return pagefindPromise;
}

const form = document.querySelector("[data-search-form]");

if (form) {
  const input = form.querySelector("#site-search");
  const suggestions = form.querySelector("#search-suggestions");
  const isEnglish = document.documentElement.lang?.toLowerCase().startsWith("en");

  const labels = isEnglish
    ? {
        loading: "Searching…",
        empty: "No results found.",
        unavailable: "Search is not available yet. Build the site to generate its index.",
        noQuery: "Enter a word or phrase to search the Garden.",
        result: (count, query) => `${count} result${count === 1 ? "" : "s"} for “${query}”`,
        noMatch: (query) => `No results found for “${query}”.`,
      }
    : {
        loading: "Recherche en cours…",
        empty: "Aucun résultat trouvé.",
        unavailable: "La recherche n'est pas encore disponible. Compile le site pour générer son index.",
        noQuery: "Saisis un mot ou une expression pour explorer le Garden.",
        result: (count, query) => `${count} résultat${count > 1 ? "s" : ""} pour « ${query} »`,
        noMatch: (query) => `Aucun résultat trouvé pour « ${query} ».`,
      };

  let debounceTimer;
  let suggestionRequest = 0;

  function closeSuggestions() {
    suggestionRequest += 1;
    suggestions.hidden = true;
    suggestions.replaceChildren();
    input.setAttribute("aria-expanded", "false");
  }

  function showSuggestionStatus(message) {
    const status = document.createElement("div");
    status.className = "search-suggestion-status";
    status.textContent = message;
    suggestions.replaceChildren(status);
    suggestions.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }

  function addHighlightedText(target, text, query) {
    const tokens = [...new Set(
      query.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []
    )].sort((a, b) => b.length - a.length);

    if (!tokens.length) {
      target.textContent = text;
      return;
    }

    const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`(${tokens.map(escapeRegExp).join("|")})`, "giu");
    let cursor = 0;

    for (const match of text.matchAll(pattern)) {
      const index = match.index ?? 0;
      if (index > cursor) target.append(document.createTextNode(text.slice(cursor, index)));

      const mark = document.createElement("mark");
      mark.textContent = match[0];
      target.append(mark);
      cursor = index + match[0].length;
    }

    if (cursor < text.length) target.append(document.createTextNode(text.slice(cursor)));
  }

  function resultTitle(data) {
    return data.meta?.title || data.url || (isEnglish ? "Untitled page" : "Page sans titre");
  }

  function resultExcerpt(data) {
    return data.plain_excerpt || (data.excerpt || "").replace(/<[^>]*>/g, "");
  }

  function renderSuggestions(items, query) {
    const fragment = document.createDocumentFragment();

    for (const data of items) {
      if (!data?.url) continue;

      const link = document.createElement("a");
      link.className = "search-suggestion";
      link.href = data.url;
      link.setAttribute("role", "option");

      const title = document.createElement("strong");
      title.textContent = resultTitle(data);

      const excerpt = document.createElement("span");
      addHighlightedText(excerpt, resultExcerpt(data), query);

      link.append(title, excerpt);
      fragment.append(link);
    }

    if (!fragment.childNodes.length) {
      showSuggestionStatus(labels.empty);
      return;
    }

    suggestions.replaceChildren(fragment);
    suggestions.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }

  async function updateSuggestions(query) {
    const requestId = ++suggestionRequest;
    try {
      const pagefind = await getPagefind();
      const search = await pagefind.search(query);
      const items = await Promise.all(
        search.results.slice(0, 5).map((result) => result.data())
      );
      if (requestId !== suggestionRequest || input.value.trim() !== query) return;
      renderSuggestions(items, query);
    } catch {
      if (requestId !== suggestionRequest) return;
      showSuggestionStatus(labels.unavailable);
    }
  }

  input.addEventListener("input", () => {
    window.clearTimeout(debounceTimer);
    const query = input.value.trim();

    if (query.length < 2) {
      closeSuggestions();
      return;
    }

    showSuggestionStatus(labels.loading);
    debounceTimer = window.setTimeout(() => updateSuggestions(query), 180);
  });

  input.addEventListener("focus", () => {
    const query = input.value.trim();
    if (query.length >= 2) updateSuggestions(query);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeSuggestions();
    } else if (event.key === "ArrowDown" && !suggestions.hidden) {
      const firstLink = suggestions.querySelector("a");
      if (firstLink) {
        event.preventDefault();
        firstLink.focus();
      }
    }
  });

  form.addEventListener("submit", (event) => {
    if (!input.value.trim()) {
      event.preventDefault();
      input.focus();
    }
  });

  document.addEventListener("pointerdown", (event) => {
    if (!form.contains(event.target)) closeSuggestions();
  });

  /* Page complète des résultats */
  const resultsHost = document.querySelector("[data-search-results]");

  if (resultsHost) {
    const status = document.querySelector("[data-search-status]");
    const query = new URLSearchParams(window.location.search).get("q")?.trim() ?? "";
    if (query) input.value = query;

    if (!query) {
      status.textContent = labels.noQuery;
    } else {
      status.textContent = labels.loading;

      (async () => {
        try {
          const pagefind = await getPagefind();
          const search = await pagefind.search(query);

          if (!search.results.length) {
            status.textContent = labels.noMatch(query);
            return;
          }

          const items = await Promise.all(search.results.map((result) => result.data()));
          const validItems = items.filter((data) => data?.url);
          const fragment = document.createDocumentFragment();

          for (const data of validItems) {
            const article = document.createElement("article");
            article.className = "search-result";

            const link = document.createElement("a");
            link.className = "search-result-title";
            link.href = data.url;
            link.textContent = resultTitle(data);

            const excerpt = document.createElement("p");
            excerpt.className = "search-result-excerpt";
            addHighlightedText(excerpt, resultExcerpt(data), query);

            article.append(link, excerpt);
            fragment.append(article);
          }

          resultsHost.replaceChildren(fragment);
          status.textContent = labels.result(validItems.length, query);
        } catch {
          status.textContent = labels.unavailable;
        }
      })();
    }
  }
}
