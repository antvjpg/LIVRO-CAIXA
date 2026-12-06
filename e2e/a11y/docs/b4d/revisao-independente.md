# B4-D — revisão independente da versão retificada (`B4D-P10`)

> **Nota de snapshot (06/12/2026):** este parecer revisou a versão de 333 linhas baseada em `e674374`, **antes** das §§20-21 (parecer final, `B4D-P11`/`P12` e aceite delegado). O veredito abaixo é um snapshot histórico e não foi reescrito; ele não representa o estado final da B4-D.

## 1. Escopo e independência

- **Data:** 06/12/2026.
- **Revisor:** subagente independente, sem participação na retificação da B4-D; mandato somente leitura (nenhum arquivo alterado, nenhum commit).
- **Versão revisada:** `e2e/a11y/docs/b4d/revisao-integrada.md`, SHA-256 `87cab720e2e393db708587e18af12a8e2c1966b60f71a58ac967e37dbf7021e2`, 333 linhas.
- **Base:** `feat/code-accessibility`, HEAD `e674374b46ed79d5a0fd03c3981cc9ceaa15edba`.
- **Escopo:** retificação `B4D-P01..P09` e sua sustentação documental.
- **Fora de escopo:** runtime axe/Playwright/Page/CDP/C4, Firebase, CI, produção e aceite humano.

## 2. Método

Leitura integral do documento e de quatro correlatos; `grep` de estados e contagens; `git rev-parse` e histórico de commits; `sha256sum`; `wc -l`; contagem de chaves CSV; execução de `node --check` e `node --test`.

## 3. Resultados por verificação

| # | Item | Resultado | Status |
|---|---|---|---|
| 1 | `P01`/`P04` estados vigentes | §0.1 correta; estados antigos só em §4/§11 marcadas; correlações com ressalvas | `CONFIRMED`; aceites externos `NOT VERIFIED` |
| 2 | `P02` snapshots | Seções históricas delimitadas; a linha de `P02` na §18 superestimava os marcadores locais | `DIVERGENT` (menor) |
| 3 | `P03` contagens | `19/19` e `22/22` históricos; `25/25` atual; reexecução própria: 25/25, `node --check` OK | `CONFIRMED` |
| 4 | `P05` D01/D02 | D01 = resumo (18 registros); D02 = 212; after = 16; D05 = 167; sem atribuição errada fora de citação histórica | `CONFIRMED` |
| 5 | `P06` base Git | `e674374` vigente; `7314375`/`6df6555` históricos | `CONFIRMED` |
| 6 | `P07` §14/IDs | §14 nunca existiu no histórico; nenhum `B4D-FIND` renumerado | `CONFIRMED` |
| 7 | `P08` §17 | 12 achados, sem `PASS`; `FIND-03` (build) não reproduzida pelo revisor | `CONFIRMED`; `FIND-03` `NOT VERIFIED` |
| 8 | `P09` hashes | 4 hashes da §19 conferem exatamente; Notion sem acesso | `CONFIRMED`; Notion `NOT VERIFIED` |
| 9 | No-PASS | Nenhuma conversão proibida; `PASS` apenas em negações/listas | `CONFIRMED` |
| 10 | Consistência interna | Referência de `FIND-05` à §18 (correta seria §9); marcadores de §3/§10; estados antigos em correlatos | `DIVERGENT` |

## 4. Divergências encontradas e disposição

| # | Divergência | Disposição |
|---|---|---|
| 1 | §18 `P02` dizia notas nas §§3 e 10, que não tinham marcador local | Marcadores locais adicionados às §§3 e 10; §19 atualizada |
| 2 | §17 `FIND-05` remetia à §18 em vez da §9 | Referência corrigida |
| 3 | Correlatos com estados antigos sem marca (`proveniencia.md` 86–87/366/414; `reconciliacao-atual.md` 102–107) | Estados atualizados e lista de fontes marcada como histórica |
| 4 | Datas 05/12 local vs 06/12 Notion (UTC) | Interpretação registrada como plausível, não inconsistência comprovada |

## 5. Não verificado

- Aceites `S01`/`S02` da B4-B e aceite da B4-C (registro Notion/externo).
- Sincronização Notion da B4-D.
- Autenticidade do manifesto (`S03`) e dos J1/F; apenas integridade de cópia conferida.
- Reprodução do build/geração do `metadata-function-map` (`FIND-03`).
- Runtime axe/Playwright/Page/CDP/C4, Firebase, CI e produção.
- Identidade byte a byte da árvore revisada na B4-C (`B4C-R01`).

## 6. Veredito

**APROVADO COM RESSALVAS** para a retificação documental da B4-D quanto a `P01`–`P09`. As declarações centrais se sustentam; `P02` tinha divergência textual menor, corrigida após a revisão.

Este veredito **NÃO é `PASS` contratual e NÃO é aceite humano**. `B4-D` permanece `PARCIAL`/`NÃO CONCLUSIVA` e a B4 `NÃO CONCLUÍDA`. `B4D-P11` (parecer final) e `B4D-P12` (aceite humano) continuam abertas.
