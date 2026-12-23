(() => {
  const el = (tag, text, props) => Object.assign(document.createElement(tag), { textContent: text ?? "" }, props);
  const ERR = { missing_key: "Clé absente", auth: "Clé refusée", quota: "Quota atteint", timeout: "Délai dépassé", network: "Réseau", server: "Panne du fournisseur", request: "Modèle ou requête refusé", empty: "Réponse vide", malformed: "Réponse illisible", ok: "Clé et modèle acceptés" };
  const table = (rows) => { const t = el("table"); for (const r of rows) { const tr = t.insertRow(); r.forEach((c) => (tr.insertCell().textContent = c)); } return t; };
  async function call(path, method = "GET", body) {
    const r = await fetch("/api/admin/ai" + path, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) }).catch(() => { throw new Error("Réseau indisponible"); });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error?.message ?? "Service indisponible");
    return d;
  }
  const form = $("config");
  async function load() {
    say("Chargement…");
    try {
      const { config: c, keys, rows, owner, truncated } = await call("?days=" + $("days").value);
      say(truncated ? "Limité aux 1000 événements les plus récents." : "");
      if (!c) return say("Configuration absente : exécutez la migration 004.");
      const both = [["Principal", c.primary, true], ["Secondaire", c.secondary, c.secondary.enabled]];
      $("providers").replaceChildren(table(both.map(([role, p, on]) => {
        const last = rows.find((r) => r.provider === p.provider);
        return [`${role} : ${p.provider}`, p.model, !on ? "Désactivé" : !keys[p.provider] ? "Clé absente" : !last ? "Aucun appel sur la période" : `Dernier appel ${last.ok ? "réussi" : "échoué"} le ${new Date(last.created_at).toLocaleString("fr-FR")}`];
      })));
      $("test").hidden = !owner;
      const ids = new Set(rows.map((r) => r.request_id)), ok = new Set(rows.filter((r) => r.ok).map((r) => r.request_id));
      const avg = rows.length ? Math.round(rows.reduce((n, r) => n + r.latency_ms, 0) / rows.length) + " ms" : "—";
      let cost = 0, priced = 0, billable = rows.filter((r) => r.ok);
      for (const r of billable) {
        const p = [c.primary, c.secondary].find((x) => x.provider === r.provider && x.model === r.model);
        if (p?.price_in != null && p.price_out != null && r.input_tokens != null && r.output_tokens != null) { cost += (r.input_tokens * p.price_in + r.output_tokens * p.price_out) / 1e6; priced++; }
      }
      $("stats").replaceChildren(rows.length ? table([["Requêtes", ids.size], ["Sans réponse", ids.size - ok.size], ["Appels en erreur", rows.filter((r) => !r.ok).length], ["Basculements vers le secondaire", rows.filter((r) => r.fallback).length], ["Temps de réponse moyen par appel", avg], ["Coût estimé (USD)", priced ? `${cost.toFixed(4)} sur ${priced}/${billable.length} réponses` : "Non calculable"]]) : el("p", "Aucune requête sur la période."));
      $("events").replaceChildren(rows.length ? table(rows.slice(0, 50).map((r) => [new Date(r.created_at).toLocaleString("fr-FR"), r.provider + (r.fallback ? " (secours)" : ""), r.model, r.ok ? "Réussi" : ERR[r.error_code] ?? r.error_code, r.latency_ms + " ms"])) : el("p", "Aucun événement."));
      const field = (label, name, value, type = "text") => { const l = el("label", label); l.append(el("input", "", { name, type, value: value ?? "", step: "any", disabled: !owner, required: !name.startsWith("price") })); return l; };
      const on = el("input", "", { type: "checkbox", name: "enabled", checked: c.secondary.enabled, disabled: !owner }), check = el("label", "Activer le secondaire "); check.append(on);
      form.replaceChildren(...both.flatMap(([role, p], i) => [field(`Modèle ${role.toLowerCase()} (${p.provider})`, "model" + i, p.model), field(`Prix entrée, USD par million (${p.provider}, facultatif)`, "price_in" + i, p.price_in, "number"), field("Prix sortie, USD par million", "price_out" + i, p.price_out, "number")]), check, field("Délai maximal (ms)", "timeout_ms", c.timeout_ms, "number"), field("Requêtes maximales par jour (UTC)", "daily_limit", c.daily_limit, "number"), ...(owner ? [el("button", "Enregistrer")] : []));
    } catch (e) { say(e.message); }
  }
  form.onsubmit = async (e) => {
    e.preventDefault();
    const f = form.elements, num = (n) => (f[n].value === "" ? null : Number(f[n].value));
    const side = (i) => ({ model: f["model" + i].value.trim(), price_in: num("price_in" + i), price_out: num("price_out" + i) });
    try { await call("", "PUT", { primary: side(0), secondary: { ...side(1), enabled: f.enabled.checked }, timeout_ms: num("timeout_ms"), daily_limit: num("daily_limit") }); await load(); say("Configuration enregistrée."); }
    catch (err) { say(err.message); }
  };
  $("test").onclick = async () => {
    say("Vérification…");
    try { say((await call("/test", "POST")).results.map((r) => `${r.provider} : ${ERR[r.state]}`).join(" · ")); }
    catch (e) { say(e.message); }
  };
  $("days").onchange = load;
  load();
})();
