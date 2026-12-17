# Auditoria — Inventário de Animações, Transições e Reduced Motion

> Documento **investigativo e documental**. A auditoria combina inventário estático e duas rodadas de observação em navegador via CDP (Apêndices A e B). Não aplica políticas de reduced motion nem modifica código de produção. Os SHAs e os limites de cada rodada são discriminados na identificação e nos apêndices; resultados de estados públicos/sintéticos não são extrapolados para a aplicação autenticada.

---

## 1. Objetivo e metodologia

- **Auditoria:** inventário cruzado de animações, transições e efeitos de movimento do LIVRO-CAIXA, com base para a futura política A11Y de `prefers-reduced-motion`.
- **Data:** 2026-12-17.
- **Repositório:** `antvjpg/LIVRO-CAIXA`.
- **Branch:** `feat/code-accessibility`.
- **Baseline do inventário estático:** `86254ba32fafde880739891f3740052c1b29a2f6` (contagens e referências estáticas originais).
- **Rodadas runtime documentadas:** Apêndices A e B declaram ter examinado `1e1aea64`; evidências não devem ser atribuídas automaticamente ao HEAD atual.
- **HEAD GitLab antes desta conciliação:** `f6aed8d2856972c0168dae48a48828e9510f5ffc`.
- **Commit desta conciliação documental:** registrado no histórico da branch após a atualização deste arquivo.
- **Responsável pela execução:** agente OpenCode (auditoria documental).
- **Estado do working tree na coleta original:** registrado como limpo no início e ao final daquela inspeção.
- **Modelo documental reaproveitado:** `docs/padroes/MODELO-RELATORIO-AUDITORIA.md`; a numeração deste relatório segue a solicitação específica do usuário (15 seções, incluindo a conciliação editorial), preservando os campos de identificação, distinção entre fato/hipótese/limitação e o vocabulário de verificação.

### Metodologia executada

1. Busca recursiva por termos de movimento: `animation`, `animation-name`, `@keyframes`, `transition`, `transform`, `translate`, `rotate`, `scale`, `will-change`, `opacity`, `filter`, `box-shadow`, `requestAnimationFrame`, `cancelAnimationFrame`, `Element.animate()`, `getAnimations()`, `transitionend`, `animationend`, `prefers-reduced-motion`, `no-preference`, `matchMedia`, `emulateMedia`, `Emulation.setEmulatedMedia`, `behavior: 'smooth'`, `setTimeout`/`setInterval` de sincronização visual.
2. Três passagens separadas: (a) definições em CSS de produção; (b) gatilhos em JS/HTML de produção; (c) testes, ferramentas, CI, documentação, dependências, backups/temp.
3. Cruzamento manual de cada seletor/classe/variável CSS com seus consumidores em JS/HTML.
4. Contagens estáticas revalidadas com buscas diretas no baseline indicado na §3.
5. A fase estática não executou animações em navegador. As observações runtime foram realizadas separadamente e estão registradas nos Apêndices A e B, com escopo, SHA declarado e limitações próprios. Nenhum workflow A11Y/E2E do repositório foi disparado como parte da auditoria documental.

**Regras de classificação adotadas:**

- **Confirmado:** definição e consumidor/estado foram localizados no código versionado.
- **Provável:** há efeito declarado, mas o ponto exato de mutação depende de valor inline/JS não rastreado até uma linha única.
- **Inconclusivo:** há indício textual ou estrutural sem prova de execução ou de supressão.
- **Sem movimento:** `transform` de centralização, `opacity` estático, `display`/`visibility` sem interpolação, `filter` sem transição — registrados quando relevantes para não confundir com efeito animado.

---

## 2. Escopo e arquivos inspecionados

| Categoria | Caminhos | Volume observado | Tratamento no inventário |
|---|---|---|---|
| CSS de produção | `style/base.css`, `components.css`, `dashboard-chat.css`, `features.css`, `layout.css`, `themes.css` | 6 arquivos, 11.661 linhas | Definições, estados, media queries |
| JS de produção | `js/**` (inclui `js/domain/**`, `js/legacy/**`) | 34 arquivos `.js` | Gatilhos, RAF, estilos inline, variáveis CSS, Chart.js |
| HTML/SW/manifesto | `index.html`, `sw.js`, `manifest.webmanifest` | `index.html` com 1.773 linhas | Estilos inline, classes de estado, `aria-expanded`, CDN |
| Diagnóstico versionado | `src/diagnostic/login-diagnostic.js` e arquivo `.backup-*` | 1 arquivo ativo | Classificado como ferramenta, não produto financeiro |
| Testes/harnesses | `e2e/**` | 693 arquivos no total; relevantes listados em §8 e §11 | Não contados como animação de produto |
| CI | `.github/workflows/a11y.yml`, `.gitlab-ci.yml` | comandos PERF com `--reduced-motion reduce` | Configuração de execução, não efeito visual |
| Documentação | `docs/**`, `e2e/a11y/**/docs/**`, `AUDIT_DOCUMENTATION_REPORT.md` | referências citadas em §11 e §12 | Não é execução |
| Dependências | `package.json`, `package-lock.json`, CDN em `index.html:24` | Chart.js via CDN; Playwright/axe-core no projeto de QA | Animadores identificados em §11 |
| Terceiros versionados | `vendor/tabler-icons/**` | 2 arquivos | 0 ocorrências de `@keyframes`/`animation`/`transition`/reduced motion |
| Backup/temp | `backup-card-engine-legacy-*`, `*.backup-*`, `tmp-c13/**`, `.tmp-c13/**`, `.livro-caixa-main-check.js` | 79 ocorrências de reduced motion em `tmp-c13` | **Fora da contagem de produção**; explicado em §9 |
| `node_modules/**` | — | não varrido integralmente | Bibliotecas inferidas por `package.json`, lockfile e CDN |

**Fora do escopo da fase estática:** medição em navegador, CDP e Playwright. As duas rodadas exploratórias via CDP estão documentadas nos Apêndices A e B; não equivalem a execução autenticada completa nem a workflow oficial. Permaneceram fora do escopo: GitHub Actions, alteração de CSS/HTML/JS, aplicação de regras de reduced motion e exclusão/renomeação de animações.

---

## 3. Resumo quantitativo

Contagens **estáticas** revalidadas diretamente no baseline `86254ba3`; não são contagens de animações runtime:

| Métrica | Contagem observada | Detalhe verificável |
|---|---:|---|
| Arquivos CSS de produção | 6 | `style/*.css` |
| Definições `@keyframes` | 13 | 12 nomes únicos; `diag-pulse` duplicado em `features.css:780` e `:7924` |
| Usos ativos de `animation:` | 13 | 18 linhas com `animation:` no total; 5 são `animation:none` |
| Supressões explícitas `animation:none` | 5 | `dashboard-chat.css:914`, `features.css:819`, `:7449`, `:7454`, `:7931` |
| Declarações `transition:` | 66 | base 7, components 8, dashboard-chat 7, features 35, layout 9 |
| Blocos `prefers-reduced-motion` em CSS | 8 | 7 `reduce` + 1 `no-preference` |
| `@keyframes` referenciado sem definição no CSS | 1 | `tab-content-enter` em `features.css:777` |
| `requestAnimationFrame` em produção | 9 | 4 em `99-init.js`, 2 em `10-state-utils.js`, 2 em `16-events-modals.js`, 1 em `00-bootstrap.js` |
| `cancelAnimationFrame` | 1 | `16-events-modals.js:186` |
| `Element.animate()` / `getAnimations()` / Web Animations API | 0 | Nas duas direções: produção e HTML |
| Listeners `transitionend`/`animationend` | 0 | Nenhum encontrado em `js/**`, `src/**`, `index.html` |
| `matchMedia('(prefers-reduced-motion...)')` em produção | 0 | `matchMedia` existe apenas para breakpoint `(max-width:680px)` |
| Scroll suave (`behavior:'smooth'`) | 9 | Todos em `js/99-init.js` |
| Instâncias `new Chart(` | 8 | Chart.js carregado por CDN em `index.html:24` |
| `emulateMedia({reducedMotion:'reduce'})` em testes | 2 | `a11y-runtime.spec.js:129`, `teclado-foco.spec.js:179` |
| `Emulation.setEmulatedMedia` com `prefers-reduced-motion` | 1 | `e2e/a11y/perf/adapters/cdp-perf-adapter.cjs:699` |
| Script CLI com `--reduced-motion` | 1 | `e2e/a11y/perf/tools/perf-run.cjs:98` |
| Ocorrências de reduced motion em backup/temp | 79 | `tmp-c13/**`; não contadas como produção |

**Divergência de contagem registrada:** uma passagem auxiliar contabilizou 78 declarações `transform:` relevantes ao movimento; uma busca textual direta encontra 167 linhas com `transform:` em CSS, porque inclui centralização/reset (`translateY(-50%)`, `transform:none`) e estados de keyframes. O inventário abaixo usa 13 keyframes e 18 linhas `animation:` como base verificável, e separa explicitamente transformação animada de transformação estática.

---

## 4. Inventário completo de animações e transições

### 4.1 Definições de `@keyframes` e seus usos

| ID | Definição (arquivo:linha) | Nome | Elemento afetado | Gatilho | Uso confirmado | Comportamento padrão | Comportamento com reduced motion |
|---|---|---|---|---|---|---|---|
| K01 | `style/layout.css:249` | `mobile-panel-enter` | `.panel.open` | Abertura de painel/modal (`js/24-automation-render.js:310,312`; `js/99-init.js:611`) | Confirmado | `opacity 0→1`, `translateY(18px)→0`, `.22s` | **Ausente**: `layout.css` não tem bloco reduce; `features.css:819` cobre apenas seletores parciais |
| K02 | `style/dashboard-chat.css:517` | `dashSlideDown` | `#viewDash .dash-commitments-content` | Expansão de compromissos (`js/20-dashboard.js:1636`) | Provável | `opacity`/`translateY(-4px)`, `.2s` | **Ausente** |
| K03 | `style/dashboard-chat.css:910` | `quoteFetchSpin` | `.quote-fetch-button .fi.is-loading` | Cotação em andamento (`js/24-automation-render.js:195,208`; `js/99-init.js:3095,3114`) | Confirmado | `rotate(360deg)`, `.9s linear infinite` | **Suprimida** em `dashboard-chat.css:913-915` |
| K04 | `style/components.css:717` | `sync-spin` | `.sync-spinner` no `#syncOverlay` | Sincronização Firestore (`js/17-sync-persistence.js:32,188`), presente em `index.html:129` | Confirmado | `rotate(360deg)`, `.8s linear infinite` | **Ausente**: `components.css` não tem media query reduce |
| K05 | `style/components.css:1018` | `quoteRefreshPulse` | `.quote-refresh-icon.is-spinning` | Atualização em lote de cotações (`js/29-invest-movements.js:169,204`) | Confirmado | `scale(1)→1.15→1`, `.6s infinite` | **Ausente**: não há guarda para `.is-spinning`; a guarda existente é para `.fi.is-loading` |
| K06 | `style/features.css:117` | `fadeIn` | `.reconciliation-balances` | Renderização do bloco de conciliação | Confirmado | `opacity`/`translateY(-4px)`, `.2s` | **Ausente** |
| K07 | `style/features.css:778` | `v1616-pulse` | skeleton de `body.is-data-loading` | Início/fim de `loadState()` (`js/17-sync-persistence.js:30,189`) | Confirmado | `opacity .58↔1`, `1.2s infinite` | **Ausente**: `features.css:819` não cobre os seletores `::after` |
| K08 | `style/features.css:779` | `v1616-value` | `.value-refresh` | `markValueRefresh()` (`js/00-bootstrap.js:81`) após render/tema | Confirmado | `translateY(3px)`+`opacity .5→1`, `260ms` | **Suprimida** em `features.css:819` |
| K09 | `style/features.css:780` e `:7924` | `diag-pulse` | `#authDiagnosticToggle::after` e span inline em `index.html:93` | Indicador de diagnóstico de login | Confirmado | `opacity .4↔1` + `scale(1↔1.15)`, `1.5s infinite` | **Suprimida** em `features.css:7928-7933`; porém `index.html:93` contém `animation` inline — eficácia final **inconclusiva** em runtime |
| K10 | `style/features.css:1025` | `pinPop` | `.pin-box` | Abertura do overlay PIN (`js/18-render-core.js:3294,3307`) | Confirmado | `opacity .75→1`, `scale(.97→1)`, `.18s` | **Suprimida proativamente**: só declarada dentro de `@media (prefers-reduced-motion:no-preference)` |
| K11 | `style/features.css:7414` | `dragPlaceholderPulse` | `.drag-placeholder` | Arraste de investimentos (`js/16-events-modals.js:216`) | Confirmado | `opacity .55↔1`, `.7s infinite alternate` | **Suprimida** em `features.css:7447-7449` |
| K12 | `style/features.css:7435` | `dragHandleHold` | `.is-holding .drag-handle` | Pressão longa no handle (`js/16-events-modals.js:438`) | Confirmado | `scale(1↔1.1)`, `.45s infinite alternate` | **Suprimida** em `features.css:7452-7454` |
| K13 | — | `tab-content-enter` | `.tab-content` | Troca de aba (`js/99-init.js:414-433`) | Referência em `features.css:777`; **definição não encontrada** | Intenção: entrada `220ms` | **Suprimida** em `features.css:819`, ainda que o keyframe não exista no CSS |

### 4.2 Transições em CSS de produção

Legenda: **C** = confirmado por seletor + consumidor; **P** = provável (depende de valor inline/JS); **I** = inconclusivo. Reduced motion: **Completa**, **Parcial**, **Ausente**, **Inconclusiva**, **N/A** (supressão explícita).

#### `style/base.css`

| Linha | Seletor | Propriedades / comportamento padrão | Elemento | Gatilho | Uso | Reduced motion |
|---:|---|---|---|---|---|---|
| 37 | `body` | `background .2s`, `color .2s` | tema global | `js/99-init.js:256,265,285,303` (`dark-mode`/paleta) | P | Ausente |
| 86 | `.header-search-bar` | `background .15s`, `border-color .15s`, `color .15s` | busca no cabeçalho | `:hover` em `:89` | C | Ausente |
| 102 | `.app-drawer` | `transform .24s` + `translateX(-102%)→0` | gaveta | `.is-open` (`js/18-render-core.js:1058`; `base.css:101,103`) | C | Ausente |
| 163 | `.nav-tab` | `all .15s` | abas | `:hover`/`.active` | C | Ausente |
| 225 | cards de saldo | `transform .16s`, `box-shadow .16s` | cards resumo | `:active` (`base.css:230`) | C para `transform`; I para `box-shadow` | Ausente |
| 277 | `.patrimony-spark-box` | `height .3s`, `margin-top .3s`, `opacity .3s` | sparkline | `.is-collapsed` (`js/18-render-core.js:391,926`) | C | **Completa** em `base.css:279` |
| 279 | media query | `transition:none` | sparkline | preferência do sistema | N/A | N/A |

#### `style/components.css`

| Linha | Seletor | Propriedades / comportamento padrão | Elemento | Gatilho | Uso | Reduced motion |
|---:|---|---|---|---|---|---|
| 68 | `.openrouter-usage-bar span` | `width .3s` | barra de uso | valor inline/JS | P | Ausente |
| 81 | `button` | `background .15s`, `color .15s`, `transform .05s` | botões globais | `:hover`/`:active`; sobrescrita em `features.css:704` | C | Ausente nesta regra; suprimida pela posterior |
| 119 | `.modal-overlay` | `opacity .2s` | overlay de modal | `.open` em `:122-125` | C | Ausente |
| 241 | `.cat-view-toggle::before` | `left/width/height/background-color .24s` | pílula do gráfico de categorias | `--pill-*` escritos em `js/18-render-core.js:2266-2268` | C | Ausente |
| 634 | `.fab-add` | `transform .15s`, `background .2s`, `color .2s` | botão flutuante | `:hover`/`:active` em `:640-641` | C | Ausente |
| 888 | `.card-lancamento` | `background .15s` | card de lançamento | `:hover`; sobrescrita em `features.css:712` | C | Ausente nesta regra |
| 991 | `.btn-action` | `background .1s`, `color .1s` | ações | `:hover` em `:993-998` | C | Ausente |
| 1086 | `.log-actions button` | `background .15s`, `border-color .15s` | botões do log | `:hover` em `:1088` | C | Ausente |
| 715 | `.sync-spinner` | ver K04 | spinner de sync | `#syncOverlay` sem `.hidden` | C | Ausente |
| 1017 | `.quote-refresh-icon.is-spinning` | ver K05 | ícone de cotação | `.is-spinning` | C | Ausente |

#### `style/dashboard-chat.css`

| Linha | Seletor | Propriedades / comportamento padrão | Elemento | Gatilho | Uso | Reduced motion |
|---:|---|---|---|---|---|---|
| 76 | `.dash-segmented-pill` | `transform 260ms` | seletor segmentado | `--dash-pill-i` (`index.html:299`, `js/20-dashboard.js:1743`) | C | **Completa** em `:79-81` |
| 79 | media query | `transition:none` | seletor segmentado | preferência do sistema | N/A | N/A |
| 507 | `.dash-expand-btn` | `background .15s`, `color .15s` | botão expandir | `:hover` | C | Ausente |
| 515 | `.dash-commitments-content` | ver K02 | conteúdo expansível | `aria-expanded` (`js/20-dashboard.js:1636`) | P | Ausente |
| 610 | `.dash-part-mini-bar::before` | `width .3s` | barra de participação | `--share` inline (`js/20-dashboard.js:1654`) | P | Ausente |
| 711 | `.dash-goal-bar::before` | `width .3s` | barra de meta | `--pct` inline (`js/20-dashboard.js:1668`) | P | Ausente |
| 757 | `.dash-metric` | `transform .15s`, `box-shadow .15s` | card de métrica | `:hover` em `:759-761` | C | Ausente |
| 902 | `.quote-fetch-button .fi` | `transform .3s` | ícone de cotação | `:hover .fi:not(.is-loading)` em `:904-906` (`rotate(180deg)`) | C | **Parcial**: guarda de `:913` cobre só `.is-loading` |
| 908 | `.fi.is-loading` | ver K03 | ícone em carregamento | `.is-loading` | C | **Completa** em `:913-915` |
| 913 | media query | `animation:none` | ícone em carregamento | preferência do sistema | N/A | N/A |

#### `style/layout.css`

| Linha | Seletor | Propriedades / comportamento padrão | Elemento | Gatilho | Uso | Reduced motion |
|---:|---|---|---|---|---|---|
| 69 | cards de saldo (mobile) | `transform .16s`, `box-shadow .16s` | cards resumo | `:active` em `:84` | C/I | Ausente |
| 166 | `.panel.open` | ver K01 | painel | classe `.open` | C | Ausente |
| 194 | `.beta-icon-button` | `transform/background/color/border-color .14s` | botão ícone beta | `:hover`, `:focus-visible`, `:active` | C | Ausente |
| 249 | media/keyframes | ver K01 | painel | — | N/A | N/A |
| 254 | `.mobile-bottom-nav button` | `transform/background/box-shadow/color 180ms` | nav inferior | `.is-active`/`:active`; sobrescrita em `features.css:772` | C | Ausente nesta regra |
| 257 | `.mobile-bottom-nav button .nav-icon` | `transform/color 180ms` | ícone da nav | `.is-active`/`:active` | C | Ausente |
| 277 | `.nav-search-floating` | `transform/opacity 250ms` | busca flutuante | `body.nav-hidden` (`js/99-init.js:1378-1382`) | C | Ausente |
| 296 | `.mobile-bottom-nav.nav-hidden` | `transform 250ms` | nav ao rolar | `.nav-hidden` | C | Ausente |
| 300 | `.mobile-bottom-nav:not(.nav-hidden)` | `transform 250ms` | retorno da nav | ausência de `.nav-hidden` | C | Ausente |
| 311 | `.nav-hidden ~ .fab-add`, `body.nav-hidden .fab-add` | `bottom 250ms` | botão flutuante | `.nav-hidden` | C | Ausente |
| 383 | `#viewProfile .profile-item-arrow` | `transform .18s`, `rotate(90deg)` em `:384` | seta do perfil | `[aria-expanded="true"]` | C | Ausente |

#### `style/features.css`

| Linha | Seletor | Propriedades / comportamento padrão | Elemento | Gatilho | Uso | Reduced motion |
|---:|---|---|---|---|---|---|
| 96 | input monetário de conciliação | `border-color/box-shadow .15s` | campo | `:focus` em `:99-104` | C | Ausente |
| 122 | `.reconciliation-balances` | ver K06 | saldos | render | C | Ausente |
| 298 | `.feature-profile-switch` | `transition:.18s` | switch | `:has(input:checked)` em `:300` | C | Ausente |
| 299 | `.feature-profile-switch:after` | `transition:.18s` | knob | `:checked` em `:301` | C | Ausente |
| 382 | barra de orçamento | `width .3s` | barra | valor inline/JS | P | Ausente |
| 438 | `.block-toggle-slider` | `background .2s` | slider de bloqueio | `:checked` em `:437` | C | Ausente |
| 439 | `.block-toggle-slider::after` | `transform .2s` | knob | `:checked` em `:440` | C | Ausente |
| 447 | `.block-pin-actions .btn-pin` | `background .2s` | botões PIN | classes estáticas | I | Ausente |
| 463 | `.block-pill` | `all .2s` | pílula de bloqueio | `:hover` em `:480` | C | Ausente |
| 475 | `.circle` | `left .3s` | indicador da pílula | `.circle.right` em `:477-478` (`js/99-init.js:938,940`) | C | Ausente |
| 542 | `.card-hero-track.is-dragging .card-hero-slide` | `transition:none` | carrossel de cartões | `.is-dragging` (`js/27-cards.js:651,687`) | N/A | N/A (supressão durante arraste) |
| 551 | `.card-hero-slide` | `transform/filter/opacity/box-shadow .5s` + `will-change` em `:552` | pilha de cartões | `data-pos` (`js/27-cards.js:602,726`) | C | Ausente |
| 583 | `.card-hero-dots button` | `width/background .2s` | dots | `.is-active` (`js/27-cards.js:731`) | C | Ausente |
| 704 | `button` | `transform/background-color/border-color/box-shadow/color` | botões globais | `:active`, hovers | C | **Completa** para `button`; parcial para seletores mais específicos |
| 712 | `.card-lancamento` | `background-color/border-color/transform` | card | `:hover` em `:713` | C | **Completa** em `:819` |
| 719 | `.cat-row` | `opacity/transform` | linha de categoria | `:hover` em `:720` (`translateX(2px)`) | C | Ausente |
| 758 | `.avatar-option` | `border-color .2s`, `transform .1s` | avatar | `:hover`/`.is-active` | C | Ausente |
| 771 | `.mobile-bottom-nav::before` | `transform/width/background-color/box-shadow 220ms` | indicador da nav | `--nav-indicator-*` (`js/00-bootstrap.js:67-68`) | C | **Completa** em `:819` |
| 772 | `.mobile-bottom-nav button` | `color 220ms`, `transform 160ms` | botões da nav | `:active`/`.is-active` | C | **Inconclusiva/Parcial** (`:819` usa seletor `button`, menos específico) |
| 777 | `.tab-content` | ver K13 | conteúdo de aba | troca de aba | C (uso) / I (definição) | **Suprimida** em `:819` |
| 781 | `.value-refresh` | ver K08 | valor financeiro | `markValueRefresh()` | C | **Completa** em `:819` |
| 784 | skeletons `body.is-data-loading …::after` | ver K07 | esqueletos | `loadState()` | C | **Ausente** |
| 819 | media query | `transition:none;animation:none` | lista de seletores | preferência do sistema | N/A | N/A |
| 821 | `.toolbar .quick-action` | `background/color/border-color/transform .16s` | ações rápidas | `:hover`/`:active` | C | **Parcial/Inconclusiva** |
| 1006 / 1021 | `.filter-choice-sheet` / `.open` | `transform:translateY(105%)→0`, `transition:none` | submodal de filtro | classe `.open` (`js/18-render-core.js:2133,2152`) | C | N/A (já sem interpolação) |
| 1025 | `.pin-box` | ver K10 | caixa PIN | `.pin-overlay` sem `.hidden` | C | **Proativa**: só em `no-preference` |
| 4653 | `#viewInicio .inicio-budget-track i` | `width .25s` | barra de orçamento Início | valor inline/JS | P | Ausente |
| 5100 | `.profile-heading-logout` | `background/color/border-color .18s` | botão sair | `:hover` em `:5106-5110` | C | Ausente |
| 5131 | `#universalPeriodBar.is-collapsed .period-bar-body` | `grid-template-rows/opacity/visibility .3s` | barra de período | `.is-collapsed` (`js/99-init.js:378-380`) | C | **Parcial/Inconclusiva**: `:5160` tem seletor menos específico |
| 5139 | `.period-bar-chevron` | `transform .2s` | seta da barra | `:not(.is-collapsed)` em `:5141-5143` | C | Ausente |
| 5158 | `.period-bar-body` | `grid-template-rows/opacity/visibility .3s` | barra expandida | ausência de `.is-collapsed` | C | **Completa** em `:5160` |
| 5160 | media query | `transition:none` | barra de período | preferência do sistema | N/A | N/A |
| 5721 | card total de investimentos | `height/max-height .3s` | card | `.is-collapsed` em `:5727` usa `display:none` | I | Ausente |
| 6221 | `.institution-menu` | `transform .18s`, `rotate(180deg)` em `:6224` | menu de instituição | `[aria-expanded]` (`js/18-render-core.js:1958,1971`) | C | Ausente |
| 7064 | `.goal-card-v2-btn` | `transform/background-color/border-color .15s` | botão de meta | `:active` em `:7080-7082` | C | Ausente |
| 7351 | `.invest-box`, `.asset-card` | `transform/opacity/box-shadow/border-color .18s` | cards arrastáveis | `.is-dragging`/`.drop-target` (`js/16-events-modals.js:470,335`) | C | **Completa** em `:7444` |
| 7397 | `.drag-placeholder` | ver K11 | placeholder | `.drag-placeholder` | C | **Completa** em `:7447` |
| 7432 | `.is-holding .drag-handle` | ver K12 | alça de arraste | `.is-holding` | C | **Completa** em `:7452` |
| 7444 | media query | `transition:none;animation:none` | arraste | preferência do sistema | N/A | N/A |
| 7696 | `.credit-card-limit-track > span` | `width .25s` | barra de limite | valor inline/JS | P | Ausente |
| 7818 | `#authDiagnosticOverlay` | `opacity .2s` | overlay de diagnóstico | `.open` (`src/diagnostic/login-diagnostic.js:142,144`) | C (ferramenta) | Ausente |
| 7921 | `#authDiagnosticToggle::after` | ver K09 | indicador de diagnóstico | inline em `index.html:93` | C (ferramenta) | **Suprimida** em `:7928-7931`; eficácia inline inconclusiva |
| 7928 | media query | `animation:none` | indicador de diagnóstico | preferência do sistema | N/A | N/A |

### 4.3 Gatilhos em JavaScript de produção

#### `requestAnimationFrame` (9) e `cancelAnimationFrame` (1)

| Arquivo:linha | Identificador | Elemento | Gatilho | Uso | Comportamento padrão | Reduced motion |
|---|---|---|---|---|---|---|
| `js/00-bootstrap.js:81` | `markValueRefresh()` | `.value-refresh` | render/carga/tema | Confirmado | Reaplica animação de 260 ms | `features.css:819` suprime |
| `js/10-state-utils.js:196` | `showToast()` | toast | qualquer toast | Confirmado | `opacity`/`translateX` com transição inline de 200 ms | Ausente |
| `js/10-state-utils.js:274` | `showConfirm()` | modal de confirmação | abertura de diálogo | Confirmado | `opacity`/`scale(.95→1)` inline | Ausente |
| `js/16-events-modals.js:419,465` | `scrollTick()` | cards/container de arraste | borda durante drag; pressão longa | Confirmado | loop contínuo de `window.scrollBy` | `features.css:7444` remove transição dos cards, não o loop |
| `js/16-events-modals.js:186` | `clearDrag()` | mesmo | `pointerup`/cancel | Confirmado | `cancelAnimationFrame` | N/A |
| `js/99-init.js:277,297,317` | RAF pós-tema | sparkline | escolha de tema | Provável | defere redraw do Chart.js | sem guarda JS; CSS cobre propriedades adjacentes |
| `js/99-init.js:1391` | `onScroll()` | `.mobile-bottom-nav`, `body.nav-hidden` | scroll | Confirmado | mostra/oculta nav com transição CSS | Ausente |

#### Manipulação de estado que ativa movimento

| Família | Ocorrências (arquivo:linha) | Elemento | Gatilho | Uso | Reduced motion |
|---|---|---|---|---|---|
| Nav/aba/indicador | `js/00-bootstrap.js:65,67,68`; `js/99-init.js:414-435,459,1378-1382`; `js/legacy/patches.js:24,28,66,67,77`; `js/20-dashboard.js:1751`; `js/17-sync-persistence.js:519` | `.mobile-bottom-nav`, `#view*`, `--nav-indicator-*`, `.dash-segmented-pill` | troca de aba, resize, scroll, período | Confirmado/Provável | `features.css:819`, `dashboard-chat.css:79`; demais Ausente |
| Overlays/painéis/sheets | `js/18-render-core.js:1045,1051,1058,1067,1088,1100,1401,1406,1428,1436,1470,1575,1577,1584,1591,2125-2128,2133,2135,2152,2157-2160,2169,3294,3307`; `js/20-dashboard.js:1849,1853`; `js/24-automation-render.js:310,312,359`; `js/25-bills-receivables.js:733`; `js/99-init.js:611,2052-2053`; `js/32-auth-wiring.js:90,98,118,120`; `js/99-init.js:14-15` | gaveta, avisos, busca, picker, filtros, `panelNovo`, PIN, login | abertura/fechamento, auth, PIN | Confirmado/Provável | PIN proativo (`features.css:1025`); demais Ausente/Parcial |
| Colapso/expansão/seleção | `js/18-render-core.js:65,391,422,444,447,926,2032,2108,2544`; `js/99-init.js:1204,378-380,2374`; `js/27-cards.js:826`; `js/17-sync-persistence.js:519` | sparkline, investimentos, período, cartões, orçamento | clique/estado persistido | Confirmado/Provável | `base.css:279`, `features.css:5160`; demais Ausente |
| Drag/hold/loading | `js/16-events-modals.js:335,342,206,216,438,464,470-471,473-478,505-506`; `js/27-cards.js:651,673-674,687,688,731`; `js/29-invest-movements.js:169,204`; `js/24-automation-render.js:195,208`; `js/99-init.js:3095,3114`; `js/17-sync-persistence.js:30,32,189,234` | cards, alça, placeholder, ícones de cotação, skeletons | ponteiro, rede, carga | Confirmado | `features.css:7444`, `dashboard-chat.css:913`; `is-spinning` e skeletons sem guarda |
| Botões e feedback | `js/99-init.js:221,224,256,265,285,303,938,940,1315-1316,1327-1328,1335`; `js/32-auth-wiring.js:35`; `js/26-receipts.js:29`; `js/30-transfer-receipts.js:28` | `single-action-locked`, tema, esfera `right`, avatar, status | clique, auth, rede | Confirmado/Provável | `features.css:819` cobre `button`; seletores específicos parciais |

#### Variáveis CSS, estilos inline e scroll suave

| Mecanismo | Ocorrências | Elemento | Reduced motion |
|---|---|---|---|
| `setProperty('--nav-indicator-x/width')` | `js/00-bootstrap.js:67-68` | indicador da nav | `features.css:819` |
| `setProperty('--pill-left/width/height')` | `js/18-render-core.js:2266-2268` | pílula do gráfico de categorias | Ausente |
| `setProperty('--dash-pill-i')` | `js/20-dashboard.js:1743`; valor inicial em `index.html:299` | seletor segmentado | `dashboard-chat.css:79` |
| `--share` / `--pct` inline | `js/20-dashboard.js:1654,1668` | barras do dashboard | Ausente |
| `cssText` com `transition` | `js/10-state-utils.js:179-196` (toast), `:239-281` (confirmação) | toast/modal | Ausente |
| `style.transform` direto | `js/16-events-modals.js:473-478,505-506`; `js/27-cards.js:673-674,688`; `js/18-render-core.js:335-337` | arraste, carrossel, tooltip | `features.css:542,7444` parcial/full |
| `scrollIntoView`/`scrollTo` com `behavior:'smooth'` | `js/99-init.js:29,1340,1344,1347,1632,1633,1634,1635,1649` | janela/drawer/config | Ausente |
| `setTimeout`/`setInterval` de sincronização visual | `js/99-init.js:10-16,222-226,415,580-584,1636,1642`; `js/10-state-utils.js:204,207,210,282`; `js/16-events-modals.js:375-386,460-488`; `js/18-render-core.js:409`; `js/29-invest-movements.js:191`; `js/32-auth-wiring.js:119` | loader, lock, aba, toast, drag, sparkline, cotação, login | depende do efeito associado; vários Ausente |

### 4.4 HTML inline e dados que alimentam estilos animados

| Arquivo:linha | Trecho / identificador | Elemento | Gatilho | Uso | Reduced motion |
|---|---|---|---|---|---|
| `index.html:24` | `<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>` | todas as instâncias `new Chart` | carregamento da página | Confirmado | Sem configuração global de `animation:false` |
| `index.html:93` | `animation:diag-pulse 1.5s ease-in-out infinite` | ponto do diagnóstico de login | presença do indicador | Confirmado (ferramenta) | Regra CSS existe, mas inline tem precedência — **inconclusivo** |
| `index.html:129` | `.sync-spinner` | overlay de sincronização | carga Firestore | Confirmado | Ausente |
| `index.html:267` | `period-bar is-collapsed` | barra de período | estado inicial/troca | Confirmado | `features.css:5160` (parcial para `.is-collapsed`) |
| `index.html:299` | `style="--dash-pill-i:0"` | seletor segmentado | inicialização | Confirmado | `dashboard-chat.css:79` |
| `index.html:358` | `tab-content active` | conteúdo de aba | troca de aba | Confirmado | `features.css:819` |
| `index.html:90-91,247,268,453` | `aria-expanded` | diagnóstico, saldo, período, investimento | clique/estado | Confirmado/Provável | depende do seletor associado |
| `index.html` (demais `style=`) | `width`, `display`, `opacity` fixo, `margin`, `grid-column` | layout/visibilidade | — | Sem movimento confirmado | N/A |
| `index.html`, `sw.js`, `manifest.webmanifest` | `<animate>`/SMIL | — | — | 0 ocorrências | N/A |

### 4.5 Biblioteca externa de animação (Chart.js)

| Arquivo:linha | Instância / configuração | Gráfico | Gatilho | Comportamento padrão | Reduced motion |
|---|---|---|---|---|---|
| `js/18-render-core.js:289-315` | `animation:{duration:620,easing:'easeOutQuart'}`; `animations:{x:{duration:0},width:{duration:0},y:{from:...},base:{from:...}}`; `onComplete` em `:306` | sparkline de patrimônio | render, tema, colapso | Animação de 620 ms na entrada | Nenhuma checagem de preferência; `animation:false`/`duration:0` não configurado |
| `js/18-render-core.js:687` | `new Chart(...)` sem bloco `animation` | total investido | expandir | Default Chart.js (animado) | Ausente |
| `js/18-render-core.js:753` | `new Chart(...)` sem bloco `animation` | breakdown de investimentos | expandir | Default Chart.js | Ausente |
| `js/18-render-core.js:2471` | `new Chart(...)` via `chartOptions` | categorias | filtro/visão | Default Chart.js | Ausente |
| `js/20-dashboard.js:313` | `new Chart(...)` | categorias do dashboard | render | Default Chart.js | Ausente |
| `js/20-dashboard.js:390` | `new Chart(...)` | fluxo mensal | render | Default Chart.js | Ausente |
| `js/20-dashboard.js:1420` | `new Chart(...)` | fluxo entradas/saídas | render | Default Chart.js | Ausente |
| `js/21-ai-features.js:91` | `new Chart(...)` | juros compostos | cálculo do usuário | Default Chart.js | Ausente |

---

## 5. Localização de definições e referências

| Definição | Consumidor(es) localizados | Tipo de cruzamento |
|---|---|---|
| `@keyframes sync-spin` (`components.css:717`) | `components.css:715`; `index.html:129`; `js/17-sync-persistence.js:32,188` | CSS + HTML + JS |
| `@keyframes quoteFetchSpin` (`dashboard-chat.css:910`) | `dashboard-chat.css:908`; `js/24-automation-render.js:195,208`; `js/99-init.js:3095,3114` | CSS + JS |
| `@keyframes quoteRefreshPulse` (`components.css:1018`) | `components.css:1017`; `js/29-invest-movements.js:169,204` | CSS + JS |
| `@keyframes mobile-panel-enter` (`layout.css:249`) | `layout.css:166`; `js/24-automation-render.js:310,312` | CSS + JS |
| `@keyframes dashSlideDown` (`dashboard-chat.css:517`) | `dashboard-chat.css:515`; `js/20-dashboard.js:1636` | CSS + JS |
| `@keyframes fadeIn` (`features.css:117`) | `features.css:122` | CSS |
| `@keyframes v1616-pulse` (`features.css:778`) | `features.css:784`; `js/17-sync-persistence.js:30,189` | CSS + JS |
| `@keyframes v1616-value` (`features.css:779`) | `features.css:781`; `js/00-bootstrap.js:81` | CSS + JS |
| `@keyframes diag-pulse` (`features.css:780,7924`) | `features.css:7921`; `index.html:93` | CSS + HTML |
| `@keyframes pinPop` (`features.css:1025`) | `features.css:1025`; `js/18-render-core.js:3294,3307` | CSS + JS |
| `@keyframes dragPlaceholderPulse` (`features.css:7414`) | `features.css:7397`; `js/16-events-modals.js:216` | CSS + JS |
| `@keyframes dragHandleHold` (`features.css:7435`) | `features.css:7432`; `js/16-events-modals.js:438` | CSS + JS |
| `tab-content-enter` | `features.css:777`; `js/99-init.js:414-433` | **sem definição versionada** |
| `--pill-*` | `components.css:233,241`; `js/18-render-core.js:2266-2268` | CSS + JS |
| `--nav-indicator-*` | `features.css:770-771`; `js/00-bootstrap.js:67-68` | CSS + JS |
| `--dash-pill-i` | `dashboard-chat.css:75-76`; `index.html:299`; `js/20-dashboard.js:1743` | CSS + HTML + JS |
| `--share` / `--pct` | `dashboard-chat.css:607,610,708,711`; `js/20-dashboard.js:1654,1668` | CSS + JS |

---

## 6. Confirmação de uso

| Situação | Contagem aproximada de itens do inventário | Critério |
|---|---:|---|
| Confirmado (definição + estado/consumidor localizados) | 13 keyframes, 39 transições CSS classificadas, 9 chamadas `requestAnimationFrame`, 9 scroll suave, 8 Chart.js | Seletor/classe/variável com consumidor nomeado; a contagem de transições classificadas não fecha o total bruto de 66 |
| Provável (declaração encontrada, mutação depende de valor inline/JS difuso) | 14 transições CSS | Ex.: `width`, `background`, `color` via variáveis de tema |
| Inconclusivo / não reconciliado | `tab-content-enter`, `box-shadow` em cards sem mudança de estado, transições de `.btn-pin`, `is-spinning` sob reduce, `diag-pulse` inline; **13 das 66 declarações `transition:` ainda não estão distribuídas entre as classes Confirmado/Provável** | Ausência de evidência de execução/supressão ou classificação individual insuficiente; não somar 39 + 14 como total do inventário |
| Sem movimento / não contado como efeito | `transform` de centralização/reset, `display`/`visibility`, `opacity` estático, `filter` sem transição | Não há interpolação temporal |
| Ferramenta, não produto | `src/diagnostic/**`, `index.html:89-93`, `#authDiagnosticOverlay` | Finalidade de diagnóstico |

**Fato observado:** nenhuma ocorrência de `Element.animate()`, `getAnimations()`, `KeyframeEffect`, `transitionend` ou `animationend` em `js/**`, `src/**` ou `index.html`. **Interpretação:** o movimento declarativo localizado está em CSS/Chart.js; JS também executa rolagem/auto-scroll e atualiza estilos/estados. A classificação quantitativa das transições permanece incompleta: 66 declarações brutas, das quais 53 estão distribuídas entre Confirmado (39) e Provável (14), restando 13 sem classificação reconciliada.

---

## 7. Classificação funcional

| Categoria | Exemplos rastreáveis (arquivo:linha) |
|---|---|
| Decorativo | `features.css:551` (pilha de cartões estilo Wallet), `:583` (dots), `:758` (avatar), `:463` (pílula), `base.css:86` (header) |
| Funcional | `layout.css:102` (drawer), `features.css:378-380,5131-5160` (período), `features.css:771` (indicador de nav), `features.css:6221` (instituição) |
| Feedback de interação | `components.css:81`, `features.css:704,719,821,7064`, `base.css:163,225`, `layout.css:194,254,257` |
| Carregamento ou sincronização | `components.css:715` (`sync-spin`), `features.css:778,784` (skeletons), `dashboard-chat.css:910` (spin de cotação), `components.css:1018` (pulse de cotação), `js/10-state-utils.js:179-196` (toast) |
| Navegação | `js/99-init.js:414-435`, `features.css:771,772`, `layout.css:254-311`, scroll suave em `js/99-init.js:29,1340-1347,1632-1649` |
| Entrada e saída de componentes | `layout.css:166,249`, `features.css:117,122,777,1025`, `dashboard-chat.css:515,517`, `features.css:1006,1021`, `js/10-state-utils.js:239-281` |
| Atualização de dados | `features.css:781`, `dashboard-chat.css:610,711`, `features.css:382,4653,7696`, Chart.js em `js/18-render-core.js:289-315` |
| Indicadores financeiros e gráficos | `components.css:241`, `dashboard-chat.css:75-76,610,711`, Chart.js (8 instâncias), `base.css:277` |
| Arraste e reorganização | `features.css:542,551,7351,7397,7432`, `js/16-events-modals.js:419,438,470-506`, `js/27-cards.js:651-688` |
| Transição de estado | `components.css:119`, `layout.css:383`, `features.css:298-299,438-439,475,5131-5160`, `src/diagnostic/login-diagnostic.js:142-159` |
| Movimento contínuo | `components.css:715,1017`, `dashboard-chat.css:908`, `features.css:778,7921,7397,7432`; RAF de arraste em `js/16-events-modals.js:419` |
| Outro (diagnóstico) | `index.html:93`, `features.css:7818,7921`, `src/diagnostic/login-diagnostic.js` — ferramenta de diagnóstico de login |

Uma animação pode pertencer a várias categorias; por exemplo `sync-spin` é funcional, carregamento e movimento contínuo.

---

## 8. Análise de Reduced Motion

### 8.1 Blocos CSS existentes

| Arquivo:linha | Condição | Regra | Efeitos suprimidos | Avaliação documental |
|---|---|---|---|---|
| `base.css:279` | `reduce` | `.patrimony-spark-box{transition:none}` | transição de `:277` | **Completa** |
| `dashboard-chat.css:79-81` | `reduce` | seletor segmentado `transition:none` | transição de `:76` | **Completa** para o movimento; valor final permanece |
| `dashboard-chat.css:913-915` | `reduce` | `.fi.is-loading{animation:none}` | `quoteFetchSpin` | **Completa**; não cobre o hover `:902` |
| `features.css:819` | `reduce` | `button,.mobile-bottom-nav::before,.tab-content,.value-refresh,.card-lancamento{transition:none;animation:none}` | `:704,771,777,781,712` | **Completa** para esses seletores exatos; **parcial** onde há seletor mais específico |
| `features.css:1025` | `no-preference` | `pinPop` só é declarada quando não há preferência por redução | `.pin-box` | **Supressão proativa completa** |
| `features.css:5160` | `reduce` | `#universalPeriodBar .period-bar-body{transition:none}` | `:5158` | **Completa** para `:5158`; **parcial/inconclusiva** para `:5131` (mais específico) |
| `features.css:7444-7456` | `reduce` | cards arrastáveis e `.drag-placeholder` sem transição/animação | `:7351,7397,7432` | **Completa** |
| `features.css:7928-7933` | `reduce` | `#authDiagnosticToggle::after,> span{animation:none}` | `diag-pulse` | **Completa** em CSS; inline em `index.html:93` permanece **inconclusivo** |

### 8.2 Comportamento padrão × reduzido (por família)

| Família | Padrão | Com `reduce` | Regra responsável | Movimento removido? | Alternativa visual | Risco funcional |
|---|---|---|---|---|---|---|
| Sparkline patrimônio | altura/opacidade `.3s` + Chart.js 620 ms | transição CSS removida; Chart.js não consulta preferência | `base.css:279` | Parcial | `opacity:0`, `pointer-events:none` | Nenhum confirmado |
| Gaveta/drawer | `translateX(-102%)→0`, `.24s` | sem guarda | nenhuma | Não | `display` do overlay | Baixo (estado final visível) |
| Tabs | entrada `220ms` (`tab-content-enter`) | `animation:none` | `features.css:819` | Sim | `.active` mostra conteúdo | Nenhum confirmado |
| Indicador de nav | `transform/width 220ms` | `transition:none` | `features.css:819` | Sim | indicador reposicionado | Nenhum |
| Barra de período | `grid-template-rows/opacity .3s` | regra menos específica para `.is-collapsed` | `features.css:5160` | Inconclusivo | `opacity/visibility` finais | Possível mudança abrupta |
| Spinners (`sync-spin`, `quoteRefreshPulse`) | rotação/pulso contínuo | sem guarda (exceto `quoteFetchSpin`) | nenhuma / `dashboard-chat.css:913` | Não / parcial | borda circular estática + status textual | Nenhum confirmado |
| Skeletons de carga | pulso de opacidade `1.2s infinite` | sem guarda | nenhuma | Não | gradiente estático + `visibility:hidden` | Nenhum |
| Valores atualizados | `translateY/opacity 260ms` | `animation:none` | `features.css:819` | Sim | valor final | Nenhum |
| Drag de investimentos | transições `.18s`, pulsos `.7s/.45s` | `transition:none;animation:none` | `features.css:7444` | Sim | borda tracejada, "SOLTE AQUI", cor da alça | Nenhum |
| Carrossel de cartões | `transform/filter/opacity/box-shadow .5s` + transform inline no pointermove | sem guarda; `transition:none` só durante arraste | `features.css:542` | Não | `data-pos` com estados estáticos | Inconclusivo |
| Chart.js | animação padrão/620 ms | sem consulta à preferência | nenhuma | Não | exigiria `animation:false`/`duration:0` | Inconclusivo |
| Scroll suave | `behavior:'smooth'` (9 chamadas) | sem guarda | nenhuma | Não | rolagem instantânea | Baixo |
| Toast/confirmação inline | `transition` inline 200 ms | sem guarda | nenhuma | Não | conteúdo textual visível | Nenhum |
| Indicador de diagnóstico | `diag-pulse` 1.5 s infinito | media query suprime, mas `style=` inline reaplica | `features.css:7928` | Inconclusivo | ponto estático | Inconclusivo (ferramenta) |

### 8.3 Reduced motion fora da aplicação

| Local | Mecanismo | Aplicação real? | Observação |
|---|---|---|---|
| `e2e/livro-caixa/smoke/a11y-runtime.spec.js:129,146,159` | `emulateMedia({reducedMotion:'reduce'})`, `matchMedia`, restauração `no-preference` | Sim, no contexto de teste | Mede `document.getAnimations()`; não asserta supressão contratual |
| `e2e/livro-caixa/smoke/teclado-foco.spec.js:179` | `emulateMedia({reducedMotion:'reduce'})` | Sim, no contexto de teste | Evidência `OBSERVED_NOT_CERTIFIED` |
| `e2e/a11y/perf/adapters/cdp-perf-adapter.cjs:699-702` | `Emulation.setEmulatedMedia` com `prefers-reduced-motion` | Sim, via CDP, no alvo medido | Único ponto do repositório que força por CDP |
| `e2e/a11y/perf/tools/perf-run.cjs:98,60-63,106` | CLI `--reduced-motion` | Indireto | Propaga para o contrato PERF |
| `.github/workflows/a11y.yml:254-255`; `.gitlab-ci.yml:151,176-177,198` | job PERF reduced motion | Indireto | Não altera a aplicação |
| `e2e/a11y/perf/tests/cdp-adapter.test.cjs:120-131,327-350` | asserções de emulação/suppressão | Não (fake session) | Contrato de teste |
| `playwright.config.cjs:39-51` | `use` sem `reducedMotion` | Não | Nenhuma configuração global |

---

## 9. Animações sem referência identificada

| Item | Localização | Situação | Classificação |
|---|---|---|---|
| `tab-content-enter` | uso em `features.css:777`; nenhuma `@keyframes` com esse nome em todo o repositório versionado (busca direta confirmada) | Referência sem definição; pode ter existido em versão anterior ou ser injetada em ambiente não investigado | **Inconclusivo** |
| `box-shadow` transicionado em cards de saldo | `base.css:225`, `layout.css:69` | Nenhuma regra CSS altera `box-shadow` nesses contextos; apenas `transform` muda em `:active` | Provável dependência de JS/inline; sem uso confirmado |
| `transition:background` em `.btn-pin` | `features.css:447` | Apenas classes estáticas `.primary`/`.secondary` foram localizadas | Inconclusivo |
| `transition:height/max-height` em card total de investimentos | `features.css:5721` | `.is-collapsed` em `:5727` usa `display:none` | Inconclusivo |
| `transition:width` em barras | `components.css:68`, `features.css:382,4653,7696`, `dashboard-chat.css:610,711` | Largura escrita por estilo inline/JS; transição declarada, estado final não rastreado até uma linha única | Provável |
| `@keyframes diag-pulse` duplicado | `features.css:780` e `:7924` | Mesmo nome e conteúdo; a segunda definição prevalece na cascata | Duplicidade, ambas mantidas no inventário |
| Backups/temp com animações | `styles.css.backup-diagnostico-backdrop-20261001-202112` (11 `@keyframes`, 15 `animation`, 42 `transition`, 7 `reduced`), `index.html.backup-auditoria-20261001-215408` (`animation:diag-pulse` em `:86`), `style/components.css.bak-authoverlay` (5 `transition`), `tmp-c13/**` (79 menções a reduced motion) | Nenhum arquivo é carregado por `index.html`, `sw.js`, `manifest`, `style/`, `js/`, `worker/`, `functions/` ou CI | **Fora da contagem de produção**; não excluídos do repositório |

---

## 10. Animações com tratamento incompleto ou ausente

| Efeito | Localização | Lacuna | Alternativa sem movimento existente? |
|---|---|---|---|
| `sync-spin` | `components.css:715,717` | Nenhuma media query `reduce` em `components.css` | Sim (borda circular estática) |
| `quoteRefreshPulse` | `components.css:1017,1018` | Guarda existe apenas para `.fi.is-loading`, não para `.is-spinning` | Sim (ícone em repouso + status) |
| `mobile-panel-enter` | `layout.css:166,249` | Sem guarda; `features.css:819` cobre apenas parte dos painéis | Sim (`display:block`) |
| `dashSlideDown` | `dashboard-chat.css:515,517` | Sem guarda específica | Sim (conteúdo visível) |
| Skeletons `v1616-pulse` | `features.css:778,784` | Media query de `features.css:819` não inclui os seletores `::after` | Sim (gradiente estático, conteúdo oculto) |
| Card hero | `features.css:551` + transform inline em `js/27-cards.js:673-674` | Sem guarda; `transition:none` só durante arraste | Sim (`data-pos` estático) |
| Hover de cotação | `dashboard-chat.css:902,905` | Guarda de `:913` cobre apenas `.is-loading` | Sim (rotação instantânea) |
| `cat-row`, `avatar-option`, `profile-item-arrow`, `institution-menu`, `goal-card-v2-btn`, `.quick-action`, `.mobile-bottom-nav button` | `features.css:719,758,383,6221,7064,821,772`; `layout.css:383` | Seletores mais específicos ou ausentes em `features.css:819` | Sim (estado final aplicado de imediato) |
| Barra de período colapsada | `features.css:5131` vs `:5160` | Especificidade: `.is-collapsed` vence a regra reduce | Sim (`opacity/visibility` finais) |
| Toast e modal de confirmação | `js/10-state-utils.js:179-196,239-281` | `transition` inline não consulta preferência | Sim (texto/modal estático) |
| Scroll suave | `js/99-init.js:29,1340-1347,1632-1649` | Sem checagem de preferência | Sim (scroll instantâneo) |
| Chart.js (8 instâncias) | `js/18-render-core.js:289-315,687,753,2471`; `js/20-dashboard.js:313,390,1420`; `js/21-ai-features.js:91` | Nenhuma configuração global de `animation:false` | Exigiria decisão futura; não aplicada |
| `diag-pulse` inline | `index.html:93` | CSS suprime, mas estilo inline reaplica animação | Inconclusivo |
| PERF `reducedMotion` | `e2e/a11y/perf/docs/evidencias/P11-REDUCED-MOTION.md:10,146,245-259` | Documento cita SHA antigo `791a8a35…` e linha `7927` (atual `7928`); números `56→32`, `suppressedCount:0` não reproduzidos nesta auditoria | Documental; não é efeito em execução |

---

## 11. Dependências externas envolvidas

| Dependência | Origem | Função observada | Anima? | Reduced motion |
|---|---|---|---|---|
| Chart.js | CDN em `index.html:24` (não está em `package.json`) | 8 gráficos; `animation:{duration:620}` em `js/18-render-core.js:301-315` | **Sim** | Sem configuração de preferência |
| `@playwright/test` `^1.63.0` | `package.json:32` | `page.emulateMedia`, `context.newCDPSession` | Não; controla/simula preferência | Sim, em testes |
| `axe-core` `^4.14.1` | `package.json:33` | Motor A11Y | Não | N/A |
| `chrome-remote-interface` `^0.34.0` | `package.json:34` | Cliente CDP instalado; não usado no caminho de reduced motion investigado | Não | N/A |
| `firebase-tools` `^15.34.1` | `package.json:35` | Deploy/emuladores | Não | N/A |
| `vendor/tabler-icons/tabler-icons.css` | arquivo versionado | Ícones por fonte | Não (0 `@keyframes`/`animation`/`transition`) | N/A |
| `node_modules` | não varrido integralmente | `package-lock.json` não contém `chart.js`, `gsap`, `framer`, `anime`, `lottie`, `velocity`, `jquery` | N/A | N/A |

---

## 12. Limitações da auditoria

1. **Escopo runtime parcial:** houve observação exploratória via CDP nos Apêndices A e B, mas não uma execução autenticada completa. Alguns conflitos de especificidade e estilos inline foram medidos; os fluxos não executados ou não isolados permanecem inconclusivos. Não extrapolar a amostra pública/sintética para toda a aplicação.
2. **Movimento por biblioteca:** apenas a configuração explícita de Chart.js foi inspecionada; o comportamento interno de default animation não foi executado.
3. **`node_modules/**`:** não foi varrido integralmente; a conclusão sobre ausência de outras bibliotecas de animação baseia-se em `package.json`, `package-lock.json`, CDN e chamadas no código.
4. **Transformações estáticas:** 167 linhas com `transform:` foram encontradas; nem todas são efeitos temporais. O inventário separou centralização/reset de transformações animadas, mas a classificação de cada uma não foi reexecutada em runtime.
5. **CSS minificado/one-line:** `features.css:1025` e outras linhas longas agrupam várias declarações; os números de linha são corretos para o arquivo versionado, mas uma única linha pode conter múltiplas regras.
6. **Documentação antiga:** `P11-REDUCED-MOTION.md` registra SHA e numeração de linha diferentes do estado atual; não foi assumido que esteja desatualizada, apenas sinalizado como inconclusivo.
7. **Backups/temp:** não foram considerados produção, mas permanecem no repositório; suas contagens são informadas separadamente para evitar subcontagem.
8. **Escopo de testes:** `e2e/**` foi investigado para reduced motion e instrumentação; 693 arquivos existem, mas apenas os relevantes ao tema foram listados. Isso não é uma auditoria completa dos testes.
9. **Sem julgamento de política:** nenhuma animação foi recomendada para remoção, simplificação ou manutenção; a decisão cabe à etapa posterior de política A11Y.

---

## 13. Pendências originais de runtime e evidências posteriores

> Esta tabela preserva o escopo e as perguntas originais. O status vigente de cada item é o da matriz canônica da §15.1, que prevalece sobre os status históricos dos Apêndices A e B.

| ID | Pendência | Por que não foi confirmado estaticamente | Evidência sugerida |
|---|---|---|---|
| R01 | `tab-content-enter` | Referência sem `@keyframes` versionado | CSSOM em runtime + `document.getAnimations()` durante troca de aba |
| R02 | Supressão em `#universalPeriodBar.is-collapsed` | Especificidade maior que a regra reduce | `getComputedStyle(...).transitionDuration` com `emulateMedia('reduce')` |
| R03 | `diag-pulse` em `index.html:93` | Estilo inline reaplica animação após media query | `getComputedStyle(el).animationName` sob `reduce` |
| R04 | Spinner de cotação `.is-spinning` | Guarda cobre apenas `.fi.is-loading` | Mesma medição durante requisição real |
| R05 | Skeletons `v1616-pulse` | Media query não cobre seletores `::after` | `document.getAnimations()` durante `body.is-data-loading` |
| R06 | Chart.js sob `reduce` | Sem checagem de preferência no código | `chart.options.animation` + amostragem em runtime |
| R07 | Toast/confirmação inline | `transition` escrita por `cssText` | Verificação com `emulateMedia('reduce')` |
| R08 | Scroll suave | 9 chamadas sem guarda | Comportamento de `scroll-behavior` sob preferência |
| R09 | Nav auto-oculta `.nav-hidden` | Sem guarda específica | `transitionDuration` calculado com reduce |
| R10 | Carrossel de cartões | Transform inline durante arraste, sem guarda global | `document.getAnimations()` durante pointermove |
| R11 | Eficácia dos testes PERF | Documento `P11-REDUCED-MOTION.md` cita SHA/numeração antigos e `suppressedCount:0` | Recoleta controlada no SHA atual |

---

## 14. Conclusão técnica

- O levantamento estático cobriu CSS, JS/HTML de produção, dependências declaradas, CI, testes relevantes, documentação e artefatos backup/temp dentro dos limites descritos na §2 e §12; não equivale a uma varredura integral de `node_modules` ou de todos os arquivos E2E. As evidências runtime exploratórias têm escopo próprio, descrito nos Apêndices A e B e consolidado na §15.
- Foram confirmadas **13 definições de `@keyframes`**, **18 linhas com `animation:`** (13 usos ativos e 5 supressões explícitas), **66 declarações `transition:`** e **8 blocos `prefers-reduced-motion`** em CSS de produção.
- JS de produção **não consulta** `prefers-reduced-motion`; todo o tratamento existente é CSS, com exceção dos harnesses de teste/PERF que simulam a preferência.
- Existem lacunas documentalmente identificáveis: spinners e skeletons sem guarda, seletor `button` com baixa especificidade na media query, barra de período colapsada, `diag-pulse` inline, scroll suave, toast/confirmação inline e Chart.js sem configuração de preferência.
- Há um caso de referência sem definição (`tab-content-enter`) e um caso de duplicidade (`diag-pulse`).
- A auditoria **não declara conformidade A11Y**. A política Reduced Motion foi aprovada e formalizada em `e2e/a11y/docs/b7/POLITICA-REDUCED-MOTION.md`; a aplicação inicial da política às evidências existentes está consolidada na §16. O inventário continua parcial: 13 declarações `transition:` ainda não têm classificação reconciliada, e os limites de escopo permanecem na §12.
- Durante as coletas documentadas, nenhum arquivo de código de produção foi alterado e nenhum workflow oficial foi disparado. A presente revisão altera somente este relatório documental; o commit desta conciliação é registrado no histórico Git.

---

# Apêndice A — Validação runtime via CDP

**Data:** 2026-12-17. **Commit examinado:** `1e1aea64`. **Finalidade:** reforçar as evidências do inventário e procurar animações não catalogadas, sem alterar o repositório.

## A.1 Metodologia

- Chromium headless (`--headless=new --no-sandbox --remote-debugging-port=9222`) servido por `python3 -m http.server 8000`.
- `Page.addScriptToEvaluateOnNewDocument` injetou hooks somente na página: `animationstart/end/cancel`, `transitionrun/start/end/cancel`, `Element.prototype.animate`, `CSSStyleSheet.insertRule`/`replaceSync` e um interceptador de `Chart` para `chart.update()`.
- `Emulation.setEmulatedMedia` alternou `prefers-reduced-motion` entre `no-preference` e `reduce`.
- Para cada estado, `document.getAnimations({subtree:true})` e `getComputedStyle` foram capturados após 500 ms. O campo `effect.pseudoElement` foi preservado.
- Estados reproduzidos: inicial, drawer aberto, modal de novo lançamento, toggle do período, troca para aba Investimentos, arraste sintético (`drag-placeholder` + `.is-holding .drag-handle`) e `chart.update()`.

## A.2 Matriz de estados observada

| Estado | `no-preference` — animações ativas | `reduce` — animações ativas | Eventos relevantes (`no-preference`) | Eventos relevantes (`reduce`) |
|---|---|---|---|---|
| Inicial | 11: `sync-spin`, 6× `v1616-pulse`, 4× `v1616-value` | 3: `sync-spin`, `v1616-pulse` | `animationstart` de `sync-spin`, `diag-pulse` e `v1616-pulse` (`pseudoElement=::after`) | `sync-spin` e `v1616-pulse` continuam ativos; `diag-pulse` continua ativo em medição pontual (A.4) |
| Drawer aberto | 11 | 3 | Nenhum evento capturado na janela de 500 ms | Nenhum evento capturado; **inconclusivo** |
| Modal `panelNovo` | 11 | 3 | `transitionrun/start/end` de `opacity` | `transitionrun/start/end` de `opacity` — **não suprimida** |
| Toggle do período | 11 | 3 | `grid-template-rows`, `opacity`, `transform` | Apenas `transform`; ao expandir, corpo da barra não transiciona. Com `.is-collapsed` persistente, `transition-duration: 0.3s` permanece (R02) |
| Aba Investimentos | 3 (`sync-spin`, `v1616-pulse`) | 3 | `animationcancel` de `v1616-value` | Sem `v1616-value`; coerente com supressão |
| Arraste sintético | 7: anteriores + `dragHandleHold` + `dragPlaceholderPulse` | 5 | `animationstart` de ambos os pulsos de arraste | Ambos ausentes — **supressão confirmada** |
| `chart.update()` | 7 | 5 | Nenhum evento; `chartInstances=0` | Nenhum evento; **inconclusivo** para Chart.js |

## A.3 Evidências de instrumentação

- `Element.prototype.animate`: **0 chamadas** capturadas.
- `CSSStyleSheet.insertRule`/`replaceSync`: **0 chamadas** capturadas.
- `animationstart` de `v1616-pulse` com `pseudoElement: "::after"` em `#categorySummary`, `#ledgerBody`, `.balance-card.total`, `.balance-card.bank-summary-card`, `.balance-card.pocket-summary-card` e `.balance-card.invest-summary-card` — confirma que os skeletons do inventário atuam em pseudoelementos.
- `diag-pulse` emitiu evento de cancelamento durante troca de mídia, mas a verificação pontual (A.4) mostra que permanece ativo após a estabilização.
- Nenhuma animação fora do inventário foi descoberta pelos hooks; `tab-changing` continuou sem regra CSS ou evento de animação observado.

## A.4 Confirmação pontual de `diag-pulse`

Medição com `prefers-reduced-motion: reduce`, em duas larguras:

| Largura | `matchMedia('(max-width:600px)')` | `animationName` | `animationDuration` | `getAnimations()` com `diag-pulse` |
|---:|---|---|---|---:|
| 320 px | `true` | `diag-pulse` | `1.5s` | 1 |
| 800 px | `false` | `diag-pulse` | `1.5s` | 1 |

Conclusão: a regra `features.css:7928-7933` não suprime efetivamente o `style=` inline de `index.html:93`; o achado R03 passa de **inconclusivo** para **confirmado**.

## A.5 Atualização dos status de pendências

| ID | Status após CDP | Evidência |
|---|---|---|
| R02 | **Parcialmente confirmado** | Com `.is-collapsed`, `transition-duration: 0.3s` permanece; ao expandir, apenas `transform` da seta transiciona |
| R03 | **Confirmado** | `diag-pulse` ativo sob `reduce` em 320 px e 800 px |
| R04 | **Não confirmado por esta evidência** | `sync-spin` ativo sob `reduce` é um achado adicional, mas não é o spinner de cotação `.is-spinning` definido em R04 |
| R05 | **Confirmado** | `v1616-pulse` ativo sob `reduce`, inclusive em `::after` |
| R06 | **BLOCKED / NOT RUN** | Hook de Chart.js não capturou instâncias; `document.getAnimations()` não cobre desenho em canvas |
| R11 | **Não avaliado neste apêndice** | A recoleta PERF é tratada separadamente no Apêndice B |

## A.6 Limitações do apêndice

- Os eventos de drawer não apareceram na janela de 500 ms; isso não prova ausência de transição.
- O interceptador de `Chart` não registrou instâncias (`chartInstances=0`), portanto animações internas do Chart.js seguem sem evidência runtime.
- Elementos sintéticos de arraste foram criados apenas no navegador para reproduzir os seletores; nenhum arquivo do repositório foi alterado.
- Os dados brutos ficaram fora do repositório; este apêndice registra os resultados observados e o método de reprodução.
- Nenhuma decisão de remoção, simplificação ou manutenção de animação foi tomada; o apêndice apenas reforça ou corrige evidências.

---

# Apêndice B — Reforço adicional de evidências

**Data:** 2026-12-17. **Commit examinado:** `1e1aea64`. Nenhuma alteração foi feita no repositório; scripts e artefatos brutos permaneceram fora da árvore Git.

## B.1 Frentes executadas

1. Fluxos com `Input.dispatchMouseEvent`/`Input.dispatchKeyEvent` e `mouseWheel` (drawer, período, FAB/modal, aba, scroll, teclado).
2. Matriz 320/768/1280 px × claro/escuro × `no-preference`/`reduce`.
3. Chart.js servido localmente em `/tmp`, com bloqueio do CDN via `Network.setBlockedURLs`, captura de screenshot antes/depois de `chart.update()`.
4. `CSS.getMatchedStylesForNode` e `CSS.getComputedStyleForNode` para provar cascata/especificidade.
5. `MutationObserver` com `oldValue` para rastrear `tab-changing`/`tab-content`.
6. Recoleta PERF com `--dims animation --reduced-motion reduce` e, como comparação, sem a flag.
7. Delta definido → referenciado → observado, com atualização do status das pendências R01–R11.

## B.2 Matriz viewport × tema × preferência

| Combinação | Animações ativas observadas | `diag-pulse` | `sync-spin` | `value-refresh` | Barra de período |
|---|---:|---|---|---|---|
| 320/768/1280 × claro/escuro × `no-preference` | 4 (`v1616-value`) | `1.5s` | `0.8s` | `0.26s` | `0.3s, 0.3s, 0s` |
| 320/768/1280 × claro/escuro × `reduce` | **Contagem inválida/não reconciliada** | `1.5s` | `0.8s` | `none` | `0.3s, 0.3s, 0s` |

**Interpretação:** `v1616-value` é suprimida nas combinações observadas; `diag-pulse`, `sync-spin` e a transição da barra permanecem. A coluna de contagem `0` para `reduce` foi inconsistente com as durações não nulas registradas na mesma linha e fica **invalidada**, não podendo ser usada como contagem de zero animações. O estado publicado/não autenticado limitou a observação; os números não representam a aplicação autenticada.

## B.3 Fluxos reais por Input CDP

| Fluxo | Resultado | Evidência executada |
|---|---|---|
| Drawer | `triggered=true` | Eventos não capturados na janela de 500 ms — **inconclusivo** |
| Período | `triggered=true` | `no-preference`: `grid-template-rows`, `opacity`, `transform`; `reduce`: somente `transform` da seta |
| FAB/modal | `triggered=true` | `transitionrun/start/end` de `opacity` em ambos os modos |
| Aba Investimentos | `triggered=true` após viewport 320 px e seletor `[data-destination='invest']` | `tab-changing` e `.tab-content.active` confirmados por `MutationObserver`; nenhum objeto de animação com nome de tab |
| Scroll | `triggered=true` (`mouseWheel`) | Nenhuma checagem direta de `behavior:'smooth'` — **NOT RUN** |
| Teclado | `triggered=true` (`Tab`) | Sem evento de animação atribuível ao keystroke |

Foram capturados eventos adicionais de `transitionrun`/`transitionstart` em `color`, `border-*`, `background-color` e no pseudo-elemento `::before` da `.mobile-bottom-nav` (`box-shadow`, `background-color`). Isso reforça transições já declaradas no inventário; não representa uma nova animação fora dele.

## B.4 Cascata confirmada por CDP CSS domain

| Seletor | Regra vencedora observada | Computado sob `reduce` | Consequência |
|---|---|---|---|
| `#universalPeriodBar.is-collapsed .period-bar-body` | `#universalPeriodBar.is-collapsed .period-bar-body` — `transition-duration: 0.3s, 0.3s, 0s` | `0.3s, 0.3s, 0s` | Regra reduce de `features.css:5160` tem menor especificidade — R02 confirmado |
| `#authDiagnosticToggle > span` | `style=` inline — `animation:diag-pulse 1.5s` | `animation-name: diag-pulse` | Media query não prevalece — R03 confirmado |
| `.toolbar .quick-action` | `.toolbar .quick-action` — `0.16s` ×4 | `0.16s, 0.16s, 0.16s, 0.16s` | Seletor específico vence `button{transition:none}` de `features.css:819` |
| `.mobile-bottom-nav button` | `.mobile-bottom-nav button` — `0.22s/0.16s` ×4 | `0.22s, 0.16s` | Regra de `features.css:772` vence a supressão genérica |

## B.5 Chart.js

- CDN bloqueado e Chart.js local injetado com sucesso: `typeof window.Chart === 'function'`, `Chart.defaults` presente, 2 elementos `<canvas>` no DOM.
- O setter de `window.Chart` registrou duas atribuições, confirmando que a injeção foi aplicada.
- `chartInstances = 0`: a aplicação só cria os gráficos quando há sessão autenticada/dados carregados; no estado público usado pela auditoria, `new Chart(...)` não é executado.
- Capturas antes/depois de `chart.update()` tiveram hashes diferentes, mas sem evento `chart-update` — a diferença é atribuível ao restante da interface (pulso/estado), não ao gráfico.
- Status: **BLOCKED / NOT RUN** para animações internas do Chart.js sob `reduce`. Validar exige uma sessão QA com dados, o que envolveria escrita remota e não foi autorizado nesta auditoria.

## B.6 Recoleta PERF no SHA atual

| Execução | `executionStatus` | `reducedMotionActive` | `reducedMotionForced` | Animações coletadas | `suppressedCount` | Jank | Jank máx/intervalo |
|---|---|---|---|---:|---:|---:|---:|
| `--reduced-motion reduce` | `completed` | `true` | `reduce` | 32 | 0 | 66 | 21 |
| Sem a flag | `completed` | `false` | — | 56 | 0 | 53 | 17 |

Isso reproduce os números históricos `56 → 32` registrados em `e2e/a11y/perf/docs/evidencias/P11-REDUCED-MOTION.md` e confirma `suppressedCount: 0` no commit atual. **A redução de 56 para 32 não é aprovação contratual**: nenhuma animação declarou duração 0 sob `reduce`, conforme a própria regra do adaptador PERF.

## B.7 Delta e novos achados

| Achado | Classificação | Evidência |
|---|---|---|
| `Element.prototype.animate()` chamado | 0 | Hook de instrumentação |
| `CSSStyleSheet.insertRule`/`replaceSync` chamados | 0 | Hook de instrumentação |
| `@keyframes` injetados dinamicamente | 0 | Hook de instrumentação |
| `tab-changing` aplicado ao `body` e removido | Confirmado | `MutationObserver` com `oldValue` |
| `.tab-content.active` alternado entre views | Confirmado | `MutationObserver` |
| CSSOM contém `.tab-content{animation:tab-content-enter 220ms...}` | Confirmado | `CSS.getMatchedStylesForNode`/varredura de `document.styleSheets` |
| Nenhum objeto de animação com `tab-content-enter` | Confirmado | `document.getAnimations({subtree:true})` |
| Transições de botões/quick-actions e `::before` da nav | Confirmado | `transitionrun`/`transitionstart` por Input CDP |
| Chart.js sob `reduce` | **BLOCKED / NOT RUN** | Sem instâncias no estado público |

Não foi encontrada nenhuma animação fora daquelas já catalogadas no inventário; as evidências adicionais aumentam a confiança das referências e revelam transições que o inventário já listava, mas que não apareciam como animações ativas na captura inicial.

## B.8 Atualização final das pendências

| ID | Status final | Base |
|---|---|---|
| R01 | **Referência CSS confirmada; animação não observada** | Regra CSSOM existe, mas não foi observado `@keyframes` nem objeto de animação `tab-content-enter` |
| R02 | **Confirmado** | CDP CSS domain: `.is-collapsed` vence a regra reduce |
| R03 | **Confirmado** | `diag-pulse` ativo em 320 px e 800 px |
| R04 | **Não confirmado por esta evidência** | `sync-spin` ativo sob `reduce` é um achado adicional, não o spinner de cotação de R04 |
| R05 | **Confirmado** | `v1616-pulse` ativo sob `reduce`, inclusive em `::after` |
| R06 | **BLOCKED / NOT RUN** | Chart.js exige sessão autenticada com dados |
| R07 | **NOT RUN** | Toast/confirmação inline não foram reproduzidos sob `reduce` nesta rodada |
| R08 | **NOT RUN** | Scroll suave não foi medido diretamente sob `reduce` |
| R09 | **Parcial / alvo não isolado** | Transições de botões da navegação foram observadas, mas não foi isolado o estado `.nav-hidden`; não confirma integralmente a pendência R09 |
| R10 | **Parcial** | Pulsos de arraste sintético suprimidos; transform inline do carrossel real não foi medido sob `reduce` |
| R11 | **Confirmado, somente para a coleta PERF** | PERF recoletado: `reduce=true`, 56→32, `suppressedCount=0`; isso não valida Chart.js (R06) nem prova supressão de movimento |

## B.9 Limitações do Apêndice B

- Estados sintéticos e ausência de sessão autenticada limitam a contagem de animações ativas; os números não representam a aplicação com dados reais.
- `transitionrun`/`transitionstart` em massa foram gerados por mudanças de tema/hover; a janela de captura foi curta e pode ter perdido eventos de drawer.
- Chart.js e animações de canvas dependem de dados autenticados; não foram executadas para evitar escrita remota.
- Nenhuma decisão de remoção, simplificação ou manutenção foi tomada. Os status acima descrevem evidência, não aprovação de política A11Y.


---

## 15. Conciliação editorial das evidências runtime (revisão 17/12/2026)

Esta seção é a referência consolidada para interpretar os Apêndices A e B. Ela **não substitui os dados brutos** nem converte estados não executados em aprovação. Onde os apêndices usam um ID incorreto ou uma conclusão mais ampla que a evidência, prevalece a classificação desta seção.

### 15.1 Matriz canônica R01–R11

| ID | Alvo original | Status consolidado | Evidência válida / limite |
|---|---|---|---|
| R01 | `tab-content-enter` | **Referência CSS confirmada; animação não observada** | CSSOM contém a declaração, mas não foi observado objeto de animação com esse nome. Não afirmar que a animação efetivamente executa. |
| R02 | Barra de período colapsada | **Confirmado** | CDP CSS domain mostra duração `0.3s` persistente sob `reduce`; regra de maior especificidade vence. |
| R03 | `diag-pulse` inline | **Confirmado** | Computed style e `getAnimations()` mostram `diag-pulse` ativa sob `reduce` em 320 e 800 px. |
| R04 | Spinner de cotação `.is-spinning` / `quoteRefreshPulse` | **Não confirmado** | A evidência de `sync-spin` não é evidência do spinner de cotação. Reproduzir o estado real `.is-spinning` sob `reduce`. |
| R05 | Skeletons `v1616-pulse` | **Confirmado** | Animação em `::after` observada sob `reduce` no apêndice A. O apêndice B não invalida esse achado; a matriz de contagem B é inválida/inconsistente. |
| R06 | Chart.js sob `reduce` | **BLOCKED / NOT RUN** | Nenhuma instância Chart foi criada no estado público; validação exige sessão QA autenticada com dados e autorização para essa execução. |
| R07 | Toast/confirmação inline | **NOT RUN** | Não foi reproduzido e medido sob `reduce`. |
| R08 | Scroll suave | **NOT RUN** | O evento de roda foi disparado, mas a chamada `behavior:'smooth'` não foi medida diretamente sob `reduce`. |
| R09 | Navegação auto-oculta `.nav-hidden` | **Parcial / alvo não isolado** | Foram observadas transições em botões/quick-actions da navegação; isso não prova o comportamento específico de `.nav-hidden`. |
| R10 | Carrossel de cartões | **Parcial** | Pulsos sintéticos de drag foram suprimidos; transform inline do carrossel real não foi medido sob `reduce`. |
| R11 | Eficácia da coleta PERF | **Confirmado, somente para a coleta** | Recoleta registrou 56→32 e `suppressedCount:0`. Isso demonstra redução na quantidade coletada, não supressão contratual nem conformidade. |

**Achado adicional fora da matriz R01–R11:** `sync-spin` permaneceu ativo sob `reduce` na amostra runtime. Esse resultado deve ser acompanhado como achado independente, sem reclassificar R04.

### 15.2 Reconciliação das contagens

1. As contagens da §3 (13 keyframes, 18 linhas com `animation:`, 66 declarações `transition:`, 8 blocos media query e 9 chamadas RAF) são **estáticas**, referentes ao baseline `86254ba3`; não devem ser misturadas com números de animações ativas em navegador.
2. A classificação das 66 declarações `transition:` permanece incompleta: 39 confirmadas + 14 prováveis + 13 sem classificação reconciliada = 66. Não declarar a distribuição como concluída.
3. No Apêndice A, os valores 11/3 são amostras de objetos ativos nos estados específicos e janela de observação descritos; não representam a aplicação autenticada inteira.
4. No Apêndice B, a linha da matriz que informa zero animações sob `reduce` contradiz as durações de 1,5 s (`diag-pulse`) e 0,8 s (`sync-spin`) registradas na própria linha. A contagem zero está **invalidada**. Preservam-se apenas as observações individuais que têm evidência independente; não se publica uma contagem total substituta sem reprocessar os dados brutos.
5. Os valores PERF 56→32 e `suppressedCount:0` pertencem ao adaptador/artefato PERF e não são diretamente comparáveis com `document.getAnimations()`, eventos CDP ou animações desenhadas em canvas.

### 15.3 Correções de interpretação aplicadas

- R04 deixa de ser considerado confirmado por evidência de `sync-spin`.
- R09 deixa de ser considerado confirmado até que `.nav-hidden` seja isolado.
- R11 fica restrito ao resultado da coleta PERF; Chart.js permanece em R06.
- R01 descreve a declaração CSSOM confirmada, mas não uma animação efetivamente observada.
- A matriz de contagem do Apêndice B não pode sustentar a afirmação “zero animações sob reduce”.
- As observações acima são agora interpretadas conforme a política aprovada na §16; não declaram, isoladamente, conformidade WCAG.

### 15.4 Pendências remanescentes para fechar o inventário runtime

- Executar em sessão QA autenticada e autorizada: Chart.js (R06), spinner de cotação (R04), toast/modal (R07) e carrossel real (R10).
- Isolar diretamente `.nav-hidden` (R09) e a chamada de scroll suave (R08).
- Reprocessar a matriz do Apêndice B a partir dos dados brutos ou remover a contagem agregada inconsistente.
- Reconciliar individualmente as 13 declarações `transition:` ainda sem classificação na §6.
- Confirmar o SHA exato do código servido em cada sessão CDP antes de atribuir os resultados ao HEAD atual.

**Veredito documental após conciliação:** inventário estático útil, com classificação parcial; evidência runtime exploratória e parcial. A política Reduced Motion foi aprovada; a classificação normativa inicial dos achados está na §16. R03, R05 e `sync-spin` apresentam movimento ativo sob `reduce`; R02 mantém transição de 0,3 s. Isso gera achados contra a política, sem reprovar a execução de auditoria. Os demais alvos permanecem inconclusivos, bloqueados ou não executados conforme as matrizes.


---

## 16. Aplicação da política aprovada às evidências existentes (17/12/2026)

**Base normativa:** `e2e/a11y/docs/b7/POLITICA-REDUCED-MOTION.md`, aprovada pelo proprietário.  
**Finalidade:** reinterpretar as evidências já registradas segundo os critérios normativos aprovados. Esta etapa é documental; não reproduz cenários, não altera código de produção e não declara conformidade global.

### 16.1 Matriz de classificação normativa

| Alvo | Evidência existente | Resultado pela política | Fundamentação e limite |
|---|---|---|---|
| R02 — barra de período colapsada | CDP registra `transition-duration: 0.3s` sob `reduce`; regra de maior especificidade prevalece | **ACHADO** | A transição de estado/expansão permanece ativa sob redução. A evidência não discrimina integralmente cada propriedade animada no estado final; manter o escopo do achado restrito à transição observada. |
| R03 — `diag-pulse` inline | `animationName=diag-pulse`, duração 1,5 s e objeto ativo em `getAnimations()` sob `reduce`, em 320 e 800 px | **ACHADO** | Pulsação contínua do indicador de diagnóstico persiste. A ferramenta de diagnóstico não é a interface financeira principal, mas o comportamento observado contraria a regra para pulsação decorativa/contínua. |
| R05 — skeletons `v1616-pulse` | `v1616-pulse` observado ativo sob `reduce`, inclusive em `::after` | **ACHADO** | Skeleton animado persiste; a política exige placeholder estático que preserve a indicação de carregamento. |
| Achado adicional — `sync-spin` | Spinner de sincronização observado ativo sob `reduce`, duração 0,8 s | **ACHADO** | Rotação contínua de indicador de carregamento; a política exige preservar o status em forma estática, sem depender de rotação. Não confundir com R04. |
| R04 — `quoteRefreshPulse` / `.is-spinning` | Regra e consumidor identificados; nenhuma observação runtime válida do estado real sob `reduce` | **INCONCLUSIVO** | A ausência de guarda sugere lacuna estática, mas não prova execução efetiva no cenário de cotação. |
| R06 — Chart.js | Nenhuma instância de gráfico criada no estado público examinado | **BLOCKED / NOT RUN** | A política requer instância real com dados e configuração observada; não extrapolar configuração genérica nem screenshot. |
| R07 — toast/confirmação | Não reproduzido sob `reduce` | **NOT RUN** | Transições inline identificadas estaticamente, sem evidência de execução sob preferência reduzida. |
| R08 — scroll suave | Chamadas `behavior:'smooth'` identificadas; comportamento sob `reduce` não medido | **NOT RUN** | A chamada estática não prova que foi executada no cenário nem como o navegador se comportou. |
| R09 — navegação `.nav-hidden` | Transições de botões/quick-actions observadas, mas o alvo `.nav-hidden` não foi isolado | **INCONCLUSIVO** | Evidência parcial não sustenta conclusão sobre o efeito específico. |
| R10 — carrossel real | Pulsos sintéticos de drag suprimidos; transform inline do carrossel real não medido | **INCONCLUSIVO** | A amostra sintética não demonstra o comportamento do carrossel real nem a preservação integral da operação. |
| K01 — `mobile-panel-enter` | Keyframe e consumidor identificados; sem guarda específica; drawer/painel não teve evento isolado | **INCONCLUSIVO** | Lacuna estática relevante, mas execução sob `reduce` não foi demonstrada. |
| K02 — `dashSlideDown` | Keyframe/consumidor prováveis; sem guarda específica | **INCONCLUSIVO** | Não há observação runtime suficiente do estado de expansão sob `reduce`. |
| K03 — `quoteFetchSpin` | Regra `animation:none` sob `reduce` cobre `.fi.is-loading` | **INCONCLUSIVO** | Tratamento CSS explícito favorável, mas não há evidência runtime do estado real de carregamento nem da alternativa estática apresentada. |
| K05 — `quoteRefreshPulse` | Keyframe e consumidor confirmados; sem guarda específica | **INCONCLUSIVO** | Não foi observado runtime no estado real; não converter lacuna estática em confirmação de execução. |
| K06 — `fadeIn` | Keyframe/consumidor identificados; sem guarda específica | **INCONCLUSIVO** | Não há reprodução runtime do bloco de conciliação sob `reduce`. |
| K08 — `v1616-value` | Regra CSS de supressão existe; coleta PERF agregada não individualiza este efeito | **INCONCLUSIVO** | Evidência estática de tratamento, mas falta prova runtime específica sob `reduce` e da preservação do valor final. |
| K10 — `pinPop` | Definição condicionada a `no-preference` | **INCONCLUSIVO** | O padrão de implementação evita declarar o keyframe sob `reduce`; não há evidência runtime do overlay PIN e de sua apresentação estática. |
| K11/K12 — pulsos de drag | Pulsos sintéticos ausentes sob `reduce`; operação real do drag não validada integralmente | **INCONCLUSIVO** | Supressão dos pulsos sintéticos é evidência favorável, mas a política também exige preservar operação, estado final e alternativa de teclado. |
| Sparkline patrimônio / seletor segmentado | Media queries `reduce` removem as transições declaradas | **INCONCLUSIVO** | Conformidade estática aparente; a matriz runtime existente não documenta diretamente esses alvos e estados com evidência suficiente para resultado CONFORME. |
| Indicador de navegação (`--nav-indicator-*`) | Regra genérica de `features.css:819` remove transição; há sobrescritas mais específicas em outros componentes | **INCONCLUSIVO** | A evidência de cascata deve ser atribuída ao seletor exato. Não generalizar para todos os controles de navegação. |
| Demais transições CSS (66 declarações) | 39 confirmadas + 14 prováveis + 13 ainda sem classificação reconciliada; observações CDP parciais | **INCONCLUSIVO / NÃO CLASSIFICADO** | Não há base para atribuir resultado normativo individual às 66 declarações. A análise deve continuar por seletor, gatilho e estado. |

### 16.2 Achados normativos confirmados nesta aplicação documental

Com base exclusivamente nas evidências runtime já registradas, os seguintes itens passam a ser classificados como **ACHADO**:

1. **R02 — barra de período:** transição de 0,3 s permanece sob `reduce`.
2. **R03 — `diag-pulse`:** pulsação de 1,5 s continua ativa sob `reduce`.
3. **R05 — skeletons:** pulsação de `v1616-pulse` continua ativa sob `reduce`, inclusive em pseudoelemento.
4. **`sync-spin` — sincronização:** rotação de 0,8 s continua ativa sob `reduce`; é achado adicional e independente de R04.

Esses achados devem aparecer no relatório A11Y como resultados de auditoria. **Não devem, por si só, falhar o job ou interromper a coleta.** Falhas de execução, integridade e geração dos artefatos permanecem categorias distintas.

### 16.3 Evidências favoráveis, ainda sem CONFORME final

Há regras CSS que aparentam atender à política — por exemplo, supressão de `quoteFetchSpin`, `v1616-value`, pulsos sintéticos de drag, transição da sparkline e seletor segmentado. Entretanto, a evidência disponível não comprova simultaneamente o cenário real, a preferência efetiva, o estado funcional e a alternativa estática. Por isso, permanecem **INCONCLUSIVO** nesta aplicação inicial, sem invalidar o tratamento estático observado.

### 16.4 Limites e próximos itens de auditoria

- R06 exige instância Chart.js real com dados e sessão QA autorizada; não foi executado.
- R04, R07 e R10 exigem reprodução dos estados reais sob `reduce`.
- R08 e R09 exigem isolamento direto da chamada de scroll suave e de `.nav-hidden`.
- A classificação das 66 transições precisa ser completada individualmente; 13 continuam sem distribuição reconciliada.
- Cada nova evidência deve registrar SHA integral do código servido, preferência efetiva, viewport, tema, aba, estado, ação, alvo e artefato.
- Não há autorização para corrigir os efeitos na branch de auditoria. Recomendações de correção devem permanecer como achados destinados a branch própria.

### 16.5 Veredito desta etapa

**Aplicação inicial da política concluída sobre as evidências existentes, com escopo parcial.** Há quatro achados normativos sustentados por evidência runtime (R02, R03, R05 e `sync-spin`); os demais itens permanecem inconclusivos, não executados, bloqueados ou sem classificação individual. Não há declaração de conformidade global, e nenhuma alteração de produção foi realizada.



---

## 17. Reconciliação da contagem bruta de declarações `transition:` (17/12/2026)

Foi feita uma nova leitura direta dos cinco arquivos CSS de produção listados na §4.2, na branch `feat/code-accessibility`. A contagem foi obtida por ocorrência literal de `transition:` no conteúdo versionado, não por número de efeitos visuais ativos.

| Arquivo | Ocorrências brutas |
|---|---:|
| `style/base.css` | 7 |
| `style/components.css` | 8 |
| `style/dashboard-chat.css` | 7 |
| `style/layout.css` | 9 |
| `style/features.css` | 35 |
| **Total** | **66** |

### 17.1 Como interpretar as 66 ocorrências

- A contagem é de declarações/ocorrências CSS, não de animações independentes nem de efeitos efetivamente executados.
- O conjunto inclui declarações de movimento padrão, declarações de supressão `transition:none` sob `prefers-reduced-motion`, regras sem interpolação (`transition:none`) e regras agrupadas em linhas longas.
- Exemplos de supressão já documentados: `base.css:279`, `dashboard-chat.css:80`, `features.css:819,5160,7448`. A regra da folha de filtros em `features.css:1021` também declara `transition:none`; a linha é agrupada com a regra relacionada na tabela da §4.2.
- Por isso, somar as 66 ocorrências como se fossem 66 efeitos animados superestima o inventário de movimento.

### 17.2 Cobertura da tabela e reconciliação pendente

A conferência cruzada localizou as 66 ocorrências nos arquivos de origem. Na tabela da §4.2, três declarações de supressão aparecem documentadas em outros pontos da matriz (e não como linhas independentes de efeito): `dashboard-chat.css:80`, `features.css:1021` e `features.css:7448`. Elas não representam três efeitos omitidos.

A distribuição histórica **39 confirmadas + 14 prováveis + 13 sem classificação reconciliada** permanece registrada como classificação anterior, mas **não foi possível reproduzir essa partição a partir das linhas e rótulos atuais da tabela**. A tabela mistura declaração, seletor, keyframe associado, supressão e subpropriedades com graus diferentes de evidência. Não substituir a distribuição antiga por uma nova soma inferida.

### 17.3 Resultado desta reconciliação

- **CONFERIDO:** 66 ocorrências brutas; distribuição por arquivo acima.
- **CONFERIDO:** as três linhas destacadas são regras de supressão já documentadas, não efeitos adicionais esquecidos.
- **PENDENTE:** normalizar a matriz para que cada declaração de movimento tenha ID próprio e classificação única (CONFORME/ACHADO/INCONCLUSIVO/NOT RUN/BLOCKED), sem misturar regras de supressão com efeitos.
- **PENDENTE:** só depois dessa normalização recalcular as quantidades de confirmadas, prováveis e inconclusivas.
- **SEM ALTERAÇÃO:** CSS/HTML/JS de produção, testes, coletores e workflows não foram modificados nem executados nesta etapa.



---

## 18. Matriz normalizada das 66 ocorrências CSS `transition:` (17/12/2026)

**Escopo fechado:** 66 ocorrências literais nos cinco arquivos CSS de produção abaixo, na branch `feat/code-accessibility`. Cada ocorrência recebeu ID estável T001–T066. O ID identifica a declaração no snapshot auditado, não um efeito visual único.

| Arquivo | Ocorrências |
|---|---:|
| `style/base.css` | 7 |
| `style/components.css` | 8 |
| `style/dashboard-chat.css` | 7 |
| `style/layout.css` | 9 |
| `style/features.css` | 35 |
| **Total** | **66** |

### 18.1 Matriz por declaração

Legenda: **TRANSIÇÃO ATIVA** = declaração com interpolação; **SUPRESSÃO RM** = regra dentro de `prefers-reduced-motion`, não é efeito adicional; **SEM INTERPOLAÇÃO** = `transition:none` em regra de estado/consumidor. O campo “Uso” preserva a confiança do inventário anterior (C/P/I/N/A); “Classificação normativa” aplica os estados da política aprovada sem converter evidência estática em conformidade.

| ID | Local | Seletor/alvo | Declaração literal | Natureza | Uso | Tratamento RM documentado | Classificação normativa inicial |
|---|---|---|---|---|---|---|---|
| T001 | `style/base.css:37` | `body` | `transition: background 0.2s, color 0.2s;` | TRANSIÇÃO ATIVA | P | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T002 | `style/base.css:86` | `.header-search-bar` | `transition:background .15s,border-color .15s,color .15s;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T003 | `style/base.css:102` | `.app-drawer` | `transition:transform .24s cubic-bezier(.23,1,.32,1);` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T004 | `style/base.css:163` | `.nav-tab` | `transition: all 0.15s ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T005 | `style/base.css:225` | cards de saldo | `transition:transform .16s ease, box-shadow .16s ease;` | TRANSIÇÃO ATIVA | C para `transform`; I para `box-shadow` | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T006 | `style/base.css:277` | `.patrimony-spark-box` | `transition:height .3s ease,margin-top .3s ease,opacity .3s ease;` | TRANSIÇÃO ATIVA | C | **Completa** em `base.css:279` | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T007 | `style/base.css:279` | media query | `transition:none;` | SUPRESSÃO RM | N/A | N/A | REGRA DE SUPRESSÃO — efeito associado ainda requer validação runtime |
| T008 | `style/components.css:68` | `.openrouter-usage-bar span` | `transition:width .3s ease;` | TRANSIÇÃO ATIVA | P | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T009 | `style/components.css:81` | `button` | `transition:background 0.15s, color 0.15s, transform 0.05s;` | TRANSIÇÃO ATIVA | C | Ausente nesta regra; suprimida pela posterior | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T010 | `style/components.css:119` | `.modal-overlay` | `transition:opacity 0.2s ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T011 | `style/components.css:241` | `.cat-view-toggle::before` | `transition:left 240ms cubic-bezier(.32,.72,0,1),width 240ms cubic-bezier(.32,.72,0,1),height 240ms cubic-bezier(.32,.72,0,1),background-color 240ms ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T012 | `style/components.css:634` | `.fab-add` | `transition:transform 0.15s ease, background 0.2s ease, color 0.2s ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T013 | `style/components.css:888` | `.card-lancamento` | `transition: background 0.15s;` | TRANSIÇÃO ATIVA | C | Ausente nesta regra | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T014 | `style/components.css:991` | `.btn-action` | `transition: background 0.1s, color 0.1s;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T015 | `style/components.css:1086` | `.log-actions button` | `transition:background 0.15s, border-color 0.15s;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T016 | `style/dashboard-chat.css:76` | `.dash-segmented-pill` | `transition:transform 260ms cubic-bezier(.23,1,.32,1);` | TRANSIÇÃO ATIVA | C | **Completa** em `:79-81` | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T017 | `style/dashboard-chat.css:80` | `#dashFilterShell .dash-segmented-pill` | `transition:none;` | SUPRESSÃO RM | N/A | regra explícita de supressão | REGRA DE SUPRESSÃO — efeito associado ainda requer validação runtime |
| T018 | `style/dashboard-chat.css:507` | `.dash-expand-btn` | `transition:background 0.15s,color 0.15s;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T019 | `style/dashboard-chat.css:610` | `.dash-part-mini-bar::before` | `transition:width 0.3s ease-out;` | TRANSIÇÃO ATIVA | P | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T020 | `style/dashboard-chat.css:711` | `.dash-goal-bar::before` | `transition:width 0.3s ease-out;` | TRANSIÇÃO ATIVA | P | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T021 | `style/dashboard-chat.css:757` | `.dash-metric` | `transition:transform 0.15s,box-shadow 0.15s;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T022 | `style/dashboard-chat.css:902` | `.quote-fetch-button .fi` | `transition:transform .3s ease;` | TRANSIÇÃO ATIVA | C | **Parcial**: guarda de `:913` cobre só `.is-loading` | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T023 | `style/layout.css:69` | cards de saldo (mobile) | `transition:transform .16s ease, box-shadow .16s ease;` | TRANSIÇÃO ATIVA | C/I | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T024 | `style/layout.css:194` | `.beta-icon-button` | `transition:transform .14s cubic-bezier(.23,1,.32,1),background .14s ease,color .14s ease,border-color .14s ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T025 | `style/layout.css:254` | `.mobile-bottom-nav button` | `transition:transform 180ms cubic-bezier(.23,1,.32,1), background 180ms ease, box-shadow 180ms ease, color 180ms ease;` | TRANSIÇÃO ATIVA | C | Ausente nesta regra | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T026 | `style/layout.css:257` | `.mobile-bottom-nav button .nav-icon` | `transition:transform 180ms cubic-bezier(.23,1,.32,1), color 180ms ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T027 | `style/layout.css:277` | `.nav-search-floating` | `transition:transform 250ms cubic-bezier(.23,1,.32,1),opacity 250ms ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T028 | `style/layout.css:296` | `.mobile-bottom-nav.nav-hidden` | `transition: transform 250ms cubic-bezier(.23,1,.32,1);` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T029 | `style/layout.css:300` | `.mobile-bottom-nav:not(.nav-hidden)` | `transition: transform 250ms cubic-bezier(.23,1,.32,1);` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T030 | `style/layout.css:311` | `.nav-hidden ~ .fab-add`, `body.nav-hidden .fab-add` | `transition: bottom 250ms cubic-bezier(.23,1,.32,1);` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T031 | `style/layout.css:383` | `#viewProfile .profile-item-arrow` | `transition:transform .18s ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T032 | `style/features.css:96` | input monetário de conciliação | `transition: border-color 0.15s, box-shadow 0.15s;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T033 | `style/features.css:298` | `.feature-profile-switch` | `transition:.18s;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T034 | `style/features.css:299` | `.feature-profile-switch:after` | `transition:.18s;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T035 | `style/features.css:382` | barra de orçamento | `transition: width 0.3s ease;` | TRANSIÇÃO ATIVA | P | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T036 | `style/features.css:438` | `.block-toggle-slider` | `transition:background .2s ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T037 | `style/features.css:439` | `.block-toggle-slider::after` | `transition:transform .2s ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T038 | `style/features.css:447` | `.block-pin-actions .btn-pin` | `transition:background .2s;` | TRANSIÇÃO ATIVA | I | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T039 | `style/features.css:463` | `.block-pill` | `transition:all .2s ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T040 | `style/features.css:475` | `.circle` | `transition:left .3s ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T041 | `style/features.css:542` | `.card-hero-track.is-dragging .card-hero-slide` | `transition:none;` | SEM INTERPOLAÇÃO | N/A | N/A (supressão durante arraste) | SEM EFEITO DE TRANSIÇÃO nesta regra |
| T042 | `style/features.css:551` | `.card-hero-slide` | `transition:transform .5s cubic-bezier(.16,1,.3,1),filter .5s ease,opacity .5s ease,box-shadow .5s ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T043 | `style/features.css:583` | `.card-hero-dots button` | `transition:width .2s ease,background .2s ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T044 | `style/features.css:704` | `button` | `transition:transform var(--v1616-fast) var(--v1616-ease),background-color var(--v1616-fast) ease,border-color var(--v1616-fast) ease,box-shadow var(--v1616-fast) ease,color var(--v1616-fast) ease;` | TRANSIÇÃO ATIVA | C | **Completa** para `button`; parcial para seletores mais específicos | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T045 | `style/features.css:712` | `.card-lancamento` | `transition:background-color var(--v1616-fast) ease,border-color var(--v1616-fast) ease,transform var(--v1616-fast) var(--v1616-ease);` | TRANSIÇÃO ATIVA | C | **Completa** em `:819` | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T046 | `style/features.css:719` | `.cat-row` | `transition:opacity var(--v1616-fast) ease,transform var(--v1616-fast) var(--v1616-ease);` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T047 | `style/features.css:758` | `.avatar-option` | `transition:border-color .2s,transform .1s;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T048 | `style/features.css:771` | `.mobile-bottom-nav::before` | `transition:transform 220ms var(--v1616-ease),width 220ms var(--v1616-ease),background-color 220ms ease,box-shadow 220ms ease;` | TRANSIÇÃO ATIVA | C | **Completa** em `:819` | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T049 | `style/features.css:772` | `.mobile-bottom-nav button` | `transition:color 220ms ease,transform 160ms var(--v1616-ease);` | TRANSIÇÃO ATIVA | C | **Inconclusiva/Parcial** (`:819` usa seletor `button`, menos específico) | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T050 | `style/features.css:819` | media query | `transition:none;` | SUPRESSÃO RM | N/A | N/A | REGRA DE SUPRESSÃO — efeito associado ainda requer validação runtime |
| T051 | `style/features.css:821` | `.toolbar .quick-action` | `transition:background .16s ease,color .16s ease,border-color .16s ease,transform .16s ease;` | TRANSIÇÃO ATIVA | C | **Parcial/Inconclusiva** | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T052 | `style/features.css:1006` | `.filter-choice-sheet` / `.open` | `transition:none;` | SEM INTERPOLAÇÃO | C | N/A (já sem interpolação) | SEM EFEITO DE TRANSIÇÃO nesta regra |
| T053 | `style/features.css:1021` | `.filter-choice-sheet.open` | `transition:none;` | SEM INTERPOLAÇÃO | C | sem interpolação; estado aberto usa transição desativada | SEM EFEITO DE TRANSIÇÃO nesta regra |
| T054 | `style/features.css:4653` | `#viewInicio .inicio-budget-track i` | `transition:width .25s ease;` | TRANSIÇÃO ATIVA | P | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T055 | `style/features.css:5100` | `.profile-heading-logout` | `transition:background .18s ease,color .18s ease,border-color .18s ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T056 | `style/features.css:5131` | `#universalPeriodBar.is-collapsed .period-bar-body` | `transition:grid-template-rows .3s ease,opacity .3s ease,visibility 0s linear .3s;` | TRANSIÇÃO ATIVA | C | **Parcial/Inconclusiva**: `:5160` tem seletor menos específico | ACHADO — movimento observado sob reduce |
| T057 | `style/features.css:5139` | `.period-bar-chevron` | `transition:transform .2s ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T058 | `style/features.css:5158` | `.period-bar-body` | `transition:grid-template-rows .3s ease,opacity .3s ease,visibility 0s linear 0s;` | TRANSIÇÃO ATIVA | C | **Completa** em `:5160` | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T059 | `style/features.css:5160` | media query | `transition:none;` | SUPRESSÃO RM | N/A | N/A | REGRA DE SUPRESSÃO — efeito associado ainda requer validação runtime |
| T060 | `style/features.css:5721` | card total de investimentos | `transition:height .3s ease,max-height .3s ease;` | TRANSIÇÃO ATIVA | I | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T061 | `style/features.css:6221` | `.institution-menu` | `transition:transform .18s ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T062 | `style/features.css:7064` | `.goal-card-v2-btn` | `transition: transform .15s ease, background-color .15s ease, border-color .15s ease;` | TRANSIÇÃO ATIVA | C | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T063 | `style/features.css:7351` | `.invest-box`, `.asset-card` | `transition: transform .18s ease, opacity .18s ease, box-shadow .18s ease, border-color .18s ease;` | TRANSIÇÃO ATIVA | C | **Completa** em `:7444` | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T064 | `style/features.css:7448` | `.invest-grid > .invest-box`, `.invest-grid > .asset-card`, `.drag-placeholder` | `transition: none;` | SUPRESSÃO RM | N/A | regra explícita de supressão | REGRA DE SUPRESSÃO — efeito associado ainda requer validação runtime |
| T065 | `style/features.css:7696` | `.credit-card-limit-track > span` | `transition:width .25s ease;` | TRANSIÇÃO ATIVA | P | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |
| T066 | `style/features.css:7818` | `#authDiagnosticOverlay` | `transition:opacity 0.2s ease;` | TRANSIÇÃO ATIVA | C (ferramenta) | Ausente | INCONCLUSIVO — declaração identificada; cenário runtime/preservação funcional não comprovados |

### 18.2 Resultado da normalização

- **66/66 declarações identificadas e individualizadas** com ID, arquivo e linha.
- As ocorrências de supressão `transition:none` foram separadas das transições ativas; não devem ser contadas como animações adicionais.
- **Um ACHADO runtime diretamente associado a uma declaração desta matriz:** T056 — `#universalPeriodBar.is-collapsed .period-bar-body`, cuja transição de 0,3 s foi observada persistindo sob `reduce` (R02).
- As demais transições ativas ficam **INCONCLUSIVAS** até evidência runtime por seletor/estado; a ausência de regra de supressão não prova, sozinha, execução no cenário. Regras de supressão são evidência estática favorável, mas não recebem CONFORME sem validar preferência, cascata, estado e preservação funcional.
- T017 e T064 são supressões Reduced Motion, não efeitos animados.
- T052 e T053 são regras de estado do submodal com `transition:none`; não constituem movimento interpolado.
- A matriz descreve as 66 ocorrências `transition:` e **não substitui** o inventário de `@keyframes`, `animation`, Web Animations API, Chart.js, scroll suave ou transições inline JS.

### 18.3 Limites e próximos passos

1. Validar runtime das transições ativas prioritárias, começando por deslocamentos/expansões (gaveta, navegação, painel, carrossel, barra de período) e depois feedback visual/cores/barras.
2. Confirmar a cascata efetiva das regras abrangentes de `features.css:819`, especialmente botões e quick-actions, sem presumir que seletor menos específico as suprime.
3. Avaliar a alternativa estática e preservação funcional para cada transição funcional; movimento não pode ser a única forma de comunicar estado.
4. Atualizar cada ID somente com nova evidência ligada ao SHA e cenário observados. Não alterar CSS/HTML/JS de produção nesta branch.

**Veredito:** normalização documental das 66 ocorrências concluída. Não significa 66 animações, nem conformidade global Reduced Motion. Não houve alteração de produção, execução de testes ou workflow nesta etapa.
