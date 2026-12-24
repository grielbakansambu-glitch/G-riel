// Un fournisseur = { keyName, probe, call }. En ajouter un ici suffit.

export class AIError extends Error {
  constructor(code, details = {}) {
    super(code);
    this.name = "AIError";
    this.code = code;
    this.details = details;
  }
}

export async function http(url, init, ms) {
  let r;

  try {
    r = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(ms),
    });

    const raw = await r.text();
    let data = null;

    try {
      data = raw ? JSON.parse(raw) : null;
    } catch {
      throw new AIError("malformed", {
        httpStatus: r.status,
        providerMessage: "Réponse JSON invalide du fournisseur",
      });
    }

    if (!r.ok) {
      const invalidKey = data?.error?.details?.some?.(
        (d) => d.reason === "API_KEY_INVALID",
      );

      const providerMessage =
        typeof data?.error?.message === "string"
          ? data.error.message.slice(0, 400)
          : "Le fournisseur n'a pas précisé son erreur.";

      throw new AIError(invalidKey ? "auth" : status(r.status), {
        httpStatus: r.status,
        providerMessage,
      });
    }

    return data;
  } catch (e) {
    if (e instanceof AIError) throw e;

    const code = e.name === "TimeoutError" ? "timeout" : "network";

    throw new AIError(code, {
      httpStatus: r?.status ?? null,
      providerMessage:
        code === "timeout"
          ? "Délai d'attente dépassé."
          : "Échec de communication avec le fournisseur.",
    });
  }
}

const status = (s) =>
  s === 401 || s === 403
    ? "auth"
    : s === 429
      ? "quota"
      : s >= 500
        ? "server"
        : "request";
const g = "https://generativelanguage.googleapis.com/v1beta";
const q = "https://api.groq.com/openai/v1";
export const providers = {
  gemini: {
    keyName: "GEMINI_API_KEY",
    probe: (model, key, ms) =>
      http(
        `${g}/models/${encodeURIComponent(model)}`,
        { headers: { "x-goog-api-key": key } },
        ms,
      ),
    async call({ model, key, system, prompt, ms }) {
      const d = await http(
        `${g}/interactions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key,
          },
          body: JSON.stringify({
            model,
            system_instruction: system,
            input: prompt,
            store: false,
          }),
        },
        ms,
      );
      const u = d?.usage,
        text = d?.steps
          ?.find((s) => s.type === "model_output")
          ?.content?.find((p) => p.type === "text")?.text;
      return {
        text,
        input: u?.total_input_tokens ?? null,
        output:
          u?.total_output_tokens != null
            ? u.total_output_tokens + (u.total_thought_tokens ?? 0)
            : null,
      };
    },
  },
  groq: {
    keyName: "GROQ_API_KEY",
    async probe(model, key, ms) {
      const d = await http(
        `${q}/models`,
        { headers: { Authorization: `Bearer ${key}` } },
        ms,
      );
      if (!d.data?.some((m) => m.id === model)) throw new AIError("request");
    },
    async call({ model, key, system, prompt, ms }) {
      const d = await http(
        `${q}/chat/completions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${key}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: system },
              { role: "user", content: prompt },
            ],
          }),
        },
        ms,
      );
      return {
        text: d?.choices?.[0]?.message?.content,
        input: d?.usage?.prompt_tokens ?? null,
        output: d?.usage?.completion_tokens ?? null,
      };
    },
  },
};
