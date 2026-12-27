# LIVRO-CAIXA — Referência de Variáveis CSS e Temas

Este documento descreve **os tokens CSS efetivamente existentes** após a padronização da nomenclatura. Ele cobre:

- convenção de nomes;
- inventário com nome, finalidade, origem e escopo;
- as cinco variantes claras e as cinco escuras;
- aliases removidos/mantidos;
- regras para criar novos tokens;
- exemplos atualizados de criação de temas.

A referência é o CSS do repositório local. Se este documento e o código divergirem, **o código atual prevalece**.

> **Classificação (reconciliação F1.5 em 20/11/2026; auditoria C.1 em 21/11/2026):** referência/especificação de tokens e temas — não é relatório de implementação nem evidência de aprovação de redesign. O inventário foi confrontado com o código e com uma auditoria runtime somente leitura no HEAD `95b92c6` (11/11 views, 78/78 nós, 15/15 breakpoints de largura, 10 temas — ver §8). A coleta técnica de consumidores de `--accent` existe no pacote C.4; o que permanece bloqueado é a **aprovação independente** dessa coleta, não sua execução.

## Estado de atualização (conferência factual 27/12/2026)

- Tokens canônicos residem em `style/themes.css` e são consumidos por `style/*.css`.
- Ordem CSS carregada no `index.html` atual: `themes`, `base`, `components`, `layout`, `features`, `period-selector`, `dashboard-chat`.
- Não existem `style/tokens.css` nem `style/tokens-typography.css` no estado atual.
- Contadores/consumidores/inventários abaixo são referência histórica/auditada do recorte citado; revalidar antes de usar como fato operacional.

## Sumário

- [1. Convenção de nomenclatura](#1-convenção-de-nomenclatura)
  - [1.1 Identidade visual](#11-identidade-visual)
  - [1.2 Tokens semânticos](#12-tokens-semânticos)
  - [1.3 Tokens de superfície](#13-tokens-de-superfície)
  - [1.4 Tipografia](#14-tipografia)
  - [1.5 Geometria, foco e sombras](#15-geometria-foco-e-sombras)
  - [1.6 Tokens de ação/componentes](#16-tokens-de-acaocomponentes)
  - [1.7 Classificação de propriedades por origem](#17-classificação-de-propriedades-por-origem)
  - [1.8 Pareamento entre foreground e superfície](#18-pareamento-entre-foreground-e-superfície)
- [2. Inventário completo (pós-migração)](#2-inventário-completo-pós-migração)
  - [2.1 Tipografia](#21-tipografia)
  - [2.2 Superfície, papel e texto](#22-superfície-papel-e-texto)
  - [2.3 Identidade visual](#23-identidade-visual)
  - [2.4 Estados semânticos](#24-estados-semânticos)
  - [2.5 Header](#25-header)
  - [2.6 Ações e controles](#26-ações-e-controles)
  - [2.7 On-solid, overlay, shadow, swatch e foco](#27-on-solid-overlay-shadow-swatch-e-foco)
  - [2.8 Gráficos e paleta fixa do dashboard](#28-gráficos-e-paleta-fixa-do-dashboard)
  - [2.9 Componentes e locais](#29-componentes-e-locais)
- [3. Temas](#3-temas)
  - [3.1 Claras](#31-claras)
  - [3.2 Escuras](#32-escuras)
  - [3.3 Regra de sobrescrita](#33-regra-de-sobrescrita)
- [4. Aliases e compatibilidade](#4-aliases-e-compatibilidade)
  - [4.1 Aliases removidos](#41-aliases-removidos)
  - [4.2 Nomes preservados intencionalmente](#42-nomes-preservados-intencionalmente)
  - [4.3 Aliases temporários](#43-aliases-temporários)
- [5. Governança: criar tokens novos](#5-governança-criar-tokens-novos)
- [6. Exemplos de criação de tema](#6-exemplos-de-criação-de-tema)
  - [6.1 Tema claro hipotético (ID 6)](#61-tema-claro-hipotético-id-6)
  - [6.2 Tema escuro hipotético (ID 6)](#62-tema-escuro-hipotético-id-6)
- [7. Ordem de carregamento e escopo](#7-ordem-de-carregamento-e-escopo)
- [8. Reconciliação runtime C.1 (21/11/2026)](#8-reconciliação-runtime-c1-21112026)

## 1. Convenção de nomenclatura

### 1.1 Identidade visual

Tokens que definem a aparência do produto, independentemente de estado:

- `--color-*` — cor-base da identidade (Verde/Vermelho/Dourado e suas versões `-subtle`).
- `--accent`, `--accent-to`, `--accent-rgb` — cor principal e escala de gradiente/mistura. `--accent` pode ser usado como texto, ícone, indicador, estado ativo, fundo ou decoração; o contraste depende do consumidor.
- `--header-*` — chrome do cabeçalho, incluindo `--header-foreground` para texto sobre o gradiente.

Regra: tokens de identidade **não** devem ser usados como status semântico.

### 1.2 Tokens semânticos

Descrevem significado, não cor fixa:

- `--success`, `--danger`, `--warning`, `--info`;
- `--success-subtle`, `--danger-subtle`, `--warning-subtle`, `--info-subtle` — fundos suaves;
- `--success-foreground`, `--danger-foreground`, `--warning-foreground`, `--info-foreground` — texto/ícone sobre fundo sólido ou contraste forte;
- `--accent-foreground` — texto/ícone apropriado ao `--accent`; não é foreground automático de `--surface-accent`;
- `--on-solid` — texto sobre qualquer fundo sólido (accent, success, danger, warning ou ações coloridas).

### 1.3 Tokens de superfície

- `--paper`, `--paper-2` — fundos de página/seções;
- `--surface`, `--surface-raised` — superfícies principais/elevadas;
- `--surface-accent` — superfície com tom de accent; não define foreground implícito, e o par precisa ser validado;
- `--line` — contorno/divisória;
- `--ink`, `--ink-soft` — texto principal/secundário;
- `--hover-soft` — camada neutra de hover/seleção.

### 1.4 Tipografia

- `--font-family-ui` — família tipográfica principal;
- `--font-size-*` — escala tipográfica;
- `--font-weight-*` — pesos;
- `--line-height-*` — espaçamento vertical.

Adoção inicial: a escala vem sendo incorporada de forma gradual, sem substituir indiscriminadamente valores existentes.

- `--font-size-caption`, `--font-size-small`, `--font-size-body`, `--font-size-title`, `--line-height-body` e `--font-weight-semibold` já possuem consumidores.
- `--font-size-heading`, `--line-height-tight`, `--font-weight-regular`, `--font-weight-medium` e `--font-weight-bold` seguem sem consumidores.
- Intermediários e pesos superiores (`650`, `750`, `800`, `850`, `900`) e valores compactos (`9px`, `11px`, etc.) são preservados quando representam controles, ícones, financeiro ou hierarquia específica.
- Famílias alternativas (`Open Sans` sem 500/800, por exemplo) e `clamp()`/`media queries` não são substituídos automaticamente.

### 1.5 Geometria, foco e sombras

- `--radius-xs`, `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-xl`, `--radius-2xl`, `--radius-pill`;
- `--shadow-color` — **cor** usada pelas sombras, não a geometria;
- `--shadow-sm`, `--shadow-md`, `--shadow-lg`, `--shadow-overlay` — geometria/intensidade. `--shadow-color` descreve só a tinta;
- `--overlay-color` — fundo de camadas modais;
- `--z-modal`, `--z-fab` — níveis de camadas.

### 1.6 Tokens de ação/componentes

Formato:

```css
--action-{nome}-{propriedade}
```

Sufixos aprovados:

- `-foreground` — texto/ícone;
- `-background` — fundo sólido;
- `-background-subtle` — fundo suave;
- `-background-hover` — fundo sólido em hover;
- `-border` — borda;
- `-border-hover` — borda em hover/foco.

Ações existentes:

- `finalize` / `unarchive` — finalizar e arquivar/desarquivar;
- `delete` — ação destrutiva;
- `yield` — rendimento;
- `accent` — ação com a cor de accent.

Regra crítica: **cada ação foi separada por propriedade**, não por um único token genérico.

`--action-border` genérico foi preservado e é a borda padrão de ações não específicas.

### 1.7 Classificação de propriedades por origem

As propriedades abaixo **não são tokens globais de tema**. A origem e a finalidade determinam como elas devem ser usadas e documentadas.

#### 1.7.1 Propriedade local definida por CSS (seletor de tema)

| Propriedade | Origem | Definição | Finalidade | Escopo |
|---|---|---|---|---|
| `--theme-swatch` | Seletores CSS em `style/themes.css` | `.light-theme-option[data-theme="N"]` / `.dark-theme-option[data-theme="N"]` | Cor de amostra do botão de tema no seletor | Local do botão/seletor de tema |

Não é injetada por JavaScript; o JavaScript apenas ativa `aria-pressed`/seleção.

#### 1.7.2 Propriedades dinâmicas de execução (runtime/inline)

| Propriedade | Finalidade | Onde é aplicada | Quem define/atualiza | Tempo de execução / injeção | Escopo |
|---|---|---|---|---|---|
| `--category-color` | Cor de categoria vinda dos dados | `.cat-row`, `.cat-bar`, `.card-category`, seletor/listas de categorias | Templates JS em `js/18-render-core.js`, `js/20-dashboard.js`; consumida em `style/layout.css` e `style/components.css` | Injetada em `style="--category-color:..."` durante o render | Escopo local do elemento renderizado |
| `--dash-pill-i` | Posição da pílula indicadora do filtro segmentado de período do Dashboard | `.dash-segmented-pill` | `index.html` (base) e `js/20-dashboard.js` (`setProperty`) | Atualizada em tempo de execução; traduzida em `translateX` no CSS | Local à pílula do filtro segmentado |
| `--nav-indicator-x` | Posição do indicador da bottom nav | `.mobile-bottom-nav::before` | `js/00-bootstrap.js` (`updateNavIndicator`) com inicialização em CSS | Atualizada em tempo de execução; transformada em `translateX` | Local à bottom nav |
| `--pill-left` | Posição horizontal da pílula do alternador de visualização | `.cat-view-toggle::before` | `js/18-render-core.js` (`updateCatViewPill`) | Medida em runtime (`getBoundingClientRect`) | Local ao alternador |
| `--pill-width` | Largura da pílula do alternador | `.cat-view-toggle::before` | `js/18-render-core.js` | Medida em runtime | Local ao alternador |
| `--pill-height` | Altura da pílula do alternador | `.cat-view-toggle::before` | `js/18-render-core.js` | Medida em runtime | Local ao alternador |
| `--share` | Percentual preenchido das barras de distribuição patrimônio | `.dash-part-mini-bar::before` | `js/20-dashboard.js` (render do dashboard) | Injetada em `style="--share:..."` durante o render | Local ao elemento da barra |
| `--pct` | Percentual preenchido das barras de meta | `.dash-goal-bar` | `js/20-dashboard.js` (render do dashboard) | Injetada em `style="--pct:..."` durante o render | Local ao elemento da barra |
| `--bar-color` | Cor do preenchimento das barras | `.dash-part-mini-bar::before`, `.dash-goal-bar` | `js/20-dashboard.js`; consumida em `style/dashboard-chat.css` | Injetada em `style="--bar-color:..."`; aceita `var(--accent)` / `var(--color-green)` ou cor direta | Local ao elemento da barra |

#### 1.7.3 Tokens auxiliares globais

| Token | Origem | Definição | Finalidade | Escopo |
|---|---|---|---|---|
| `--v1616-ease` | `style/features.css` | `:root { --v1616-ease: cubic-bezier(.23,1,.32,1); }` | Curva de easing das transições | Global auxiliar (não é cor) |
| `--v1616-fast` | `style/features.css` | `:root { --v1616-fast: 180ms; }` | Duração base de microtransições | Global auxiliar (não é cor) |

#### 1.7.4 Tokens de tema/controle

| Token | Origem | Finalidade |
|---|---|---|
| `--toggle-active-bg` | Definido em `body` e redefinido em `body.dark-mode` | Fundo do controle ativo |
| `--toggle-active-border` | Idem | Borda ativa |
| `--toggle-active-foreground` | Idem | Texto/ícone do controle ativo |

Não são propriedades injetadas por JavaScript.

Não criar variáveis roll-out globais para estados transitórios; quando um elemento resolve dinamicamente, use um nome local/runtime como `--nav-indicator-x`, não um token de tema.

#### 1.7.5 Tokens locais do formulário de conta/fatura (`.bill-form-sheet`)

O bloco `.bill-form-sheet` (`style/features.css`) define um conjunto local de aliases para o formulário de nova conta/fatura. Eles não são tokens globais de tema e não devem ser sobrescritos fora desse componente.

| Token local | Valor/origem | Finalidade |
|---|---|---|
| `--bill-bg` | `var(--paper)` | Fundo do formulário |
| `--bill-surface` | `color-mix(in srgb, var(--surface) 92%, var(--paper))` | Superfície do formulário |
| `--bill-surface-accent` | `var(--accent-subtle)` | Superfície com destaque |
| `--bill-text` | `var(--ink)` | Texto principal |
| `--bill-text-secondary` | `var(--ink-soft)` | Texto secundário |
| `--bill-value` | `var(--ink)` | Valor monetário |
| `--bill-placeholder` | `color-mix(in srgb, var(--ink) 35%, transparent)` | Placeholder |
| `--bill-border` | `var(--line)` | Borda |
| `--bill-accent` | `var(--accent)` | Destaque |
| `--bill-accent-foreground` | `var(--accent-foreground)` | Texto sobre destaque |
| `--bill-status-bg` | `var(--accent-subtle)` | Fundo de status |
| `--bill-status-text` | `var(--accent)` | Texto de status |
| `--bill-status-border` | `var(--action-border)` | Borda de status |
| `--bill-shadow` | `var(--shadow-color)` | Cor da sombra |

**Observação sobre `--bill-shadow`:** o token referencia `--shadow-color`, que contém apenas a cor. Seu uso atual em `box-shadow` dentro de `.bill-form-sheet` é inválido por não conter geometria. A correção deverá reutilizar um token global de sombra já existente.

Escopo: local a `.bill-form-sheet`; consumido apenas dentro do próprio bloco em `style/features.css`.

### 1.8 Pareamento entre foreground e superfície

A existência de um token de foreground e de um token de superfície não garante que eles formem um par contrastante. O pareamento precisa ser definido e validado no consumidor.

| Token | Papel | Não presumir |
| --- | --- | --- |
| `--accent` | Cor de identidade usada em texto, ícone, indicador, estado ativo, fundo, borda e decoração | Que o contraste seja suficiente sobre qualquer superfície; o critério depende da função e do fundo real |
| `--accent-foreground` | Texto/ícone projetado para uso sobre `--accent` | Que seja automaticamente o foreground de `--surface-accent` |
| `--surface-accent` | Superfície com tom de accent | Que possua um foreground implícito; o par precisa ser escolhido e validado |
| `--header-foreground` | Texto projetado para o gradiente do cabeçalho | Que seja um foreground universal para qualquer superfície escura; o uso como candidato exige validação |

**Regra:** `--accent-foreground` sobre `--surface-accent` só é válido quando o par foi projetado e validado. Em temas escuros, `--accent-foreground` pode ser escuro porque foi definido para `--accent` claro, enquanto `--surface-accent` também é escuro; nesse caso, o par pode ter contraste insuficiente. A cascata pode substituir o par declarado; a validação deve usar o estilo computado do componente, não apenas os tokens da regra inicial.

O CSS atual já usa `--surface-accent` com `--header-foreground` em `body:not(.dark-mode) .nav-tab.active` (`style/layout.css:546`). Isso é um precedente de uso, não uma regra universal: cada componente deve ser validado no contexto em que aparece.

---

## 2. Inventário completo (pós-migração)

"Root" = valor neutro inicial em `:root`. "Body" = definido em `body` para resolver `var(--accent)` com o valor cascata do tema. "Tema" = sobrescrito por um bloco de tema.

### 2.1 Tipografia

| Token | Valor | Escopo/origem | Uso |
|---|---|---|---|
| `--font-family-ui` | `'Plus Jakarta Sans',sans-serif` | `:root`, `style/themes.css` | Família principal |
| `--font-size-caption` | `10px` | `:root` | Microtexto/legendas; `.history-quote` (`style/features.css`) |
| `--font-size-small` | `12px` | `:root` | Texto secundário/auxiliares; `.export-preview-sub` (`style/base.css`), `.feature-profile-intro`, `.profile-heading-integrated p`, `.profile-group-title` (`style/features.css`) |
| `--font-size-body` | `13px` | `:root` | Texto padrão; `.period-active-label` (`style/components.css`), `.analysis-card-body` (`style/features.css`) |
| `--font-size-title` | `18px` | `:root` | Títulos; `.profile-heading-integrated h2` (`style/features.css`) |
| `--font-size-heading` | `27px` | `:root` | Heading grande; sem consumidor até nova validação |
| `--font-weight-regular` | `400` | `:root` | Peso normal; sem consumidor |
| `--font-weight-medium` | `500` | `:root` | Peso médio; sem consumidor |
| `--font-weight-semibold` | `600` | `:root` | Semibold; `.history-quote` (`style/features.css`) |
| `--font-weight-bold` | `700` | `:root` | Bold; sem consumidor |
| `--line-height-tight` | `1.15` | `:root` | Compacto; sem consumidor |
| `--line-height-body` | `1.5` | `:root` | Corpo/multilinha; `.feature-profile-intro`, `.analysis-card-body` (`style/features.css`) |

### 2.2 Superfície, papel e texto

| Token | Valor | Escopo/origem | Uso |
|---|---|---|---|
| `--paper` | Root `#F8F7F2`; tema sobrescreve | `:root` + temas/body.dark | Fundo de página |
| `--paper-2` | Root `#F0F0EA`; tema sobrescreve | `:root` + temas/body.dark | Fundo terciário |
| `--surface` | Root `#FFFEFA`; tema sobrescreve | `:root` + temas/body.dark | Superfície principal |
| `--surface-raised` | Root `#FCFDF9`; tema sobrescreve | `:root` + temas/body.dark | Superfície elevada |
| `--surface-accent` | Root `#18382C`; tema sobrescreve | `:root` + temas/body.dark | Superfície com accent; requer foreground validado |
| `--ink` | Root `#19352A`; tema sobrescreve | `:root` + temas/body.dark | Texto principal |
| `--ink-soft` | Root `#66746B`; tema sobrescreve | `:root` + temas/body.dark | Texto secundário |
| `--line` | Root `#E1E1D9`; tema sobrescreve | `:root` + temas/body.dark | Bordas/divisórias |
| `--hover-soft` | Root `rgba(0,0,0,0.03)`; tema sobrescreve | `:root` + temas/body.dark | Hover/seleção neutra |

### 2.3 Identidade visual

| Token | Valor | Escopo/origem | Uso |
|---|---|---|---|
| `--color-green` | Root `#327957`; tema sobrescreve | `:root` + temas | Cor verde-base |
| `--color-green-subtle` | Root `#E7EFE8`; tema sobrescreve | `:root` + temas | Verde suave |
| `--color-red` | Root `#B3432B`; tema sobrescreve | `:root` + temas | Vermelho-base |
| `--color-red-subtle` | Root `#F3E2DC`; tema sobrescreve | `:root` + temas | Vermelho suave |
| `--color-gold` | Root `#B89034`; tema sobrescreve | `:root` + temas | Dourado |
| `--color-gold-subtle` | Root `#F2E8D0`; tema sobrescreve | `:root` + temas | Dourado suave |
| `--gold-rgb` | Root `184,144,52`; tema sobrescreve | `:root` + temas | RGB dourado para `color-mix` |
| `--accent` | Root `#327957`; tema sobrescreve | `:root` + temas/body | Accent principal; uso textual/visual depende do consumidor |
| `--accent-rgb` | Root `50,121,87`; tema sobrescreve | `:root` + temas/body.dark | RGB accent |
| `--accent-to` | Root `#3A8A62`; tema sobrescreve | `:root` + temas/body.dark | Accent secundário (gradiente) |
| `--accent-foreground` | Root `#FFFEF9`; tema sobrescreve | `:root` + temas/body.dark | Texto sobre `--accent`; não presumir sobre `--surface-accent` |
| `--accent-subtle` | Root `#E8F2EB`; tema sobrescreve | `:root` + temas/body.dark | Fundo accent suave |

### 2.4 Estados semânticos

| Token | Valor | Escopo/origem | Uso |
|---|---|---|---|
| `--success` | Root `#1F6F45`; dark `#7AD3A3` | `:root` + body.dark | Sucesso/positivo |
| `--success-subtle` | Root `#E7F3EA`; dark `#183C2E` | `:root` + body.dark | Fundo de sucesso |
| `--success-foreground` | Root `#F5FBF6`; dark `#0E2018` | `:root` + body.dark | Texto sobre sucesso sólido |
| `--danger` | Root `#B3432B`; dark `#F0785E` | `:root` + body.dark | Erro/negativo/excedido |
| `--danger-subtle` | Root `#F7E8E4`; dark `#3B2420` | `:root` + body.dark | Fundo de perigo |
| `--danger-foreground` | Root `#F8F0EC`; dark `#1A0D0A` | `:root` + body.dark | Texto sobre perigo sólido |
| `--warning` | Root `#A65A17`; dark `#E4BC62` | `:root` + body.dark | Alerta/atenção |
| `--warning-subtle` | Root `#F8ECD9`; dark `#3A301B` | `:root` + body.dark | Fundo de alerta |
| `--warning-foreground` | Root `#1A1408` | `:root` + body.dark | Texto sobre alerta sólido |
| `--warning-rgb` | Root `166,90,23`; dark `228,188,98` | `:root` + body.dark | RGB warning |
| `--info` | Root `#246E8A`; dark `#80C9E0` | `:root` + body.dark | Informação neutra |
| `--info-subtle` | Root `#E5EEF3`; dark `#1D3240` | `:root` + body.dark | Fundo de informação |
| `--info-foreground` | Root `#EFF7FA`; dark `#0B1F2B` | `:root` + body.dark | Texto sobre info sólido |

### 2.5 Header

| Token | Valor | Escopo/origem | Uso |
|---|---|---|---|
| `--header-from` | Root `#153429`; tema sobrescreve | `:root` + temas | Início do gradiente |
| `--header-to` | Root `#1D3B30`; tema sobrescreve | `:root` + temas | Fim do gradiente |
| `--header-foreground` | Root `#F9F8F3`; tema sobrescreve | `:root` + temas | Texto do header; candidato para superfícies escuras, não foreground universal; exige validação |
| `--header-control-bg` | Root `rgba(9,30,21,.42)`; tema sobrescreve | `:root` + temas | Fundo de controle no header |

### 2.6 Ações e controles

| Token | Definição | Escopo | Uso |
|---|---|---|---|
| `--action-border` | Root `#C9D9CC`; dark usa `color-mix(accent 35%, var(--line))` | `:root` + body.dark | Borda padrão de ações |
| `--action-finalize-foreground` | `var(--color-green)` | body | Texto/ícone finalizar |
| `--action-finalize-background` | `color-mix(var(--color-green) 10%, var(--surface))` | body | Fundo sutil finalizar |
| `--action-finalize-background-hover` | `color-mix(var(--color-green) 24%, var(--surface))` | body | Fundo hover finalizar |
| `--action-finalize-border` | `color-mix(var(--color-green) 28%, var(--line))` | body | Borda finalizar |
| `--action-finalize-border-hover` | `color-mix(var(--color-green) 55%, var(--line))` | body | Borda hover finalizar |
| `--action-unarchive-foreground` | `var(--color-gold)` | body | Texto/ícone desarquivar |
| `--action-unarchive-background` | `color-mix(var(--color-gold) 10%, var(--surface))` | body | Fundo sutil desarquivar |
| `--action-unarchive-background-hover` | `color-mix(var(--color-gold) 24%, var(--surface))` | body | Fundo hover desarquivar |
| `--action-unarchive-border` | `color-mix(var(--color-gold) 28%, var(--line))` | body | Borda desarquivar |
| `--action-unarchive-border-hover` | `color-mix(var(--color-gold) 55%, var(--line))` | body | Borda hover desarquivar |
| `--action-delete-foreground` | `var(--color-red)` | body | Texto/ícone excluir |
| `--action-delete-background` | `var(--color-red)` | body | Fundo sólido excluir |
| `--action-delete-background-subtle` | `color-mix(var(--color-red) 10%, var(--surface))` | body | Fundo sutil excluir |
| `--action-delete-border` | `color-mix(var(--color-red) 28%, var(--line))` | body | Borda excluir |
| `--action-yield-background` | `var(--color-gold)` | body | Fundo rendimento |
| `--action-accent-foreground` | `var(--accent)` | body | Texto/ícone accent |
| `--action-accent-background` | `color-mix(var(--accent) 10%, var(--surface))` | body | Fundo sutil accent |
| `--action-accent-background-subtle` | `color-mix(var(--accent) 12%, transparent)` | body | Fundo extra-sutil accent |
| `--action-accent-border` | `color-mix(var(--accent) 28%, var(--line))` | body | Borda accent |
| `--control-hover-bg` | Root `var(--surface)`; dark `var(--surface-accent)` | body/body.dark | Fundo hover controle |
| `--control-hover-border` | Root `var(--line)`; dark `var(--accent)` | body/body.dark | Borda hover controle |
| `--control-hover-foreground` | Root `var(--ink)`; dark `var(--ink)` | body/body.dark | Texto hover controle |
| `--toggle-active-bg` | `var(--accent)` | body/body.dark | Fundo controle ativo |
| `--toggle-active-foreground` | Root `var(--accent-foreground)`; dark idem | body/body.dark | Texto ativo |
| `--toggle-active-border` | `var(--accent)` | body/body.dark | Borda ativa |

### 2.7 On-solid, overlay, shadow, swatch e foco

| Token | Valor | Escopo/origem | Uso |
|---|---|---|---|
| `--on-solid` | Root `#FFFFFF`; tema sobrescreve | `:root` + temas/body.dark | Texto sobre fundo sólido |
| `--overlay-color` | Root `rgba(0,0,0,0.65)`; tema sobrescreve | `:root` + temas | Overlay de modais |
| `--shadow-color` | Root `rgba(20,48,36,.08)`; tema sobrescreve | `:root` + temas/body.dark | Cor das sombras |
| `--shadow-sm` | `0 1px 3px var(--shadow-color)` | `:root` | Sombra pequena; `.balance-card` (`style/base.css`), `.feature-profile-switch:after` (`style/features.css`) |
| `--shadow-md` | `0 4px 14px var(--shadow-color)` | `:root` | Sombra média; `.fab-add`, `.log-card` (`style/components.css`) |
| `--shadow-lg` | `0 18px 42px var(--shadow-color)` | `:root` | Sombra grande; `.auth-box` (`style/components.css`) |
| `--shadow-overlay` | `0 -18px 50px rgba(0,0,0,.28)` | `:root` | Sombra de overlay; `#panelExportFormat`, `#panelEntryHistory`, `#panelImport` (`style/features.css`) |
| `--theme-swatch` | por opção de tema, definida nos seletores em `style/themes.css` | `style/themes.css` | Cor do swatch do seletor |
| `--z-modal` | `1400` | `:root` | Camada modal |
| `--z-fab` | `1300` | `:root` | Camada FAB |

### 2.8 Gráficos e paleta fixa do dashboard

Não são sobrescritos pelos temas.

| Token | Valor | Uso |
|---|---|---|
| `--dash-flow-income` | `#3E9B6E` | Fluxo de entrada |
| `--dash-flow-expense` | `#C2553B` | Fluxo de saída |
| `--dash-flow-patrimony` | `#B08D3E` | Patrimônio |

### 2.9 Componentes e locais

As propriedades dinâmicas de execução estão descritas na seção **1.7.2** (`--category-color`, `--dash-pill-i`, `--nav-indicator-x`, `--pill-left`, `--pill-width`, `--pill-height`, `--share`, `--pct`, `--bar-color`). Os aliases locais do formulário de conta/fatura (`.bill-form-sheet`) estão descritos na seção **1.7.5**.

| Token | Valor/função | Escopo | Uso |
|---|---|---|---|
| `--v1616-ease` | `cubic-bezier(.23,1,.32,1)` | `style/features.css` (`:root`) | Curva de transição |
| `--v1616-fast` | `180ms` | `style/features.css` (`:root`) | Duração base |
| `--radius-xs` | `8px` | `:root` | Raio pequeno |
| `--radius-sm` | `11px` | `:root` | Raio pequeno |
| `--radius-md` | `14px` | `:root` | Raio médio |
| `--radius-lg` | `15px` | `:root` | Raio grande |
| `--radius-xl` | `18px` | `:root` | Raio extra |
| `--radius-2xl` | `24px` | `:root` | Raio maior |
| `--radius-pill` | `999px` | `:root` | Pílula |

---

## 3. Temas

Os blocos de tema **sobrescrevem** o `:root` por cascata:

```css
body:not(.dark-mode)[data-light-theme="N"] { ... }
body.dark-mode[data-dark-theme="N"] { ... }
```

**O tema escuro (`data-dark-theme="3"`) é a paleta base em `body.dark-mode`** — o bloco escuro padrão define os tokens escuros e não precisa de seletor exclusivo. Os dark themes 1, 2, 4 e 5 têm blocos adicionais.

### 3.1 Claras

| ID | Nome | Estratégia |
|---|---|---|
| 1 | Oliva | chrome creme + oliva escuro no accent/header; `--accent:#5F7A43`, `--color-green:#437A4E`, `--color-gold:#B08D3E`, `--on-solid:#F7FAF6` |
| 2 | Verde | palette default do `:root` (`--accent:#327957`) |
| 3 | Lima | verde-lima; `--accent:#40916C`, `--color-gold` e `--color-red` = `#90A955`, `--line: color-mix(...)` |
| 4 | Terracota | terracota; `--accent:#C66F50`, `--header-from:#8F4F3C`, `--surface-raised:#FFFBF5` |
| 5 | Laranja | laranja; `--accent:#E85002`, `--header-from:#C10801` |

### 3.2 Escuras

| ID | Nome | Estratégia |
|---|---|---|
| 1 | Oliva | grafite-quente + oliva claro; `--accent:#9DD08B`, `--color-green:#8FC596`, `--header-from:#111709` |
| 2 | Verde | grafite + verde neon `#22C55E` |
| 3 | Bege | **base de `body.dark-mode`** (`--accent:#C9A86A`) |
| 4 | Terracota | grafite quente + `#D08860` |
| 5 | Laranja | preto + laranja; `--accent:#E85002`, `--header-to:#C10801` |

### 3.3 Regra de sobrescrita

Ordem efetiva:

1. `:root` fornece o neutro;
2. `body` define ações/controles resolvidos com `var(--accent)`/`var(--line)`;
3. `body.dark-mode` sobrescreve a base escura;
4. `[data-dark-theme="N"]`/`[data-light-theme="N"]` sobrescreve só os tokens daquela paleta.

Se um token **não** aparece no bloco de tema, ele herda do `body.dark-mode` ou `:root`.

---

## 4. Aliases e compatibilidade

### 4.1 Aliases removidos

Os seguintes aliases redundantes foram eliminados porque todos os consumidores foram migrados:

- `--accent-soft`/`--accent-muted` → unificados em `--accent-subtle`. Não há dupla definição **no CSS ativo**. Os nomes antigos sobrevivem apenas em `style/features.css.bak:103,944`, que não é carregado e não deve ser reativado.

### 4.2 Nomes preservados intencionalmente

São nomes estáveis e **não** devem ser renomeados agora:

- `--ink`, `--ink-soft`, `--hover-soft`;
- `--gold-rgb`, `--accent-rgb`, `--warning-rgb`;
- `--header-from`, `--header-to`;
- `--dash-flow-income`, `--dash-flow-expense`, `--dash-flow-patrimony`;
- `--shadow-sm`, `--shadow-md`, `--shadow-lg`, `--shadow-overlay`.

### 4.3 Aliases temporários

Nenhum alias temporário foi mantido. Se um consumidor externo surgir no futuro, preferir migrá-lo em vez de recriar compatibilidade.

---

## 5. Governança: criar tokens novos

1. Prefira nomes semânticos (`--success-*`, `--surface-*`, `--action-*`).
2. Não use `-ink` nem `-soft` em propriedades novas; use `-foreground` e `-subtle`.
3. Não confunda identidade visual com estado semântico.
4. Não duplique tokens com mesma finalidade; reutilize/renameie.
5. Valores de tema: sobrescreva no bloco de tema; não crie cópia alternativa.
6. Variáveis transitórias/componentes: usar nomes locais como `--nav-indicator-x`, não tokens globais de tema.
7. Sombra: usar `--shadow-color` para cor; não colocar geometria como "color".
8. Ação: separar por propriedade (`foreground`/`background`/`background-subtle`/`background-hover`/`border`/`border-hover`), salvo quando o componente realmente não usa.

---

## 6. Exemplos de criação de tema

### 6.1 Tema claro hipotético (ID 6)

```css
body:not(.dark-mode)[data-light-theme="6"] {
  --paper: #FAF9F6;
  --paper-2: #EEEEE5;
  --ink: #31572C;
  --ink-soft: #3D7A5C;
  --line: color-mix(in srgb, #90A955 35%, #FAF9F6);
  --surface: #FFFFFF;
  --surface-raised: #F3F6EF;
  --surface-accent: #31572C;
  --accent: #40916C;
  --accent-rgb: 64,145,108;
  --accent-to: #4EA77B;
  --accent-foreground: #FAF9F6;
  --accent-subtle: color-mix(in srgb, #ECF39E 55%, #FAF9F6);
  --color-green: #357A57;
  --color-green-subtle: #F2F6C6;
  --color-gold: #90A955;
  --gold-rgb: 144,169,85;
  --color-gold-subtle: #F2F6C6;
  --header-from: #31572C;
  --header-to: #40916C;
  --header-foreground: #FAF9F6;
  --header-control-bg: rgba(49,87,44,.32);
  --action-border: color-mix(in srgb, var(--accent) 35%, var(--line));
}
```

Seletor:

```css
.light-theme-option[data-theme="6"] { --theme-swatch: #40916C; }
```

E `index.html`/`js/99-init.js`, seguindo o padrão dos IDs 1–5.

### 6.2 Tema escuro hipotético (ID 6)

```css
body.dark-mode[data-dark-theme="6"] {
  --paper: #000000;
  --paper-2: #121212;
  --surface: #121212;
  --surface-raised: #1A1A1A;
  --surface-accent: #2A1208;
  --ink: #F9F9F9;
  --ink-soft: #A7A7A7;
  --accent: #E85002;
  --accent-rgb: 232,80,2;
  --accent-to: #F16001;
  --accent-foreground: #FFFFFF;
  --accent-subtle: #4A1C08;
  --header-from: #000000;
  --header-to: #C10801;
  --header-foreground: #F9F9F9;
  --on-solid: #FFFFFF;
  --shadow-color: rgba(0,0,0,.45);
}
```

Seletor:

```css
.dark-theme-option[data-theme="6"] { --theme-swatch: #E85002; }
```

---

## 7. Ordem de carregamento e escopo

1. `style/themes.css` primeiro **entre as folhas de `style/`** (define `:root`, seletores de tema e ações).
2. Em seguida, `style/base.css`, `style/components.css`, `style/layout.css`, `style/features.css`, `style/dashboard-chat.css` conforme o HTML.
3. Não há folha local do Tabler no HTML. Antes das folhas locais há Google Fonts (externa); depois há duas folhas Flaticon (externas).

A ordem foi confirmada no runtime em 21/11/2026: 9 folhas no total (6 locais + 3 externas). Ela importa porque `body` resolve `--accent` com o valor cascaded do tema/seletor, por isso as ações ficam em `body`, não em `:root`. Ainda assim, `features.css` carrega depois de `themes.css` e redefine `--action-border` (`:root` e `body.dark-mode` em `features.css:3832,3836`); isso é comportamento atual e deve ser considerado ao alterar tokens de ação.

---

## 8. Reconciliação runtime C.1 (21/11/2026)

Esta seção registra a auditoria **somente leitura** executada no HEAD `95b92c6aaf059f4d224dddc478ef201a2b31f503`, com Chromium headless/CDP, recursos externos bloqueados e stub mínimo do Firebase. Nenhuma regra CSS foi alterada.

### 8.1 Cobertura e breakpoints

| Item | Resultado observado |
|---|---|
| Views auditadas | 11/11 (`dash`, `dashboard`, `goals`, `caixa`, `bills`, `receivables`, `invest`, `pockets`, `cards`, `inicio`, `profile`) |
| Nós com regras CSS casadas | 78/78 |
| Larguras varridas | 42 (limiares de breakpoints ±1 px, 320–1440) |
| Condições `@media` de largura | 15/15 atingidas em alguma largura |
| Overflow horizontal | 0 falhas |
| `#viewInicio .inicio-grid` | 1 coluna até 680 px (`row-gap:18px`); 2 colunas acima disso (`column-gap:16px`, `row-gap:20px`). Cards: Saúde Financeira, Próximo Pagamento e Orçamentos |
| `.mobile-bottom-nav` | `display:flex` em mobile; `display:none` em desktop |

Condições ambientais (`prefers-reduced-motion`, `max-height`) foram registradas no CSSOM, mas não dependem de largura e não foram forçadas nesta coleta.

### 8.2 Valores computados por tema

Valores lidos de `getComputedStyle(document.body)` após aplicar cada variante:

| Tema | `--accent` | `--paper` | `--ink` | `--surface-accent` |
|---|---|---|---|---|
| light 1 | `#5F7A43` | `#F7F5EF` | `#1A2417` | `#1E2E16` |
| light 2 | `#327957` | `#F8F7F2` | `#19352A` | `#18382C` |
| light 3 | `#40916C` | `#FAF9F6` | `#31572C` | `#31572C` |
| light 4 | `#C66F50` | `#FBF6EF` | `#342C25` | `#8F4F3C` |
| light 5 | `#E85002` | `#F9F9F9` | `#1A1A1A` | `#E85002` |
| dark 1 | `#9DD08B` | `#1A1917` | `#F1EDE1` | `#33301E` |
| dark 2 | `#22C55E` | `#121212` | `#FFFFFF` | `#27362C` |
| dark 3 | `#C9A86A` | `#0F1712` | `#F3EFE4` | `#2A3A2E` |
| dark 4 | `#D08860` | `#141410` | `#F5F1E6` | `#403126` |
| dark 5 | `#E85002` | `#000000` | `#F9F9F9` | `#2A1208` |

Os 10 conjuntos são distintos e nenhum token crítico está vazio. Isso **não** prova contraste WCAG de todos os pares; continua valendo a regra da seção 1.8.

### 8.3 Achados abertos (não corrigidos nesta auditoria)

- `@media (min-width:1024px)` duplicado em `dashboard-chat.css:965,986`.
- `.export-preview-*` redefinido em `features.css:904/910` e `:933/940`.
- `.bill-form-sheet` @700 redefinido em `features.css:3204,3286`.
- `.card-form-sheet` @700 redefinido em `features.css:6124,6196`.
- `.log-toolbar` @600: `features.css:870` esconde e `:876` reafirma colunas.
- **Integridade:** `dashboard-chat.css:972-973` contém `*/` órfão (19 fechamentos para 18 aberturas de comentário).
- `themes.css:19` ainda cita `app.js`, arquivo inexistente; as referências de linha históricas devem ser lidas como tal.

Esses itens são diagnosticados, não resolvidos: correções de CSS pertencem a escopo autorizado das fases de implementação, não a esta referência.

### 8.4 Evidências

- Relatório: `tmp-c13/c1-relatorio.md`.
- Dados ampliados: `tmp-c13/c1-ampliacao.json`; primeira passada: `tmp-c13/c1-auditoria-css.json`.
- Scripts: `tmp-c13/c1-ampliacao.cjs` e `tmp-c13/c1-auditoria-css.cjs`.
- Limitação: fontes/ícones CDN e Firebase real foram bloqueados pela metodologia e não foram avaliados visualmente.
