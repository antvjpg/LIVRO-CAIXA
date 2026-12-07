# Relatório Final — Auditoria, Seleção e Instalação de Extensões do OpenCode

**Data:** 07/12/2026
**Versão-base:** OpenCode `1.19.6-termux` · Node `v26.14.0` · npm `12.2.3` · git `2.56.1` · Termux/Android
**Repositório:** `antvjpg/LIVRO-CAIXA` · branch `feat/code-accessibility`
**Escopo:** ambiente de desenvolvimento do OpenCode (configuração global e local). Nenhum arquivo de código do aplicativo foi alterado.

---

## A. Diagnóstico inicial

### Ambiente encontrado

| Ferramenta | Situação | Versão | Observação |
|---|---|---|---|
| GitHub MCP | Existente, conectado | remoto `api.githubcopilot.com/mcp` | Token via `{env:GITHUB_PERSONAL_ACCESS_TOKEN}` (sem segredo no arquivo) |
| Notion MCP | Existente, conectado (OAuth) | remoto `mcp.notion.com/mcp` | Configurado no `opencode.json` do projeto |
| Vercel MCP | Existente, conectado | remoto `mcp.vercel.com` | Global |
| Playwright MCP | Instalado globalmente, quebrado | `@playwright/mcp@0.0.83` | Não configurado como MCP; binário falha ao iniciar |
| Context7 MCP | Ausente | — | Instalado nesta missão |
| Plannotator | Ausente | — | Não instalado (ver motivo em D) |
| Shell Strategy | Ausente | — | Instalado nesta missão |
| Dynamic Context Pruning | Ausente | — | Instalado nesta missão |
| Skillful | Ausente | — | Não instalado (ver motivo em D) |
| Worktree (plugins) | Ausente | — | Não instalado (ver motivo em D) |

### Outros fatos do inventário

- **Skills nativas existentes:** projeto (`.opencode/skills/`): `anti-ai-ui-review`, `auditoria`, `performance`, `ponytail`; globais (`~/.agents/skills/`): 10 skills (Vercel, web-design-guidelines, writing-guidelines, etc.). O suporte nativo a skills do 1.19 já faz carregamento sob demanda.
- **Plugin pré-existente anômalo:** `.opencode/opencode.json` contém `"plugin": ["list"]`. O comando `opencode plugin list` na 1.19.6 **não lista plugins** — ele interpreta `list` como módulo e instala o pacote npm `list@2.0.19` (confirmado em `~/.cache/opencode/packages/list@latest` e em `plugin_origins`). Não é um plugin funcional. Mantido (regra: não remover sem autorização); recomendada remoção com aprovação.
- **Agentes nativos:** `build`, `plan` (primários); `general`, `explore` (subagentes); internos: `compaction`, `summary`, `title`.
- **Navegador:** `chromium-browser` headless funciona (testado, exit 0); Playwright **não** roda no Android (limitação já documentada no `playwright.config.cjs` e no AGENTS.md).
- **Harness C.O.D.E. A11Y existente:** `e2e/a11y/` (Core + Caller + adapters + tests + docs). Hoje é contrato + fake adapter; **sem integração real** com axe-core/Playwright/CDP.
- **CLIs globais quebrados no Termux:** `skills` e `omniroute` falham por shebang `/usr/bin/env` (binário `env` não existe no Android). Não foram usados.
- **Configs:** global `~/.config/opencode/opencode.jsonc` (+ `package.json` com `@opencode-ai/plugin@1.19.3`); projeto `opencode.json` (notion) e `.opencode/opencode.json` (plugin `list`).

---

## B. Pesquisa e avaliação

Fontes oficiais consultadas: `opencode.ai/docs` (plugins, MCP, skills), `github.com/upstash/context7`, `context7.com/docs`, `github.com/JRedeker/opencode-shell-strategy`, `github.com/Tarquinen/opencode-dynamic-context-pruning`, `github.com/zenobi-us/opencode-skillful`, `docs.plannotator.ai` + `github.com/backnotprop/plannotator`, `github.com/kdcokenny/opencode-worktree`, `github.com/sakikuroe/opencode-isolate`, `github.com/KelpHect/opencode-worktrees`, `github.com/sven1103-agent/opencode-worktree-plugin`, `github.com/felixAnhalt/opencode-worktree-session`.

| Ferramenta | Repositório oficial | Licença | Manutenção | Compatibilidade com 1.19.6 | Classificação |
|---|---|---|---|---|---|
| Context7 MCP | upstash/context7 | MIT | Ativa (v4.9.7, 07/12/2026; ~1,5M downloads/semana) | Sim (MCP remoto; a própria doc do OpenCode usa como exemplo) | RECOMENDADA |
| Shell Strategy | JRedeker/opencode-shell-strategy | MIT | Ativa (v1.1.0, ago/2026; 137★) | Sim (arquivo de instruções, sem dependências) | RECOMENDADA |
| Dynamic Context Pruning | Tarquinen/opencode-dynamic-context-pruning | AGPL-3.0 | Desacelerada (4.569★; peer `@opencode-ai/plugin >=1.18.29`; v3.2.2 em 03/12/2026) | Sim | RECOMENDADA COM RESSALVAS |
| GitHub MCP | oficial (Copilot MCP) | — | Ativo | Sim | JÁ INSTALADO |
| Notion MCP | oficial | — | Ativo | Sim | JÁ INSTALADO |
| Playwright MCP | microsoft/playwright-mcp (`@playwright/mcp`) | Apache-2.0 | Ativo | **Não no Termux/Android** — Playwright não suporta a plataforma; instalação global está quebrada (`Cannot find module 'playwright-core/lib/utilsBundle'`) | INCOMPATÍVEL |
| Plannotator | backnotprop/plannotator (`@plannotator/opencode`) | MIT/Apache-2.0 | Ativa (v0.29.23) | Plugin V1 existe, mas o instalador baixa binário `linux-arm64` glibc (incompatível com bionic/Android), exige navegador e escreve integrações em vários agentes | RECOMENDADA COM RESSALVAS (ressalvas não resolvíveis no Termux → não instalada) |
| Skillful | zenobi-us/opencode-skillful | MIT | **ARQUIVADO** (última v1.2.5, fev/2026) | Funcional, porém redundante com skills nativas do 1.19 (lazy loading já é nativo) | DESNECESSÁRIA |
| Worktree | múltiplos (kdcokenny, sakikuroe, KelpHect, sven1103, felixAnhalt) | MIT (varia) | kdcokenny descontinuado (V1 only); KelpHect exige V2; sakikuroe experimental (usa DB interno); felixAnhalt auto-commita e faz push ao encerrar (viola regras do projeto) | Nenhuma opção confiável para 1.19.6 | DESNECESSÁRIA (git worktree nativo basta) |
| axe-core / Lighthouse / Pa11y | dequelabs/axe-core; GoogleChrome/lighthouse; pa11y/pa11y | MPL-2.0 / Apache-2.0 / LGPL-3.0 | Ativas | Playwright não roda; Chromium/CDP sim | DESNECESSÁRIA NESTA MISSÃO (o harness `e2e/a11y` é o lar correto; instalar em paralelo duplicaria a implementação) |

### Avaliação de segurança

- **Context7:** servidor remoto oficial; sem credencial obrigatória. Nenhuma API key inserida (recomendado criar a chave futuramente via `CONTEXT7_API_KEY` em variável de ambiente, não no arquivo).
- **DCP:** AGPL-3.0 (aceitável para uso local; relevante se houver redistribuição), roda no processo do servidor e altera apenas o transcript enviado ao modelo (histórico armazenado não é modificado). Riscos: poda de contexto pode ocultar evidências em auditorias longas e invalidar cache de prompt. Mitigação: proteções padrão para saídas de subagentes/skills; configurável em `~/.config/opencode/dcp.jsonc`; removível a qualquer momento.
- **Shell Strategy:** é apenas instrução; conteúdo vendorizado localmente (em vez de URL remota a cada sessão), eliminando risco de supply chain e dependência de rede.
- **Plannotator:** instalador remoto (`curl | bash`) que grava hooks/commands em vários diretórios de agentes por padrão; binário glibc incompatível com Android. Rejeitado por segurança + incompatibilidade.
- **Playwright MCP:** pacote global quebrado; não seria configurado de qualquer forma (plataforma).

---

## C. Instalações realizadas

### C.1 Context7 MCP

- **Método:** edição da configuração global no formato atual do OpenCode (`mcp.<nome>`), pois `opencode mcp add` na 1.19.6 não possui `--global`.
- **Configuração adicionada** em `~/.config/opencode/opencode.jsonc`:

  ```jsonc
  "context7": { "type": "remote", "url": "https://mcp.context7.com/mcp" }
  ```

- **Evidência:** `opencode mcp list` → `context7 connected`; teste JSON-RPC direto → `initialize` retornou `Context7 4.9.7`; `resolve-library-id` retornou `/websites/firebase_google` (90.299 snippets, reputação High).

### C.2 Dynamic Context Pruning (DCP)

- **Comando executado:** `opencode plugin @tarquinen/opencode-dcp@latest -g` (mecanismo nativo; a primeira tentativa excedeu o timeout durante o download de 165 MB e foi concluída numa segunda execução com cache).
- **Pacote:** `@tarquinen/opencode-dcp@3.2.2` em `~/.cache/opencode/packages/@tarquinen/opencode-dcp@latest`.
- **Configurações adicionadas:** `"plugin": ["@tarquinen/opencode-dcp@latest"]` em `~/.config/opencode/opencode.jsonc` e em `~/.config/opencode/tui.json` (criado pelo instalador).
- **Efeitos visíveis na config resolvida:** comando `/dcp-compress` e ferramenta primária `compress`.
- **Observação:** a entrada usa `@latest`, portanto o OpenCode verifica atualizações automaticamente. Para congelar, trocar por `@tarquinen/opencode-dcp@3.2.2`.

### C.3 Shell Strategy

- **Método:** conteúdo oficial (MIT) vendorizado em `~/.config/opencode/instructions/shell-strategy.md`, com cabeçalho de atribuição à fonte.
- **Configuração adicionada** em `~/.config/opencode/opencode.jsonc`:

  ```jsonc
  "instructions": ["/data/data/com.termux/files/home/.config/opencode/instructions/shell-strategy.md"]
  ```

### Arquivos modificados/criados (fora do repositório)

| Arquivo | Ação |
|---|---|
| `~/.config/opencode/opencode.jsonc` | Modificado (Context7, plugin DCP, instructions) |
| `~/.config/opencode/tui.json` | Criado (instalador DCP) |
| `~/.config/opencode/instructions/shell-strategy.md` | Criado |
| `~/.config/opencode/opencode.jsonc.bak-20261207-install` | Backup da config global antes das alterações |
| `~/.cache/opencode/packages/@tarquinen/opencode-dcp@latest/` | Cache do pacote (165 MB) |

Nenhum arquivo em `/data/data/com.termux/files/home/LIVRO-CAIXA` foi alterado durante a missão. `git status --short` permaneceu vazio; branch inalterada.

---

## D. Ferramentas não instaladas

| Nome | Motivo | Alternativa existente |
|---|---|---|
| Playwright MCP | Playwright não suporta Android/Termux; instalação global está quebrada (erro de módulo reproduzido) | Chromium headless + CDP (`e2e/visual/audit-categorias.mjs`) |
| Plannotator | Binário `linux-arm64` glibc incompatível com Termux; instalador remoto grava em vários agentes; revisão exige navegador | Agente nativo `plan` + revisão de plano no TUI |
| Skillful | Repositório arquivado; funcionalidade já nativa (skills lazy-loaded no 1.19) | Mecanismo nativo de skills (`skill` tool) |
| Worktree (plugins) | Opções descontinuadas, experimentais, somente V2, ou perigosas (auto-commit/push) | `git worktree` nativo (git 2.56.1), `opencode pr <n>`, `--fork` de sessão |
| axe-core / Playwright / Lighthouse / Pa11y | Não instalar duplicata: o projeto já possui o harness `e2e/a11y`; integrar axe-core é mudança de código do projeto (fora do escopo autorizado) | Harness `e2e/a11y` + Chromium/CDP |

---

## E. Testes executados

| Teste | Resultado | Evidência |
|---|---|---|
| GitHub MCP — identidade | PASS | `github_get_me` → login `antvjpg` |
| GitHub MCP — repositório/branches | PASS | `list_branches` retornou branches do repo (ex.: `backup/feat/metas-v2-etapa2`) |
| Notion MCP — consulta de documentação (somente leitura) | PASS | Busca retornou páginas de documentação do LIVRO-CAIXA |
| Vercel MCP | PASS (conexão) | `opencode mcp list` → connected |
| Context7 MCP — conexão | PASS | `opencode mcp list` → connected |
| Context7 MCP — handshake e consulta real | PASS | `initialize` → Context7 4.9.7; `resolve-library-id` → `/websites/firebase_google` |
| DCP — instalação | PASS | Pacote 3.2.2 presente; `plugin` e comando `dcp-compress` na config resolvida |
| DCP — execução do `compress` na sessão | NOT RUN | Plugin só carrega ao reiniciar o OpenCode |
| Shell Strategy — configuração carregada | PASS (config) | `opencode debug config` lista o arquivo em `instructions` |
| Shell Strategy — efeito na sessão | NOT RUN | Instruções entram em vigor na próxima sessão |
| Harness a11y existente | PASS | `node --test e2e/a11y/tests/*.test.cjs` → 136 testes, 136 pass, 0 fail |
| Chromium headless | PASS | `chromium-browser --headless=new --no-sandbox --dump-dom about:blank` → exit 0 (erros dbus/inotify não fatais) |
| Playwright MCP — inicialização | FAIL | `playwright-mcp --help` → `Cannot find module 'playwright-core/lib/utilsBundle'` |
| Worktree isolado | NOT RUN | Criar worktree alteraria branches/worktrees do repositório — proibido nesta missão |
| Plannotator | NOT RUN | Incompatível com Termux (binário glibc) |

**Divergência registrada:** `e2e/a11y/docs/README.md` declara "110 testes"; a execução atual produziu **136**. Interpretação: a documentação está desatualizada em relação ao código atual; não houve falha. Item não verificado: qual mudança introduziu os 26 testes adicionais.

---

## F. Estado final

- **Operacionais:** GitHub MCP, Notion MCP, Vercel MCP, Context7 MCP (conectado), Chromium headless, harness a11y (136/136).
- **Configurados, ativos a partir do próximo início do OpenCode:** DCP (plugin), Shell Strategy (instructions), ferramentas do Context7 na sessão.
- **Com problemas (pré-existentes, não removidos):** `@playwright/mcp@0.0.83` global quebrado; `@modelcontextprotocol/server-github@2025.4.8` global legado sem uso; plugin npm `list` configurado no projeto; CLIs `skills` e `omniroute` quebrados no Termux.
- **Pendências:** reiniciar o OpenCode e validar DCP/Context7/instruções em sessão nova; remover os itens obsoletos acima mediante aprovação; integrar axe-core ao `e2e/a11y` em tarefa autorizada futura.

---

## G. Recomendações (não implementadas)

1. **Limpeza aprovada:** remover `"plugin": ["list"]` de `.opencode/opencode.json` e desinstalar `@playwright/mcp` e `@modelcontextprotocol/server-github` globais (obsoletos/quebrados neste ambiente).
2. **Context7 com API key:** criar chave gratuita e expô-la como `CONTEXT7_API_KEY` no ambiente (header `Authorization: Bearer {env:CONTEXT7_API_KEY}`), sem gravar o segredo no arquivo.
3. **Fixar versões de plugins** (`@tarquinen/opencode-dcp@3.2.2`) em vez de `@latest`, se a preferência for reprodutibilidade sobre atualização automática.
4. **A11Y real:** adicionar um adapter axe-core via CDP ao harness `e2e/a11y` existente (não criar segundo harness) em uma tarefa autorizada.
5. **Perfis de trabalho (Etapa D):** não foram criados agentes novos porque os nativos já cobrem os três perfis — AUDITOR = agente `plan` + skill `auditoria`; IMPLEMENTADOR = agente `build`; TESTADOR = subagente `general` + harness C.O.D.E. (`e2e/`). Se forem desejadas restrições explícitas de permissão por perfil, criar 3 agentes customizados em `.opencode/agent/` (com `permissions` limitadas) em tarefa aprovada.
6. **Plannotator:** reavaliar apenas num ambiente Linux/CI com navegador, onde o binário glibc roda.

---

### Garantias da execução

- Nenhuma credencial foi criada ou exposta.
- Nenhuma permissão sensível foi concedida.
- Nenhuma alteração foi feita no código, branches, commits ou pushes do LIVRO-CAIXA.
- Todas as alterações de ambiente estão registradas em C e são reversíveis pelo backup `opencode.jsonc.bak-20261207-install`.
