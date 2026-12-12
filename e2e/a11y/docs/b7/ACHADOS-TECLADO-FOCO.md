# B7 — Achados de teclado e foco

> Registro de 12/12/2026. **Achados documentados, não corrigidos.** A correção definitiva no código será feita após a finalização do A11Y, conforme decisão do proprietário. Não há `PASS` contratual.

## Cobertura executada

- `e2e/livro-caixa/smoke/teclado-foco.spec.js` (CI ubuntu, sessão QA efêmera):
  - Tab e Shift+Tab na Início com indicador de foco visível — aprovado.
  - Navegação por teclado com `prefers-reduced-motion: reduce` — aprovado.

## Achado F-01 — foco não retorna ao gatilho após fechar o modal

- **Cenário:** abrir `#panelNovo` pelo `#fabAdd`, fechar com `Esc`.
- **Observado:** o painel fecha, mas o foco não volta ao gatilho (`focoRetornou: false`).
- **Evidência:** run E2E `48971058731` (commit `9eec7f81`), teste do modal reprovado em `toBeFocused`.
- **Impacto:** usuário de teclado perde a posição após fechar o modal.
- **Correção sugerida (futura):** no fechamento central de painéis, devolver o foco ao elemento que abriu o modal, com guarda para não interferir em logout/limpeza.
- **Estado:** documentado; o spec registra `focoRetornou` como evidência e não falha por isso até a correção.

## Limites

- Cobertura restrita às abas principais e às interações descritas; estados internos, leitor de tela e matriz responsiva permanecem pendentes.
