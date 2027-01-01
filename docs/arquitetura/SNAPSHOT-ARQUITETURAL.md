# Snapshot arquitetural do LIVRO-CAIXA

> Snapshot datado, não contrato permanente. A arquitetura real do repositório tem precedência;
> verifique o estado atual antes de assumir qualquer item. Origem: seção 4 do AGENTS.md
> (movida em 23/12/2026 para reduzir o tamanho do arquivo de instruções).

O projeto é atualmente conhecido como uma aplicação financeira web/PWA denominada:

**LIVRO-CAIXA**

O repositório está hospedado no GitHub e atualmente possui uma arquitetura predominantemente client-side.

A descrição abaixo é um snapshot, não um contrato permanente.

### Estado arquitetural conhecido

O projeto historicamente possui:

- uma aplicação SPA;
- JavaScript vanilla;
- HTML/CSS/JavaScript em arquivos separados (no momento desta documentação: `index.html` é HTML puro, sem JS inline — o JS vive em `js/00-bootstrap.js` … `js/33-base-forms.js` + `js/99-init.js`, com `js/domain/*` e `js/data/*` (catálogos); o CSS vive em `style/*.css`);
- o antigo `app.js` **não existe mais**: foi dividido em `js/`. Referências a `app.js` em auditorias, READMEs e documentação antiga são **históricas** — localize o arquivo atual antes de confiar nelas;
- Firebase;
- Firestore;
- autenticação por Firebase;
- Service Worker;
- funcionalidades offline/parcialmente offline;
- persistência local;
- módulos de domínio isolados em determinados pontos;
- funcionalidades financeiras como contas, lançamentos, investimentos, caixinhas, metas, cartões, faturas, boletos/contas, valores a receber e orçamentos.

### Estado atual dos módulos JS (snapshot 2026-12-28)

> Observado por inspeção read-only do código (contagem de funções/`window.*`/listeners/persistência, grep/sed e leitura pontual). Não é contrato; o código prevalece.

**Ordem de carga real (`index.html`)**
- `<head>`: `js/domain/card-engine-v3-combined.js`, `js/domain/financial-client.js`, `js/domain/webauthn-client.js`.
- Antes do fechamento de `</body>`: `js/data/tabler-icon-catalog.js` (module), `js/domain/icon-system.js` (module), `js/data/emoji-catalog.js`, `js/00-bootstrap.js` → `js/16-sync-ui.js`, `js/domain/audit-trail.js` (module), `js/17-sync.js` (defer), `js/domain/pin-protection.js` (module), `js/34-pin.js`, `js/35-search.js`, `js/36-notify.js`, `js/37-bank.js`, `js/38-category.js`, `js/39-pockets.js`, `js/40-invest.js`, `js/18-views.js` … `js/33-base-forms.js` + `js/99-init.js` (defer), `js/domain/simple-log.js` (script normal, carregado por último). Observação: `simple-log.js` e parte de `js/domain/*` ficam fora da cadeia principal de módulos da aplicação.

**Módulos `js/` (papel nominal vs. responsabilidade observada)**

| Módulo | Papel nominal (README/nome) | Responsabilidade observada (estado atual) | Observação |
|---|---|---|---|
| `00-bootstrap.js` | bootstrap/utilitários | bootstrap + utilitários globais | alinhado |
| `09-runtime.js` | operações/init | estado de operações pendentes + flags de inicialização (`trackOperation/finishOperation/invalidateUserOperations`) | pequeno, canônico |
| `10-state.js` | estado/utilidades | estado global + utilitários (normalizeMoney/fmt/datas) + normalização de recibo + `markSingleActionButtons()` + `formatMonthLabel()` | mistura leve (mas mais coerente) |
| `11-domain.js` | domínio financeiro | ciclo financeiro/budget alerts (pequeno, coerente) | domínio real também está espalhado em 17/18/20/24 |
| `12-auth.js` | sessão/auth + PIN UI | sessão/inatividade/lock + UI PIN/biometria/unlock/logout/activity/visibility (`initPinUI/openPinSetupModal/updateProtectionLocalUI`, fronteira explícita) | alinhado |
| `13-backup.js` | backup/importação | backup/importação/exportação/sanitização | alinhado |
| `14-theme.js` | temas | temas claro/escuro + `initThemeUI` (bind/aplicação) + `initFontUI` (fonte salva) | alinhado |
| `15-nav.js` | navegação/período | persistência tab/sub-aba + período (load/save/set/update/shift) + `goBackToPreviousTab/syncPeriodSelectorPlacement/bindPeriodPickerUI/initBackNav/initTabBoot/initTabNav/initFabUI` (switchTabOriginal+boot+drawer+back+FAB) | |
| `15-menu-views.js` | subviews menu/gestão | bootstrap DOM/back/search + estado+funções de subview do Menu/gestão/perfil (`initMenuProfileUI/setMenuSubview/open-close ManagementPage/open-close MenuProfile/openMenuLog/restoreMenuState`) | extraído de 99-init |
| `16-sync-ui.js` | sync/helpers + modais | refs Firestore/snapshot/reorder drag + `openModal/openCustomPeriodModal` + `currentStateSnapshot` | alinhado pelo conteúdo atual (nome renomeado) |
| `17-sync.js` | Firestore/sincronização | STATE_ACCESS canônico; loadState orquestrado (bind/migrate/normalize/restore); persistNow/commitDiff/buffer + API save*/persistAll | núcleo sensível (DOM+estado) |
| `18-views.js` | renderização principal/UI | render amplo (início/patrimônio/balances/contas/filtros/ledger/category summary) + persistência pontual (`localStorage`) + integração FCM/Firestore/profile indicators/init UI; PIN/busca/notifs/bancos/categorias/caixinhas/investimentos extraídos para 34-40 | ainda acoplado (DOM+estado+persistência) |
| `19-goals.js` | metas e caixinhas | metas/caixinhas (form, cálculo, render de cards) | alinhado em geral |
| `20-filters.js` | filtros do dashboard | estado/constantes de filtro + load/save + período/range + `applyCustomPeriod` | extraído de 20-dashboard (cluster coeso) |
| `20-chart.js` | charts dashboard (tema/UI) | helpers de tipografia/tema/legenda/fluxo + UI (`dashSectionHead/dashDeltaHTML/dashChart*`) | extraído de 20-dashboard (cluster coeso) |
| `20-dash-calc.js` | modelo do dashboard | cálculo/resumo (`buildDashboardSummary`, budget/card/flow/health/goals) | extraído de 20-dashboard (cluster coeso) |
| `20-chart.js` | dashboard charts | helpers de tipografia/tema chart + fluxo de caixa (`dashRenderFlowChart`) | sem persistência |
| `20-dash-tab.js` | dashboard aba | render seções/cards da aba Dashboard + sync UI + toggle compromissos | DOM + estado de visão |
| `20-dashboard.js` | dashboard orquestração/render Início | render avançado/charts do Início + `initDashboardUI`/`renderDashboardViews` | delega filtros/model/chart/aba aos 20-*.js |
| `21-insights.js` | análises locais | anomalias, revisão mensal, juros compostos; escreve DOM de perfil/diagnóstico | nome alinhado (ainda cruza DOM de perfil/diagnóstico) |
| `22-profile.js` | perfil/snapshot/diagnósticos | `renderUserBar/renderProfile` + sync email + snapshot financeiro + diagnóstico/console + histórico/`initReconciliationUI` + `initProfilePrefsUI` (avatar/prefs/fonte/projeção/ciclo) | mais coerente |
| `23-labs-prefs.js` | labs/orçamento/configurações | feature profile/labs, orçamento (modal/form/save/autosave), `openGoalsPanel` legado | UI+estado+persistência (coeso) |
| `24-render-ui.js` | orquestração de render/movimentos | orquestrador `render()`/`refreshFilteredViews()` + UI de movimentos investimento/caixinha + cálculos de renda fixa | nome alinhado; ainda mistura render + movimentos (risco de mover maior) |
| `25-bills.js` | contas, recebíveis e calendário de faturas | render/open/mark/launch/export + nav mês + salvar bill + wiring recebíveis/share (extraído de 99-init); estado local do módulo | extração parcial |
| `26-receipts.js` | recibos/comprovantes | recibos/comprovantes + seleção/estado de arquivo (extraído de 99-init) | alinhado |
| `27-cards.js` | cartões e faturas | cartões/faturas/compras/parcelas + recordInvoicePayment/share/handlers | alinhado (módulo denso) |
| `29-reconcile.js` | movimentações de investimento/caixinha | movimentações (inclui salvar/editar/excluir) + reconciliação cripto/caixinha (modal+estado+handlers) | extração parcial |
| `30-transfer.js` | transferências | leitura/aplicação de recibo de transferência | alinhado |
| `31-import-export.js` | importação/exportação | importação/exportação (CSV/OFX/XLSX/PDF/JSON etc.) | alinhado (módulo denso) |
| `32-auth-ui.js` | wiring do login/logout | wiring auth + `initAuthHandlers` (email/Google/reset/toggle senha) + lifecycle `onAuthStateChanged`/reset de sessão/estado | mais coerente |
| `33-base-forms.js` | handlers de formulários + detalhes/exclusões | edit/delete bank/categoria/lançamento + subcategorias + edit investimento/caixinha/editPocket + detalhes/histórico + wiring simples (transfer/paste/inputs) extraídos de 99-init.js | extração parcial |
| `34-pin.js` | PIN local, biometria e overlay | localPin/biometria/WebAuthn + overlay/foco/grace + check/lock/unlock (extraído de 18-views.js) | extração parcial |
| `35-search.js` | busca universal | overlay/input/resultados e navegação por tipo (extraído de 18-views.js) | extração parcial |
| `36-notify.js` | notificações/gaveta | render/abrir/fechar notificações e gaveta (extraído de 18-views.js) | extração parcial |
| `37-bank.js` | bancos/selects | render de selects bancários/transferência e lista de gerenciamento | extração parcial |
| `38-category.js` | categorias/emoji | cor/ícone/picker categoria+meta, select/gerenciamento de categorias (extraído de 18-views) | extração parcial |
| `39-pockets.js` | caixinhas views | render saldo/lista/detalhe/movimentações de caixinhas (extraído de 18-views) | extração parcial |
| `40-invest.js` | investimentos views | render detalhe/workspace/cards, rendimentos/rentabilidade e gráfico de preço (extraído de 18-views) | extração parcial |
| `js/41-config.js` | 501 | Configurações, perfil cloud, push e indicadores financeiros (extraído de 18-views) |
| `js/42-balance.js` | 666 |
| `js/43-ledger.js` | Filtros, ledger, resumo de categorias e orçamentos (extraído de 18-views) | Patrimônio, sparkline, saldos e breakdown (extraído de 18-views) |
| `99-init.js` | boot/orquestração DOMContentLoaded | orquestra sequência de init (auth guard/erro/PWA/font/tema/nav/tab/views/pin/labs/insights/profile/filtros/FAB) com ordem preservada | reduzido a orquestrador fino (53 linhas); sem handlers de domínio inline |

**`js/domain/*` (papel observado):** `card-engine-v3-combined.js` (motor de cartão/fatura), `financial-client.js` (gateway `/financial`), `webauthn-client.js` (WebAuthn), `audit-trail.js` (trilha), `pin-protection.js` (PIN/PBKDF2), `simple-log.js` (log local sanitizado), `secure-storage.js`, `security-utils.js`, `icon-system.js`. Em geral coerentes com domínio/infra; a fragmentação de carga no `index.html` é ponto de atenção.

**`js/data/*`:** `emoji-catalog.js`, `tabler-icon-catalog.js` (catálogos).

**Duplicações/scatter relevantes (baixo risco de observar, alto risco de mexer):** leitura de token tipográfico duplicada (`18-views.js`/`20-dashboard.js`); padrões `localStorage/sessionStorage` espalhados; `openModal/openManagementPage/switchTab/closeAllPanels` cruzando módulos; `escapeHTML` definido em `11-domain.js` e usado em composição HTML nos módulos grandes; cálculos financeiros espalhados (11/17/18/20/24).

**Prioridade de organização (sem refatoração ampla)**

- **Alta** (maior risco de regressão/acoplamento): `18-views.js` (render amplo + integração FCM/PIN/storage + controladores de UI) e `17-sync.js` (sync Firestore/load/persist; STATE_ACCESS centralizado, ainda acoplado a render/UI). `99-init.js` foi reduzido a orquestrador fino de boot (DOMContentLoaded). `20-dashboard.js` foi organizado por responsabilidade (20-filt/model/chart/dtab + orquestração/render Início), mas ainda acoplado a DOM+globals. Tratar por fatias pequenas: extrair primeiro funções puras/duplicadas, sem mover blocos DOM+estado+persistência misturados de uma vez.
- **Média** (estado após passes cirúrgicos): concluído no escopo seguro. Renomeações curtas aplicadas (10-state,11-domain,12-auth,15-nav,16-sync-ui,17-sync,18-views,21-insights,24-render-ui,25-bills,29-reconcile,30-transfer,31-import-export,32-auth-ui) com refs ativas propagadas (`index.html`, `sw.js` CACHE_NAME bump, `e2e/scripts/syntax-check.cjs`, `worker/test/helpers/js.mjs`, README/AGENTS/snapshot/nav-spec/skills, headers JS); docs de auditoria/evidências preservadas como histórico. Moves: `formatMonthLabel/monthEndDate/monthKeyOffset`→`10-state.js`; `balanceAtDate/pocketBalanceAtDate/investmentValueAtDate/dashboardMonthSeries/activePeriodRange/periodLabel/periodMatchesDate/periodMatchesMovement/netFlowForMonth/monthlyFlowInsight/percentOfTotal/financialIcon/totalInvestBalance/pocketMovementTotal/pocketCurrentBalance/normalizePockets/totalPocketBalance/normalizeGoals/goalCurrentAmount`→`11-domain.js` (canônicos); `movementDelta/fixedIncome* /syncDerivedInvestmentValue`→`11-domain.js`; `renderPeriodSummaries/periodSummaryHTML`→`18-views.js`; persistência de aba/período e `openModal/openCustomPeriodModal`/`renderUserBar/renderProfile`/reconciliação conforme mapa. Extração segura adicional: bloco labs/orçamento/configurações (feature profile, orçamento, autosave settings) movido de `20-dashboard.js` para `23-labs-prefs.js` (novo módulo curto), com refs em index/sw/syntax-check/worker helper. Pendente (Alta, risco maior): mover `render()`/blocos DOM+estado+persistência/ordem em `99-init.js`/`18-views.js`/`20-dashboard.js`/`17-sync.js`.
- **Baixa** (higiene/clareza): manter `README.md`/snapshot alinhados ao estado real; consolidar helpers puros duplicados quando houver consumidor claro; revisar ordem/carga fragmentada de `js/domain/*` e `simple-log.js` só com prova de consumidores e smoke; renomeações/reordenação somente após validação (`npm run code:syntax`/`node --check`/smoke).

### Ambiente de desenvolvimento (Termux/Android)

O desenvolvimento local roda em Termux/Android. Limitações e capacidades conhecidas:

| Ferramenta | Funciona? | Observação |
|---|---|---|
| `node --check` | ✅ | Validação de sintaxe JS |
| `node --test` | ✅ | Worker tests (`worker/test/*.test.mjs`) |
| Chromium headless | ✅ | `chromium-browser --headless=new --no-sandbox` — screenshots e CDP funcionam |
| CDP (Chrome DevTools Protocol) | ✅ | `--remote-debugging-port=9222` — auditoria visual via `e2e/visual/audit-categorias.mjs` |
| Playwright | ❌ | `Unsupported platform: android` — rodar apenas em CI/máquina Linux |
| X11/GUI | ❌ | Sem display gráfico; usar sempre modo headless |

**Regra:** para auditoria visual ou captura de tela no Termux, usar Chromium headless + CDP, não Playwright. O Playwright só roda em CI ou máquina Linux com display.

### Regra

Antes de assumir que qualquer uma dessas características permanece igual:

**INSPECIONE O REPOSITÓRIO ATUAL.**

O agente deve trabalhar com o estado encontrado no momento da tarefa.

---
