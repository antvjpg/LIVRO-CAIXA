# LIVRO-CAIXA — Consolidado Histórico das Auditorias CDP (01/01/2027)

> **DOCUMENTO HISTÓRICO — SUPERADO. NÃO USAR COMO ESTADO ATUAL DO CÓDIGO.**
>
> Este arquivo consolida as três versões sucessivas do relatório de auditoria CDP geradas em 01/01/2027 (17:51, 18:15 e 18:52), preservando o conteúdo próprio de cada uma e eliminando a duplicação entre elas.
>
> **Estado vigente:** `e2e/.artifacts/auditoria-2027-01/RELATORIO-AUDITORIA-2027-01.md` (auditoria 2027-01, Padrão B, base `c68d7410`) e as correções do commit `04f944ec544c6ba53f7d0ed6b5b8272e43685a67` (`feat/app-layout-redesign`, sincronizado em GitHub e GitLab).
>
> **Consolidação:** 02/01/2027, America/Sao_Paulo. Arquivo não rastreado (não commitado).

## Índice das versões consolidadas

| Versão original | Data/hora (01/01/2027) | Conteúdo próprio preservado |
|---|---|---|
| `AUDITORIA_RELATORIO.md` | 17:51 | Varredura CDP e configuração; convenções/renomeações de módulos JS; painéis/views; artefatos e capturas; limitações e observações; assinatura |
| `AUDITORIA_RELATORIO_atualizado.md` | 18:15 | Scorecard resumido; AUDIT-01..06 completos de persistência/sincronização; conclusões cross-domain; detalhes de `firestore.rules`; próximos passos |
| `AUDITORIA_RELATORIO_FINAL.md` | 18:52 | 5 subagentes e seus achados (domínio financeiro, persistência, segurança frontend, dashboard/oráculos, Worker/PWA); scorecard consolidado; prioridades; veredito final |

Conta QA efêmera (signup) nas três versões; **limite de subagentes excedido (5 agentes gratuito)**, com resultados parciais capturados; cleanup Firestore/Auth PASS (`deletedDocs: 1` na rodada original); ambiente Termux/Android com Chromium headless e spoof `withPlatform('linux', ...)`.

---

## 1. Reclassificação dos achados históricos contra o estado atual

Os três relatórios originais contradizem entre si (ex.: `validGoal` consta como PASS na versão 18:52 em "Domínio Financeiro" e como FAIL na mesma versão em prioridades; `budgetFor` aparece como FAIL em financeiro e o `budgetSpent` como PASS). A tabela abaixo registra o desfecho verificado na auditoria 2027-01 e no commit `04f944ec`:

| Achado histórico | Classificação atual | Desfecho |
|---|---|---|
| `budgetFor` × `budgetSpent` (ciclo vs mês calendário) | CONFIRMADO → **CORRIGIDO** | AUD-02: `budgetFor` passou a filtrar apenas `cycleKey` (`js/43-ledger.js`) |
| `validGoal` sem consistência `caixinhaId/sourceType/sourceId` | CONFIRMADO → **CORRIGIDO** | AUD-05: validação adicionada em `firestore.rules` (validação automatizada BLOCKED no Termux; revisão manual da sintaxe) |
| `pocketCurrentBalance` com `initial` stale / `normalizePockets` não chamado | **NÃO REPRODUZÍVEL** | `normalizeLoadedCollections()` (`js/17-sync.js:90`) chama `normalizePockets()` no carregamento |
| `limitUsed` do card-engine ignorando pagamentos/transferências | **POR DESIGN** | `calculateLimit` deriva de `cardCommittedAmount(purchases, cards, invoiceLaunches)` |
| `runDiagnostics` com lacunas | CONFIRMADO → **CORRIGIDO** | AUD-06: 4 verificações adicionadas em `js/22-profile.js` |
| `goalCurrentAmount` / `normalizeGoals` sobrescrevendo `sourceType` | **CORRIGIDO antes desta rodada** | `normalizeGoals` usa `if (!goal.sourceType)` |
| `pocket.goalAmount` × `goal.targetAmount` divergentes | CONFIRMADO → **CORRIGIDO** | AUD-03: sincronismo meta → caixinha na gravação (`js/19-goals.js`), por decisão do usuário |
| `todayISO()` UTC (timezone) | **CORRIGIDO no app** + **CORRIGIDO no gateway** | `js/10-state.js` já compensava offset; AUD-12 corrigiu `js/domain/financial-client.js:81-83` |
| AUDIT-04 sem debounce/throttle | CONFIRMADO → **ATENUADO** | AUD-04: coalescência de 40 ms de renders de `onSnapshot` em `js/17-sync.js` (persistência já serializada) |
| `billTitularFilter` do `localStorage` como XSS (F-XSS-04 / F-FORM-08) | **NÃO REPRODUZÍVEL** | Valor validado por `values.includes(current)` e opções escapadas |
| VAPID hardcoded (F-EXPOSE-05) | **INFO, não falha** | Chave pública VAPID, esperada pelo protocolo FCM |
| FCM token em `localStorage` plaintext (F-STORAGE-06) | CONFIRMADO → **CORRIGIDO** | AUD-11: token mantido em memória + migração e limpeza em `js/41-config.js` |
| Ausência de `X-Content-Type-Options` / `X-Frame-Options` (F-API-05/06) | CONFIRMADO → **CORRIGIDO** | AUD-08: `nosniff` e `X-Frame-Options: DENY` em `worker/src/shared/http.js`; `X-AI-Quota-*` legado removido |
| Cache update / `onupdatefound` ausente | CONFIRMADO → **CORRIGIDO** | AUD-07: `updatefound` + `showToast` em `js/14-theme.js` |
| CNAME-bump risk | **NÃO APLICÁVEL** | Não existe `pages.yml` nesta arquitetura |
| `render-validate.json` ausente (Área 4 BLOCKED) | **RESOLVIDO** | Artefato gerado na auditoria 2027-01 (32 etapas) |
| `CACHE_NAME = livro-caixa-shell-v20-266` | **DESATUALIZADO** | No HEAD `c68d7410`: `livro-caixa-shell-v20-269` |

Achados da auditoria 2027-01 **não cobertos** pelas versões antigas e hoje corrigidos: AUD-01 (`fileImportInput` quebrava import PDF, ALTO), AUD-09 (SRI + `chart.js@4.6.5` com `crossorigin="anonymous"`), AUD-10 (`escapeHTML` em `b.id`/`c.id`). Detalhes no relatório vigente.

---

## 2. Versão 17:51 — `AUDITORIA_RELATORIO.md` (varredura CDP e inventário)

**Veredito histórico: PASS** — 32/32 etapas sem problemas, 14 capturas, 173/173 oráculos, 48 arquivos `.js`, cleanup PASS, 1 documento deletado.

### 2.1 Configuração e resultado da varredura
- **Comando:** `node e2e/cdp/tools/app-check.mjs`
- **URL observada:** `http://127.0.0.1:40155`
- **Viewport:** 390×844 (móvel)
- **Auth:** signup (conta nova)
- **Plataforma spoof:** `withPlatform('linux', resolveChromiumExecutable(...))` (contorna `Unsupported platform: android`)
- **Etapas varridas (32):** login/cadastro QA pela UI real; navegação entre abas; subviews do menu; temas dark/light; painéis e modais; etc. Lista completa em `e2e/.artifacts/app-check/render/render-validate.json`
- **Resultado:** exceções JS 0; erros de console 0; falhas de recurso local 0; `pronto: true`; 29 painéis; aba ativa `inicio`; **48 arquivos `.js` validados sintaticamente (0 inline)**

### 2.2 Módulos JS — renomeações e convenções
| Commit | Descrição | Status |
|---|---|---|
| `89f6a506` | Crípticos óbvios → claros | Concluído |
| `f5e1474c` | Ambíguos → claros | Concluído |
| `6f34e8c2` | Restaurar constantes do dashboard perdidas | Corrigido `Uncaught ReferenceError: DASH_SCHEMA_VERSION is not defined` |

- Nomes curtos e legíveis; prefixo numérico preservado; reutilização antes de duplicação.
- ⚠️ `dashboard` é alias legado que chama `renderDashboardViews()` sem trocar `.tab-content.active` (por design, confirmado em `js/15-nav.js:274-330`).
- Módulos: `js/15-nav.js` (TAB_NAMES / `window.switchTab`), `js/18-views.js` (shell UI + 11 extrações, 34-pin a 43-ledger), `js/20-dashboard.js` (`DASH_SCHEMA_VERSION = 1`, `DASH_DAYS_PER_MONTH = 30.4375`), `js/21-insights.js` (categoria, anomalias, juros compostos), `js/22-profile.js` (`buildFinancialSnapshot()`, `runDiagnostics()`), `js/23-...` (insights), `sw.js` (`CACHE_NAME = livro-caixa-shell-v20-266` **na época**).

### 2.3 Firestore rules (visão da versão 17:51)
`isOwner(userId)` em múltiples coleções; escrita bloqueada por default (`allow create, update: if false;`) exceto onde explicitamente permitido. Coleções: usuário/perfil, lançamentos, orçamentos (`validBudget`), metas (`validGoal`), cartões (`validCard`), caixinhas (`validPocket`), investimentos (`validInvest`). Escrita no documento pai bloqueada; usa-se subcoleções.

### 2.4 Painéis e views
- Confirmados no DOM: `#viewDashboard` (canônica), `#viewInício`, `#viewConfig`, `#viewBalance`, etc.
- Sem abridor no `panel-catalog.cjs` (gatilhos reais em `js/`): `viewCategory` (`js/18-views.js:38`), `panelFiltros` (`js/18-views.js:38`), `panelDiagnostico` (entrada obsoleta no catálogo), `panelTransferencia` (`js/43-ledger.js`).
- **Nota:** estes têm gatilhos reais em módulos JS, mas não estão catalogados como abridores formais.

### 2.5 Service Worker (visão da versão 17:51)
`CACHE_NAME = livro-caixa-shell-v20-266`; precache de arquivos JS críticos; cache-first para estáticos; CNAME bumpado por fatia que altera JS/carregamento (não alterar arbitrariamente).

### 2.6 Evidências e capturas
```
e2e/.artifacts/app-check/render/render-validate.json  # 32 etapas, 0 problema
e2e/.artifacts/app-check/render/                        # 14 capturas PNG (tab-*.png, tema-*.png)
e2e/.artifacts/app-check/app-check.json                # Evidência do run CDP inicial
```
- Capturas: `tab-*.png` — visualização de tabs (viewport 390×844); `tema-*.png` — temas dark/light.
- `e2e/reports/*` — não modificar (working tree limpo).

### 2.7 Limitações e observações
1. Aba `dashboard` como alias legado (por design; canônica `#viewDashboard`).
2. Painéis sem abridor formal (`viewCategory`, `panelFiltros`, `panelDiagnostico`, `panelTransferencia`).
3. Acoplamento estrutural remanescente: globais DOM/estado compartilhados entre scripts clássicos (padrão pré-existente).
4. Ambiente: Playwright falha com `Unsupported platform: android`; usar CDP direto com spoof; evitar `/tmp/lc-http.log` (Permission denied) — usar `e2e/.artifacts/` ou `/data/data/com.termux/files/usr/tmp/opencode`.

### 2.8 Conformidade e próximos passos (17:51)
- **Metodologia:** CDP (Chrome DevTools Protocol) via `e2e/cdp/tools/app-check.mjs`; account QA efêmera.
- `e2e/reports/*` intocados (working tree limpo); sem push/main/porta 8080.
- ✅ **Não tocar `e2e/reports/`** — intocados, working tree limpo
- ✅ **Validar antes de alterar** — todas as alterações validadas
- ✅ **Reutilizar antes de duplicar** — módulos reutilizados
- ✅ **Compatibilidade retroativa** — defaults seguros mantidos
- `docs/arquitetura/SNAPSHOT-ARQUITETURAL.md` consultado; defaults seguros; migrações idempotentes.
- Próximos: validação visual das capturas; novas varreduras CDP com seeds fictícios; migração de subcoleções se schema mudar; documentação de aliases de navegação.

**Assinatura (17:51):** CDP via `e2e/cdp/tools/app-check.mjs`; Termux/Android, Chromium headless, spoof linux; QA efêmera cleanup PASS; veredito PASS (32 etapas sem exceções/erros/falhas).

---

## 3. Versão 18:15 — `AUDITORIA_RELATORIO_atualizado.md` (persistência e cross-domain)

**Veredito histórico: PASS** com uma área de atenção não bloqueante (debounce/throttle).

### 3.1 Scorecard resumido
| Categoria | Status | Comentário |
|---|---|---|
| Varredura CDP | PASS | 32/32 etapas sem problema |
| Exceções JS | PASS | 0 |
| Erros de console | PASS | 0 |
| Falhas de recurso | PASS | 0 |
| Cleanup Firestore/Auth | PASS | Firestore PASS, Auth PASS, deletedDocs: 1 |
| Testes de oráculo | PASS | 173/173 |
| Sintaxe JS | PASS | 48 `.js` + 0 inline |
| Firestore rules | PASS (subagente) | Isolamento por UID |
| Persistência | PASS (subagente) | Batch writes + diff |
| Listeners | PASS (subagente) | `onSnapshot` com stale-load guard |
| Controle concorrência | PASS (subagente) | `pendingSaveCount` + `lcPersistChain` |
| Tratamento erros | PASS (subagente) | Três níveis de captura |
| Debounce/Throttle | FAIL (subagente) | Não encontrado; throttle serializador apenas |

### 3.2 AUDIT-01..06 — Persistência e Sincronização (texto integral da versão 18:15)

**AUDIT-01: Firestore rules & isolamento por UID → PASS**
- Severidade: Média | Confiança: Alta
- Evidência: `firestore.rules:11-14`, `firestore.rules:278-284`
- `isOwner(userId)` presente em 51 locs; escrita bloqueada (`allow create, update: if false;`)
- Impacto: isolamento rígido por UID; nenhum acesso cross-account
- Recomendação: manter regras atuais; adicionar testes automáticos em CI

**AUDIT-02: Fluxo de persistência → PASS**
- Severidade: Alta | Confiança: Alta
- Evidência: `js/17-sync.js:249-275`, `js/17-sync.js:277-348`
- `persistNow()` → `commitDiff()` → batch writes (até 400 ops/batch)
- 22 coleções suportadas: entries, goals, pockets, budgets, cards, purchases, invoiceLaunches, receivables, pushTokens, banks, categories, investments, yieldsLog, recurringBills, auditLog, diagnostics + mais
- Diff: `current[name]` vs `lastSynced[name]`; apenas documentos modificados gravados
- Impacto: operações eficientes; sem gravações desnecessárias
- Recomendação: incluir nova coleção em `COLLECTIONS` e chamar validação correspondente

**AUDIT-03: Listeners & sincronização → PASS**
- Severidade: Alta | Confiança: Alta | Evidência: `js/17-sync.js:110-150`
- `onSnapshot` por coleção; `isStaleLoad` guard; `snapshotBuffer` para concorrência; `Promise.race` com 15s
- Limpeza via `resetRealtimeListeners()`; impacto: atualizações em tempo real seguras; recomendação: cancelar subscrição (`unsub()`) em componentes que desmontam

**AUDIT-04: Debounce / Throttle → FAIL**
- Severidade: Média | Confiança: Média
- Não encontrado debounce/throttle explícito; mecanismo mais próximo: `lcPersistChain` serializa gravações (máximo 1 op/persist)
- Recomendação: considerar debounce leve em handlers de `onSnapshot` se a UI apresentar "piscadas"

**AUDIT-05: Controle de concorrência → PASS**
- Severidade: Alta | Confiança: Alta | Evidência: `js/17-sync.js:253-257`, `js/17-sync.js:271-274`
- `pendingSaveCount` + `lcPersistChain` serializada; `pendingSaveCount++` → `lcPersistChain.then(commitDiff)` → `finally` decrementa
- Abort: verifica `currentUser?.uid !== saveUserUid` para sessões que mudaram

**AUDIT-06: Tratamento de erros → PASS**
- Severidade: Alta | Confiança: Alta | Evidência: `js/17-sync.js:265-270`, `js/17-sync.js:337-347`
- Três níveis: (1) `persistNow` → log + relança, (2) `commitDiff` → `failedCollections` agregado, (3) `bindCollectionListeners` → console + alerta ao usuário
- Impacto: erros são capturados, registrados e apresentados ao usuário

### 3.3 Conclusões cross-domain (18:15)
**Fortalezas:** Firestore rules (isolamento por UID); persistência (batch + diff); cleanup QA (1 documento); varredura CDP 32/32; oráculos 173/173.
**Atenção:** Debounce/throttle; cancelamento de listeners; inclusão de novas coleções em `COLLECTIONS` + validação.
**Itens conhecidos não bloqueadores:** alias `dashboard`; painéis sem abridor formal; acoplamento estrutural.

### 3.4 Detalhes de `firestore.rules` (18:15)
```js
function isOwner(userId) {
  return request.auth != null && request.auth.uid == userId;
}
match /livrocaixa/{userId} {
  allow read: if isOwner(userId);
  allow create, update: if false;  // Escrita bloqueada por padrão
  allow delete: if isOwner(userId);
}
```
Coleções: usuário/perfil, lançamentos, orçamentos (`validBudget`), metas (`validGoal`), cartões (`validCard`), caixinhas (`validPocket`), investimentos (`validInvest`). Escrita no documento pai bloqueada; usa-se subcoleções.

### 3.5 Próximos passos (18:15)
1. Implementar debounce leve nos handlers de `onSnapshot` (AUDIT-04)
2. Adicionar cobertura de testes de `firestore.rules` em cada PR
3. Garantir cancelamento de listeners em componentes que desmontam
4. Documentar fluxo de `pendingSaveCount` para futuros mantenedores
5. Validação visual complementar das capturas; novas varreduras CDP com seeds fictícias

**Assinatura (18:15):** CDP via `e2e/cdp/tools/app-check.mjs` + 5 subagentes especializados; inspeção estática de `firestore.rules` e `js/17-sync.js`; `code:syntax` e `code:oracles`; veredito PASS com 1 área de atenção.

---

## 4. Versão 18:52 — `AUDITORIA_RELATORIO_FINAL.md` (achados dos 5 subagentes)

**Veredito histórico: PASS com observações** (~58 PASS, ~18 FAIL/precaução, 1 BLOCKED; "71 findings" segundo o rodapé original).

### 4.1 Subagentes executados
| Sessão | Área | Status |
|---|---|---|
| `ses_d2ceb970affezO8ABf3kG53YEK` | Domínio financeiro | 20 findings (11 PASS, 9 FAIL, 6 High) |
| `ses_d2ceb88f9ffe12TmHSyQFJ2XPJ` | Persistência e sincronização | 6 AUDITs (5 PASS, 1 FAIL) |
| `ses_d2ceb78c9ffe6nGmWiJ1caJ1BU` | Segurança frontend | 7 áreas (5 PASS, 2 FAIL parcial) |
| `ses_d2ceb6d03ffe5gvxwuxGH0LuCg` | Dashboard e oráculos | 7 áreas (6 PASS, 1 BLOCKED) |
| `ses_d2ceb554fffe1BvFttNmOuuF86` | Worker e PWA | 9 itens (7 PASS, 2 FAIL) |

Varredura CDP: 32/32 etapas, 0 exceções JS, 0 erros de console, 0 falhas de recurso; 173/173 oráculos; 48/48 `.js`; cleanup PASS.

### 4.2 A. Domínio financeiro (20 findings)

**PASS (11):**
- `js/21-insights.js` (4): `detectSpendingAnomalies`, `generateMonthlyReview`, `runCompoundInterest` funcionam; matemática BR (IOF regressivo, IR 22,5/20/17,5/15%).
- `firestore.rules` (3): `validEntry` (id, date `YYYY-MM-DD`, desc 1–300, amount > 0, type in/out); `validGoal` (campos obrigatórios + `currentAmount` legado V.19-19); `validBudget` (id, categoryId, month `YYYY-YY`, amount >= 0).
- `js/10-state.js`/`js/11-domain.js` (2): `bankBalance` usa `entries.filter(e => e.bank === bankId)` somando tipo in/out corretamente, mais o `initial` do banco, com `totalBankBalance` sobre todos os bancos; `MONEY_FORMATTER` = `Intl.NumberFormat('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2})` consistente em `fmt()`, `fmtPrecise()`, `setMoneyInput()`, `readMoneyInput()`.
- `js/43-ledger.js` (1): `budgetSpent` usa range do ciclo financeiro.
- Consistência cross-area (1): `MONEY_FORMATTER` consistente.

**FAIL (9) — tabela histórica original (com coluna `Code Example`):**

| ID | Severity | Title | Description | Code Example | Confidence |
|---|---|---|---|---|---|
| F-xxx | high | Função `budgetFor` pode retornar orçamento de mês errado | `budgetFor` filtra por month matching com `cycleKey` OU `currentMonthYM`; porém `budgetSpent` usa financial cycle dates (start/end baseados no start day do mês, ex.: dia 15). Se o ciclo iniciar no dia 15, orçamento de "2027-01" pode não cobrir lançamentos de meados de janeiro que `budgetSpent` considera | `function budgetFor(categoryId, cycleKey = currentFinancialCycleKey()) { ... } // js/43-ledger.js:591-598` | 0.85 |
| F-xxx | high | Regra `validGoal` não verifica consistência `caixinhaId/sourceType/sourceId` | Uma meta pode ter ambos definidos ou em conflito; normalização acontece em `js/19-goals.js`, mas a regra de segurança não impede dados inconsistentes no Firestore | `function validGoal(docId) { ... } // firestore.rules:78-141` | 0.75 |
| F-xxx | high | `pocketCurrentBalance` pode usar valor stale de `pocket.initial` | `normalizePockets()` recalcula `initial` a partir de `value` + `movementTotal`, mas supostamente não era chamada ao carregar dados | `function pocketCurrentBalance(pocket) { ... } // domain.js:239-242` | 0.80 |
| F-xxx | high | Cálculo de `limitUsed` no card engine pode não refletir lançamentos reais | `totalUsed` vem de `row.limitUsed` (`adapterNumber(limitState.used)`), baseado em compras/parcelas; pode ignorar lançamentos "out" de transferência ou pagamento manual de fatura | `// card-engine-v3-combined.js lines 1549-1551` | 0.70 |
| F-xxx | high | Diagnósticos de consistência não cobrem todas as combinações | `runDiagnostics` verifica entries órfãs, categorias/bancos duplicados, caixinhas negativas, cartões sem banco, metas vencidas; não verifica amount negativo/zero pós-normalize, budgets fora do ciclo, goals duplicadas por sourceType/sourceId, `pocket.goalAmount` × saldo | `function runDiagnostics() { ... } // profile.js:118-156` | 0.65 |
| F-xxx | medium | `goalCurrentAmount` `sourceType` pode estar desatualizado | `normalizeGoals()` (line 327-329) seta `sourceType = caixinhaId ? "pocket" : null`, podendo sobrescrever `sourceType` existente | `function goalCurrentAmount(goal) { ... } // domain.js:352-379` | 0.75 |
| F-xxx | medium | `goalAmount` da caixinha pode não ser sincronizada com metas vinculadas | `pocket.goalAmount` usado para progresso da caixinha, `goal.targetAmount` para a meta; `syncGoalLegacyAmountField()` atua só no UI, não na persistência | `function renderPockets() { ... } // 39-pockets.js:78-98` | 0.70 |
| F-xxx | high | Divergência entre `budgetFor` e `budgetSpent` — definição de "mês do orçamento" | `budgetFor` considera ativo `cycleKey` OU `currentMonthYM`; `budgetSpent` só soma entradas no range do ciclo. Pode exibir "dentro do limite" após gastar o limite em outro mês | `budgetFor vs budgetSpent mismatch` | 0.80 |
| F-xxx | medium | Formato de data diferente entre Firestore e JavaScript | Firestore exige `^[0-9]{4}-[0-9]{2}-[0-9]{2}$` (rules:33) e budget `^[0-9]{4}-[0-9]{2}$` (rules:68); `todayISO()` usa `toISOString().slice(0,10)` e `monthYM` usa `slice(0,7)` | `Date format consistency` | 0.60 |

**Hallazgos críticos (6 High) — impactos e recomendações originais:**
1. `[js/21-insights.js]` `budgetFor` mês errado — *Impacto:* usuário pode achar que está dentro do orçamento quando não está, ou vice-versa, dependendo do dia de início do ciclo financeiro. *Recomendação:* harmonizar `budgetFor` e `budgetSpent` para usar a mesma definição de "mês"; considerar `financialCycleRangeForKey`.
2. `[firestore.rules]` `validGoal` sem consistência — *Impacto:* metas com dados inconsistentes podem ser salvas no Firestore, causando comportamento inesperado no UI. *Recomendação:* validar que, se `caixinhaId` estiver definido, `sourceType` seja `"pocket"` e `sourceId` corresponda; ou que ambos estejam indefinidos.
3. `[js/10-state.js / js/11-domain.js]` saldo stale de caixinha — *Impacto:* saldos de caixinhas exibidos incorretamente, mostrando mais ou menos do que realmente tem. *Recomendação:* chamar `normalizePockets()` ao carregar dados ou tornar a normalização automática ao acessar `pocketCurrentBalance`.
4. `[js/domain/card-engine-v3-combined.js]` `limitUsed` — *Impacto:* limite de cartão exibido incorretamente, podendo permitir gastos além do disponível ou bloquear indevidamente. *Recomendação:* verificar se `limitState.used` considera todos os lançamentos `type: "out"` relacionados ao cartão, não apenas parcelas; validação cruzada com `entries`.
5. `[js/22-profile.js / js/10-state.js]` diagnósticos incompletos — *Impacto:* inconsistências podem passar despercebidas, levando a comportamento incorreto. *Recomendação:* estender `runDiagnostics` para amount após `normalizeMoney`, budgets fora do ciclo ativo, duplicação de goals e `pocket.goalAmount` × `goal.targetAmount`.
6. `[Cross-area]` divergência `budgetFor` × `budgetSpent` — *Impacto:* mesmo que #1; risco de exibição incorreta de limites orçamentários. *Recomendação:* padronizar "mês ativo" em todo o código.

**Recomendações gerais (financeiro):** (1) harmonizar definições de ciclo financeiro — `budgetFor`, `budgetSpent`, `currentFinancialCycleKey` e todos os cálculos de datas usarem a mesma lógica de `financialCycleRangeForKey`; (2) automatizar `normalizePockets()`; (3) fortalecer `validGoal` e evitar campos em conflito; (4) estender `runDiagnostics`; (5) validar `limitUsed`; (6) manter consistência `MONEY_FORMATTER` — já correto, continuar usando em todas as leituras/escritas de valores.

### 4.3 B. Persistência e sincronização (6 AUDITs)
Mesmo conteúdo integral já preservado na seção 3.2 (AUDIT-01..06). Resumo: 5 PASS (rules/UID, persistência batch+diff, listeners, concorrência, tratamento de erros) + 1 FAIL (debounce/throttle).

### 4.4 C. Segurança Frontend (7 áreas)
**PASS:** F-RULES-01..05 (`isOwner`); F-EXPOSE-01..05 (com ressalva de VAPID); F-AUTH-01..07 (timeout 30 min, PIN, biometria, logout); F-XSS-01..03 (`escapeHTML` em quase todos renders); F-FORM-01..03, 05..09 (validação cliente + servidor).
**FAIL / parcial:** F-EXPOSE-05 (VAPID hardcoded), F-XSS-04 (`billTitularFilter` do localStorage), F-STORAGE-06 (FCM token plaintext), F-API-05 (`X-Content-Type-Options: nosniff`), F-API-06 (`X-Frame-Options`/CSP), F-FORM-08 (filtros do localStorage).

### 4.5 D. Dashboard e Oráculos (7 áreas)
**PASS (6):** constantes `DASH_SCHEMA_VERSION`/`DASH_DAYS_PER_MONTH`; `js/21-insights.js`; 173/173 oráculos; views/navegação; consistência de constantes; performance.
**BLOCKED (1):** Área 4 — `render-validate.json` ausente na época.

### 4.6 E. Worker e PWA (9 itens)
**PASS (7):** `CACHE_NAME = livro-caixa-shell-v20-266`; precaching install; estratégias fetch (HTML network-first, CSS/JS network-first, ícones cache-first); registro `?v=20-02` + HTTPS guard; ativação/limpeza + `clients.claim()`; offline fallback; interceptação same-origin GET.
**FAIL (2):** ausência de `reg.onupdatefound`; risco de CNAME-bump.

### 4.7 Scorecard consolidado (18:52)
| Categoria | Status | Total |
|---|---|---|
| Varredura CDP | PASS | 32/32 |
| Exceções JS/Console | PASS | 0/0 |
| Sintaxe JS | PASS | 48/48 |
| Testes Oráculo | PASS | 173/173 |
| Firestore rules | PASS | Isolamento por UID |
| Persistência | PASS | Batch + diff |
| Listeners | PASS | `onSnapshot` + stale guard |
| Controle concorrência | PASS | `pendingSaveCount` + chain |
| Tratamento erros | PASS | 3 níveis |
| Autenticação sessão | PASS | 30 min, PIN, biometria |
| XSS templates | PASS | `escapeHTML` |
| Dashboard/oráculos | PASS | 6/7 (1 blocked) |
| Worker/PWA | 7 PASS, 2 FAIL | update detection, CNAME |
| Domínio financeiro | 11 PASS, 9 FAIL (6 High) | ver 4.2 |
| Segurança frontend | 5 PASS, 4 FAIL parcial | ver 4.4 |

Totais originais: ~58 PASS, ~18 FAIL/precaução, 1 BLOCKED.

### 4.8 Prioridades de ação (18:52 — históricas)
**Alta:** (1) harmonizar `budgetFor`/`budgetSpent`; (2) migrar FCM token para `secure-storage.js`; (3) fortalecer `validGoal`; (4) automatizar `normalizePockets()`; (5) `X-Content-Type-Options: nosniff`.
**Média:** (6) `reg.onupdatefound` + prompt reload; (7) bump de `CACHE_NAME`/query em CNAME change; (8) validar/escape filtros do localStorage; (9) estender `runDiagnostics`; (10) validar `limitUsed`.
**Baixa:** (11) manter `MONEY_FORMATTER`; (12) manter `isOwner(userId)`; (13) manter validações server-side.

### 4.9 Evidências e veredito final (18:52)
Artefatos: `e2e/.artifacts/app-check/render/render-validate.json*`, `render/` (14 PNG), `app-check.json`; `e2e/reports/*` intocados; `npm run code:syntax` OK (0 inline + 48 `.js`); `npm run code:oracles` 173/173; commits de renomeação `89f6a506`, `f5e1474c`, `6f34e8c2`; branch `feat/app-layout-redesign` em `6f34e8c2` na época.
**Veredito:** PASS com observações; 8 áreas de atenção não bloqueantes (budget, FCM token, headers, SW update detection, `pocketCurrentBalance`, `validGoal`, `runDiagnostics`, `limitUsed`) e 1 área não verificada (`render-validate.json`). Dados sensíveis anonimizados conforme AGENTS.md §50.

---

*Consolidado a partir de `AUDITORIA_RELATORIO.md`, `AUDITORIA_RELATORIO_atualizado.md` e `AUDITORIA_RELATORIO_FINAL.md` (01/01/2027). Para o estado atual, consulte `e2e/.artifacts/auditoria-2027-01/RELATORIO-AUDITORIA-2027-01.md` e o commit `04f944ec`.*
