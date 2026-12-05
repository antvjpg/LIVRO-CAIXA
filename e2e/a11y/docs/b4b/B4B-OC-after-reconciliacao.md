# B4B-OC-after — reconciliação de ocorrências

## Escopo e estado

- Baseline: `feat/code-accessibility`, `b3d0e0b975262bb92acc40764277dfb2c6b14237`.
- Fontes: contrato Notion B1 §26 (reconciliação histórica dos hooks `after` a partir do F original), `B4B-OC-NOTION-SECTION-39-ADDENDUM.md`, `B4B-OC-reconciliation-corrections.md`, `B4B-reconciliation-report.md`, `PAGE-CURRENT.md`, mapa recuperado.
- Estado: distribuição histórica **COMPROVADA documentalmente**; confirmação no J1 atual **BLOQUEADA**. `B4B-OC-after-occurrences.csv` **NÃO PRODUZIDO**.

## 1. Distribuição histórica das 16 referências (B1 §26)

Fonte: B1 §26.3–§26.5, recontagem direta dos JSONs oficiais `v4.14.1` e do F original (`SHA-256 313396ef...`).

| # | Regra | Referência `after` | Arquivo de implementação | Função |
|---|---|---|---|---|
| 1 | accesskeys | accesskeys-after | lib/checks/keyboard/accesskeys-after.js | accesskeysAfter |
| 2 | bypass | has-descendant-after (check header-present) | lib/checks/generic/has-descendant-after.js | pageHasElmAfter |
| 3 | duplicate-id-active | duplicate-id-after | lib/checks/parsing/duplicate-id-after.js | duplicateIdAfter |
| 4 | duplicate-id-aria | duplicate-id-after | lib/checks/parsing/duplicate-id-after.js | duplicateIdAfter |
| 5 | duplicate-id | duplicate-id-after | lib/checks/parsing/duplicate-id-after.js | duplicateIdAfter |
| 6 | frame-tested | frame-tested-after | lib/checks/media/frame-tested-after.js | frameTestedAfter |
| 7 | frame-title-unique | unique-frame-title-after | lib/checks/navigation/unique-frame-title-after.js | uniqueFrameTitleAfter |
| 8 | heading-order | heading-order-after | lib/checks/navigation/heading-order-after.js | headingOrderAfter |
| 9 | identical-links-same-purpose | identical-links-same-purpose-after | lib/checks/navigation/identical-links-same-purpose-after.js | identicalLinksSamePurposeAfter |
| 10 | landmark-no-duplicate-banner | page-no-duplicate-after | lib/checks/generic/page-no-duplicate-after.js | pageNoDuplicateAfter |
| 11 | landmark-no-duplicate-contentinfo | page-no-duplicate-after | lib/checks/generic/page-no-duplicate-after.js | pageNoDuplicateAfter |
| 12 | landmark-no-duplicate-main | page-no-duplicate-after | lib/checks/generic/page-no-duplicate-after.js | pageNoDuplicateAfter |
| 13 | landmark-one-main | has-descendant-after (check page-has-main, via all) | lib/checks/generic/has-descendant-after.js | pageHasElmAfter |
| 14 | landmark-unique | landmark-is-unique-after (check landmark-is-unique, via any) | lib/checks/landmarks/landmark-is-unique-after.js | landmarkIsUniqueAfter |
| 15 | page-has-heading-one | has-descendant-after (check page-has-heading-one, via all) | lib/checks/generic/has-descendant-after.js | pageHasElmAfter |
| 16 | region | region-after (check region, via any) | lib/checks/navigation/region-after.js | regionAfter |

## 2. Cinco denominadores derivados da tabela

| Denominador | Valor | Derivação |
|---|---|---|
| Referências | `16` | uma por regra (linhas 1–16) |
| Regras | `16` | cada regra aparece uma vez |
| IDs distintos | `10` | ver tabela abaixo |
| Arquivos únicos | `10` | 7 arquivos exclusivos + 3 compartilhados (`has-descendant-after.js`, `duplicate-id-after.js`, `page-no-duplicate-after.js`) |
| Funções únicas | `10` | 7 funções exclusivas + 3 compartilhadas |

Contagem por ID:

| ID | Referências |
|---|---|
| has-descendant-after | 3 (bypass, landmark-one-main, page-has-heading-one) |
| duplicate-id-after | 3 |
| page-no-duplicate-after | 3 |
| accesskeys-after | 1 |
| frame-tested-after | 1 |
| unique-frame-title-after | 1 |
| heading-order-after | 1 |
| identical-links-same-purpose-after | 1 |
| landmark-is-unique-after | 1 |
| region-after | 1 |

`3 + 3 + 3 + 7 = 16`; IDs distintos = `10`.

## 3. Confronto com as evidências recuperadas

- J1 recuperado (`B4B-reconciliation-report.md`): `after_ref` não vazio `10` referências, `10` distintos. O conjunto recuperado é exatamente o mesmo dos 10 IDs acima.
- `metadata-function-map` recuperado: `10` chaves `*-after`, as mesmas 10, com hash conferente ao manifesto.
- `B4B-OC-reconciliation-corrections.md`: `official after=10` — consistente com as 10 implementações distintas.
- Portanto, `10 IDs` e `10 implementações` são consistentes entre F histórico, J1 recuperado e mapa.

## 4. Hipótese para as 6 referências `after` em diretório `generic`

B1 §13.3 registra `6 referências de after` apontando para diretório `generic` diferente do JSON correspondente. Na distribuição acima, exatamente `6` referências apontam para implementações em `generic/`:

- `has-descendant-after`: 3 referências (bypass, landmark-one-main, page-has-heading-one);
- `page-no-duplicate-after`: 3 referências (landmark-no-duplicate-banner, -contentinfo, -main).

Total: `6`. A correspondência numérica é exata, mas **a confirmação por linha exige o J1 original**; permanece `INFERÊNCIA` até lá.

## 5. O que continua não comprovado

1. Por que o J1 recuperado tem `10` referências `after_ref` não vazias, e não `16`. Possível explicação: o J1 registra uma linha por ID de implementação, enquanto o F registra uma referência por regra. **NÃO COMPROVADO** sem J1.
2. Confirmação linha a linha das 16 ocorrências no J1 (`after_declared_path`, `after_real_path`, `source_version`, `status`).
3. Identidade byte a byte do F original com o Notion.

## 6. Estado

- Histórico: `16 referências / 16 regras / 10 IDs / 10 arquivos / 10 funções` **reconciliado documentalmente**.
- Atual: `PARCIAL` / `BLOQUEADO` para o CSV individual.
- `10 IDs` não é `10 referências`; `16 referências` não é `16 IDs`.
- Nenhuma conversão `not-applicable→PASS`, `unknown→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral` ou `PASS`.

## 7. Atualização com fontes originais recuperadas (05/12/2026)

- J1 e F originais recuperados com hashes históricos conferentes; checkout oficial `v4.14.1` validado.
- **J1 original:** `after_ref` não vazio = `16` referências, `10` distintos, `16` regras. A distribuição por ID é exatamente a da tabela histórica: `has-descendant-after` 3, `duplicate-id-after` 3, `page-no-duplicate-after` 3, e `1` cada para `accesskeys-after`, `frame-tested-after`, `unique-frame-title-after`, `heading-order-after`, `identical-links-same-purpose-after`, `landmark-is-unique-after`, `region-after`.
- **F original:** `check_after_refs` contém `16` referências reais em `16` regras e `10` IDs; as `89` regras restantes trazem o literal `NÃO DOCUMENTADO NA FONTE`, que não é ID `after`.
- **6 referências em `generic`:** confirmadas no checkout (JSON em `lib/checks/keyboard/` ou `navigation/`, `after` em `lib/checks/generic/`).
- **`16 versus 10` RESOLVIDO:** `16` referências regra→after, `10` implementações distintas; `10` arquivos e `10` funções. `10 IDs` não é `10 referências`.
- `B4B-OC-after-occurrences.csv` definitivo ainda não foi criado; os dados para produzi-lo agora existem.

## 8. CSV definitivo produzido (05/12/2026)

- **`B4B-OC-after-occurrences.csv`** criado: `16` linhas, `16` colunas, `occurrence_id` único de `1` a `16`; SHA-256 `697d1e2879e14669b111b05c6a729e9b2b7a90cff1f3f19a1da403a8d8a41394`.
- Status: `10 CAMINHOS_CONSISTENTES`, `6 DIRETORIO_DIVERGENTE`.
- Compartilhamento: `has-descendant-after` 3, `duplicate-id-after` 3, `page-no-duplicate-after` 3; sete IDs únicos.
- Inclui `after_id`, função, caminho declarado original/canônico, caminho real, JSON do check, diretórios e estado por ocorrência.
- Fonte de versão em cada linha: `axe-core 4.14.1; v4.14.1; c3f48c6357ceafa6677492091adbf89a72cad527`.
