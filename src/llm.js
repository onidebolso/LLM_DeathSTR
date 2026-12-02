// Única função que conversa com a LLM. O resto do app só chama chamarLLM().
const URL = process.env.LLM_URL ?? "https://openrouter.ai/api/v1/chat/completions";
const MODELO = process.env.LLM_MODELO ?? "openrouter/free";
const CHAVE = process.env.OPENROUTER_API_KEY ?? "";
const OLLAMA_NATIVO = URL.includes("/api/chat");

export async function chamarLLM(mensagens, { temperatura = 0.7, maxTokens = 400 } = {}) {
  const corpo = OLLAMA_NATIVO
    ? {
        model: MODELO,
        messages: mensagens,
        stream: false,
        think: false,
        options: { temperature: temperatura, num_predict: maxTokens },
      }
    : {
        model: MODELO,
        messages: mensagens,
        temperature: temperatura,
        max_tokens: maxTokens,
      };

  const r = await fetch(URL, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${CHAVE}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(corpo),
  });

  if (!r.ok) {
    throw new Error(`LLM respondeu ${r.status}: ${await r.text()}`);
  }

  const dados = await r.json();

  const tokens = OLLAMA_NATIVO
    ? { prompt_tokens: dados.prompt_eval_count, completion_tokens: dados.eval_count }
    : (dados.usage ?? {});
  const uso = {
    entrada: Number.isFinite(tokens.prompt_tokens) ? tokens.prompt_tokens : null,
    saida: Number.isFinite(tokens.completion_tokens) ? tokens.completion_tokens : null,
  };
  console.log(
    `[tokens] entrada ${uso.entrada ?? "?"} | saída ${uso.saida ?? "?"} | modelo ${dados.model ?? MODELO}`
  );

  const conteudo = OLLAMA_NATIVO
    ? dados.message?.content
    : dados.choices?.[0]?.message?.content;
  if (typeof conteudo !== "string" || !conteudo.trim()) {
    throw new Error("A LLM retornou uma resposta vazia.");
  }

  return { conteudo, uso };
}
