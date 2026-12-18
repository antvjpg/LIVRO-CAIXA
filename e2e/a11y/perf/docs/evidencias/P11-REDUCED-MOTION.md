# P11 — Evidência auditável de reduced motion

Registro de 13/12/2026. Substitui a comparação apenas numérica anterior em
`cdp-adapter.md`; não apaga a decisão nem o histórico de P11.

## Condições da comparação

| Item | Valor |
|---|---|
| SHA testado | `791a8a35cedbf03880d75888be7069a3756b5b1b` (branch `feat/code-accessibility`) |
| Chromium | 158.0.8127.107 (headless do sistema) |
| Ambiente | Termux/Android (aarch64) |
| Comando | `node e2e/a11y/perf/tools/perf-run.cjs --dims animation --path /` e o mesmo com `--reduced-motion reduce` |
| Página/cenário | raiz `/`, mesmas 10 abas e trocas programáticas (`interaction: 0 clique(s) real(is) via Input; 10 troca(s) programática(s)`) |
| Confirmação | `matchMedia` via `meta.reducedMotionActive` (false / true) e `meta.reducedMotionForced` (null / `reduce`) |

Artefatos brutos (não versionados; `e2e/.artifacts` é ignorado pelo git):

| Condição | Arquivo | sha256 |
|---|---|---|
| no-preference | `perf-2026-12-13T14-48-43-721Z.json` | `26b7793846d1e55a8ca05de786357b9172ad56552288fbeae6a0ee31061709de` |
| reduce | `perf-2026-12-13T14-48-58-820Z.json` | `75bd1640c0fe827a314a9c80a2e001cdfe7107187f5ff0f703dc8bf1405dbf60` |

O extrato auditável (metadados, hashes e registros de animação completos de
ambas as condições) está versionado em
`e2e/a11y/perf/docs/evidencias/reduced-motion-2026-12-13.json`.

## Resultado geral

| Condição | Animações | withJank | suprimidas declaradas | maxDroppedFrames | fps |
|---|---|---|---|---|---|
| no-preference | 56 | 51 | 0 | 17 | 43.9 |
| reduce | 32 | 56 | 0 | 20 | 42.95 |

`suppressedCount` é 0 nas duas condições porque nenhuma animação declarou
duração 0; isso não significa que nada foi reduzido.

## Classificação individual

Comparação por chave `nome|alvo|tipo|duração declarada`. Presente nos dois
registros com a mesma contagem = preservada; presente só em no-preference =
deixou de executar; presente só sob reduce = não avaliada (ruído de amostragem,
pois a condição não mudou).

### SUPRIMIDA (executava sem preferência e deixou de executar sob reduce)

| Animação | Ocorrências | Evidência |
|---|---|---|
| `diag-pulse` em `button#authDiagnosticToggle` (css-animation, 1500 ms) | 1 | `#authDiagnosticToggle::after {animation:none}` sob `prefers-reduced-motion:reduce` (`style/features.css` l7927+) |
| `v1616-value` em `span` (css-animation, 260 ms) | 11 | `.value-refresh {animation:none}` no bloco reduce de `style/features.css` l819 |
| `transform` em `nav` (css-transition, 220 ms) | 5 | transições de navegação desligadas pelos blocos reduce |
| `width` em `nav` (css-transition, 220 ms) | 5 | idem |
| `color`/`background-color` em `button` (css-transition, 180–220 ms) | 5 | `button {transition:none}` em `style/features.css` l819 |

### PRESERVADA_INTENCIONALMENTE (executam igual nas duas condições)

| Animação | no-preference | reduce | Justificativa |
|---|---|---|---|
| `color` em `span` (css-transition, 180 ms) | 10 | 10 | feedback curto de tema/estado; não é movimento nem altera layout |
| `transform` em `span` (css-transition, 180 ms) | 10 | 10 | transformação curta de 180 ms em indicador; sem cobertura reduce dedicada |
| `color` em `button` (css-transition, 220 ms) | 6 | 6 | idem |
| `dashSlideDown` em `div#dashCommitmentsContent` (css-animation, 200 ms) | 1 | 1 | abertura de seção do dashboard (`style/dashboard-chat.css`); os blocos reduce existentes não a desligam |
| `diag-pulse` em `span` (css-animation, 1500 ms) | 1 | 1 | alvo diferente do botão; o seletor reduce cobre `#authDiagnosticToggle::after`, não este `span` |

Nenhuma dessas animações foi classificada como suprimida só por não aparecer:
todas continuam aparecendo no registro.

### REDUZIDA

Redução parcial observada no conjunto (56 → 32 registros), comprovada pela
classificação acima; não há, individualmente, animação com duração diminuída
apenas sob reduce (a duração declarada é idêntica quando a animação aparece
nas duas condições).

### NÃO_AVALIADA (aparecem só sob reduce; a condição não mudou)

| Animação | Ocorrências |
|---|---|
| `color` em `button` (css-transition, ~218.97 ms) | 4 |

São variações de duração de ~0,001 ms em relação à transição de 220 ms
presente nas duas condições: ruído de medição/amostragem, não animação nova.

## Conclusão e limitações

- A preferência é honrada de forma parcial e verificável: animações de
  `nav`, `button` e `.value-refresh` e o pulso do botão de diagnóstico param
  sob reduce.
- Restam 32 animações sob reduce, das quais 28 são transições curtas de
  `color`/`transform` (feedback, sem movimento de layout) e 2 são aberturas
  de seção (`dashSlideDown`, 200 ms) e o pulso infinito em `span` (1500 ms).
- O pulso infinito de 1500 ms em `span` e o `dashSlideDown` são os únicos
  candidatos a falha real de respeito à preferência; a decisão de cobri-los
  é de produto/design e não foi tomada nesta rodada.
- A ausência de registro não foi usada como prova de supressão: toda
  classificação SUPRIMIDA tem o registro correspondente em no-preference.
- Este registro não é PASS de acessibilidade: é evidência descritiva de uma
  comparação real, com limitações declaradas.

## Revisão da classificação (13/12/2026) — substitui a classificação individual acima

O texto anterior é mantido como histórico. A tabela original agrupava por
`nome|alvo|tipo|duração declarada`, mas a duração medida varia ~0,001 ms entre
execuções, o que separava a mesma transição em chaves diferentes e criava a
classe NÃO_AVALIADA artificial (`color` em `button` ~218.97 ms). Reagrupando
por `nome|alvo|tipo` (sem duração), as contagens fecham exatamente com os
registros: no-preference 56 e reduce 32.

| Identidade (`nome|alvo|tipo`) | no-preference | reduce |
|---|---|---|
| `background-color` em `button` (css-transition) | 1 | 0 |
| `color` em `button` (css-transition) | 11 | 10 |
| `color` em `span` (css-transition) | 10 | 10 |
| `dashSlideDown` em `div#dashCommitmentsContent` (css-animation) | 1 | 1 |
| `diag-pulse` em `button#authDiagnosticToggle` (css-animation) | 1 | 0 |
| `diag-pulse` em `span` (css-animation) | 1 | 1 |
| `transform` em `nav` (css-transition) | 5 | 0 |
| `transform` em `span` (css-transition) | 10 | 10 |
| `v1616-value` em `span` (css-animation) | 11 | 0 |
| `width` em `nav` (css-transition) | 5 | 0 |

### SUPRIMIDA (executava sem preferência e deixou de executar sob reduce)

| Identidade | Ocorrências (no-preference → reduce) | Evidência |
|---|---|---|
| `diag-pulse` em `button#authDiagnosticToggle` | 1 → 0 | `#authDiagnosticToggle::after {animation:none}` em `style/features.css` l7927+ |
| `v1616-value` em `span` | 11 → 0 | `.value-refresh {animation:none}` no bloco reduce de `style/features.css` l819 |
| `transform` em `nav` | 5 → 0 | transições de navegação desligadas pelos blocos reduce |
| `width` em `nav` | 5 → 0 | idem |
| `background-color` em `button` | 1 → 0 | `button {transition:none}` em `style/features.css` l819 |

### PRESERVADA (executam nas duas condições)

| Identidade | no-preference | reduce | Observação |
|---|---|---|---|
| `color` em `span` | 10 | 10 | feedback curto; não é movimento nem altera layout |
| `transform` em `span` | 10 | 10 | transformação curta de indicador; sem cobertura reduce dedicada |
| `color` em `button` | 11 | 10 | diferença de 1 registro compatível com ruído de amostragem (a duração medida varia ±0,001–40 ms e a chave sem duração funde transições de 180 e 220 ms); não há evidência de supressão |
| `dashSlideDown` em `div#dashCommitmentsContent` | 1 | 1 | ver candidatas abaixo |
| `diag-pulse` em `span` | 1 | 1 | ver candidatas abaixo |

### CANDIDATAS A FALHA REAL (DECISÃO_HUMANA_PENDENTE)

| Animação | Por que é candidata | Evidência no código |
|---|---|---|
| `diag-pulse` em `span` | a regra reduce existe mas é INEFICAZ: o span tem `animation:diag-pulse 1.5s ease-in-out infinite` inline (`index.html` l93) e estilo inline vence o stylesheet | `#authDiagnosticToggle > span {animation:none}` em `style/features.css` l7927–7933 |
| `dashSlideDown` em `div#dashCommitmentsContent` | nenhum bloco `prefers-reduced-motion` cobre a animação | `style/dashboard-chat.css` l515 (`animation:dashSlideDown 0.2s ease-out`); blocos reduce só em l79 e l913 |

A correção (remover o inline, mover para CSS ou cobrir o seletor) é decisão de
produto/design e não foi tomada nesta rodada.

### REDUZIDA

Redução parcial no conjunto (56 → 32 registros), comprovada pela tabela acima;
nenhuma animação teve a duração declarada diminuída apenas sob reduce.

### NÃO_AVALIADA

Nenhuma identidade aparece só sob reduce depois do reagrupamento sem duração.
A classe anterior (`color` em `button` ~218.97 ms, 4 registros) era artefato do
agrupamento pela duração exata: são a mesma transição de ~220 ms presente nas
duas condições.

### Limitações adicionais

- O alvo das animações é registrado como `tagName#id` (`el-N` interno por
  WeakMap, não persistido); os 10 `span` de `color`/`transform` não são
  individuáveis na evidência atual.
- A evidência foi coletada no SHA `791a8a35`; commits posteriores de correção
  (`dc17f9c4`) não reexecutaram o comparativo.
- Os artefatos brutos continuam em `e2e/.artifacts/performance/` (não
  versionados; ignorados pelo git) e os sha256 foram reconferidos em
  13/12/2026: `perf-2026-12-13T14-48-43-721Z.json` =
  `26b77938…09de` e `perf-2026-12-13T14-48-58-820Z.json` = `75bd1640…bf60`,
  iguais aos registrados acima. Como `e2e/.artifacts` é ignorado, o extrato
  versionado `reduced-motion-2026-12-13.json` é a evidência auditável
  persistente.

## Publicação e CI

- Implementação: commit `dc17f9c41ee5e5bb8e6b8ebb0f6c725b08ff929a`
  (`fix(a11y): close P06 record semantics, separate exact INP and record P11 evidence`),
  branch `feat/code-accessibility`.
- CI (workflow C.O.D.E. A11Y) run `49124458073` no SHA exato `dc17f9c4`:
  **success** (jobs "Contrato A11Y (Node, sem browser)" e
  "Runtime A11Y (axe + Chromium)" ambos success).
- Suítes locais no mesmo código: PERF 101/101, A11Y 294/294, `node --check` OK.

## Formalização da identidade e tolerância (13/12/2026)

Metodologia verificável, reconciliada com os dados do extrato versionado:

- **Identidade principal:** `nome|alvo|tipo` (sem duração). A duração é um
  ATRIBUTO da ocorrência, não parte da identidade.
- **Justificativa:** a duração MEDIDA varia centenas de ms entre ocorrências da
  mesma animação (ex.: `color` em `button` medida 216,6–533,3 ms com declarada
  180–220 ms), e a declarada também tem ruído (~0,001 ms). Agrupar pela duração
  exata separava a mesma transição em chaves diferentes (artefato corrigido na
  revisão acima).
- **Tolerância (só para comparar durações declaradas):** 10 ms, aplicada a
  buckets de 10 ms da duração declarada. Todo valor declarado observado é
  múltiplo de 10 ms (180, 200, 220, 260, 1500), então a tolerância não funde
  animações distintas e absorve o ruído sub-ms.
- **Duração medida:** descritiva; NÃO é usada como identidade nem para provar
  supressão (varia com jank e amostragem).

Contagens recalculadas a partir dos dados (10 identidades no total):

| Identidade | no-preference | reduce | Durações declaradas (np; rd) | Classificação |
|---|---|---|---|---|
| `background-color` em `button` | 1 | 0 | 180; – | SUPRIMIDA |
| `color` em `button` | 11 | 10 | 180, 218,972, 219,972, 220; 218,969, 218,974, 218,975, 220 | PRESERVADA (parcial; sem prova de supressão) |
| `color` em `span` | 10 | 10 | 180; 180 | PRESERVADA |
| `dashSlideDown` em `div#dashCommitmentsContent` | 1 | 1 | 200; 200 | DECISÃO_HUMANA_PENDENTE |
| `diag-pulse` em `button#authDiagnosticToggle` | 1 | 0 | 1500; – | SUPRIMIDA |
| `diag-pulse` em `span` | 1 | 1 | 1500; 1500 | DECISÃO_HUMANA_PENDENTE |
| `transform` em `nav` | 5 | 0 | 220; – | SUPRIMIDA |
| `transform` em `span` | 10 | 10 | 180; 180 | DECISÃO_HUMANA_PENDENTE |
| `v1616-value` em `span` | 11 | 0 | 260; – | SUPRIMIDA |
| `width` em `nav` | 5 | 0 | 220; – | SUPRIMIDA |

Fechamento: no-preference 56 registros = 10 identidades; reduce 32 registros =
10 identidades (5 presentes nas duas condições, 5 só em no-preference, 0 só sob
reduce). Nenhuma duração declarada foi reduzida apenas sob reduce.

Critério das classificações:

- **SUPRIMIDA:** identidade presente em no-preference com 0 ocorrências sob
  reduce, confirmada por regra CSS reduce que a cobre (regra citada
  individualmente abaixo).
- **PRESERVADA:** presente nas duas condições com a mesma contagem (ou diferença
  compatível com ruído), sem regra reduce que a desligue.
- **DECISÃO_HUMANA_PENDENTE:** presente nas duas condições mas sem justificativa
  técnica de preservação localizada (nenhuma regra reduce e nenhuma razão
  funcional documentada no código).

Decisões registradas por delegação do proprietário (13/12/2026): a correção de
CSS das candidatas não pode ocorrer nesta branch (escopo restrito a `e2e/`);
permanecem pendentes de decisão sobre o código de produto.

## Recoleta no HEAD 08eae152 (13/12/2026)

Nova coleta real em Chromium local (Termux/Android) no HEAD `08eae152d1fec8e1076840daeb73a2c5cf7b25e7`, mesmas condições e comando:

- `node e2e/a11y/perf/tools/perf-run.cjs --dims animation --path /` → `e2e/.artifacts/performance/perf-2026-12-13T19-45-34-325Z.json` (sha256 `58c12f59ae81c6c6368a0c636d47f3428bf8ecd6107e40e22aaa741330680794`), `reducedMotionActive: false`.
- `node e2e/a11y/perf/tools/perf-run.cjs --dims animation --path / --reduced-motion reduce` → `e2e/.artifacts/performance/perf-2026-12-13T19-45-43-489Z.json` (sha256 `8f1cfaff35944c7eb8d5792305df37f46bd77d3762115926b4be3360881ebdda`), `reducedMotionActive: true`.

Resultado idêntico ao extrato anterior no critério `nome|alvo|tipo`: 56 registros em no-preference e 32 sob reduce, 10 identidades (5 presentes nas duas condições, 5 só em no-preference, 0 só sob reduce), mesma tabela np→rd. A conclusão anterior permanece válida no SHA atual; os artefatos brutos ficam em diretório gitignored e o extrato versionado continua sendo a evidência auditável. Nenhum PASS.

## Recoleta no HEAD d7e24806 (13/12/2026)

Comandos executados no Chromium local do Termux/Android:

- `node e2e/a11y/perf/tools/perf-run.cjs --dims animation --path /`
- `node e2e/a11y/perf/tools/perf-run.cjs --dims animation --path / --reduced-motion reduce`

Artefatos brutos (gitignored): `perf-2026-12-14T00-24-13-436Z.json` sha256 `72183807fbc26610f319f67a960e1aa4ee37a62df8777a509851e22759b5e1c8`; `perf-2026-12-14T00-24-23-905Z.json` sha256 `2114721f2f5c0462d18db20c1393eef3f50f88ed1c9f783f5a5dacd665199f47`. Ambos `executionStatus: completed`, exit 0.

Resumo recalculado por `nome|alvo|tipo`: no-preference 56 registros (withJank 45, suppressedCount 0, maxDroppedFrames 17, fps 43.84); reduce 32 (withJank 33, suppressedCount 0, maxDroppedFrames 14, fps 47.63); `reducedMotionActive:false` vs `true` e `reducedMotionForced:null` vs `'reduce'`. As 10 identidades e a tabela são idênticas à recoleta anterior: 5 presentes nas duas condições, 5 somente em no-preference, 0 somente sob reduce. Nenhuma duração declarada mudou de identidade; ruído sub-ms permanece dentro da tolerância de 10 ms somente para comparação de declaradas.

Classificação permanece: 5 identidades suprimidas; `color|button` e `color|span` preservadas por feedback sem deslocamento; `diag-pulse|span`, `dashSlideDown|div#dashCommitmentsContent` e `transform|span` como candidatas/decisão humana. Nenhum CSS de produto foi alterado nesta rodada; portanto esta recoleta comprova estabilidade da evidência no HEAD testado, não conformidade global de acessibilidade.
