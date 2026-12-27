> **Recorte histórico:** este documento registra o estado na data original. Afirmações de que o adapter A11Y não existia foram superadas pelo runtime real em `e2e/a11y/adapters/axe-adapter.cjs`; o estado vigente está em `e2e/a11y/docs/b7/` e no registro da B6 no Notion. Conteúdo original preservado.

# Relatório Final — Auditoria, Seleção e Instalação de Extensões do OpenCode

> **Nota de escopo:** neste documento, “MCP” refere-se a servidores MCP de ferramentas OpenCode (ex.: GitHub/Notion/Vercel/Context7/Playwright). Não se refere ao MCP do produto LIVRO-CAIXA (removido em nov/2026; ver AGENTS.md).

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

---

## Downloads dos recursos e inspeção dos códigos-fonte

> **Seção aditiva.** O conteúdo anterior deste relatório é preservado como histórico. A afirmação da seção C de que nenhum arquivo do repositório havia sido alterado pertence à missão anterior; esta etapa acrescenta somente materiais de auditoria em `docs/auditorias/recursos-opencode/` e este texto.

### Método e escopo

- Downloads feitos com `git clone --depth 1 --no-tags` das URLs oficiais fornecidas, sem mirrors ou forks substitutos.
- Nenhum `npm install`, `npm ci`, `bun install`, `pnpm install`, `pip install`, hook, `postinstall`, servidor, script de projeto ou código baixado foi executado.
- Nenhuma configuração do OpenCode, `opencode.json`, `package.json`, lockfile, Chromium, variável de ambiente, credencial ou `.env` foi alterada.
- A inspeção foi estática. “Implementado” significa código ou documentação presente no clone, **não** comportamento comprovado em runtime.
- Inventário detalhado, hashes e caminhos: `docs/auditorias/recursos-opencode/inventario-downloads.md`.

### Recursos obtidos

Foram obtidos **14 repositórios Git** e **8 Skills** copiadas integralmente do Chrome DevTools MCP. Todos os repositórios solicitados foram acessíveis; `oh-my-openagent` falhou por timeout na primeira tentativa e foi obtido na segunda, sem apagar o diretório parcial vazio.

| Recurso | Versão | Commit | Licença |
|---|---|---|---|
| Playwright CLI | 0.1.25 | `57a222af808cdabefb76413a8f4f10f8562e4ca2` | Apache-2.0 |
| Chrome DevTools MCP | 1.15.0 | `f5ca95af0bbf0a909f0d5a142c591f598399d58a` | Apache-2.0 |
| Chrome DevTools Skills | derivadas do commit acima | `f5ca95af0bbf0a909f0d5a142c591f598399d58a` | Apache-2.0 herdada; sem LICENSE próprio |
| different-ai/opencode-browser | 1.0.0 | `2a2b10494f5fed33bc51732c6af53729d17f5b00` | MIT declarada; LICENSE ausente |
| Mytai OpenCode Browser | servidor 1.0.0; extensão 0.0.8 | `80c71aa44eb4947c8dab87f44b4e6e5e75e69bf7` | MIT |
| Playwright MCP | 0.0.86 | `24f972d84083d56f87e95e41cf7dfa617b76f8a0` | Apache-2.0 |
| EnvSitter Guard | 0.1.1 | `f68281ac2188ec73d620d89ccfc24d391da00cfe` | MIT |
| Mighty Reviewer | 0.21.0 | `e80ad79717eb6fcf9a233a851251e00422046874` | MIT |
| Oh My OpenAgent | 5.1.101 | `c3bd10a2bf5769f6aeeaeb5863e13334de8ef609` | SUL-1.0 (Sustainable Use License) |
| GitHub MCP Server | não fixada no clone | `0f01201313c2858dd127010aa04262747054463c` | MIT |
| Notion MCP Server | 2.6.1 | `cf16e5c20bfbfb98ecec1227f210ef0ae3abebe5` | MIT |
| Firebase Tools / MCP | CLI 15.38.1; MCP 0.3.0 | `18df33712b348308d79cb3b1f95c16da3b1391aa` | MIT |
| Context7 | monorepo 1.0.0; MCP 4.9.7; server.json 4.0.3 | `fc8cf8b2331e83072a0562f3a4854ba57a027170` | MIT |
| Semgrep MCP | 0.9.0 | `cade782501e611373844696edc2ceef31eb7e1f7` | MIT |
| Semgrep principal | 1.187.0 | `f769b01a94fbe8cb4f71bc71a6590f37c0596b0a` | LGPL-2.1 |

### Recursos obtidos parcialmente

- **Semgrep principal:** clone sparse (`--filter=blob:none --sparse`) com os arquivos raiz materializados. O HEAD não possui diretório `docs/`; `cli/src/semgrep/mcp/` existe na árvore Git, mas não foi materializado. É material documental, não instalação.
- **Oh My OpenAgent:** o clone está completo no HEAD, mas os quatro submódulos de referências de frontend em `.gitmodules` não foram inicializados. `postinstall.mjs` foi baixado apenas como arquivo e não foi executado.
- **Chrome DevTools Skills:** não são um repositório independente; são cópia das 8 Skills de `chrome-devtools-mcp/skills`, sem `LICENSE` próprio no diretório copiado.

### Recursos indisponíveis

Nenhum dos repositórios solicitados permaneceu indisponível ao final. O primeiro clone de `oh-my-openagent` excedeu o timeout e não criou conteúdo; a nova tentativa obteve sucesso.

### Licenças, dependências e runtimes

- **Oh My OpenAgent:** `SUL-1.0` não é MIT nem Apache-2.0. É uma licença de uso sustentável, restrita a uso interno/pessoal e redistribuição gratuita não comercial; o texto integral está em `plugins/oh-my-openagent/LICENSE.md`.
- **different-ai:** há divergência entre a licença MIT declarada no `package.json` e a ausência de arquivo `LICENSE`.
- **Mytai:** há divergência entre a extensão 0.0.8 no manifesto e 0.0.6 no handshake do código; o README alega 165+ ferramentas, mas a inspeção estática encontrou 203 nomes únicos `chrome_*`.
- **Context7:** há divergência entre monorepo 1.0.0, pacote MCP 4.9.7 e `server.json` 4.0.3.
- **Semgrep MCP:** o README declara o projeto depreciado e migrado para o repositório principal `semgrep/semgrep`; o status “archived” do GitHub não foi confirmado no clone.
- **Runtimes:** Node para Playwright CLI/MCP, Chrome DevTools MCP, different-ai, Mytai, Notion, Firebase, Context7, EnvSitter e Mighty; Go para GitHub MCP; Python para Semgrep MCP; OCaml + Python para Semgrep principal; Bun/Node no workspace Oh My OpenAgent.

### Compatibilidade com OpenCode 1.19.6-termux

| Recurso | Declarada pelo mantenedor | Inferida do código | Comprovada por teste no repo | Não verificada |
|---|---|---|---|---|
| Playwright CLI/MCP | Node >=20; integração MCP para OpenCode no playwright-mcp | Depende de binários Playwright por plataforma | CI desktop do projeto; não Termux | Termux/Android/bionic; versão 1.19.6 específica |
| Chrome DevTools MCP | Node compatível; Chrome stable; MCP stdio documentado para OpenCode | JS empacotado; exige Chrome desktop | CI Ubuntu/Windows/macOS | Servidor no Termux/Android |
| Chrome DevTools Skills | Nenhuma declaração específica | Markdown puro | Nenhum runtime | Carregamento no OpenCode 1.19.6 |
| different-ai | Peer `@opencode-ai/plugin *` | JS puro + `ws`; precisa de endpoint CDP | Sem testes identificados | Termux/Android; versão exata do OpenCode |
| Mytai | README: OpenCode >=1.18.31; Node 22+ | Servidor JS; extensão Chrome MV3 | CI Ubuntu apenas | Chrome Android com extensões; Termux |
| EnvSitter Guard | OpenCode 1.18.29+ ou 2.x | Node 22+ transitivo | Testes V1/V2 com contexto falso; E2E existente não executado | Termux/Android |
| Mighty Reviewer | OpenCode 1.18.29+ ou 2.x | JS puro, sem dependências npm | Smoke em Node e Bun no repo | Termux/Android |
| Oh My OpenAgent | OpenCode >=1.4.0; macOS/Linux/Windows; Bun 1.4.4 | Em Android geraria pacote `oh-my-opencode-android-arm64` inexistente; assets glibc/musl e backend de computer-use sem Android | CI desktop; teste OTLP falsifica `android` | Termux/Android/Bionic; Bun oficial no Android |
| GitHub MCP | OpenCode local/remoto documentado | Go estático com `CGO_ENABLED=0` | E2E via Docker | Termux/Android |
| Notion MCP | Nenhuma matriz de SO | TypeScript puro | Testes vitest no repo | Termux/Android; integração OpenCode não documentada |
| Firebase Tools/MCP | Node 20/22/24 | TypeScript/JS; sem módulo nativo obrigatório identificado | Suíte mocha no repo | Termux/Android; integração OpenCode não documentada |
| Context7 | Node >=20.18.1 | TypeScript puro | Testes vitest no repo | Termux/Android; versão 1.19.6 |
| Semgrep MCP | Python >=3.10 | Depende do pacote nativo `semgrep` (OCaml) | Testes pytest no repo | Wheels Android/Termux; Termux |
| Semgrep principal | Toolchain OCaml/opam | Binário OCaml nativo; Docker glibc | Testes do projeto fora do Termux | Termux/Android |

**Regra preservada:** funcionar em Linux não prova funcionamento em Termux/Android. Nenhum recurso foi executado nesta etapa.

### Riscos de segurança estáticos

| Recurso | Classificação | Motivo principal e evidência |
|---|---|---|
| Mytai OpenCode Browser | **Alto a crítico** | WebSocket sem autenticação escutando em `0.0.0.0` (`server/index.ts:11,88-92`) e extensão com `debugger`, `cookies`, `proxy`, `webRequest`, `<all_urls>` (`extension/manifest.json:7-30`). |
| Chrome DevTools MCP | **Alto por poder de agente; moderado por telemetria** | `evaluate_script` arbitrário, acesso a filesystem/extensões; telemetria Clearcut ligada por padrão (`src/telemetry/watchdog/ClearcutSender.ts:25`). |
| Playwright MCP | **Alto por design** | O próprio README diz que não é fronteira de segurança; `browser_run_code_unsafe` é descrito como equivalente a RCE (`README.md:1134-1140`). |
| Playwright CLI | **Alto por design** | `eval`, init scripts, download de navegadores e instalação de Skills. |
| different-ai | **Alto** | `browser_eval` arbitrário e aceitação de qualquer `browser_url` (`src/plugin.ts:205-231`; `src/lib/cdp.ts:90-108`). |
| Oh My OpenAgent | **Alto** | Instalador remoto `curl | bash`, `postinstall.mjs`, downloads/instalações em runtime, navegador anexado ao perfil do usuário e agentes autônomos. |
| Mighty Reviewer | **Alto para repositórios não confiáveis** | Gates executam comandos do projeto revisado; auto-update via `bun install`; achados entram no prompt pai. |
| EnvSitter Guard | **Moderado** | É guardrail, não sandbox; bypass inferido via cópia para `.env.example`, oráculo booleano de segredos, `npx envsitter@latest` e ferramentas que alteram `.env`. |
| GitHub MCP | **Alto para escrita remota** | Ferramentas como `delete_repository`, `push_files`, `merge_pull_request` e `actions_run_trigger`; o token define o dano. |
| Notion MCP | **Moderado a alto** | Edita/remove blocos e altera páginas/data sources conforme o token da integração. |
| Firebase Tools/MCP | **Alto** | `deploy`, alteração de usuários Auth, exclusão remota de documentos Firestore, init de Rules/índices. |
| Context7 | **Moderado** | Telemetria local OTel em HTTP, credenciais opcionais e conteúdo externo sujeito a prompt injection. |
| Semgrep MCP/principal | **Moderado** | Telemetria/tracing para Semgrep por padrão, subprocesso do binário e token da plataforma. |
| Chrome DevTools Skills | **Baixo no artefato** | Apenas Markdown; o risco vem das ferramentas que orienta executar. |

Nenhum risco foi comprovado por execução; as classificações são estáticas.

### Sobreposição com o C.O.D.E.

**Já coberto pelo C.O.D.E. atual:** conexão CDP via `CDPSession` do Playwright; snapshot DOM pelos domínios DOM/CSS; console e exceções via eventos Runtime; ciclo de vida com detach único e erros `operationError`/`cleanupError` independentes; trace do Playwright no harness (não `Tracing` CDP); sessão CDP única por operação.

**Lacunas atuais do C.O.D.E.:** seleção de abas/targets, árvore A11Y coletada, Network, interceptação, screenshot no adaptador, performance, memory profiling, Lighthouse e controle de permissões. O harness `e2e/a11y` tem apenas contrato/payload opaco e adapter fake.

**Possível capacidade nova nos materiais baixados:** Chrome DevTools MCP cobre amplamente árvore A11Y, rede, traces, performance, memória e Lighthouse; Mytai expõe muitos domínios CDP, inclusive permissões; Playwright CLI/MCP oferecem sessões, abas, rede, rotas e tracing. Isso é **potencialidade documentada**, não integração nem ganho comprovado.

### Comparação CDP

Legenda: **E** = já existente no componente; **P** = existente parcialmente; **N** = capacidade nova em relação ao C.O.D.E. atual; **ND** = não disponível; **NV** = não verificada em runtime. `N` é usado na coluna do C.O.D.E.; nas demais, `E/P/ND` descrevem evidência estática e `NV` indica ausência de prova de runtime.

| Capacidade | C.O.D.E. atual | Playwright CLI | Chrome DevTools MCP | Mytai | different-ai |
|---|---|---|---|---|---|
| Conexão CDP | **E** `context.newCDPSession(page)`, página única | **E** `attach --cdp`/endpoint; NV | **E** `--browserUrl`, `--wsEndpoint`, `--autoConnect`; NV | **P** via extensão e `chrome.debugger`, não endpoint CDP externo; NV | **E** conecta a endpoint CDP do usuário; NV |
| Seleção de abas | **ND** | **E** tab-list/new/close/select; NV | **E** list_pages/select_page; NV | **E** list_tabs/switch_tab; NV | **E** seleção por `target_id`; NV |
| Snapshot DOM | **E** DOM.getDocument, querySelector, describeNode, box model | **E** `snapshot`; NV | **E** `take_snapshot`; NV | **E** `DOMSnapshot.captureSnapshot`; NV | **P** snapshot AX com UIDs; fallback innerText, não DOM completo; NV |
| Árvore A11Y | **N** C4 não coleta; harness a11y só tem contrato/payload | **E** snapshot ARIA; NV | **E** snapshot é árvore de acessibilidade; NV | **E** `Accessibility.getFullAXTree`; NV | **E** `Accessibility.getFullAXTree`; NV |
| Console | **E** `Runtime.consoleAPICalled`; sem `Log` | **E** `console`; NV | **E** list/get console messages; NV | **E** Console/Log e logs de debug; NV | **ND** |
| Network | **N** no C4; **P** fora dele via CRI | **E** requests; NV | **E** list/get network; NV | **E** eventos Network e consulta; NV | **ND** |
| Interceptação de rede | **N** no C4; **P** fora dele via Fetch/CRI | **E** route/unroute; NV | **P** mocks e allow/block; sem proxy interativo dedicado; NV | **E** Fetch fulfill/continue/mock; NV | **ND** |
| Screenshot | **N** no C4; **P** em scripts visuais via CRI | **E** screenshot; NV | **E** screenshot/screencast; NV | **E** tabs/Page screenshot; NV | **E** Page.captureScreenshot; NV |
| Traces | **P** trace do Playwright, não `Tracing` CDP | **E** tracing start/stop; NV | **E** performance trace tools; NV | **E** `Tracing.start`; NV | **ND** |
| Performance | **ND** | **P** apenas via `eval`; NV | **E** insights/trace; NV | **E** `Performance.getMetrics`; NV | **ND** |
| Memory profiling | **ND** | **ND** | **E** heap tools sob flag; NV | **E** Profiler/HeapProfiler; NV | **ND** |
| Lighthouse | **ND** | **ND** | **E** `lighthouse_audit`; NV | **P** heurística própria, não Lighthouse completo; NV | **ND** |
| Sessões isoladas | **P** uma CDPSession por operação com detach; workers 1 | **E** sessões nomeadas e contexto isolado; NV | **P** `--isolated`, `isolatedContext`, pageIdRouting; não múltiplas sessões independentes por padrão; NV | **P** save/restore de sessão, não contextos isolados; NV | **ND** |
| Controle de permissões | **ND** | **NV** não localizado | **ND** sem ferramenta dedicada; há emulação/WebAuthn; NV | **E** `Browser.grantPermissions`; NV | **ND** |

**Principais descobertas CDP:** o Chrome DevTools MCP é o material com cobertura mais ampla e integrada de inspeção; Playwright CLI/MCP oferecem boa superfície de automação, mas são wrappers finos sobre `playwright-core`; Mytai tem a maior exposição CDP bruta e o maior risco de segurança; different-ai é o mais limitado. Nenhuma ferramenta foi executada e nenhum nome de domínio CDP foi tratado como prova de capacidade.

### Caminhos locais

```text
docs/auditorias/recursos-opencode/
├── cdp/playwright-cli/
├── cdp/chrome-devtools-mcp/
├── cdp/chrome-devtools-skills/
├── cdp/different-ai-opencode-browser/
├── cdp/mytai-opencode-browser/
├── cdp/playwright-mcp/
├── plugins/envsitter-guard/
├── plugins/mighty-reviewer/
├── plugins/oh-my-openagent/
├── mcps/github-mcp-server/
├── mcps/notion-mcp-server/
├── mcps/firebase-tools/
├── mcps/context7/
├── mcps/semgrep/mcp/
├── mcps/semgrep/semgrep/
└── inventario-downloads.md
```

---

## Próxima etapa — validação controlada de CDP

Nenhum recurso abaixo foi instalado ou ativado nesta etapa. A ordem proposta é:

1. **Playwright CLI**
2. **Chrome DevTools MCP**
3. **Skills oficiais do Chrome DevTools**
4. **EnvSitter Guard**
5. **Mighty Reviewer**

A validação futura deve ocorrer em sandbox separado, com dependências revisadas, escopo de rede e filesystem explícitos, nenhum acesso ao perfil real do navegador sem consentimento, e sem converter ausência de teste em `PASS`. `unknown`, `not-applicable`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `SKIPPED`, `FLAKY`, `PARCIAL`, `PARTIAL`, `EM CONFLITO`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `originalCause` e `secondary` não foram convertidos em `PASS`; nenhum `PASS no efeito colateral` foi reivindicado.

---

## Diagnóstico DCP `/dcp-compress` bloqueado (07/12/2026)

**Nenhuma compressão foi executada nesta investigação.** Somente leitura: nada foi instalado, atualizado, removido ou reconfigurado, e o marcador não foi inserido artificialmente.

### Ambiente e artefatos inspecionados

- OpenCode V1 1.19.6-termux (Android/Termux); API de plugin instalada `@opencode-ai/plugin` 1.19.3 em `~/.config/opencode`.
- Plugin `@tarquinen/opencode-dcp` 3.2.2 em `~/.cache/opencode/packages/@tarquinen/opencode-dcp@latest/...`; repositório original `Tarquinen/opencode-dynamic-context-pruning`. Última release consultada: `v3.2.2` (03/12/2026), que declara manter suporte a OpenCode V1 com mínimo 1.18.29.
- Configuração: `~/.config/opencode/opencode.jsonc` (`plugin: ["@tarquinen/opencode-dcp@latest"]`), `~/.config/opencode/dcp.jsonc` (somente `$schema`), `~/.config/opencode/tui.json` (plugin).
- Estado DCP da sessão: `~/.local/share/opencode/storage/plugin/dcp/ses_dd66b994cffeiFCsKCU3rNxNu4.json` → `"manualMode": true`.

### Fatos observados (código)

1. O marcador é produzido em `lib/commands/manual.ts:24` (`COMPRESS_TRIGGER_PROMPT`) e deveria chegar ao modelo por `applyPendingManualTrigger` (`manual.ts:93-127`), que substitui o texto da última mensagem de usuário elegível.
2. `pendingManualTrigger` é definido apenas no handler de `command.execute.before`, para `input.command === "dcp" || "dcp-compress"` (`lib/hooks.ts:183-266`).
3. A aplicação do marcador roda no hook `experimental.chat.messages.transform` (`lib/hooks.ts:158`; registro no `dist/index.js`). A API 1.19.3 declara esse hook (`@opencode-ai/plugin/dist/index.d.ts:259`) e `command.execute.before` (`:228`).
4. Em V2, `ctx.command.transform` registra `dcp` e `dcp-compress` (`lib/v2/index.ts:334-360`). No TUI, porém, `tui.tsx` registra somente o comando `dcp` (slashName `dcp`), que abre o painel localmente; `dcp-compress` não é registrado no TUI.
5. O bloqueio observado vem de `lib/compress/pipeline.ts:46`: em modo manual, a ferramenta `compress` recusa sem o marcador.
6. As mensagens de usuário `/dcp-compress` persistidas no banco do host (`~/.local/share/opencode/opencode.db`, tabela `part`) não têm `ignored` nem `synthetic`; e o texto efetivamente recebido pelo modelo nesta sessão foi literalmente `/dcp-compress`, nunca o prompt com o marcador.
7. Logging DCP desabilitado: não existe `~/.config/opencode/logs/dcp/daily/*.log`; não há trilha de debug do plugin.
8. `manualMode.enabled` tem default `false` (`lib/config.ts:672-676`), mas o estado da sessão está `true`, indicando ativação anterior ou persistência do estado transitório de compressão.

### Fluxo esperado × fluxo real

- Esperado: `/dcp-compress` → `command.execute.before` → `pendingManualTrigger` → `experimental.chat.messages.transform` substitui o texto pelo prompt com o marcador → ferramenta `compress` liberada.
- Real: o texto `/dcp-compress` chega ao modelo; a ferramenta `compress` está em modo manual e bloqueia; nenhum marcador aparece.

### Hipóteses classificadas

- **H1 (mais provável, não comprovada):** no OpenCode V1 1.19.6-termux, `/dcp-compress` não chega a `command.execute.before` (comando não registrado no servidor; a única via registrada no TUI é `/dcp` do painel), então `pendingManualTrigger` nunca é definido. Evidência: `tui.tsx` só registra `dcp`; `manualMode` já estava ativo; nenhum marcador foi aplicado.
- **H2 (possível):** o hook dispara e define `pendingManualTrigger`, mas o `transform` consome o gatilho sem aplicá-lo (mensagem do comando ainda ausente da lista transformada, ou limpeza silenciosa em `manual.ts:126`).
- **H3 (possível):** incompatibilidade de runtime entre DCP 3.2.2 e o host 1.19.6-termux (por exemplo, a chamada `client.session.messages` via SDK empacotado `@opencode-ai/sdk ^1.4.3`), com falha silenciosa. Sem logs, não há evidência.
- **H4 (descartada até aqui):** parte da mensagem marcada `ignored`/`synthetic` impedindo a substituição. O banco do host não mostra essas marcas.

Compatibilidade nominal: 1.19.6-termux está dentro da faixa declarada (≥1.18.29) e os dois hooks usados existem na API instalada; isso não prova o funcionamento do caminho manual. Não há versão mais nova publicada.

### Correção exata recomendada

Nada foi alterado nesta investigação. Recomenda-se:

1. Teste discriminador seguro (sem inserir marcador): em sessão nova, executar `/dcp manual on` (ou `/dcp help`) e verificar se aparece a mensagem de confirmação gerada pelo plugin. Se aparecer, o hook de comando funciona e o defeito está na aplicação do gatilho (H2); se não aparecer, o comando não chega ao hook (H1).
2. Se H1: reportar upstream (o caminho manual em V1 depende de comando não registrado no servidor) e, enquanto isso, usar o painel `/dcp` ou desativar o modo manual (`manualMode.enabled: false`) somente com autorização explícita.
3. Fixar a versão (`@tarquinen/opencode-dcp@3.2.2`) em vez de `@latest`, para tornar o diagnóstico reprodutível.
4. Não usar o marcador artificialmente: isso contornaria a proteção e invalidaria o diagnóstico.

---

## Retificação da reverificação (09/12/2026)

> Seção aditiva. O relatório original acima foi preservado. Reverificação somente leitura no commit `18b5fe32`.

### Manifesto

| Campo | Valor |
|---|---|
| Auditoria | Reverificação de `AUDITORIA-EXTENSOES-OPENCODE-2026-12-07` |
| Data/hora | 09/12/2026 10:54 (`America/Sao_Paulo`) |
| Repositório / branch | LIVRO-CAIXA / `feat/code-accessibility` |
| Commit examinado | `18b5fe32` |
| Working tree | limpo |
| Ambiente | Termux/Android; OpenCode `1.19.6-termux`; Node `v26.14.0` |
| Natureza | somente leitura |

### Comparabilidade

- Rodada anterior: 07/12/2026 (commit `ed15fe5e`), com inventário de downloads anexado em 08/12/2026.
- Em `18b5fe32` há 18 commits posteriores; os principais são `e93acd42` (vendorização de 10 skills), `3652f99d`, `34f52b6b`, `cbd86899`, `d99d645a` e `2f04a6b7`.
- Não houve mudança de método. Mudaram a população (skills locais 4→14; testes A11Y 136→175) e o disco (materiais baixados ausentes).

### Achados reverificados

| Item | Estado em 09/12/2026 | Classificação |
|---|---|---|
| Skills locais do projeto | 14 (+ `ORIGENS.md`) | MUDOU |
| Testes A11Y | 175 pass / 0 fail (`node --test e2e/a11y/tests/*.test.cjs`, 09/12/2026) | MUDOU |
| README A11Y declara 110 testes | continua 110 | OBSOLETO |
| `e2e/visual/audit-categorias.mjs` | `e2e/livro-caixa/visual/audit-categorias.mjs` | MUDOU |
| Playwright MCP global quebrado | mesmo erro de módulo | CONFIRMADO |
| Chromium headless | funcional | CONFIRMADO |
| `skills`/`omniroute` com shebang `/usr/bin/env node` e sem `/usr/bin/env` | mecanismo confirmado; binários não executados | PARCIAL |
| Harness A11Y só com fake adapter | permanece | CONFIRMADO |
| Logging DCP ausente; `manualMode: true` | permanece | CONFIRMADO |
| Diagnóstico DCP | exige `/dcp help` ou `/dcp manual on` em sessão nova; não executável por shell | BLOQUEADO (subitem); cobertura PARCIAL; veredito INCONCLUSIVO |
| 14 clones + 8 skills baixadas | ausentes do disco | BLOQUEADO |
| Hashes SHA-256 do inventário | não reconferíveis | BLOQUEADO |
| Versão do Context7 | 4.9.8 (handshake JSON-RPC, 09/12/2026) | CONFIRMADO |

### Recomendações

- Aplicadas: nenhuma.
- Pendentes (6 itens): plugin `list`, desinstalar pacotes quebrados, `CONTEXT7_API_KEY`, fixar DCP `3.2.2`, adapter axe real, agentes em `.opencode/agents/`.
- `N/A`: Plannotator (fora do Termux).

### Cobertura e veredito

| Dimensão | Cobertura |
|---|---|
| Configurações, MCPs, plugins e versões | CONCLUÍDA |
| Skills locais/globais e `ORIGENS.md` | CONCLUÍDA |
| Harness e contagem A11Y | CONCLUÍDA |
| Playwright MCP / Chromium / CLIs | PARCIAL |
| Materiais baixados e hashes | BLOQUEADA |
| Diagnóstico DCP | PARCIAL |

**Veredito:** APROVADA COM RESSALVAS para o núcleo de ambiente/configuração; **INCONCLUSIVA** para downloads/CDP e DCP. Itens `BLOQUEADOS`/`NÃO VERIFICADOS` não foram convertidos em `PASS`.

### Preservação

Nenhuma configuração, skill, plugin ou pacote foi alterado; o relatório original permanece intacto.
