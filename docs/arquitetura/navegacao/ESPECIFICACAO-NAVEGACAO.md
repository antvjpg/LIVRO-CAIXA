# Especificação da Navegação — APP LAYOUT REDESIGN

**Classificação:** especificação derivada de auditoria — aprovada como referência arquitetural em `docs/AUDIT_DOCUMENTATION_REPORT.md` C.2.12. A implementação da C.2 permaneceu sem liberação em C.2.10; este documento não é evidência de aprovação de código.
**Baseline histórico:** branch `feat/app-layout-redesign` · HEAD `95b92c6aaf059f4d224dddc478ef201a2b31f503` · auditoria runtime em 21/11/2026 com Chromium 156 headless + CDP, recursos externos bloqueados e stub mínimo do Firebase. **Estado atual (19/12/2026):** HEAD vigente de `feat/app-layout-redesign`; o Drawer foi substituído pela página de Menu e a área Conta foi incorporada como subview — as seções 1–9 descrevem o estado histórico e a §10 descreve o vigente.
**Evidência:** `tmp-c13/c2-navegacao.json` (script `tmp-c13/c2-navegacao.cjs`); resultados: bottom 5/5, drawer 12/12, persistência 2/2, desktop 7/7, 0 erros de console, 0 exceções. *(Evidência histórica: `tmp-c13` foi removida em 19/12/2026; registros preservados em `docs/auditorias/historico-tmp-c13/` e no histórico do git.)*

## 1. Objetivo e escopo

Definir destinos, hierarquia, aliases, estados ativos, persistência e regras de transição da navegação, cobrindo barra inferior, Drawer e comportamento em mobile/desktop. Esta especificação descreve o **comportamento atual verificado**; mudanças de comportamento exigem aprovação explícita e escopo próprio.

## 2. Views canônicas

`TAB_NAMES` (`js/99-init.js:361`): `dash`, `dashboard`, `caixa`, `invest`, `pockets`, `cards`, `receivables`, `bills`, `profile`, `goals`, `inicio`.

| Tab | View | Entrada principal | Entrada alternativa |
|---|---|---|---|
| `inicio` | `#viewInicio` | barra inferior (posição 1) | Drawer `inicio` |
| `pockets` | `#viewPockets` | barra inferior (posição 2) | Drawer `pockets` |
| `caixa` | `#viewCaixa` | barra inferior (posição 3) | Drawer `overview` |
| `invest` | `#viewInvest` | barra inferior (posição 4) | Drawer `investments` |
| `profile` | `#viewProfile` | barra inferior (posição 5) | Drawer `profile` |
| `dash` | `#viewDash` | Drawer `dash` | — |
| `dashboard` | `#viewDashboard` | legado (sem entrada ativa identificada) | — |
| `cards` | `#viewCards` | Drawer `cards` | — |
| `bills` | `#viewBills` | Drawer `bills` | — |
| `receivables` | `#viewReceivables` | Drawer `receivables` | — |
| `goals` | `#viewGoals` | Drawer `goals` (patch dedicado) | — |

## 3. Barra inferior

| Posição | `data-destination` | Indicador | Tab persistida | View ativa |
|---:|---|---|---|---|
| 1 | `inicio` | calculado em px | `inicio` | `#viewInicio` |
| 2 | `pockets` | calculado em px | `pockets` | `#viewPockets` |
| 3 | `caixa` | calculado em px | `caixa` | `#viewCaixa` |
| 4 | `invest` | calculado em px | `invest` | `#viewInvest` |
| 5 | `profile` | calculado em px | `profile` | `#viewProfile` |

Regras: exatamente cinco destinos; um único botão `is-active`; `nav.dataset.active` espelha o destino; clique chama `switchTab(destino)` e rola para o topo. Desde `db5bdb9`, `updateNavIndicator()` (`js/00-bootstrap.js:51-69`) mede o botão ativo com `getBoundingClientRect()` e define `--nav-indicator-x` e `--nav-indicator-width` em px. Desde `0ce0085`, a barra usa `justify-content:space-between` e o botão ativo não cresce (`flex:0 1 auto`).

## 4. Drawer

Ações e mapeamentos verificados (`js/99-init.js:1607-1628`, `js/legacy/patches.js:89-99`):

| Ação | Efeito | View resultante | Observação |
|---|---|---|---|
| `inicio` | `switchTab('inicio')` + scroll topo | `#viewInicio` | — |
| `overview` | alias de `caixa` + scroll topo | `#viewCaixa` | — |
| `dash` | `switchTab('dash')` + scroll topo | `#viewDash` | indicador cai para `caixa` (ver §7) |
| `cards` | `switchTab('cards')` | `#viewCards` | indicador `caixa` |
| `bills` | `switchTab('bills')` | `#viewBills` | indicador `caixa` |
| `receivables` | `switchTab('receivables')` | `#viewReceivables` | indicador `caixa` |
| `pockets` | `switchTab('pockets')` | `#viewPockets` | — |
| `goals` | patch dedicated `switchTab('goals')` | `#viewGoals` | `nav.dataset.active` removido (ver §7) |
| `investments` | alias de `invest` | `#viewInvest` | — |
| `profile` | `switchTab('profile')` + scroll topo | `#viewProfile` | — |
| `lab` | `openFeatureProfile()` | mantém view anterior | abre `#panelFeatureProfile` |
| `novoLog` | `openModal('panelLOG')` | mantém view anterior | abre `#panelLOG` |

Regra transversal: **todo** clique em ação do Drawer chama `closeDrawer()` ao final; `Escape` e clique no overlay também fecham. Ações de painel não alteram a view ativa.

## 5. Dispatcher e camadas

Não há dispatcher paralelo: há uma cadeia de embrulhos sobre a mesma função.

1. **Base** — `window.switchTabOriginal` (`js/99-init.js:410-460`): atualiza `currentTab`, `body.dataset.tab`, classes `.active` das views, indicador da barra inferior, renderizações por aba e `balanceStrip`/`universalPeriodBar`.
2. **Patch Metas** — `js/legacy/patches.js:19-87`: trata `goals` isoladamente e reforça a pílula da barra inferior; resolve `switchTabOriginal` em tempo de chamada.
3. **FAB** — `js/32-auth-wiring.js:64-73`: chama a camada anterior e atualiza `aria-label` do botão flutuante.

`window.persistLastTab` é exportado em `js/99-init.js:368` para o patch externo de Metas. Referências a `#tabBtn*` na base são inofensivas (`?.`) porque esses IDs não existem no HTML atual.

## 6. Persistência e transições

- Chave: `sessionStorage['livrocaixa_last_tab']` (`LAST_TAB_STORAGE_KEY`, `js/99-init.js:358`).
- `localStorage` é limpo no boot (`js/99-init.js:371`): a aba vale somente pela sessão, sobrevive a F5, some ao fechar o app.
- `persistLastTab()` só grava se o valor pertence a `TAB_NAMES` (`js/15-tabs-nav.js:14-18`).
- Restauração síncrona no bootstrap (`js/99-init.js:472-476`) chama `switchTab(savedTab)`, evitando flash e garantindo classes/indicador.
- Renderizações por aba: `bills`, `cards`, `receivables`, `invest`, `dashboard`/`inicio`, `caixa`/`inicio`, `dash` e `profile` (`js/99-init.js:437-445`); desde `f14955d`, `renderInicioBudgets()` também é chamado apenas para `inicio`.
- Transição visual: `body.tab-changing` por 240 ms; `scrollTo({top:0, behavior:'smooth'})` nos caminhos principal e em `inicio`, `overview`, `dash`, `profile`.

## 7. Divergências conhecidas (não corrigidas nesta especificação)

1. **Indicador de `dash`:** `updateNavIndicator()` mapeia `dash → dashboard`, mas a barra inferior não tem mais `dashboard` desde D-01. Com o cálculo em px introduzido em `db5bdb9`, o indicador acompanha o botão ativo da BNI; o fallback visual permanece em `caixa` para abas secundárias.
2. **Indicador de `goals`:** o patch remove `data-active` da barra inferior (`js/legacy/patches.js:50-51`); o indicador permanece no último botão ativo calculado.
3. **Abas secundárias** (`cards`, `bills`, `receivables`, `dash`) usam `caixa` como fallback visual na barra inferior — comportamento atual, não bug funcional. Desde `0ce0085`, o botão ativo não cresce e os ícones são distribuídos com `justify-content:space-between`.
4. **`dashboard`** permanece em `TAB_NAMES` sem entrada ativa no shell; é rota legada preservada.
5. Não há roteamento por URL/hash nem histórico de deep-link identificado; a restauração depende apenas de `sessionStorage`.
6. Navegação por teclado/foco real não foi exercitada nesta auditoria; `bdfb965` acrescentou apenas asserções estáticas de ARIA no gráfico da Início. A validação dinâmica permanece em C6-INICIO-09.

## 8. Critérios de aceite propostos para C.2

- [x] Todos os destinos e aliases mapeados e validados no runtime (5 bottom + 12 drawer + 7 desktop).
- [x] Persistência da última aba validada em `inicio` e `pockets` após reload.
- [x] Drawer fechado após todas as ações; painéis `lab`/`novoLog` não trocam de view.
- [x] Nenhum dispatcher paralelo: cadeia documentada.
- [ ] Aceite independente desta especificação.
- [ ] Decisão sobre as divergências de indicador (§7.1–7.2), se desejar correção.
- [ ] Validação dinâmica de teclado/foco/acessibilidade — parcial: ARIA estático em `bdfb965`, execução real reservada à C6-INICIO-09.

## 9. Evidências

`tmp-c13/c2-navegacao.json`, `tmp-c13/c2-navegacao.cjs`, `tmp-c13/c2-http-server.log`, `tmp-c13/c2-chromium.log`. Nenhuma alteração em `index.html`, `js/` ou `style/` foi feita por esta auditoria.

## 10. Estado vigente (19/12/2026) — Menu dedicado substitui o Drawer

As seções 1–9 permanecem como registro histórico. O comportamento atual é:

### 10.1 Views e abas
- `TAB_NAMES` (`js/99-init.js`): `dash`, `dashboard`, `contas`, `invest`, `pockets`, `cards`, `receivables`, `bills`, `goals`, `inicio`, `menu`. `profile` não é mais um destino de navegação.
- Nova view `#viewMenu` (`index.html:471`), ativada em `switchTabOriginal` (`js/99-init.js:449`).

### 10.2 Barra inferior (BNI)
- Exatamente 5 destinos, nesta ordem: `inicio`, `pockets`, `contas`, `invest`, `menu`.
- `profile` saiu da BNI; o acesso ao perfil agora é pelo item do Menu.
- Indicador calculado em px por `updateNavIndicator()` (`js/00-bootstrap.js:57-80`), com offset de 6px.

### 10.3 Página de Menu
- `#viewMenu` (`index.html:471`) com cabeçalho “Menu”, busca `#menuSearchInput` e 10 itens `[data-menu-item]`, agrupados em 5 seções:
  - Análise financeira: Dashboard (`dash`), Metas (`goals`)
  - Movimentações: Contas e calendário (`bills`), Cartões (`cards`), Valores a receber (`receivables`)
  - Gestão: Bancos e contas (`banks`), Categorias (`categories`)
  - Conta: Conta e configurações — abre a subview `#viewProfile` dentro de `#menuProfileHost`, sem rota ou aba própria.
  - Ferramentas: LABS (`lab`), Novo LOG (`novoLog`)
- A busca filtra por texto visível + `data-menu-keywords`, normalizando acentos, e mostra `#menuSearchEmpty` quando não há resultado (`js/99-init.js`).
- A subview Conta possui sete sub-abas: Conta, Preferências, Automações, Orçamento, Conciliação, Assistência e integrações, Segurança. Apenas uma seção fica visível por vez; as abas usam `role=tablist/tab/tabpanel`, setas esquerda/direita e Home/End.
- Gatilhos: botão `#btnOpenMenuPage` no header (`js/99-init.js:1638`) e botão `data-destination="menu"` da BNI. `openDrawer()` passou a executar `switchTab('menu')` (`js/18-render-core.js:1048-1052`).
- Não há mais overlay/gaveta: `closeDrawer()` apenas remove classes residuais de trava (`nav-menu-open`, `nav-menu-locked`). `Escape` fecha notificações e busca universal, não o Menu (que é uma aba).

### 10.4 Camadas de dispatcher
- Base: `window.switchTabOriginal` (`js/99-init.js`).
- A ação de Menu `profile` chama `openMenuProfile()`; ela alterna a subview da Conta, sem chamar `switchTab('profile')`.
- Ao sair da subview para qualquer destino, `closeMenuProfile(false)` recolhe a Conta e restaura o Menu/estado do FAB.
- Patch de Metas: `js/legacy/patches.js:19` (ainda embrulha `switchTab`).
- FAB: embrulho que atualiza `aria-label` (`js/99-init.js`).

### 10.5 Persistência
- Chave: `sessionStorage['livrocaixa_last_tab']`; restauração síncrona no bootstrap.
- Compatibilidade: valor legado `profile` é normalizado para `menu`; valor legado `caixa` é migrado para `contas`.
- A aba inicial/raiz é `inicio` quando não há aba salva.
- A memória de rolagem por aba é mantida em memória por `tabScrollPositions` dentro de `switchTabOriginal`.

### 10.6 Divergências vigentes
1. Abas secundárias sem botão próprio na BNI (`dash`, `dashboard`, `cards`, `bills`, `receivables`, `goals`) fazem `updateNavIndicator` recair no botão `menu`, comportamento atual e não bug funcional.
2. `dashboard` continua em `TAB_NAMES` como rota legada sem entrada ativa.
3. Não há roteamento por URL/hash.

### 10.7 Botão/gesto Voltar (20/12/2026)
- Ordem em `goBackInsideApp` (`js/99-init.js`): primeiro modal/painel aberto; depois a subpágina mais interna (movimentações do banco, movimentações da caixinha, detalhe da caixinha, detalhe/carteira de investimentos, subpáginas do Menu); por fim retorna à aba `inicio`.
- Na raiz (aba `inicio`, nada aberto) o sistema trata a saída.
