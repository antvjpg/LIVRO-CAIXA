# Auditoria Técnica Cruzada + Performance — Aba Início

- **Data:** 09/12/2026 (`America/Sao_Paulo`)
- **Repositório:** LIVRO-CAIXA
- **Branch:** `feat/code-accessibility`
- **Commit base:** `6b344d0c` (`chore: consolidate pending app, e2e and audit updates`)
- **Tipo:** auditoria somente leitura + diagnóstico de performance
- **Skills aplicadas:** `auditoria`, `performance`
- **Estado do worktree na auditoria:** limpo

---

## 1. Escopo

### 1.1 Objetivo

Auditar a aba **Início** do LIVRO-CAIXA nas dimensões de correção, consistência entre camadas, integridade financeira derivada, persistência, segurança, cobertura de testes e desempenho.

### 1.2 Superfícies abrangidas

A "aba Início" não é apenas `#viewInicio`. Ela inclui:

- `index.html:208-264` — header da Início, patrimônio total, faixa de saldos e evolução patrimonial;
- `index.html:480-502` — `#viewInicio` com os cards Saúde Financeira, Próximo Pagamento e Orçamentos;
- `index.html:328-331` — `#viewDashboard`/`#advancedDashboard`, host compartilhado por `renderAdvancedDashboard()`;
- `js/99-init.js:410-454` — navegação e renderização da aba;
- `js/24-automation-render.js:78-113` — `render()` central e automação periódica;
- `js/20-dashboard.js:49-260,566-790,994-1235` — dashboard, séries, patrimônio, scores e orçamentos;
- `js/18-render-core.js:106-339,788-887,3354-3424` — faixa de saldos, sparkline, orçamentos e patrimônio;
- `js/17-sync-persistence.js:22-220,227-343,557-576` — carga, sincronização, persistência e cálculos de saldo;
- `sw.js` e CSS de apresentação (`style/features.css`, `style/dashboard-chat.css`).

### 1.3 Fora do escopo

- Alteração de código, correção de bugs ou otimização: a skill de performance só orienta; a skill de auditoria é somente leitura.
- Validação visual atual e contraste em todos os temas.
- Execução de E2E com sessão QA real.
- Perfilamento completo no navegador.

### 1.4 Limitações

- Playwright é incompatível com Termux/Android (`Unsupported platform: android`).
- Não havia sessão QA utilizável para E2E neste ambiente.
- O profiling de frame completo no navegador **NÃO FOI EXECUTADO**.
- As medições foram feitas com as funções reais de `js/20-dashboard.js` carregadas em sandbox Node no Termux, com dados sintéticos e stubs apenas para módulos não relacionados.
- Nenhum dado financeiro real foi usado.

---

## 2. Arquitetura encontrada

```
index.html:208-264 (header, patrimônio, faixa, evolução)
index.html:480-502 (#viewInicio)
        │
        ▼
js/99-init.js:410-454 (switchTab)
        ├── renderBalances()              → js/18-render-core.js:803
        ├── renderAdvancedDashboard()     → js/20-dashboard.js:81
        └── renderInicioBudgets()         → js/18-render-core.js:3367

js/24-automation-render.js:94-113 (render central)
        └── chama os três acima, sem guarda de aba para renderAdvancedDashboard()

js/17-sync-persistence.js:47-80 (onSnapshot de 13 coleções)
        └── após o primeiro load, cada snapshot chama render() (:74)

Dados: banks, entries, pockets, yieldsLog, investments, budgets,
       recurringBills, cards, goals, featureSettings, dashFilters
Persistência: Firestore livrocaixa/{uid}/<coleção> via commitDiff (:227-314)
```

### 2.1 Funções centrais

| Função | Local | Papel |
|---|---|---|
| `renderAdvancedDashboard()` | `js/20-dashboard.js:81` | Escreve em `#advancedDashboard`, `#viewInicio .advanced-dashboard`, `#cashflowMiniSummary` e `#viewInicio .next-pay-inner`. |
| `dashboardMonthSeries(count)` | `js/20-dashboard.js:67` | Série mensal de renda, despesa, líquido e patrimônio. |
| `balanceAtDate()` / `pocketBalanceAtDate()` / `investmentValueAtDate()` | `js/20-dashboard.js:49-66` | Saldo histórico por cutoff. |
| `dashPatrimonyAt()` / `dashPatrimonyParts()` | `js/20-dashboard.js:689-703` | Patrimônio por cutoff e composição. |
| `buildDashboardSummary()` | `js/20-dashboard.js:1124` | Agregador da Visão Geral. |
| `dashBudgetRows()` | `js/20-dashboard.js:772` | Linhas de orçamento por categoria/ciclo. |
| `renderBalances()` | `js/18-render-core.js:803` | Faixa de saldos, patrimônio, delta, sparkline e orçamentos. |
| `renderInicioBudgets()` | `js/18-render-core.js:3367` | Card de Orçamentos da Início. |
| `budgetFor()` / `budgetSpent()` | `js/18-render-core.js:3354-3366` | Orçamento vigente e gasto por categoria no ciclo. |

---

## 3. Mapa de relacionamentos

- **Início ↔ Visão Geral:** compartilham `renderAdvancedDashboard()` e `buildDashboardSummary()`, mas com bases de período e componentes de score diferentes.
- **Início ↔ Livro-Caixa:** compartilham `#balanceStrip` e os helpers de saldo/patrimônio; a faixa é oculta fora de `inicio`/`caixa` (`js/99-init.js:434`).
- **Início ↔ Firestore:** leitura por `onSnapshot`; escrita de orçamentos e filtros vem de outras áreas.
- **Início ↔ push/notificações:** o card de alertas usa `getDashboardAlerts()`; recebíveis e contas alimentam avisos.
- **Início ↔ Chart.js:** a evolução patrimonial usa instância própria por contexto (`inicio`/`strip`).
- **Início ↔ C.O.D.E.:** coberta por `smoke/inicio.spec.js` e `smoke/inicio-orcamentos.spec.js`, além do oráculo de status de orçamento.

---

## 4. Achados de auditoria

Legenda de natureza: **Confirmado** (evidência direta no código), **Medido** (execução), **Hipótese** (não confirmada), **Não verificado** (deveria ser checado e não foi).

| ID | Severidade | Confiança | Natureza | Local | Evidência | Impacto |
|---|---|---|---|---|---|---|
| INI-01 | MÉDIO | ALTA | Confirmado | `js/17-sync-persistence.js:324-343`; `js/20-dashboard.js:67-79,689-703`; `js/18-render-core.js:807-824` | Existem três bases de patrimônio: soma dos saldos sem corte de data (faixa/Início), corte no fim do mês (`dashboardMonthSeries`) e corte em hoje (`dashPatrimonyAt`). O delta da Início compara o total sem corte com a série de 2 meses. | O mesmo conceito pode exibir valores diferentes; o delta pode comparar bases distintas. |
| INI-02 | MÉDIO | ALTA | Confirmado | `js/20-dashboard.js:138-141` vs `:1014-1038,1175` | O card da Início calcula o score com 2 componentes (taxa de poupança e meses com net ≥ 0). A Visão Geral usa 5 componentes (poupança, despesas fixas, comprometimento, evolução patrimonial, atrasos). Ambos são rotulados "Saúde financeira". Corroborado por `docs/auditorias/c6-visaogeral/C6-VISAOGERAL-01-INVENTARIO-FRONTEIRA.md:42,99`. | Scores e rótulos podem parecer contraditórios entre superfícies. |
| INI-03 | BAIXO | ALTA | Confirmado | `js/20-dashboard.js:87,115`; `index.html:480-502` | `#viewInicio .cashflow-mini-summary` não existe no HTML; `inicioMini` é sempre `null`. | Código morto e confusão de manutenção; sem impacto financeiro. |
| INI-04 | BAIXO | ALTA | Confirmado | `js/11-financial-domain.js:31-38`; `e2e/livro-caixa/smoke/inicio-orcamentos.spec.js:194-219` | `getShownBudgetAlerts()`/`markBudgetAlertShown()` não têm consumidores; o teste confirma que `livrocaixa_budget_alerts_shown` permanece `null`. | Dead code; não é defeito funcional da aba. |
| INI-05 | MÉDIO | ALTA | Lacuna de cobertura | `e2e/livro-caixa/smoke/inicio.spec.js:248-264` | O teste compara o total exibido com `totalBankBalance()+totalPocketBalance()+totalInvestBalance()` — as mesmas funções de produção, não um oráculo independente. | O teste não detectaria INI-01. |
| INI-06 | BAIXO | MÉDIA | Lacuna de cobertura | `e2e/livro-caixa/smoke/inicio.spec.js:159-166` | O score é validado apenas quanto a formato, ARIA e "de 100"; a semântica (2 vs 5 componentes) não é comparada. | Regressão semântica passaria no CI. |

---

## 5. Achados de performance

| ID | Severidade | Confiança | Natureza | Local | Evidência | Impacto |
|---|---|---|---|---|---|---|
| P-01 | ALTO | ALTA | Confirmado | `js/24-automation-render.js:94-104`; `js/20-dashboard.js:81-88`; `js/99-init.js:443` | `render()` chama `renderAdvancedDashboard()` sem guarda de aba. A função escreve nos hosts da Início mesmo com outra aba ativa. É chamada em cada snapshot/salvamento e pelo timer. | Trabalho pesado da Início executado em toda a aplicação. |
| P-02 | ALTO | ALTA | Medido + código | `js/20-dashboard.js:49-79,689-703` | Por mês, a série filtra `entries`; por banco/caixinha/investimento, novos filtros de `entries`/`yieldsLog`. `dashPatrimonyAt` repete o cálculo por cutoff. | Complexidade cresce com meses × (E + B×E + P×Y + I×...). Mediana de 579 ms só para série de 6 meses com 20 mil lançamentos. |
| P-03 | ALTO | ALTA | Medido + código | `js/18-render-core.js:159-179,803-824,126-136` | Cada `render()` executa `renderBalances()`: totais, `monthlyFlowInsight()` (2 filtros de entries), `dashboardMonthSeries(2)` e, na Início, sparkline com `dashboardMonthSeries(3/6/12)`. Fora da aba, ainda faz totais + série(2). | Custo alto e redundante a cada atualização, mesmo com a aba invisível. |
| P-04 | MÉDIO | ALTA | Medido + código | `js/20-dashboard.js:772-790,199,241-253`; `js/18-render-core.js:3354-3366,3367-3370,3390-3394` | `dashBudgetRows()` é chamado na Visão Geral e novamente em `renderInicioBudgets()`; `renderAdvancedDashboard` repete loops de orçamento. Cada `budgetSpent()` filtra todos os `entries` por categoria. | Trabalho O(C×E) repetido 3–4 vezes por render; mediana de 45 ms por `dashBudgetRows` com 20 mil lançamentos e 60 categorias. |
| P-05 | MÉDIO | ALTA | Confirmado | `js/17-sync-persistence.js:47-80` | Há 13 listeners `onSnapshot`; após o primeiro load, cada callback chama `render()` (`:74`). | Rajadas de sincronização disparam renders completos repetidos e picos de CPU. |
| P-06 | MÉDIO | ALTA | Confirmado | `js/24-automation-render.js:78-92` | O timer chama `runFeatureAutomation()`, que renderiza dashboard/Início/dash a cada `quoteRefreshMinutes` (1–1440), mesmo com a Início fechada. | Custo recorrente em segundo plano. |
| P-07 | MÉDIO | ALTA | Lacuna | `package.json` scripts; `e2e/` | Não existem benchmarks nem testes de performance no CI; apenas funcionais, oráculos e visuais. | Regressões de performance não são detectadas. |
| P-08 | BAIXO | MÉDIA | Hipótese | `js/18-render-core.js:159-294` | A sparkline lê `getComputedStyle`, recalcula contraste e atualiza Chart.js a cada render. O custo de layout/canvas não foi medido no navegador. | Pode agravar P-02/P-03; NÃO VERIFICADO. |

---

## 6. Medições de performance

### 6.1 Método

- Funções reais de `js/20-dashboard.js` carregadas em `vm` no Node do Termux/Android.
- Stubs apenas para dependências de outros módulos (`monthKeyOffset`, `fixedIncomeInitialValue`, `isCryptoType`, `cryptoInitialUnits`, `cryptoValueFromUnits`, `movementDelta`) e para DOM não utilizado.
- Dados sintéticos: 8 bancos, 8 caixinhas, 20 investimentos, `yieldsLog = lançamentos/4`.
- Mediana de 3 execuções após aquecimento.
- **Não é** o tempo de frame do navegador; exclui layout, pintura, Chart.js e Firestore.

### 6.2 Resultados

| Lançamentos | `dashboardMonthSeries(6)` | `dashPatrimonyAt` (1 cutoff) | 10× `dashPatrimonyAt` (aprox. de um render da Visão Geral) |
|---|---:|---:|---:|
| 1.000 | 32,5 ms | 3,8 ms | ~38 ms |
| 5.000 | 149,3 ms | 17,9 ms | ~179 ms |
| 20.000 | 579,3 ms | 71,2 ms | ~712 ms |

- `dashboardMonthSeries(12)` com 20 mil lançamentos: aproximadamente 1,0 s em execução anterior.
- `dashBudgetRows` com 20 mil lançamentos e 60 categorias: 45,2 ms por execução; estimativa de 3 execuções por render: ~136 ms.

### 6.3 Interpretação

Com 20 mil lançamentos, a cadeia de render da Início pode ultrapassar vários segundos por atualização, pois o mesmo ciclo chama séries de 2, 6 e 12 meses, `buildDashboardSummary` e orçamentos. Em volumes menores (1 mil), o custo já é perceptível (dezenas a centenas de ms). O tempo total no navegador permanece **NÃO VERIFICADO**.

---

## 7. Auditoria cruzada

- **Camadas:** HTML → renderizadores → estado → Firestore está mapeado. Não existe domínio dedicado de "Início"; `renderAdvancedDashboard()` acumula Início, Visão Geral e resumo do Livro-Caixa.
- **Funcionalidades:** patrimônio, orçamento, próximo pagamento, alertas e evolução compartilham helpers. INI-01/INI-02 vêm desse reuso com bases/componentes diferentes.
- **Fontes de verdade:** a memória (`entries`, `banks`, `pockets`, `investments`, `yieldsLog`) alimenta três cálculos patrimoniais distintos. Não foi encontrada divergência de persistência; a divergência é de regra derivada.
- **Implementações:** há reuso intenso e duplicação de apresentação; não foi encontrado um segundo renderizador financeiro independente da Início.
- **Código × testes:** os specs E2E existem, mas não foram executados localmente. O teste de patrimônio usa a mesma implementação de produção, e o de score verifica apenas formato.

---

## 8. C.O.D.E. e cobertura

| Item | Estado | Evidência |
|---|---|---|
| Sintaxe do projeto | PASS | `npm run code:syntax` → 31 arquivos, sem erro |
| Oráculo de orçamento | PASS | `node --test e2e/livro-caixa/oracles/v20-02-budget-status.test.mjs` → 6/6 |
| E2E `smoke/inicio.spec.js` | NOT RUN | Playwright indisponível no Android; sem sessão QA |
| E2E `smoke/inicio-orcamentos.spec.js` | NOT RUN | idem |
| Auditoria visual atual | NOT RUN | sem navegador interativo/sessão |
| Testes de performance | AUSENTES | nenhum benchmark no `package.json` ou CI |

Relatórios históricos registram PASS para esses specs em execuções anteriores, mas isso não foi reproduzido nesta auditoria.

---

## 9. Mapa de impacto

| Achado | Superfícies afetadas |
|---|---|
| INI-01 | Faixa/Patrimônio da Início, delta do patrimônio, sparkline, KPIs da Visão Geral, projeção |
| INI-02 | Card "Saúde Financeira" da Início e card da Visão Geral |
| INI-03 | Manutenção do render da Início |
| INI-04 | Manutenção de alertas de orçamento |
| INI-05/06 | Confiabilidade do CI e detecção de regressões |
| P-01 a P-06 | Navegação, abertura do app, sincronização, CPU/bateria em mobile, responsividade percebida |
| P-07 | Prevenção de regressões futuras |

---

## 10. Plano de correção recomendado

Prioridade 1 — integridade:
1. Unificar a base de patrimônio (sem corte vs fim do mês vs hoje) e o significado do score "Saúde financeira" entre Início e Visão Geral.

Prioridade 2 — performance:
2. Escopar `renderAdvancedDashboard()` à aba ativa ou separar os renders por host.
3. Calcular séries mensais e patrimônio por cutoff uma vez por ciclo de render, com memoização por versão de estado, reutilizando entre faixa, sparkline, Início e Visão Geral.
4. Reutilizar um único `dashBudgetRows()` por render; indexar orçamentos por categoria e gastos por categoria/ciclo em uma passagem.
5. Coalescer renders disparados por `onSnapshot` (debounce/microtask) e limitar o timer de automação ao contexto visível.

Prioridade 3 — prevenção:
6. Adicionar benchmark de performance ao C.O.D.E. com limiar por volume.
7. Adicionar teste E2E com oráculo independente para patrimônio e semântica do score.

Nenhuma dessas alterações foi implementada: a skill de performance exige autorização explícita.

---

## 11. Conclusão

- **Correção funcional:** APROVADA COM RESSALVAS. Não há corrupção de dados comprovada; há inconsistências médias de regra derivada e lacunas de cobertura.
- **Performance:** REPROVADA. Os gargalos são confirmados por código e por medição dos componentes, com impacto crescente conforme o volume de lançamentos.

---

## 12. Preservação

Nenhum arquivo do aplicativo foi alterado durante a auditoria. Este relatório é o único artefato criado. Nenhum commit, push ou deploy foi realizado. HEAD permanece `6b344d0c`.
