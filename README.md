# Central de Entregas — guia de Death Stranding

Aplicação de estudo em Node.js que ajuda porters com dúvidas de rota, terreno, ameaças, carga e entregas em **Death Stranding** e **Death Stranding 2: On the Beach**. A LLM classifica a pergunta em JSON validado e responde em português usando somente a base de conhecimento do jogo selecionado.

Projeto acadêmico independente, sem afiliação com os criadores ou distribuidores dos jogos. Não é um mapa, não acessa o jogo e não conhece a posição atual do jogador. Para uma orientação de rota, informe a origem, o destino e os obstáculos que aparecem no seu mapa. Se a base não tiver a informação, o guia deve dizer que não sabe em vez de inventar.

## Requisitos

- Node.js 20.6 ou superior (usa `--env-file`).
- Uma chave da OpenRouter, ou Ollama rodando localmente.
- Não há dependências npm externas.

## Configuração e execução

Na pasta do projeto, crie seu arquivo local de configuração:

```powershell
Copy-Item .env.example .env
```

Edite `.env` com sua chave da OpenRouter:

```dotenv
OPENROUTER_API_KEY=sua_chave
LLM_MODELO=openrouter/free
LLM_URL=https://openrouter.ai/api/v1/chat/completions
PORTA=3000
```

Inicie o servidor e abra <http://localhost:3000>:

```powershell
npm start
```

Para usar o Ollama em vez da OpenRouter, baixe o modelo com `ollama pull qwen3.5:4b` e inicie o Ollama. A API nativa desativa o modo de raciocínio para que o limite de saída seja usado na resposta:

```dotenv
OPENROUTER_API_KEY=
LLM_MODELO=qwen3.5:4b
LLM_URL=http://localhost:11434/api/chat
```

## Testes

Os testes locais da validação de JSON não precisam de chave nem fazem chamadas externas:

```powershell
npm run teste
```

Para testar também a classificação da LLM (consome chamadas/tokens):

```powershell
npm run teste:llm
```

## Como funciona

1. **Interface web:** permite selecionar o jogo e conversar com o guia.
2. **Triagem (`src/triagem.js`):** classifica a dúvida nos assuntos `rota`, `terreno`, `ameaca`, `carga`, `entrega` ou `outro`, e estima risco `baixo`, `medio` ou `alto`. A saída é validada antes de ser usada.
3. **Resposta fundamentada (`src/resposta.js`):** usa somente a base correspondente ao jogo (`dados/death-stranding-1.md` ou `dados/death-stranding-2.md`). O prompt orienta a LLM a não inventar detalhes e a pedir dados adicionais para rotas específicas.
4. **Memória:** mantém as últimas mensagens por sessão e separa o histórico quando o usuário troca de jogo.
5. **Controle de tokens:** limita o texto a 1.000 caracteres, limita a resposta da triagem e do guia, mantém uma janela de conversa e mostra tokens de entrada/saída por etapa na interface e no terminal.

## Arquivos principais

```text
server.js                    API HTTP e validação das requisições
src/llm.js                   chamadas compatíveis com OpenRouter/Ollama e tokens
src/triagem.js               classificação JSON e validação
src/resposta.js              respostas com base e memória por sessão
dados/death-stranding-1.md   base factual do primeiro jogo
dados/death-stranding-2.md   base factual do segundo jogo
public/index.html            interface do chat
testes.js                    testes locais e casos opcionais da LLM
.env.example                 exemplo sem chave
```

## Segurança e limitações

- Não publique `.env` nem coloque sua chave no repositório. `.gitignore` já exclui `.env`; mantenha no Git apenas `.env.example`.
- A memória fica em RAM e é perdida ao reiniciar o servidor.
- O guia não acessa mapas, estado do jogo, dados de outros jogadores ou informações em tempo real. As bases são resumidas; confirme rotas e mecânicas específicas no jogo.
- O histórico de conversa é enviado ao provedor da LLM configurado. Evite inserir dados pessoais.
