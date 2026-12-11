# RELATÓRIO TÉCNICO DE AUDITORIA

> **Auditoria:** conformidade da pasta `e2e/` com as diretrizes do LIVRO-CAIXA.
> **Classificação:** auditoria técnica (Padrão B — `docs/padroes/MODELO-RELATORIO-AUDITORIA.md`).
> **Recorte temporal:** 11/12/2026, branch `feat/code-accessibility`, commit `1fc0e5d7`, working tree limpo.
> **Limitações:** somente leitura de código/documentação Local + execução controlada de comandos Node; sem CI remoto, contas reais, Firestore remoto, navegador Playwright ou runtime A11Y.

---

## 0. Manifesto de execução

| Campo | Valor |
|---|---|
| Auditoria | Conformidade de `e2e/` com `AGENTS.md`, `docs/padroes/DIRETRIZES-DESENVOLVIMENTO.md`, `docs/padroes/METODOLOGIA-REVISAO-LIVRO-CAIXA.md`, `docs/padroes/MODELO-RELATORIO-AUDITORIA.md`, `e2e/README.md` e skill `auditoria` |
| Data/hora | Início 11/12/2026 10:32; término 11/12/2026 10:43 (`America/Sao_Paulo`) |
| Repositório | `/data/data/com.termux/files/home/LIVRO-CAIXA` |
| Branch | `feat/code-accessibility` |
| Commit-base e examinado | `1fc0e5d7` (`fix(e2e): keep backup available until origin expires (C15)`) |
| Estado do working tree | Limpo no início e no fim; nenhum arquivo de código/documentação alterado por esta auditoria |
| Ambiente / harness | Termux/Android; Node `v26.14.0`; npm `12.2.3`; sem navegador Playwright; `rg` indisponível (buscas com `grep`/leitura direta) |
| Natureza | Observacional (leitura estática) + execução controlada (`node --test`, `npm run code:*` locais) |
| Subagentes | 3 independentes: (A) estrutura/reutilização/documentação; (B) segurança/privacidade/retenção; (C) cobertura/oráculos/execução controlada |
| Operações permitidas | Leitura, comandos locais de teste e inspeção estrutural de arquivos |
| Operações proibidas | Edição de código, exclusão de dados, commit, push, deploy, acesso a contas reais, execução de Playwright no Termux |
| Instrumentos temporários | Nenhum criado dentro do workspace; nenhum resíduo |
| Artefatos gerados | Nenhum; hash SHA-256: `N/A` (justificativa: nenhum artefato foi produzido) |

---

## 1. Identificação

- **Auditoria:** conformidade da pasta `e2e/` com as diretrizes do LIVRO-CAIXA.
- **Data:** 11/12/2026.
- **Repositório:** LIVRO-CAIXA (`antvjpg/LIVRO-CAIXA`).
- **Branch:** `feat/code-accessibility`.
- **Commit-base:** `1fc0e5d7`.
- **Commit examinado:** `1fc0e5d7`.
- **Responsável pela execução:** OpenCode (coordenador) + 3 subagentes independentes.
- **Estado do working tree:** limpo; nenhuma alteração permanente.

---

## 2. Objetivo e escopo

- **Objetivo:** responder se a pasta `e2e/` está de acordo com as diretrizes vigentes e, em caso negativo, delimitar o que impede a conformidade.
- **Escopo:** `e2e/` (README, `helpers/`, `a11y/`, `cdp/`, `livro-caixa/`, `scripts/`, `reports/`, `fixtures/`, `package.json`, configuração do Playwright), `.github/workflows/code-e2e.yml` (somente leitura), `docs/README.md` e `e2e/a11y/docs/`.
- **Fora do escopo:** código de produção (`js/`, `index.html`, `style/`, `sw.js`), Firebase/Firestore remoto, contas reais, CI remoto, runtime A11Y/B7, correção de qualquer achado.
- **Critérios de aprovação:** nenhum achado de severidade ALTA ou MÉDIA sem evidência de correção; documentação vigente coerente com o código; nenhum status convertido em `PASS`; decisões aprovadas (Q8, Q9, C07, C10) preservadas.

---

## 3. Metodologia

- **Estratégia:** auditoria cruzada por três frentes independentes, seguida de confirmação direta pelo coordenador dos achados de maior impacto.
- **Ferramentas:** leitura de arquivos, `git status`, `git diff`, `grep`, `node -e`, `node --check`, `node --test`, scripts `npm run code:*`.
- **Procedimentos executados:** inventário da árvore `e2e/`; confronto com `e2e/README.md` e `docs/README.md`; leitura dos módulos de segurança, sanitização, retenção, publicação e identidade; execução controlada das suítes Node locais; verificação direta de quatro pontos (teste de workflow, specs órfãs, arquivo de sessão, `tracing.start()`).
- **Limitações metodológicas:** subagentes A e B não executaram testes (natureza observacional declarada); contagens de código são estáticas nesses relatórios e foram confirmadas por execução apenas na frente C; nenhuma execução em navegador foi tentada.

---

## 4. Inventário de evidências

| ID | Arquivo / fonte | Finalidade | Origem | Integridade | Verificação realizada |
|---|---|---|---|---|---|
| EV-01 | `e2e/livro-caixa/security/security.test.mjs:523-530` | Garantia de que artefatos não incluem `.state` | Subagente B | Commit `1fc0e5d7` | Confirmado pelo coordenador: substring `name: Evidências` ausente em `code-e2e.yml`; `slice(-1)` |
| EV-02 | `e2e/.state/qa-session.json` (56.274 B, `0600`, 29/11/2026) | storageState de sessão QA | Subagente B | Arquivo local, gitignored | Confirmado pelo coordenador por `ls -l`; valores sensíveis não impressos |
| EV-03 | `e2e/README.md:148-156`; `e2e/helpers/qa-account.cjs:140-142` | Afirmação sobre conteúdo do storageState | Subagente B | Commit `1fc0e5d7` | Confronto com EV-02 |
| EV-04 | `playwright.config.cjs:50-123` | Projetos e `testMatch` | Subagente C | Commit `1fc0e5d7` | Confirmado pelo coordenador: ausência de `cartoes`, `integracao`, `receivables` |
| EV-05 | `e2e/helpers/qa-account.cjs:153-162` | Pausa/reativação de trace no login | Subagente B | Commit `1fc0e5d7` | Confirmado pelo coordenador |
| EV-06 | `e2e/helpers/retention.cjs:35-60,98-113` | Políticas de expiração local e de backup | Subagente B | Commit `1fc0e5d7` | Leitura direta |
| EV-07 | `e2e/livro-caixa/oracles/money.js:5`, `card.js:5`, `cartao-fatura.js:8` | Arredondamento de oráculos | Subagente C | Commit `1fc0e5d7` | Confirmado pelo coordenador por leitura (`EPSILON` apenas em `money.js`) |
| EV-08 | `e2e/README.md:62,109,204,213,214` | Contagens e run de referência | Subagentes A e C | Commit `1fc0e5d7` | Execução local das suítes pelo subagente C |
| EV-09 | `e2e/a11y/docs/b6/registro-correcoes.md:7-8` vs `:370-394` | Estado vigente de Q8/Q9/Q12 e C15 | Subagente A | Commit `1fc0e5d7` | Confirmado pelo coordenador |
| EV-10 | `docs/README.md:24-52`; `e2e/a11y/docs/README.md:3-8,20` | Índice e estado do módulo A11Y | Subagente A | Commit `1fc0e5d7` | Leitura direta |
| EV-11 | `e2e/helpers/env.cjs:86-89` | Motivo de `BLOCKED` com e-mail | Subagente B | Commit `1fc0e5d7` | Leitura direta |
| EV-12 | `e2e/scripts/list-tests.cjs:29-30` | Falha de `code:list` | Subagente C | Commit `1fc0e5d7` | Execução controlada: exit 127 |
| EV-13 | `oracles/pin-divergence.test.mjs:71-74`; `invoice-cycle.test.mjs:3,142` | Independência de oráculos | Subagente C | Commit `1fc0e5d7` | Leitura direta |
| EV-14 | `playwright.config.cjs:79-83` | Projeto `lia` órfão | Subagente C | Commit `1fc0e5d7` | Confirmado pelo coordenador |
| EV-15 | `e2e/helpers/identity.cjs:52,150`; `e2e/cdp/core/qa-session.cjs:24,36` | Identidade QA e masking duplicados | Subagente A | Commit `1fc0e5d7` | Leitura direta |
| EV-16 | `e2e/helpers/retention.test.cjs:473-479`; `e2e/helpers/global-teardown.cjs:13-31`; `.github/workflows/c4-r26.yml:33` | Operacionalidade de C15 | Subagentes A e B | Commit `1fc0e5d7` | Leitura direta |
| EV-17 | `e2e/livro-caixa/categorias/categorias.spec.js:98`; `e2e/scripts/syntax-check.cjs:169` | Resíduos históricos | Subagente A | Commit `1fc0e5d7` | Leitura direta |

---

## 5. Achados

### CFG-01 — Garantia de privacidade com teste vacuoso

- **Gravidade:** MÉDIO · **Confiança:** ALTA · **Evidência:** EV-01.
- **Localização:** `e2e/livro-caixa/security/security.test.mjs:523-530`.
- **Problema observado:** o teste procura `name: Evidências` no workflow; o step real chama-se `Status de publicação das evidências`. `indexOf` retorna `-1`, `slice(-1)` devolve o último caractere do arquivo e as três asserções seguintes examinam esse caractere.
- **Causa-raiz:** acoplamento do teste a um nome de step que não existe mais.
- **Impacto:** cobertura falsa de uma garantia de privacidade; renomeação ou regressão do step não é detectada.
- **Reprodução:** buscar a substring no workflow e comparar com o step real (confirmado pelo coordenador).
- **Correção recomendada:** validar estruturalmente o workflow (existência de passo de publicação e inspeção de `paths`), sem depender do nome do step; submeter a mutação.
- **Critério de encerramento:** teste falha quando o step é renomeado/removido e passa pelo motivo correto.

### CFG-02 — Credencial de sessão remanescente e documentação incorreta

- **Gravidade:** ALTO · **Confiança:** ALTA · **Evidência:** EV-02, EV-03.
- **Localização:** `e2e/.state/qa-session.json`; `e2e/README.md:148-156`; `e2e/helpers/qa-account.cjs:140-142`.
- **Problema observado:** arquivo de storageState de 29/11/2026 segue presente com `indexedDB` contendo registros de sessão; README e comentário afirmam que o storageState contém "apenas cookies + localStorage".
- **Causa-raiz:** execução antiga sem teardown bem-sucedido no worktree Local; diagnóstico de assinatura desatualizado.
- **Impacto:** credencial de sessão em repouso; subestimação da superfície de exposição. O descarte está implementado, mas não há evidência de execução real neste worktree.
- **Reprodução:** inspeção estrutural do JSON sem impressão de valores (confirmada pelo coordenador).
- **Correção recomendada:** descartar o arquivo pelo mecanismo existente, com evidência de execução; corrigir README/comentário para declarar que storageState pode conter `indexedDB` com token e é credencial.
- **Critério de encerramento:** arquivo ausente após teardown com evidência; `qa-summary.json` sem aviso de descarte; documentação coerente.

### CFG-03 — Specs financeiras não executadas no CI

- **Gravidade:** ALTO · **Confiança:** ALTA · **Evidência:** EV-04.
- **Localização:** `playwright.config.cjs:50-123`; specs em `cartoes/`, `integracao/`, `receivables/`; `e2e/README.md:215,222,223`.
- **Problema observado:** quatro specs (cartões, cartão-fatura, dashboard, receiváveis) não são selecionadas por nenhum projeto do Playwright; o README afirma "sim (CI)" para essas áreas.
- **Causa-raiz:** projetos nunca adicionados à configuração após criação das specs.
- **Impacto:** cobertura financeira alegada não é executada. **Não é defeito de produto confirmado** — é lacuna de cobertura e divergência documental.
- **Reprodução:** leitura dos `testMatch` e dos caminhos das specs (confirmada pelo coordenador).
- **Correção recomendada:** decisão do usuário — (A) adicionar projetos ao Playwright e validar em CI/PC, ou (B) corrigir o README para "não executado no CI".
- **Critério de encerramento:** configuração e documentação concordes; se (A), execução real verde em CI/PC.

### CFG-04 — Trace reativado em runtime apesar de C10

- **Gravidade:** MÉDIO · **Confiança:** ALTA (código) / BAIXA (persistência em disco) · **Evidência:** EV-05.
- **Localização:** `e2e/helpers/qa-account.cjs:153-162`; `playwright.config.cjs:44`; `security.test.mjs:731-751`.
- **Problema observado:** `ctx.tracing.stop()` antes do login e `ctx.tracing.start({snapshots: true, screenshots: true, sources: true})` no `finally`; config global declara `trace: 'off'` e C10 desabilita traces.
- **Causa-raiz:** pausa de trace para proteger a senha foi implementada com reativação automática.
- **Impacto:** captura de snapshots/DOM durante a suíte; divergência com C10. Não foi encontrado `tracing.stop({path})`, portanto **não se comprovou trace em disco**.
- **Correção recomendada:** manter trace desligado após o login; atualizar o teste que hoje exige a reativação; esclarecer C10 se a reativação for intencional.
- **Critério de encerramento:** ausência de `tracing.start()` em runtime e evidência de que nenhum `trace.zip` é gerado.

### CFG-05 — Dupla política de expiração de backup

- **Gravidade:** MÉDIO · **Confiança:** MÉDIA · **Evidência:** EV-06.
- **Localização:** `e2e/helpers/retention.cjs:35-60,98-113`.
- **Problema observado:** `planRetention` aplica `mtime` a todas as classes, inclusive `BACKUP`; `planBackupExpiry` calcula `origemExpiradaEm + 30 dias`. Não há vínculo entre os dois mecanismos.
- **Impacto:** backup local pode ser removido antes ou retido além da janela correta.
- **Correção recomendada:** declarar explicitamente que `/backup/` local é `DERIVADO-LOCAL` e reservar `BACKUP` para storage externo, **ou** vincular o backup local a `origemExpiradaEm`.
- **Critério de encerramento:** único mecanismo por classe, com teste demonstrando expiração relativa à origem.

### CFG-06 — `round2` divergente entre oráculos

- **Gravidade:** MÉDIO · **Confiança:** ALTA (divergência de código) · **Evidência:** EV-07.
- **Localização:** `money.js:5`, `card.js:5`, `cartao-fatura.js:8`.
- **Problema observado:** `money.js` usa `Number.EPSILON`; os outros dois usam `Math.round` puro. Subagente C reportou `1.005` → `1.01` vs `1.00`; coordenador confirmou a diferença de implementação por leitura.
- **Impacto:** risco de falso `PASS`/`FAIL` em comparações financeiras; oráculos sem `*.test.mjs` próprios.
- **Correção recomendada:** unificar regra ou documentar cada uma e cobrir casos-limite, avaliando o acoplamento entre oráculos.
- **Critério de encerramento:** casos `1.005`, `-1.005`, zero e extremos cobertos nos testes correspondentes.

### CFG-07 — Documentação de contagens defasada

- **Gravidade:** MÉDIO · **Confiança:** ALTA · **Evidência:** EV-08.
- **Localização:** `e2e/README.md:10,62,109,204,213,214,261`.
- **Problema observado:** README fixa `PASS=34` (run `42397573276`, 07/11, commit `a44c74b`), 89 garantias, 37 casos do wrapper e 116 oráculos. Estado medido em 11/12/2026: 95 garantias, 46 casos, 150 oráculos, branch/commit atuais.
- **Impacto:** leitor pode assumir aprovação que não corresponde ao checkout atual. Diferença de data e amostra **não** é regressão por si só.
- **Correção recomendada:** marcar o run antigo como histórico e derivar números do código/run atual com método e data.
- **Critério de encerramento:** contagens verificáveis no repositório e identificadas como vigentes ou históricas.

### CFG-08 — Estado vigente ambíguo no registro B6

- **Gravidade:** MÉDIO · **Confiança:** ALTA · **Evidência:** EV-09.
- **Localização:** `e2e/a11y/docs/b6/registro-correcoes.md:7-8` vs `:118,243-249,370-394`.
- **Problema observado:** cabeçalho diz Q8 parcial, Q9/Q12 "com ajustes" e pendências de decisão em 08/12; seções posteriores registram aprovações em 10/12 e seção vigente de C15 em 11/12.
- **Impacto:** executor pode interpretar pendência já resolvida como aberta, ou vice-versa.
- **Correção recomendada:** ajustar somente as linhas 7-8 para apontar a seção vigente, preservando o histórico.
- **Critério de encerramento:** cabeçalho e corpo coerentes, sem apagar histórico.

### CFG-09 — README do módulo A11Y defasado

- **Gravidade:** MÉDIO · **Confiança:** ALTA · **Evidência:** EV-10.
- **Localização:** `e2e/a11y/docs/README.md:3-8,20`.
- **Problema observado:** declara "Estado atual (09/12/2026) — 198 testes" e "B6 em andamento"; registro vigente registra 221 testes. A linha 20 usa `PASS` em sequência ambígua.
- **Impacto:** duas fontes simultâneas para contagem/estado; risco de interpretação de aprovação.
- **Correção recomendada:** transformar "Estado atual" em ponteiro para o registro vigente; remover ambiguidade de `PASS`.
- **Critério de encerramento:** uma única fonte vigente de contagem/estado do módulo.

### CFG-10 — Índice `docs/README.md` incompleto

- **Gravidade:** MÉDIO · **Confiança:** ALTA · **Evidência:** EV-10.
- **Localização:** `docs/README.md:24-52`.
- **Problema observado:** 87 `.md` em `docs/`; 61 não linkados diretamente. Fora do pacote C4, faltam 13 documentos recentes, incluindo `padroes/METODOLOGIA-REVISAO-LIVRO-CAIXA.md`, usado como base desta auditoria.
- **Impacto:** baixa descobribilidade de documentos vigentes.
- **Correção recomendada:** acrescentar entradas para documentos recentes relevantes, com finalidade e estado temporal, sem reescrever histórico.
- **Critério de encerramento:** documentos-base e recentes indexados.

### CFG-11 — E-mail cru em motivo de `BLOCKED`

- **Gravidade:** BAIXO · **Confiança:** MÉDIA · **Evidência:** EV-11.
- **Localização:** `e2e/helpers/env.cjs:86-89`; consumidores em `qa.setup.js:65` e `generate-report.cjs:104-107`.
- **Problema observado:** `guardReason` interpola e-mail declarado em skip reasons, que chegam a `results.json` bruto e stderr; sanitização ocorre só no derivado.
- **Impacto:** e-mail possivelmente real em saída bruta/CI log.
- **Correção recomendada:** mascarar na origem com `maskEmail`.
- **Critério de encerramento:** canário de e-mail ausente em skip reason, stderr e bruto.

### CFG-12 — `code:list` bloqueado por binário ausente

- **Gravidade:** BAIXO · **Confiança:** ALTA · **Evidência:** EV-12 · **Status:** BLOCKED.
- **Localização:** `e2e/scripts/list-tests.cjs:29-30`.
- **Problema observado:** exit 127, `playwright: not found`; `node_modules/@playwright/test` existe, mas `node_modules/.bin/playwright` não. O shim de plataforma funcionou — a causa não é Android.
- **Impacto:** descoberta local de testes indisponível; limitação de ambiente, não defeito do app.
- **Correção recomendada:** reutilizar a forma já usada em `run-code.cjs:84-90` (`node .../@playwright/test/cli.js test --list`) ou registrar `BLOCKED`.
- **Critério de encerramento:** `code:list` listando testes ou `BLOCKED` documentado com motivo.

### CFG-13 — Oráculos parcialmente dependentes da implementação

- **Gravidade:** BAIXO · **Confiança:** ALTA · **Evidência:** EV-13.
- **Localização:** `oracles/pin-divergence.test.mjs:71-74`; `invoice-cycle.test.mjs:3,142`.
- **Problema observado:** parte da suíte `code:oracles` importa `js/domain/*` ou valida espelho próprio com `window` mockado. A afirmação do README de que "oracles nunca importam código do app" vale para os módulos `*.js`, não para toda a suíte.
- **Impacto:** `PASS` desses testes não prova independência nem comportamento do produto.
- **Correção recomendada:** rotular separadamente "oráculos puros" e "testes de implementação real", sem mover arquivos (evita quebrar `code:oracles` e CI).
- **Critério de encerramento:** distinção explícita na documentação e nas contagens.

### CFG-14 — Projeto `lia` órfão

- **Gravidade:** BAIXO · **Confiança:** ALTA · **Evidência:** EV-14.
- **Localização:** `playwright.config.cjs:79-83`.
- **Problema observado:** projeto com `testMatch: /livro-caixa\/lia\/.*\.spec\.js$/`; pasta removida na refatoração de novembro de 2026.
- **Impacto:** projeto vazio que confunde inventário.
- **Correção recomendada:** remover o projeto.
- **Critério de encerramento:** configuração sem referência a caminho inexistente.

### CFG-15 — Identidade QA e `maskEmail` duplicados

- **Gravidade:** BAIXO · **Confiança:** ALTA · **Evidência:** EV-15.
- **Localização:** `e2e/helpers/identity.cjs:52,150`; `e2e/cdp/core/qa-session.cjs:24,36`.
- **Problema observado:** duas implementações de identidade efêmera e de masking, com formatos divergentes.
- **Impacto:** contrato duplicado e formatos diferentes em relatórios. Ambos são fail-closed; **nenhum defeito de segurança demonstrado**.
- **Correção recomendada:** reutilizar a implementação de `helpers/` no caminho CDP **ou** documentar por que a identidade Termux é própria, com teste de consistência.
- **Critério de encerramento:** fonte única ou justificativa documentada e testada.

### CFG-16 — C15 operacionalmente incompleta

- **Gravidade:** BAIXO · **Confiança:** ALTA · **Evidência:** EV-16.
- **Localização:** `retention.test.cjs:473-479`; `global-teardown.cjs:13-31`; `.github/workflows/c4-r26.yml:33`.
- **Problema observado:** `runDailyRetention` não é consumido por agendador; teste novo cobre apenas `planBackupExpiry`, não o caminho integrado; teardown real e artefatos com `retention-days: 14` não foram amostrados; artefatos locais expirados seguem presentes.
- **Impacto:** C15 permanece parcial. Nenhum agendador/storage externo foi criado — a diretriz de reutilização foi atendida.
- **Correção recomendada:** teste integrado com origem futura via `applyBackupRetention`; evidência de execução real em ambiente autorizado. Nada disso altera infraestrutura.
- **Critério de encerramento:** teste de integração e evidência operacional; até lá, `BLOCKED`/`NOT RUN`.

### CFG-17 — Resíduos históricos e comentário desatualizado

- **Gravidade:** INFORMATIVO · **Confiança:** ALTA · **Evidência:** EV-17.
- **Localização:** `categorias.spec.js:98` (cita `helpers/app.js`, arquivo inexistente — o real é `app.cjs`); `syntax-check.cjs:169`; `fixtures/v20-01-fixtures.js:1`; `e2e/e2e/.state/` vazio.
- **Impacto:** nenhum efeito funcional confirmado.
- **Correção recomendada:** comentários apontando ao estado atual; diretório vazio não é rastreado por Git e não deve ser removido sem autorização.
- **Critério de encerramento:** resíduos classificados como históricos ou corrigidos.

---

## 6. Testes e verificações

| ID | Objetivo | Pré-condição | Procedimento | Esperado | Observado | Status |
|---|---|---|---|---|---|---|
| T-01 | Sintaxe dos módulos | Repo no commit `1fc0e5d7` | `npm run code:syntax` | Sem erro | `SINTAXE: OK (0 bloco(s) inline + 31 arquivos .js)` | **PASS** |
| T-02 | Oráculos unitários | Idem | `npm run code:oracles` | Todos passam | 150 testes, 150 pass, 0 fail | **PASS** |
| T-03 | Garantias de segurança do C.O.D.E. | Idem | `npm run code:security` | Todos passam | 95 testes, 95 pass, 0 fail | **PASS** |
| T-04 | Helpers e gerador de relatório | Idem | `node --test e2e/helpers/*.test.cjs e2e/reports/*.test.cjs` | Todos passam | 44 testes, 44 pass, 0 fail | **PASS** |
| T-05 | Contrato do harness A11Y | Idem | `node --test "e2e/a11y/tests/*.test.cjs"` | Todos passam | 221 testes, 221 pass, 0 fail | **PASS** |
| T-06 | Descoberta de testes | Idem | `npm run code:list` | Lista de testes | exit 127, `playwright: not found` | **BLOCKED** |
| T-07 | Suítes E2E em navegador | CI/PC com Playwright | `npm run code:test` | Não executado no Termux | Não executado | **NOT RUN** |
| T-08 | Runtime A11Y/B7 | CI/PC com axe real | não executado | Não executado | Não executado | **NOT RUN** |
| T-09 | Teste de workflow `Evidências` | Leitura do workflow | Verificação direta do `indexOf` | Encontrar o step | `indexOf=-1`; teste passa vazio | **FAIL** (garantia) |
| T-10 | Specs financeiras no CI | Leitura do `playwright.config.cjs` | Confronto com specs existentes | Projetos presentes | Ausentes | **FAIL** (cobertura) |

**Total executado:** 510 testes, 510 pass, 0 fail, 0 skipped. `BLOCKED` e `NOT RUN` não foram contabilizados como aprovação.

---

## 7. Consistência e integridade

- **Contagens:** derivadas dos registros individuais dos subagentes e de execução real na frente C. Totals: 150 + 95 + 44 + 221 = 510.
- **Divergências explicitadas:** README (89/37/116/`PASS=34`) × estado medido (95/46/150/outro branch); README A11Y (198) × registro vigente (221); cabeçalho B6 × seções vigentes; README (storageState "apenas cookies/localStorage") × arquivo com `indexedDB`; README (CI para cartões/integração/receiváveis) × config sem projetos.
- **Hashes:** `N/A` — nenhum artefato gerado nesta auditoria.
- **Manifestos:** nenhum manifesto de execução foi gravado em arquivo; o manifesto desta auditoria está na seção 0.
- **Verificações independentes:** três subagentes independentes, com confirmação direta pelo coordenador de EV-01, EV-02, EV-04 e EV-05. Nenhum subagente alterou o repositório.
- **Regra aplicada:** não foi escolhida a contagem mais favorável; runs antigos foram classificados como históricos, não como aprovação atual.

---

## 8. Limitações e incertezas

- **Não verificados:** CI remoto, run atual do HEAD, GitHub Actions artifacts com `retention-days: 14`, agenda diária real, execução real do `global-teardown`, runtime A11Y/B7, estabilidade/flakiness entre execuções, offline/PWA, responsividade em navegador.
- **Bloqueados:** `code:list` (binário Playwright ausente); Playwright/E2E no Termux (`Unsupported platform: android`).
- **Não executados por opção:** correções, mutação do teste CFG-01, descarte do arquivo CFG-02, operações em contas reais.
- **Incertezas:** persistência em disco do trace reativado (CFG-04) não comprovada; causa do diretório `e2e/e2e/.state/` vazio não investigada; Q10 não localizada como artefato local independente; run `42397573276` é referência externa não reproduzida.
- **Dependências externas:** CI/PC, GitHub Actions, storage externo, browsers — nenhuma acessada nesta rodada.

---

## 9. Veredito

- **Veredito:** **INCONCLUSIVA — NÃO APROVADA** para a dimensão de conformidade geral da pasta `e2e/`.
- **Fundamentação:** a camada Node local está íntegra (510/510) e os controles de código são majoritariamente fail-closed, mas subsistem dois achados de severidade ALTA (CFG-02, CFG-03), oito de severidade MÉDIA e lacunas operacionais. Cobertura: estrutura **CONCLUÍDA**; reutilização **PARCIAL**; documentação **CONCLUÍDA** (com divergências confirmadas); segurança/privacidade/retenção **INCONCLUSIVA**; cobertura/oráculos **PARCIAL**; runtime/CI **NÃO INVESTIGADA**.
- **Critérios atendidos:** inventário real; Controles Q8/Q9/C07/C10 preservados em código; nenhuma conversão de status em `PASS`; repositório intacto; commit `1fc0e5d7` cirúrgico.
- **Critérios não atendidos:** CFG-01 a CFG-16 conforme severidades; nenhuma evidência de execução real de teardown/CI/runtime.
- **Condições para nova avaliação:** testes vacuoso e de specs corrigidos com mutação; credencial removida com evidência; documentação vigente consolidada; decisão sobre C10 e sobre a inclusão das specs no CI; `round2` e backup unificados; CI verde no HEAD examinado.
- **Este veredito não é `PASS` contratual, não é aprovação independente global da B6 e não é aceite humano.**

---

## 10. Próximos passos

Ordem recomendada (menor risco primeiro), mediante autorização:

1. **Baixo risco:** CFG-07 a CFG-10, CFG-12, CFG-13, CFG-14, CFG-17 — documentação, `code:list`, rótulos e projeto órfão.
2. **Médio:** CFG-01 (teste estrutural com mutação), CFG-06 (`round2`), CFG-11 (`maskEmail`), CFG-15 (identidade CDP), CFG-16 (teste integrado).
3. **Decisão do usuário:** CFG-03 — (A) adicionar projetos ao Playwright (risco alto: muda CI e pode revelar falhas reais) ou (B) corrigir README (risco baixo: mantém specs órfãs como dívida).
4. **Autorização específica:** CFG-02 (descarte de credencial local — destrutivo e não revoga token), CFG-04 (muda comportamento de trace/teste), CFG-05 (política de backup — pode alterar limpeza real).
5. **Ambiente externo:** evidência de CI/PC, teardown real, amostra de artefatos com 14 dias e runtime A11Y/B7.

Nenhuma correção foi aplicada nesta auditoria. As decisões sobre essas opções ficam **somente neste arquivo**; a reavaliação e a eventual execução ocorrerão depois da estruturação atualmente em andamento pelo usuário. Nenhuma decisão foi registrada em Notion, em outro documento ou em código, e nenhuma correção deve ser iniciada sem nova instrução explícita.

---

## 11. Preservação

Confirma-se que nenhum arquivo de código, teste ou configuração foi alterado; nenhum dado foi apagado; nenhum commit, push, deploy ou publicação foi realizado; nenhum valor sensível foi impresso; nenhum instrumento temporário permaneceu no workspace. O único efeito desta solicitação é a criação deste relatório e da entrada correspondente em `docs/README.md`.

---

## Histórico de uso

| Data | Auditoria | Commit-base | Veredito | Responsável |
|---|---|---|---|---|
| 11/12/2026 | Conformidade da pasta `e2e/` com as diretrizes | `1fc0e5d7` | INCONCLUSIVA — NÃO APROVADA | OpenCode + 3 subagentes |
