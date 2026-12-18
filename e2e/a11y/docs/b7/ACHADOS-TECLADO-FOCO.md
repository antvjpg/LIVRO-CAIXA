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


## Revalidação em CI — pipeline #58 (16/12/2026)

- SHA `35c82105581b45167818873f70bfa9116fa4a5bf`, GitLab pipeline #58, job autenticado `19036734529`.
- `teclado-foco.spec.js`: os três testes foram executados e aprovados — foco visível/ordem Tab e Shift+Tab; modal recebe foco e fecha com Esc; teclado sob `prefers-reduced-motion: reduce`.
- A execução registra `focoRetornou`, mas o teste ainda não exige `true`; portanto, não considerar F-01 corrigido nem validado.
- F-01 permanece aberto e coordenado com a branch `feat/app-layout-redesign`; nenhuma alteração de produção foi feita nesta rodada.


## Revalidação com Core/Adapter — pipeline #60 (16/12/2026)

- SHA `61155e8a4e953692b396914d79d2c4b546a81972`; job autenticado `19036955991` SUCCESS.
- Os três testes de teclado/foco/reduced-motion passaram junto com a varredura axe autenticada e CAN-02 (5 testes aprovados no job).
- F-01 continua **ABERTO**. O spec apenas anexa o booleano `focoRetornou`; não há asserção de que o foco retorne ao `#fabAdd`. A aprovação do teste não pode ser interpretada como correção do achado.


## Correção implementada no código — 16/12/2026

- `openModal()` preserva o primeiro elemento que abriu a cadeia de painéis; a abertura de um segundo painel não substitui o gatilho original por um elemento do painel anterior.
- `closeAllPanels()` restaura o foco somente se o gatilho ainda estiver conectado, visível e habilitado. Elementos removidos/ocultos em logout ou teardown não recebem foco.
- `teclado-foco.spec.js` agora exige `focoRetornou === true`; a execução posterior no workflow é a prova final. Até essa execução, o achado está **corrigido no código, validação pendente**.
