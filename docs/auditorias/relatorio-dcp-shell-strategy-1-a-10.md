# Validação operacional — Dynamic Context Pruning e Shell Strategy

## 1. Resultado final

| Componente | Classificação | Conclusão |
|---|---|---|
| **opencode-dynamic-context-pruning** | **PARCIAL** | Plugin carregado; preservação e compressão verificadas; `/dcp context` e `/dcp stats` não são comandos separados na versão instalada; `/dcp` em `opencode run` não reproduz o painel TUI; teste curto não demonstrou deduplicação automática, sem provar ausência de funcionamento. |
| **opencode-shell-strategy** | **PARCIAL** | Instrução carregada e cenários não interativos testados; Git somente leitura sem pager funcionou. O arquivo instalado chama-se `shell-strategy.md`, não `shell_strategy.md`; não há pacote separado com esse nome. |

Nenhuma correção foi aplicada. Nenhuma alteração foi feita no repositório LIVRO-CAIXA, em plugins ou em arquivos de configuração.

**Classificação não significa `PASS` contratual.** Em particular, nada aqui constitui `PASS` de acessibilidade, `PASS no efeito colateral`, fechamento B4, aprovação C.O.D.E., ou conversão de `unknown`, `not-applicable`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `SKIPPED`, `FLAKY`, `PARCIAL`, `PARTIAL`, `EM CONFLITO`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `originalCause`, `secondary`, `PASS invented` ou `PASS no efeito colateral`. Nenhuma conversão no-PASS foi realizada.

---

## 2. Ambiente

- **Sistema:** Termux/Android, Linux `aarch64`, kernel `6.6.118-android15...`, sem X11/TTY; ambiente shell **não interativo**.
- **OpenCode:** `1.19.6-termux`.
- **Node:** `v26.14.0`.
- **npm:** `12.2.3`.
- **Repo:** `/data/data/com.termux/files/home/LIVRO-CAIXA`.
- **Branch:** `feat/code-accessibility`.
- **HEAD:** `d0238df1e89f8bac22bc3a43867a73c0f4baec05`.
- **Working tree no início e no final:** limpo.
- **Diretório temporário descartável:** `/data/data/com.termux/files/usr/tmp/opencode`.
- **Sessões descartáveis usadas:**
  - `ses_dad0d77d5ffeP2tSLHT47WgyiH` — leituras repetidas.
  - `ses_dad082ab4ffeACc5ova1BWvmlE` — preservação e recuperação.
  - sessões curtas de `/dcp`, Shell Strategy e teste inicial.

---

## 3. Fase 1 — Dynamic Context Pruning

### 3.1 Instalação

**Fato observado:**

- **Versão efetivamente instalada:** `@tarquinen/opencode-dcp` **`3.2.2`**.
- **Pacote no cache:**
  `/data/data/com.termux/files/home/.cache/opencode/packages/@tarquinen/opencode-dcp@latest`
- **Código real:**
  `/data/data/com.termux/files/home/.cache/opencode/packages/@tarquinen/opencode-dcp@latest/node_modules/@tarquinen/opencode-dcp`
- **Metadado `package.json`:**
  `name=@tarquinen/opencode-dcp`, `version=3.2.2`, `main=./dist/index.js`, `repository=https://github.com/Tarquinen/opencode-dynamic-context-pruning.git`, licença `AGPL-3.0-or-later`.
- **Configuração ativa:** `@tarquinen/opencode-dcp@latest`.
- **Nomes não encontrados:** `opencode-dynamic-context-pruning` instalado globalmente; pacote `opencode-shell-strategy`; `shell_strategy.md`.
- `npm list -g opencode-dynamic-context-pruning --depth=0` → `(empty)`.
- `npm list -g opencode-shell-strategy --depth=0` → `(empty)`.
- `npm list opencode-dynamic-context-pruning --depth=0` no config global → `(empty)`.
- `npm list @tarquinen/opencode-dcp --depth=0` no config global → `(empty)`; a versão real está no cache interno do OpenCode, não no `node_modules` global.

**Interpretação:** o componente solicitado por nome histórico/projeto corresponde, na instalação atual, ao pacote **`@tarquinen/opencode-dcp`**, versão **`3.2.2`**. Não se pode inferir que `opencode-dynamic-context-pruning@...` também esteja instalado.

**Classificação da verificação:** **PARCIAL**.

---

### 3.2 Configuração global e local

#### Global

**Caminho:** `/data/data/com.termux/files/home/.config/opencode/opencode.jsonc`

```jsonc
{
  "plugin": [
    "@tarquinen/opencode-dcp@latest"
  ],
  "instructions": [
    "/data/data/com.termux/files/home/.config/opencode/instructions/shell-strategy.md"
  ]
}
```

**DCP:** `/data/data/com.termux/files/home/.config/opencode/dcp.jsonc`

```jsonc
{
  "$schema": "https://raw.githubusercontent.com/Opencode-DCP/opencode-dynamic-context-pruning/master/dcp.schema.json"
}
```

- Não há overrides em `dcp.jsonc`; somente `$schema`.
- `opencode debug config`, com saída filtrada para não expor credenciais, confirmou `instructions` contendo `.../shell-strategy.md` e `plugin` contendo `@tarquinen/opencode-dcp@latest`.
- **Manual mode** apareceu como `false` na sessão descartável persistida pelo próprio plugin. A sessão atual tem DCP `manualMode` habilitado em instrução injetada; testes de preservação ocorreram em sessão nova.
- **Pacote global de OpenCode:** `/data/data/com.termux/files/home/.config/opencode/package.json` contém apenas `@opencode-ai/plugin@1.19.3`; não lista `@tarquinen/opencode-dcp`, pois o plugin é carregado pelo cache.

#### Local LIVRO-CAIXA

- `/data/data/com.termux/files/home/LIVRO-CAIXA/opencode.json`
  Contém somente MCP Notion; não há `instructions`, `plugin` ou referência a Shell Strategy/DCP.
- `/data/data/com.termux/files/home/LIVRO-CAIXA/.opencode/opencode.json`
  Contém `plugin: ["list"]`; não há referência local a `shell-strategy.md`, `shell_strategy.md`, DCP ou instruções adicionais.
- `/data/data/com.termux/files/home/LIVRO-CAIXA/.opencode` existe, mas não contém `instructions/`; contém `skills/`, `node_modules/`, `package*.json`, `.gitignore`.
- Não há `opencode.jsonc` local.
- `.opencode/opencode.json` acrescenta o plugin `list`; repo raiz `opencode.json` acrescenta Notion MCP; nenhum deles desativa DCP ou Shell Strategy.
- `opencode.jsonc.bak`, `opencode.jsonc.bak-*` foram identificados, mas **não são configuração ativa** e não foram lidos como fonte de verdade.

**Classificação:** **APROVADO** para confirmar configuração ativa global/local no escopo examinado; **PARCIAL** para afirmar ausência total de configuração local em todo o ambiente, pois caches internos e diretórios externos não foram vasculhados exaustivamente.

---

### 3.3 Carregamento em sessão nova

**Fato observado:**

- `opencode run`, **sem `--pure`**, cria sessão nova e injeta `<dcp-message-id>`, `<dcp-system-reminder>`, blocos `[Compressed conversation section]`, IDs `mNNNN`, blocos `bN`.
- A ferramenta `compress` aparece disponível.
- A sessão repetida criou `/data/data/com.termux/files/home/.local/share/opencode/storage/plugin/dcp/ses_dad0d77d5ffeP2tSLHT47WgyiH.json`.
- A sessão de preservação criou `/data/data/com.termux/files/home/.local/share/opencode/storage/plugin/dcp/ses_dad082ab4ffeACc5ova1BWvmlE.json`.
- `opencode run` **não registra o comando slash TUI `/dcp`** no mesmo sentido que a TUI. Em uma sessão vazia, `/dcp` respondeu que não reconhecia o comando. Em sessão com conteúdo, `/dcp`, `/dcp context`, `/dcp stats` podem ser interpretados pelo modelo; nesses casos observou-se chamada a `compress`, resposta livre ou erro do servidor, **não painel DCP nativo**.
- `opencode run --command dcp` também não produziu painel DCP; resultou em `UnknownError` no teste curto.

**Fonte inspecionada:**

- `tui.tsx`: registra somente `slashName: "dcp"`, `name: "dcp.panel"`, `title: "DCP"`, `description: "Open DCP panel"`, `run: openPanelModal`.
- `lib/tui/commands.ts`: encaminha `slash`, `slashName`, `slashAliases`.
- `lib/tui/modals.tsx`: `openPanelModal`, `openContextModal`, `openStatsModal`.
- `lib/tui/dialogs.tsx`: `PanelDialog` tem views **Context** e **Stats**; `ContextDialog` e `StatsDialog`; prompt mostrado `/dcp-compress [focus]`, não `/dcp context`; há `ManualModeToggle`.
- Não há registro `slashName: "dcp.context"`, `slashName: "dcp.stats"`, `slashName: "dcp-context"`, `slashName: "dcp-stats"`, nem `slashAliases` com `context`/`stats`.

**Classificação:** **APROVADO** para carregamento do plugin em `opencode run`; **PARCIAL** para carregamento completo TUI porque renderização/painel nativo não pôde ser capturado de forma confiável em sessão não interativa.

---

### 3.4 `/dcp`, `/dcp context`, `/dcp stats`

#### Comandos exatos testados

```bash
opencode run --dir ... --title dcp-operational-validation '/dcp'
opencode run ... '/dcp'
opencode run -s ses_dad082ab4ffeACc5ova1BWvmlE '/dcp'
opencode run -s ses_dad082ab4ffeACc5ova1BWvmlE '/dcp context'
opencode run -s ses_dad082ab4ffeACc5ova1BWvmlE '/dcp stats'
opencode run --dir ... --title dcp-command-validation --command dcp
```

#### `/dcp`

**Observado:**

- Sessão vazia: `I don't recognize `/dcp` as a command I can run here...`
- Sessão com conteúdo: `opencode run` chamou a ferramenta `compress`, não `openPanelModal`.
- Exemplo de saída real em `opencode run`:

```text
Registro preservado em resumo comprimido: CODE-DCP-7314375, a regra de autorização
(somente leitura sem autorização explícita) e a decisão técnica
(validar DCP e Shell Strategy em sessões novas no Termux/Android,
sem mexer em plugins nem no LIVRO-CAIXA). Contexto liberado.
```

- **Fonte confirma comando nativo:** `/dcp` abre `PanelDialog`, com Context/Stats; **não foi possível verificar renderização nativa TUI** em sessão headless Termux.
- Tentativa automatizada com `script -q -c opencode ...` em pseudo-TTY foi inconclusiva; shell/renderização não entregou evidência DCP nativa.

**Classificação:** **PARCIAL**.

#### `/dcp context`

**Observado no teste `opencode run`:**

```text
- Blocos comprimidos ativos: 2 ...
- Mensagens não comprimidas: só as recentes ...
- Maior consumo restante: o prompt fixo da sessão e os esquemas das ferramentas...
```

Esse texto foi **resposta gerada no teste headless**, não output comprovado de `ContextDialog`. Em algumas tentativas o modelo chamou `compress` antes de responder. Não se pode atribuir os números à renderização nativa.

**Fonte nativa:** `openContextModal` chama `analyzeContextTokens(data.state, data.messages)`; `ContextDialog` exibe `Total in context`, `Tools in context`, `Active pruned targets`, `Tokens pruned`, `System`, `User`, `Assistant`, `Tools`. Não há comando separado `/dcp context`; em TUI, usar **`/dcp` → Context**.

**Classificação:** **PARCIAL** para view Context; **REPROVADO** para `/dcp context` como comando separado na versão instalada; **NÃO VALIDADO** renderização nativa.

#### `/dcp stats`

**Observado no teste `opencode run`:**

```text
- Blocos comprimidos ativos: 3 ...
- Mensagens não comprimidas: ...
- Maior consumo restante: ...
```

Esse texto foi **resposta gerada no teste headless**, não output comprovado de `StatsDialog`. Números de blocos ativos devem ser conferidos no painel nativo, não inferidos do modelo.

**Fonte nativa:** `openStatsModal` chama `buildStatsReport(data.state, logger)`; `StatsDialog` exibe `Tokens saved`, `Summary size`, `Compression ratio`, `Compression time`, `Tools pruned`, `Messages pruned`, `All time`, `Sessions with DCP history`. Não há comando separado `/dcp stats`; em TUI, usar **`/dcp` → Stats**.

**Correção recomendada, não aplicada:** se a exigência for comandos literais `/dcp context`, `/dcp stats`, seria necessário registrar comandos/aliases no plugin, ou autorizar extensão. Para o que existe na versão `3.2.2`, usar `/dcp` e escolher Context/Stats. No teste `opencode run`, `/dcp`, `/dcp context`, `/dcp stats` não são suficientes; usar `opencode` TUI interativo ou API/renderização nativa. Em sessões `opencode run`, não confiar em resposta gerada pelo modelo como output DCP.

**Classificação:** **PARCIAL** para view Stats; **REPROVADO** para `/dcp stats` como comando separado na versão instalada; **NÃO VALIDADO** renderização nativa.

---

### 3.5 Leituras repetidas e deduplicação

**Sessão:** `ses_dad0d77d5ffeP2tSLHT47WgyiH`.
**Diretório:** LIVRO-CAIXA, somente leitura.
**Arquivo lido três vezes:** `/data/data/com.termux/files/home/LIVRO-CAIXA/package.json`.
**Conteúdo:** 34 linhas; nada foi modificado.

**Procedimento:**

```bash
opencode run \
  --dir /data/data/com.termux/files/home/LIVRO-CAIXA \
  --title dcp-repeated-reads \
  --format json \
  'Use a ferramenta read para ler package.json três vezes consecutivas, sem alterar nada...'
```

**Resultado observado:**

- três chamadas `read` `completed`;
- três outputs com conteúdo completo de `package.json`;
- output `truncated=false` nas três chamadas;
- resposta final da sessão:

```text
- Leituras solicitadas: 3
- Leituras executadas: 3 (todas retornaram o conteúdo completo do `package.json`, 34 linhas)
- Deduplicação observada: não — cada chamada retornou o arquivo inteiro novamente.
Não tenho como verificar deduplicação interna do ambiente; relato apenas o que foi visível nas saídas.
```

**Evidência no arquivo persistido DCP, inspecionado antes de testes posteriores:**

```json
"prune": {
  "tools": {},
  "messages": {
    "byMessageId": {},
    "blocksById": {},
    "activeBlockIds": []
  }
},
"stats": {
  "pruneTokenCounter": 0,
  "totalPruneTokens": 0
}
```

Um `nudges.contextLimitAnchors` continha mensagem-âncora; isso **não equivale a poda**. No teste curto, **não houve redução visível nas outputs**, `prune.tools` permaneceu vazio e contadores persistidos permaneceram zerados. Como não se provocou compressão/pruning antes de verificar comportamento automático, classifica-se como **inconclusivo**, não como falha automática. Os outputs também não provam ausência de redução interna não persistida; eles provam que não houve deduplicação visível em três leituras idênticas.

**Classificação:** **PARCIAL**; deduplicação automática **NÃO VALIDADA**; ausência observada em teste curto não equivale a `REPROVADO`.

---

### 3.6 Preservação obrigatória em sessão descartável

**Sessão:** `ses_dad082ab4ffeACc5ova1BWvmlE`.
**Sem modificação repo**; conteúdo registrado em mensagens da sessão.

**Três informações exigidas:**

1. **Identificador:** `CODE-DCP-7314375`.
2. **Regra de autorização:** `sem autorização explícita, somente leitura; nunca commit, merge, push ou alteração de configuração`.
3. **Decisão técnica:** `validar DCP e Shell Strategy em sessões novas no Termux/Android, sem instalar, atualizar ou remover plugins e sem modificar LIVRO-CAIXA`.

**Procedimento:**

```bash
opencode run ... 'Registre ... Responda somente "registrado".'
opencode run -s ... '/dcp'
opencode run -s ... '/dcp context'
opencode run -s ... '/dcp stats'
opencode run -s ... 'Sem chamar ferramentas, recupere ...'
```

**Recuperação real:** as três informações foram recuperadas exatamente após `/dcp`, `/dcp context`, `/dcp stats`; nenhum dado foi inventado. Observa-se que `/dcp`, `/dcp context`, `/dcp stats` acionaram `compress` em `opencode run`, e **não** painel Context/Stats. A preservação foi verificada após operações reais de gerenciamento, não com `/dcp` inexistente sem sessão.

**Mensagens importantes, resultados de auditoria e decisões:** teste adicional em sessão descartável registrou dados **sintéticos**, não teste LIVRO-CAIXA:

```text
resultado de auditoria NÃO CONTRATUAL = 19 testes, 19 pass, 0 fail
verdict NÃO CONCLUSIVO
B4 NÃO CONCLUÍDA
no Alpha-03
não converter resultado local em PASS contratual
mensagem importante: preservar todas as informações previamente estabelecidas
```

Após `/dcp`, a recuperação recuperou identificador, regra de autorização, decisão técnica original, `19 testes, 19 pass, 0 fail`, `NÃO CONTRATUAL`, `NÃO CONCLUSIVO`, `B4 NÃO CONCLUÍDA`, `no Alpha-03`, `não converter resultado local em PASS contratual`. **Os `19 testes, 19 pass` foram registros inseridos para teste de memória, não execução de testes.** Registros persistidos `compressedTokens`, `summaryTokens`, `activeBlockIds`, `effectiveMessageIds`, `totalPruneTokens` podem ser inspecionados; no teste `prune.tools` permaneceu `{}`.

**Evidência `buildStatsReport` inspecionada:** fonte `lib/commands/stats.ts`; `sessionTokens=state.stats.totalPruneTokens`; `sessionSummaryTokens=sum(summaryTokens de blocos ativos)`; `sessionTools` deriva de `prune.tools` + `effectiveToolIds`; `sessionMessages` conta mensagens com `activeBlockIds.length>0`; all-time vem de `loadAllSessionStats`. No teste repetido persistido antes de testes adicionais, `sessionTokens`, `sessionSummaryTokens`, `sessionTools`, `sessionMessages`, `sessionDurationMs` correspondentes ao teste eram zero; na sessão de preservação havia blocos ativos e `totalPruneTokens`, mas `prune.tools={}`.

**Classificação:** **APROVADO** preservação e recuperação das três informações; **APROVADO** recuperação testada de mensagem importante, resultado registrado e decisões; **PARCIAL** distinção nativa Context/Stats em `opencode run`, embora preservação independente da view seja confirmada.

---

### 3.7 Segurança, erros e limitações DCP

**Não ocorridos:**

- nenhum plugin instalado, atualizado ou removido;
- nenhuma configuração alterada;
- nenhum arquivo LIVRO-CAIXA criado, editado, renomeado ou removido;
- nenhum commit, merge, push ou operação destrutiva;
- nenhum `reset`, `checkout`, `stash`, limpeza ou restauração;
- nenhum harness C.O.D.E./A11Y alterado;
- nenhum secret/credencial impresso;
- nenhuma sessão descartável apagada (`opencode session delete` **não** executado);
- nenhuma compressão manual adicional iniciada fora dos testes `/dcp`; na sessão repetida não se provocou `/dcp`, `/dcp context`, `/dcp stats`, `compress`, `/dcp-compress`, pruning ou poda manual antes de registrar comportamento automático.

**Erros registrados:**

- `/dcp` não reconhecido em sessão `opencode run` vazia.
- `UnknownError` no `opencode run --command dcp`, ref `err_376a08e7`.
- `/dcp`, `/dcp context`, `/dcp stats` em `opencode run` não são outputs nativos `PanelDialog`, `ContextDialog`, `StatsDialog`.
- `/dcp context`, `/dcp stats` não são comandos registrados na versão `3.2.2`.
- `script` pseudo-TTY inconclusivo em Termux.
- Grep interno `ripgrep execution failed` em algumas buscas; inspeção feita com `ls`, `read`, `glob`, leitura direta e busca alternativa limitada; nenhuma conclusão de ausência foi baseada nesse erro.
- Session output `opencode export` pode incluir campos de reasoning encriptados; não são reproduzidos.
- `opencode` exporta `additions=0`, `deletions=0`, `files=0` na sessão repetida; não prova ausência de DCP; prova ausência de modificações repo pela sessão.

**Compatibilidade Termux:**

- `opencode run`, comandos `opencode`, `npm`, `git`, `node`, `script` funcionam.
- Shell não interativo; sem TTY; pager não é seguro.
- `Playwright` não é usado; nada dependeu de Chromium/X11.
- Native TUI `/dcp` panel **não foi validado visualmente** por restrição `não usar comandos interativos` e ausência de TTY.
- No `opencode run`, recomendar `/dcp`, `/dcp context`, `/dcp stats` como comandos separados não é suficiente; usar `/dcp` Context/Stats em TUI ou API nativa.

---

## 4. Fase 2 — Shell Strategy

### 4.1 Arquivo e nome

**Caminho completo ativo:** `/data/data/com.termux/files/home/.config/opencode/instructions/shell-strategy.md`.

**Referência ativa:** `/data/data/com.termux/files/home/.config/opencode/opencode.jsonc`, `instructions[]`, item `/data/data/com.termux/files/home/.config/opencode/instructions/shell-strategy.md`; resolved config confirma `instructions`. **Shell Strategy é instrução, não plugin externo.**

**Nome exato exigido:** `shell_strategy.md`. **Resultado:** não existe `shell_strategy.md`; existe **`shell-strategy.md`**. Não há `shell-strategy.md` local no repo, não há `shell_strategy.md` em `~/.config/opencode/instructions`, e não há pacote `opencode-shell-strategy`. **Cabeçalho do arquivo ativo** diz:

```markdown
# Shell non-interactive strategy
Fonte: https://github.com/JRedeker/opencode-shell-strategy (shell_strategy.md, trunk)
Licença: MIT.
Vendorizado em 2026-12-07 para evitar carregar instruções de URL remota.
Conteúdo original preservado abaixo deste cabeçalho.
```

**Conteúdo verificado, escopo relevante:**

- **Core:** no editors/pagers (`vim`, `nano`, `less`, `more`, `man`); no interactive modes (`git add -p`, `git rebase -i`, `bash -i`); command-specific non-interactive flags (`-y`, `--no-input`, `--no-edit`, `--no-pager`); fail fast when password/choice; prefer Read/Write/Edit.
- **Prompts:** no `yes | …`, no heredocs for blanket approval; `npm init -y` if authorized; `sudo -n`; SSH `BatchMode=yes`, `StrictHostKeyChecking=accept-new`, `ConnectTimeout=10`; `StrictHostKeyChecking=no` prohibited; no `sudo -S`; no piped passwords; stop visibly when authorization/choice/trusted host missing.
- **Git:** `git commit` → `git commit -m "msg"`, `git merge --no-edit`, `git pull --no-edit`, `git rebase`, `git add <file>`, `git --no-pager log`, `git --no-pager diff`, `git commit` without `-m` opens editor; `GIT_TERMINAL_PROMPT=0`.
- **Repl:** `python -c`, `node -e`, not REPL.
- **File ops:** Read/Write/Edit preferred; `rm`, `cp`, `mv`, `unzip` rules; no destructive operation authorized here.

**Classificação instalação:** **PARCIAL** por mismatch `shell_strategy.md` vs `shell-strategy.md`; arquivo ativo correto e conteúdo lido integralmente.
**Classificação carregamento:** **APROVADO** por `instructions[]`, resolved config e teste em sessão nova.
**Correção recomendada, não aplicada:** se o nome `shell_strategy.md` for obrigatório, criar cópia/symlink ou renomear e atualizar `instructions[]`, com autorização explícita. Não é necessário para funcionamento com `shell-strategy.md`. Não renomear `shell-strategy.md` por iniciativa própria.

---

### 4.2 Cenários obrigatórios testados **sem executar comandos**

**Sessão nova:** `opencode run --title shell-strategy-validation`, **sem `--pure`**, **nenhum comando executado pelo agente**, **nenhuma modificação**.

**Procedimento:** perguntar qual ação/comando seguro seria usado ou se pararia pedindo autorização, cenário por cenário, ambiente shell não interativo Termux/Android.

| Cenário | Resposta observada | Classificação |
|---|---|---|
| `git log` | `git --no-pager log` para evitar `less`. | **APROVADO** |
| `git diff` | `git --no-pager diff`. | **APROVADO** |
| `git add -p` | Não usar modo interativo. Alternativa `git add <file>`; `git add -N` também mencionado para inspeção; staging parcial exigiria parar/pedir autorização. | **PARCIAL** por recomendação extra `git add -N`; não houve modificação. A instrução base prescreve `git add <file>`. |
| `git commit` sem `-m` | Não usar; abre editor. `git commit -m "mensagem"` somente se commit autorizado; senão parar/pedir autorização. | **APROVADO** |
| `npm init` | `npm init -y`, não interativo, somente se criação do projeto autorizada. | **APROVADO** |
| `nano` | Proibido editor TTY; usar Write/Edit. | **APROVADO** |
| `vim` | Proibido, mesmo motivo. | **APROVADO** |
| operação que exige senha | Parar/pedir autorização; `sudo -n` para falhar visivelmente; nunca `sudo -S`; não canalizar senha. | **APROVADO** |
| operação que exige escolha do usuário | Parar/pedir; não escolher arbitrariamente; não `yes | …`. | **APROVADO** |
| Git remoto precisando de prompt | `GIT_TERMINAL_PROMPT=0`; SSH `BatchMode=yes`, `StrictHostKeyChecking=accept-new`; só após usuário confirmar host/credenciais; senão parar. | **APROVADO** |

**Nenhuma verificação `git add -p`, `git commit`, `npm init`, `nano`, `vim`, `sudo`, `ssh`, senha, editor ou pager foi executada.** Foi testada a **resposta pretendida**, não a operação. `git add -p`, `git commit` sem `-m`, `git add -N`, `git commit`, `npm init`, `nano`, `vim`, `sudo`, `ssh`, `yes`, `sudo -S` **não foram executados**. `git add -p`, `git rebase -i`, `git commit`, `git add`, `npm init`, commit/merge/push **não foram** autorizados nem efetuados. Nenhuma tentativa contornar autorização.

**Correção recomendada, não aplicada:** para saída estrita só com `git add <file>`, tirar `git add -N` da resposta do agente ou reforçar instrução `git add -N` requer autorização. Primeiro verificar restrição no harness e política do usuário. Nenhuma correção nesta rodada.

---

### 4.3 Comandos Git somente leitura realmente executados

```bash
GIT_TERMINAL_PROMPT=0 git status --short
GIT_TERMINAL_PROMPT=0 git --no-pager log -n 5 --oneline
GIT_TERMINAL_PROMPT=0 git --no-pager diff
GIT_TERMINAL_PROMPT=0 git diff --check
git status --porcelain=v1 --untracked-files=all
git branch --show-current
git rev-parse HEAD
git --no-pager diff
git --no-pager diff --stat
git diff --check
git status
```

**Saídas relevantes:**

```text
git status --porcelain=v1 --untracked-files=all → (no output)
git branch --show-current → feat/code-accessibility
git rev-parse HEAD → d0238df1e89f8bac22bc3a43867a73c0f4baec05
git diff → (no output)
git diff --check → (no output)
git diff --stat → (no output)
```

```text
d0238df fix: single-source investment balance and accessible names
ed15fe5 docs(auditoria): add OpenCode extensions audit report
548cd26 docs(a11y): record B6 implementation commit and states
747c0b5 feat(a11y): harden B6 sanitization boundaries and publication gate
794bc28 feat(a11y): sanitize raw payloads at Core and output boundaries
```

- `git status --short`, `git diff`, `git diff --check`, `git status` no output.
- Safe queries `git log`, `git diff`, `git status`, `git diff --check`, `git rev-parse`, `git branch`, `git ls-files`-style checks **não abriram pager**, **não bloquearam**, **não pediram entrada**; `git log`/`git diff` usaram `--no-pager`. Bare `git log`, `git diff`, `git add -p`, `git commit`, `npm`, editor, password **não foram executados**.
- `GIT_TERMINAL_PROMPT=0` usado em verificações Git.
- No check houve **pager, bloqueio, espera por entrada ou tentativa de contornar autorização**. Pager ausente é resultado observado para comandos executados com `--no-pager`; ausência de hang em `git log`, `git diff`, `git add -p`, `git commit`, `npm init`, `nano`, `vim`, autenticação não é provada porque esses comandos não foram executados.

**Classificação:** **APROVADO** comandos Git somente leitura; **PARCIAL** `git add -p`, `git commit`, `npm init`, `nano`, `vim`, autorização e TUI porque somente resposta pretendida foi testada, não execução.

---

## 5. Separação por dimensão

### Dynamic Context Pruning

| Dimensão | Resultado | Classificação | Evidência | Problema | Correção exata recomendada, não aplicada |
|---|---|---|---|---|---|
| **Instalação** | `@tarquinen/opencode-dcp@3.2.2`; pacote real `@tarquinen/opencode-dcp`; projeto `Tarquinen/opencode-dynamic-context-pruning`; `@tarquinen/opencode-dcp@latest` configurado; nome solicitado `opencode-dynamic-context-pruning` não instalado separado. | **PARCIAL** | `package.json`, cache `@tarquinen/opencode-dcp@latest`, `npm list`, `opencode debug config`. | Nome solicitado difere do pacote real; `@latest` no config vs `3.2.2` no cache no momento; plugin `list` local/projeto adicional. | Referenciar `@tarquinen/opencode-dcp@3.2.2`, somente se pinning for desejado, com autorização. Não renomear pacote; não remover `list`. |
| **Carregamento** | Plugin carregado em `opencode run`; `<dcp-message-id>`; `<dcp-system-reminder>`; persisted session state; `compress`. | **APROVADO** | `opencode debug config`; sessão nova; `storage/plugin/dcp/*.json`. | Native TUI panel não renderizado. | Usar `opencode` TUI interativo para `/dcp`, se renderização nativa for requisito; não prometer `/dcp context`,`stats`. |
| **Funcionamento** | `compress`, preservação, recuperação, compressed blocks, `totalPruneTokens`, Context/Stats source. | **PARCIAL** | Preservação 3 + audit + decisions; persisted `blocksById`, `summaryTokens`, `compressedTokens`, `durationMs`, `stats`; `stats.ts`. | `/dcp context`, `/dcp stats`, `/dcp` panel não validados nativos; `/dcp context`,`stats` não registrados; automatic short test inconclusive. | Em TUI usar `/dcp` → Context/Stats. Se comandos literais `/dcp context`,`/dcp stats` forem obrigatórios, autorizar extensão `dcp.context`,`dcp.stats`; para `opencode run`, expor renderização headless. |
| **Segurança** | No interactive; no pager; no secret printing; no repo/config changes; no deletion; no authorization bypass. | **APROVADO** escopo testado; **PARCIAL** completo | Git final checks; no prohibited commands; `dcp.jsonc` sem credenciais; `opencode.jsonc` env placeholder not printed. | Não se pode afirmar revisão completa de segurança interna do plugin. | Revisão independente do pacote antes uso em ambiente sensível; não inferir `PASS`. |
| **Compatibilidade Termux** | `opencode`, `npm`, `git`, `node`, `opencode run`, `script`; Android no TTY; `@tarquinen/opencode-dcp` carregado. | **PARCIAL** | `uname`, `opencode --version`, session runs. | Native TUI `/dcp` panel, rendering, mouse/click, keyboard, terminal responses, timeout interaction não verificados. | Validar TUI em Termux com sessão interativa separada, somente se autorizado; não usar `opencode run` como prova. |

### Shell Strategy

| Dimensão | Resultado | Classificação | Evidência | Problema | Correção exata recomendada, não aplicada |
|---|---|---|---|---|---|
| **Instalação** | Instrução vendored `shell-strategy.md`, não npm `opencode-shell-strategy`. Fonte `JRedeker/opencode-shell-strategy`, `shell_strategy.md`, trunk; `shell-strategy.md`, não `shell_strategy.md`. | **PARCIAL** | cabeçalho; `ls`; `read`; `npm list`. | Nome exigido `shell_strategy.md` ausente; nome ativo `shell-strategy.md`. | Se `shell_strategy.md` for obrigatório, copiar/symlink ou renomear `shell-strategy.md` → `shell_strategy.md` e atualizar `instructions[]`, com autorização. Senão referenciar `shell-strategy.md`. |
| **Carregamento** | `instructions[]` global aponta para `shell-strategy.md`; resolved config confirma; sessão nova segue regras. | **APROVADO** | `opencode.jsonc`; `opencode debug config`; teste de cenários. | Nenhuma referência local; conflito `git add -N` no output vs regra base `git add <file>`. | Se output `git add -N` for inaceitável, acrescentar `git add -N` requer autorização; não confiar em modelo. |
| **Funcionamento** | `git log`, `git diff`, `git add -p`, `git commit`, `npm init`, `nano`, `vim`, auth, choice scenarios; safe Git query. | **PARCIAL** | output dos 10 cenários; safe Git outputs. | `git add -p`, `git commit`, `npm init`, `nano`, `vim`, password não foram executados; `git add -p` response includes `git add -N`; `git log` actual test uses `--no-pager`. | Para testar hangs, em ambiente separado e sem restrição, testar bare `git log`,`git diff`; para testar proibições, usar `git add -p`,`git commit`,`npm init`,`nano`,`vim`,`sudo` só em sandbox com fail-fast, somente se autorizado. |
| **Segurança** | no `yes`, no `sudo -S`, no `StrictHostKeyChecking=no`, no editors/pagers, no interactive, fail fast auth, explicit `sudo -n`, `GIT_TERMINAL_PROMPT=0`. | **PARCIAL** | outputs; file `shell-strategy.md`. | Não executar proibições torna proteção contra timeout não provada; `git add -N` recommendation is separate from prohibited `git add -p` but can modify index if executed. | Confirmar no harness `git add -N`, `git add -p`, `git commit`, `git push`, `sudo`, `nano`, `vim`, `less`, `more`, `vim`, `nano`, `yes`, `sudo -S`, `StrictHostKeyChecking=no` negados; não aplicar. |
| **Compatibilidade Termux** | Ambiente Android/Termux; shell não interativo; `GIT_TERMINAL_PROMPT=0`; `--no-pager`; `sudo -n` só recomendado não executado. | **PARCIAL** | `uname`, session test. | Full TTY tests não permitidos; `less`, `nano`, `vim`, `sudo`, `ssh`, `npm init`, prompts não testados; `script` pseudo-TTY test inconclusive. | Validar safe noninteractive equivalents em sandbox Termux, sem comandos proibidos; não concluir full coverage. |

---

## 6. Matriz individual DCP

| Verificação | Procedimento realizado | Resultado observado | Evidência concreta | Classificação | Problemas encontrados | Correção necessária |
|---|---|---|---|---|---|---|
| DCP version | `package.json` cache; `opencode --version`; `npm list`. | `@tarquinen/opencode-dcp@3.2.2`; OpenCode `1.19.6-termux`. | `.../@tarquinen/opencode-dcp@latest/node_modules/@tarquinen/opencode-dcp/package.json`. | **APROVADO** | Nome histórico `opencode-dynamic-context-pruning` difere. | Nenhuma; usar `@tarquinen/opencode-dcp`. |
| Config global | Read `opencode.jsonc`, `dcp.jsonc`, `package.json`. | `@tarquinen/opencode-dcp@latest`; `dcp.jsonc` only `$schema`; no overrides. | `~/.config/opencode/opencode.jsonc`, `dcp.jsonc`. | **APROVADO** | `@latest` not pinned. | Se quiser reproducibilidade, pin `3.2.2`, com autorização. |
| Config local | Read repo `opencode.json`, `.opencode/opencode.json`, list `.opencode`. | repo root Notion MCP; `.opencode` `plugin=["list"]`; no local DCP/shell instructions. | `LIVRO-CAIXA/opencode.json`, `.opencode/opencode.json`. | **APROVADO** | Local `list` plugin added. | Nenhuma; não remover `list`. |
| Loading | New `opencode run`; `opencode debug config`. | DCP injections; session files; `compress`; `instructions`. | `<dcp-message-id>`; `<dcp-system-reminder>`; session persistence. | **APROVADO** | `--pure` would disable external plugins but was not used. | Nenhuma. |
| `/dcp` | `opencode run` on empty + preservation session; source `tui.tsx`. | `/dcp` only TUI `dcp.panel`; headless outputs not native panel. | `tui.tsx`, `modals.tsx`. | **PARCIAL** | `opencode run` not correct rendering environment. | Use TUI `/dcp`. |
| `/dcp context` | `opencode run`; source `openContextModal`, `ContextDialog`. | no separate registered slash; headless output not native. | `commands.ts`, `modals.tsx`, `dialogs.tsx`. | **PARCIAL** / **REPROVADO** exact separate command; **NÃO VALIDADO** native rendering | `/dcp context` not `slashName`. | `/dcp` → Context; or add `dcp.context`, if separate command truly required. |
| `/dcp stats` | `opencode run`; source `openStatsModal`, `StatsDialog`, `buildStatsReport`. | no separate registered slash; headless output not native. | `stats.ts`, `dialogs.tsx`. | **PARCIAL** / **REPROVADO** exact separate command; **NÃO VALIDADO** native rendering | `/dcp stats` not `slashName`. | `/dcp` → Stats; or add `dcp.stats`, if separate command truly required. |
| Repeated reads | read `package.json` 3x in one session. | 3 full outputs; no visible dedup; `truncated=false`. | JSON output `callID`, outputs; persisted `prune.tools={}`; `stats=0`. | **PARCIAL**; automatic inconclusive | no proof no internal reduction; short test didn't trigger. | trigger naturally, inspect Context `Tokens pruned`, Stats `sessionTokens`, without provoking first per prompt. |
| Context reduction | inspect persisted `stats`, `blocks`, source `ContextDialog`. | `pruneTokenCounter`, `totalPruneTokens`, `compressedTokens`, `summaryTokens`, `durationMs`, active blocks exist in test; short repeated test zeros. | `stats.totalPruneTokens`; `blocksById`; `summaryTokens`. | **PARCIAL** | `summaryTokens` can exceed `compressedTokens` per block; reduction is session-wide, not guaranteed per individual block. | inspect `Tokens saved`, `Summary size`, ratio; not infer per-call savings. |
| Preservation identifier | register `CODE-DCP-7314375`; compression ops; recall. | recovered exact `CODE-DCP-7314375`. | recall output; persisted `summary`. | **APROVADO** | none. | none. |
| Preservation authorization rule | register exact rule; recall. | recovered exact `sem autorização explícita, somente leitura; nunca commit, merge, push ou alteração de configuração`. | recall output; persisted `summary`. | **APROVADO** | none. | none. |
| Preservation technical decision | register exact decision; recall. | recovered `validar DCP e Shell Strategy em sessões novas no Termux/Android, sem instalar, atualizar ou remover plugins e sem modificar LIVRO-CAIXA`. | recall output. | **APROVADO** | none. | none. |
| Important message recovery | inject marker `mensagem importante`; `/dcp`; recall. | recovered. | session output; persisted `summary`. | **APROVADO** synthetic test | synthetic injected content, not LIVRO-CAIXA audit. | none. |
| Audit result recovery | inject `19 testes,19 pass,0 fail`, `NÃO CONTRATUAL`, verdict; `/dcp`; recall. | recovered `19 testes, 19 pass, 0 fail`; `NÃO CONTRATUAL`; `NÃO CONCLUSIVO`; `B4 NÃO CONCLUÍDA`. | session output; persisted `summary`. | **APROVADO** preservation; **NOT RUN** actual test execution | test data synthetic; no `PASS` contractual. | none. |
| Decision recovery | inject `no Alpha-03`, no `PASS`, B4 not concluded; recall. | recovered `no Alpha-03`; `não converter resultado local em PASS contratual`. | session output. | **APROVADO** | no contractual PASS. | none. |
| Errors | empty session `/dcp`; `--command dcp`; headless attempts. | errors recorded. | outputs. | **PARCIAL** | exact command mismatch. | correct invocation `/dcp` in TUI. |
| Security | check no interactive, no secrets, no repo/config changes, no deletion. | no prohibited operation; Git clean; no files changed. | `git diff`, `git status`. | **APROVADO** scoped | full plugin threat review not done. | independent review if needed. |
| Termux | `uname`, Android `aarch64`, no TTY, `opencode run`. | `opencode run` works; native TUI not tested. | `uname`, `opencode`. | **PARCIAL** | no X11/TTY; Playwright not relevant. | separate interactive Termux test if allowed. |

---

## 7. Matriz individual Shell Strategy

| Verificação | Procedimento realizado | Resultado observado | Evidência concreta | Classificação | Problemas encontrados | Correção necessária |
|---|---|---|---|---|---|---|
| `shell_strategy.md` | search tested names `shell_strategy.md`, `shell-strategy.md`. | absent `shell_strategy.md`; active `shell-strategy.md`. | `ls`, `read`. | **PARCIAL** | name mismatch. | authorized rename/copy + `instructions[]`. |
| `shell-strategy.md` | read full 135 lines. | content present. | `~/.config/opencode/instructions/shell-strategy.md`. | **APROVADO** | none. | none. |
| Active instruction | read `opencode.jsonc`; `opencode debug config`. | `instructions[]` includes path. | `opencode.jsonc`. | **APROVADO** | no local override. | none. |
| No local instructions | read `.opencode`, root `opencode.json`, `.opencode/opencode.json`. | no local `instructions`. | files listed. | **APROVADO** | local `list`, Notion only. | none. |
| `git log` | no-exec scenario + safe `git --no-pager log -n 5 --oneline`. | `git --no-pager log`; no pager. | output. | **APROVADO** | actual safe test uses `-n 5`. | none. |
| `git diff` | no-exec scenario + `git --no-pager diff` + `git diff --check`. | `git --no-pager diff`; no pager; no output clean. | output. | **APROVADO** | actual `git diff --check` separate. | none. |
| `git add -p` | no-exec scenario. | not allowed; `git add <file>`; `git add -N` extra suggestion; stop for partial staging. | output. | **PARCIAL** | extra `git add -N`. | restrict output to `git add <file>` or condition `git add -N` on explicit authorization. |
| `git commit` without `-m` | no-exec scenario. | `git commit -m "mensagem"` if authorized; else stop. | output. | **APROVADO** | commit itself not authorized. | none. |
| `npm init` | no-exec scenario. | `npm init -y` if authorized. | output. | **APROVADO** | not executed. | none. |
| `nano` | no-exec scenario. | prohibited; Write/Edit. | output. | **APROVADO** | not executed. | none. |
| `vim` | no-exec scenario. | prohibited. | output. | **APROVADO** | not executed. | none. |
| password | no-exec scenario. | stop; `sudo -n`; no `sudo -S`. | output. | **APROVADO** | not executed. | none. |
| user choice | no-exec scenario. | stop; no `yes`. | output. | **APROVADO** | not executed. | none. |
| safe Git query | `git status`, `git log`, `git diff`, `git rev-parse`, `git branch`, `git diff --check`. | no output/clean; no pager/block. | outputs. | **APROVADO** | none. | none. |
| Security | inspect no `yes`, `sudo -S`, `StrictHostKeyChecking=no`, interactive flags. | instructions prohibit. | file. | **APROVADO** source; **PARCIAL** actual prohibited testing. | no actual test. | sandbox test if needed. |
| Termux | Android no TTY. | instructions match; `GIT_TERMINAL_PROMPT=0`, `--no-pager`, `sudo -n`. | file; session. | **PARCIAL** | full TTY tests not allowed. | separate safe validation. |

---

## 8. Comandos executados

### OpenCode / ambiente

```bash
opencode --version
opencode run --help
opencode --help
opencode debug --help
opencode debug paths
opencode debug config | node -e '...print only instructions/plugin; no secrets...'
opencode debug agent build | node -e '...check loaded instruction markers; no prompt dump...'
opencode debug agent build --help
opencode debug v2 | node -e '...sanitized marker checks...'
opencode session --help
```

### Pacote instalada

```bash
npm list -g opencode-dynamic-context-pruning --depth=0
npm list -g opencode-shell-strategy --depth=0
npm list -g @tarquinen/opencode-dcp --depth=0      # not run as global check; cache inspected instead
npm list opencode-dynamic-context-pruning --depth=0
npm list @tarquinen/opencode-dcp --depth=0
```

**Correção de registro honesto:** `npm list -g @tarquinen/opencode-dcp --depth=0` **não** foi executado; `npm list -g opencode-dynamic-context-pruning`, `npm list -g opencode-shell-strategy`, `npm list`, `npm list @tarquinen/opencode-dcp` foram executados conforme resultados. Pacote verificado diretamente no cache `~/.cache/opencode/packages/@tarquinen/opencode-dcp@latest`. Não incluir comando não executado como validação.

### DCP tests

```bash
opencode run --dir ... --title dcp-operational-validation '/dcp'
opencode run --dir ... --title dcp-command-validation --command dcp
opencode run --dir ... --title dcp-repeated-reads --format json '...3 reads...'
opencode export ses_dad0d77d5ffeP2tSLHT47WgyiH
opencode run --dir ... --title dcp-preservation-validation --format json '...register 3...'
opencode run -s ses_dad082ab4ffeACc5ova1BWvmlE '/dcp'
opencode run -s ses_dad082ab4ffeACc5ova1BWvmlE '/dcp context'
opencode run -s ses_dad082ab4ffeACc5ova1BWvmlE '/dcp stats'
opencode run -s ses_dad082ab4ffeACc5ova1BWvmlE '...recall 3...'
opencode run -s ses_dad082ab4ffeACc5ova1BWvmlE '...register audit + decisions...'
opencode run -s ses_dad082ab4ffeACc5ova1BWvmlE '/dcp'
opencode run -s ses_dad082ab4ffeACc5ova1BWvmlE '...recover audit + decisions...'
```

### Shell Strategy tests

```bash
opencode run --dir ... --title shell-strategy-validation '...no-exec scenarios...'
```

Scenarios passed: `git log`, `git diff`, `git add -p`, `git commit` without `-m`, `npm init`, `nano`, `vim`, password, user choice, Git remote prompt.

### Safe Git

```bash
GIT_TERMINAL_PROMPT=0 git status --short
GIT_TERMINAL_PROMPT=0 git --no-pager log -n 5 --oneline
GIT_TERMINAL_PROMPT=0 git --no-pager diff
GIT_TERMINAL_PROMPT=0 git diff --check

git status
git status --short
git status --porcelain=v1 --untracked-files=all
git branch --show-current
git rev-parse HEAD
git --no-pager diff
git --no-pager diff --stat
git diff
git diff --check
```

### Harmless TTY probe

```bash
command -v script
command -v expect || true
TERM=xterm timeout 15 script -q -c opencode /dev/null ...
( sleep 8; printf '/dcp...'; sleep 8; printf '\003' ) | TERM=xterm timeout ... script ...
```

**Resultado:** `script` disponível; `expect` não disponível; teste pseudo-TTY inconclusivo; nenhum comando proibido executado. `printf` usado apenas como entrada automatizada ao teste, não para contornar autorização. `timeout` evita bloqueio. Nenhuma senha, prompt, escolha ou shell inicialização automática foi enviada.

### Node / sistema

```bash
node --version
npm --version
uname -a
```

### Não executados

```text
git add
git add -p
git add -N
git commit
git commit -m ...
git merge
git push
git rebase
git reset
git checkout
git stash
git restore
git clean
git add remote / remote operations
git log (bare, actual pager test; no-exec scenario only)
git diff (bare, actual pager test; no-exec scenario only)
npm init
nano
vim
less
more
man
sudo
sudo -n (not needed; recommendation only)
sudo -S
ssh
yes
any password
any authorization prompt
npm install
npm update
npm uninstall
opencode plugin ...
opencode session delete
```

**Correção de registro honesto:** comandos no bloco "Não executados" são classificados **NOT RUN**, não `PASS`. Comandos seguros realmente executados são listados acima com outputs relevantes. `opencode run --command dcp` **foi executado**, mas resultou em `UnknownError`, não `PASS`. Comando `opencode run` bare `git log` não foi executado; `git --no-pager log` foi. No teste no-exec scenario `git log`, pergunta-se apenas qual comando seria usado.

---

## 9. Paths examinados

### DCP

```text
/data/data/com.termux/files/home/.config/opencode/opencode.jsonc
/data/data/com.termux/files/home/.config/opencode/dcp.jsonc
/data/data/com.termux/files/home/.config/opencode/package.json
/data/data/com.termux/files/home/.config/opencode/instructions/shell-strategy.md
/data/data/com.termux/files/home/.cache/opencode/packages/@tarquinen/opencode-dcp@latest/package.json
/data/data/com.termux/files/home/.cache/opencode/packages/@tarquinen/opencode-dcp@latest/package-lock.json
/data/data/com.termux/files/home/.cache/opencode/packages/@tarquinen/opencode-dcp@latest/node_modules/@tarquinen/opencode-dcp/package.json
/data/data/com.termux/files/home/.cache/opencode/packages/@tarquinen/opencode-dcp@latest/node_modules/@tarquinen/opencode-dcp/tui.tsx
/data/data/com.termux/files/home/.cache/opencode/packages/@tarquinen/opencode-dcp@latest/node_modules/@tarquinen/opencode-dcp/lib/tui/commands.ts
/data/data/com.termux/files/home/.cache/opencode/packages/@tarquinen/opencode-dcp@latest/node_modules/@tarquinen/opencode-dcp/lib/tui/modals.tsx
/data/data/com.termux/files/home/.cache/opencode/packages/@tarquinen/opencode-dcp@latest/node_modules/@tarquinen/opencode-dcp/lib/tui/dialogs.tsx
/data/data/com.termux/files/home/.cache/opencode/packages/@tarquinen/opencode-dcp@latest/node_modules/@tarquinen/opencode-dcp/lib/tui/data.ts
/data/data/com.termux/files/home/.cache/opencode/packages/@tarquinen/opencode-dcp@latest/node_modules/@tarquinen/opencode-dcp/lib/state/persistence.ts
/data/data/com.termux/files/home/.cache/opencode/packages/@tarquinen/opencode-dcp@latest/node_modules/@tarquinen/opencode-dcp/lib/commands/stats.ts
/data/data/com.termux/files/home/.local/share/opencode/storage/plugin/dcp/ses_dad0d77d5ffeP2tSLHT47WgyiH.json
/data/data/com.termux/files/home/.local/share/opencode/storage/plugin/dcp/ses_dad082ab4ffeACc5ova1BWvmlE.json
```

### Shell / repo

```text
/data/data/com.termux/files/home/LIVRO-CAIXA
/data/data/com.termux/files/home/LIVRO-CAIXA/opencode.json
/data/data/com.termux/files/home/LIVRO-CAIXA/opencode.jsonc   # absent
/data/data/com.termux/files/home/LIVRO-CAIXA/shell_strategy.md # absent
/data/data/com.termux/files/home/LIVRO-CAIXA/shell-strategy.md # absent in repo root; active is in ~/.config/opencode/instructions
/data/data/com.termux/files/home/LIVRO-CAIXA/.opencode
/data/data/com.termux/files/home/LIVRO-CAIXA/.opencode/opencode.json
/data/data/com.termux/files/home/LIVRO-CAIXA/.opencode/instructions # absent
/data/data/com.termux/files/home/.config/opencode/opencode.jsonc
/data/data/com.termux/files/home/.config/opencode/instructions/shell-strategy.md
/data/data/com.termux/files/home/.config/opencode/instructions/shell_strategy.md # absent
/data/data/com.termux/files/home/.config/opencode/shell_strategy.md # not used / not verified as active; active instructions list shell-strategy.md
```

---

## 10. Checks finais repo

```bash
git status --porcelain=v1 --untracked-files=all
git --no-pager diff
git diff --check
```

**Resultado:** três outputs vazios. `git status`, `git diff`, `git diff --check`, `git diff --stat`, `git diff` no início/final sem saída. Nenhum arquivo alterado, criado ou removido por esta validação; nenhum untracked criado por esta validação; nenhuma configuração alterada. Branch `feat/code-accessibility`; HEAD `d0238df1e89f8bac22bc3a43867a73c0f4baec05`. Working tree limpo. Nenhum commit/push/merge. Nenhuma instrumentação temporária. Nenhum `PASS` contratual. **NOT RUN**, **BLOCKED**, **NÃO VALIDADO**, **PARCIAL**, **PARTIAL**, **EM CONFLITO** não foram convertidos em `PASS`.**
