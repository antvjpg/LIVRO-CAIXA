# Correções de layout diagnosticadas pelo A11Y — fora desta branch

> Registro de 11/12/2026. A branch `feat/code-accessibility` não corrige mais
> achados de layout/visual apontados pelo A11Y: eles ficam aqui para uma
> branch dedicada. Não há `PASS` contratual, conformidade WCAG global,
> revisão independente ou aceite humano.

## 1. Regra

- Achados de **semântica** (nome acessível, papel ARIA, referência inválida)
  podem ser corrigidos nesta branch.
- Achados de **layout/contraste visual** são apenas registrados aqui, com
  evidência medida, para correção em outra branch.
- Nunca registrar texto de página, HTML de nó ou dado pessoal: somente
  seletor, cores, razões e tamanho de fonte.

## 2. Execuções observadas

- Run `48882420232` (`4144e01a`): **failure** no setup de autenticação (`#userBar`
  sem o e-mail em 20 s), antes do spec A11Y. Causa não determinada.
- Run `48885289513` (`879d4e80`): **success**. A falha de setup não se
  reproduziu; o spec multiaba passou com zero violações nas 9 abas.
- Classificação: provável flakiness de autenticação, não defeito de layout.
  Não é `PASS` contratual.

## 3. Diagnóstico mais recente com dados medidos

Obtido localmente com axe real sobre Chromium/CDP (Termux), abas trocadas por
`window.switchTab`, overlay de login oculto apenas no diagnóstico.

| Aba | Alvo | Texto | Fundo | Razão | Limite | Observação |
|---|---|---|---|---|---|---|
| dashboard | `#dashRangeLabel` | `#5f7a43` | `#e7f3ea` | 4,22 | 4,5 | 10px normal |
| dashboard | `.dashboard-period` | `#5f7a43` | `#e2e4d7` | 3,74 | 4,5 | 10px bold |
| invest | `#btnExpandInvestTotal` | `#5f7a43` | `#f7f5ef` | 4,42 | 4,5 | 11px bold |
| goals | `.goals-v2-kicker` | `#5f7a43` | `#f7f5ef` | 4,42 | 4,5 | 11px bold |
| goals | `.goals-v2-intro` | `#6e7369` | `#f7f5ef` | 4,45 | 4,5 | 12,5px normal |

Candidates avaliados para o tema claro (razão no pior fundo `#e2e4d7`):
`#58723d` 4,19 · `#557038` 4,34 · `#526d35` 4,53 · `#4f6a32` 4,74 ·
mistura 80% `--accent` + 20% `--ink` = `#51693a` 4,75.

Para `.goals-v2-intro`, elevar a opacidade de 62% para 70% do `--ink`
resulta em 5,70 sobre `#f7f5ef`.

## 4. Já corrigido nesta branch (mantido)

- `#contasPeriodSummary`: `role="group"` (aria-label permitido).
- `#investPeriodSummary`: `role="group"`.
- `span[aria-controls="patrimonySparkBox"]`: `aria-controls` só quando a caixa existe.
- `.invest-summary-card`: sem botão aninhado; card vira `group`, toggle com teclado.
- `#profileCurrency`, `#profileFont`, `#block4-select`, `#inputFinancialCycleDay`,
  `#featureReminderAdvanceDays`: nomes acessíveis.
- `#btnNotifications`: nome acessível inclui o texto visível do badge.
- `.balance-card.total .label`: contraste em qualquer largura (`ecb5042e`).
- Regras de contraste do tema claro em `style/features.css` (`4144e01a`).

## 5. Formato para novos achados

```
| Aba | Alvo (seletor) | Regra axe | Texto | Fundo | Razão | Limite | Fonte |
```

Preencher a partir de execução real (CI ou CDP local). Sem execução, registrar
`NÃO VERIFICADO` com o motivo.

## 6. Hipótese pendente: contraste nos demais temas claros

A correção de contraste foi medida no tema claro 1. Cálculo estático (mesma fórmula WCAG) sugere reprovação em outros temas claros: `.dashboard-period` ≈4,03 no tema 4; `.goals-v2-intro` ≈3,71 no tema 3; `#dashFilterShell .dash-filter-range` ≈4,43/4,24/4,47 nos temas 3/4/5. **Não medido em navegador** — hipótese a confirmar com axe em cada tema. Correção em outra branch.
