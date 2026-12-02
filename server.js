// Servidor HTTP sem dependências: só módulos do próprio Node.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { classificar, JOGOS } from "./src/triagem.js";
import { responder } from "./src/resposta.js";

const PORTA = process.env.PORTA ?? 3000;
const LIMITE_TEXTO = 1000; // caracteres: texto grande = muitos tokens

if (!process.env.OPENROUTER_API_KEY && !process.env.LLM_URL?.includes("localhost")) {
  console.warn("Aviso: OPENROUTER_API_KEY não definida. Configure .env ou use o Ollama local.");
}

const pagina = await readFile(new URL("./public/index.html", import.meta.url));

const servidor = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(pagina);
  }

  if (req.method === "POST" && req.url === "/api/chamado") {
    try {
      let corpo;
      try {
        corpo = JSON.parse(await lerCorpo(req));
      } catch {
        return enviarJSON(res, 400, { erro: "Envie um JSON válido." });
      }
      const { sessao, jogo, texto } = corpo ?? {};
      if (typeof sessao !== "string" || !sessao.trim() || typeof texto !== "string" || !texto.trim()) {
        return enviarJSON(res, 400, { erro: "Envie sessao e texto." });
      }
      if (!JOGOS.includes(jogo)) {
        return enviarJSON(res, 400, { erro: "Escolha Death Stranding 1 ou Death Stranding 2." });
      }
      if (texto.length > LIMITE_TEXTO) {
        return enviarJSON(res, 400, { erro: `Texto acima de ${LIMITE_TEXTO} caracteres.` });
      }

      const classificacao = await classificar(jogo, texto);
      const resultado = await responder(sessao, jogo, texto, classificacao.triagem);
      const triagem = classificacao.triagem;
      const tokens = {
        triagem: classificacao.uso,
        resposta: resultado.uso,
        total: {
          entrada: somarTokens(classificacao.uso.entrada, resultado.uso.entrada),
          saida: somarTokens(classificacao.uso.saida, resultado.uso.saida),
        },
      };
      console.log(`[guia] ${jogo}/${triagem.assunto}/${triagem.risco}: ${triagem.resumo}`);

      return enviarJSON(res, 200, { triagem, resposta: resultado.conteudo, tokens });
    } catch (erro) {
      console.error(erro.message);
      return enviarJSON(res, 502, { erro: "Não consegui falar com a LLM agora. Tente de novo." });
    }
  }

  res.writeHead(404).end();
});

servidor.listen(PORTA, () => {
  console.log(`Central de Entregas rodando em http://localhost:${PORTA}`);
});

function lerCorpo(req) {
  return new Promise((ok, falha) => {
    let corpo = "";
    req.on("data", (parte) => (corpo += parte));
    req.on("end", () => ok(corpo));
    req.on("error", falha);
  });
}

function enviarJSON(res, status, objeto) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(objeto));
}

function somarTokens(a, b) {
  return Number.isFinite(a) && Number.isFinite(b) ? a + b : null;
}
