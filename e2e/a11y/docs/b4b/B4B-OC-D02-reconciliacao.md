# B4B-OC-D02 — reconciliação de caminhos

## Escopo e estado

- Baseline: `feat/code-accessibility`, `b3d0e0b975262bb92acc40764277dfb2c6b14237`.
- Fontes disponíveis: `B4B-OC-D02-blocked.md`, `B4B-reconciliation-report.md`, `B4B-J1-validation.md`, `B4B-F-validation.md`, `B4B-OC-partial-recovered-inventory.csv`.
- Fontes necessárias e ausentes: J1 original, F original, checkout oficial axe-core `v4.14.1` (`c3f48c6357ceafa6677492091adbf89a72cad527`).
- Estado: `BLOQUEADO` / `EM CONFLITO`. `B4B-OC-D02-path-diff.csv` **NÃO PRODUZIDO**.

> **Nota (05/12/2026):** estado histórico. J1/F e checkout oficial foram recuperados e o CSV foi produzido (212 registros, SHA-256 `cb98b2f7...`); ver `reconciliacao-atual.md`.

## 1. O que o D02 pergunta

Para cada linha J1 (`rule_id`, `bucket`, `check_id`), comparar o caminho **declarado** com o caminho **real** da implementação:

- `check_json_path` × JSON oficial do check;
- `check_js_found` × existência do JS;
- `evaluate_ref` × `evaluate_js_path`;
- `after_ref` × `after_js_path`;
- caminho original preservado × `canonical_path` separado;
- `divergence_kind`, `historical_explanation` e `status`.

## 2. Números históricos versus recuperados

| Registro | Fontes históricas | Evidência recuperada | Equivalência |
|---|---|---|---|
| Diretório divergente | `15 check IDs` | `15` IDs compartilhados entre regras/buckets | **NÃO demonstrada** |
| `after` com diretório `generic` | `6 referências` | `10` referências `after`; `10` IDs | **NÃO demonstrada** |
| Divergência de diretório no J1 atual | — | Relatório recuperado: **nenhuma detectada** | Histórico não reproduzido |

O relatório recuperado registra explicitamente `EM CONFLITO` para o número histórico `6` e para a divergência de diretório não reproduzida. Não há prova de que “15 compartilhados” seja o mesmo conjunto que “15 com diretório divergente”; coincidência de cardinalidade não é identidade de conjunto.

## 3. Caminhos conhecidos

- Diretório físico histórico preservado no J1: `axe-v4.14.1-checks/...`, não normalizado.
- Sufixos `check_json_path`, `evaluate_js_path` e `after_js_path` conferidos com caminhos oficiais segundo `B4B-J1-validation.md` (histórico, não reexecutado).
- `after_ref` vazio quando o check oficial não declara `after`.

## 4. Derivado encontrado no dispositivo

`/storage/emulated/0/Download/Notion/CODE-A02R-axe-core-4.14.1-rules-technical.csv` (3 cópias idênticas, `90.102` bytes, SHA-256 `266b025f...`):

- 26 colunas, sem `check_json_path`, `evaluate_js_path` ou `after_js_path`;
- possui `source_path` apenas no nível de regra;
- **não é o F original** (que tem `143.212` bytes, 38 colunas e SHA-256 `313396ef...`).

Não foi usado como substituto do F.

## 5. O que falta para fechar D02

1. J1 original (`SHA-256 c49711c5...`).
2. F original (`SHA-256 313396ef...`).
3. Checkout oficial `v4.14.1` no commit `c3f48c6...`.
4. Comparação linha a linha dos 10 campos e da lista de divergências com caminho original e canônico.

## 6. Estado

`BLOQUEADO` / `EM CONFLITO`. Nenhum caminho foi “corrigido” por inferência; nenhum CSV definitivo foi criado; histórico preservado. Nenhuma conversão `not-applicable→PASS`, `unknown→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS` ou `cleanupError→PASS`.

## 7. Atualização com fontes originais recuperadas (05/12/2026)

- J1 e F originais recuperados (hashes conferem); fonte oficial `axe-core v4.14.1` obtida do npm (`SHA-256 e6b0ce02...`, `SHA-512 1477dafa...`, `SHA-1 14d8a6f3...`, 3/3) e do código-fonte da tag `v4.14.1` no GitHub, validado pelo blob SHA do gerador `e1882045d94c80f8d7f004d0e865639f3d8c3eed` (confere).
- **Caminhos declarados no J1:** após canonicalizar `axe-v4.14.1-checks/lib__checks__X__Y` → `lib/checks/X/Y`, os `212` registros coincidem com o arquivo JSON real do check (`0` divergência). O mesmo para `evaluate_js_path` declarado vs real (`0` divergência).
- **A divergência histórica é interna ao checkout:** diretório do JSON do check diferente do diretório da implementação.

### 15 check IDs com diretório JSON ≠ diretório `evaluate`

`page-has-heading-one`, `page-has-main`, `page-no-duplicate-banner`, `page-no-duplicate-contentinfo`, `page-no-duplicate-main`, `header-present`, `landmark`, `button-has-visible-text`, `has-visible-text`, `non-empty-alt`, `non-empty-placeholder`, `non-empty-title`, `non-empty-value`, `role-none`, `role-presentation`.

### 6 referências `after` com diretório JSON ≠ diretório `after`

`page-has-heading-one`, `page-has-main`, `page-no-duplicate-banner`, `page-no-duplicate-contentinfo`, `page-no-duplicate-main`, `header-present` (todas para `lib/checks/generic/`).

- **Confirmação:** `15 IDs + 6 after generic` histórico **reproduzido**.
- **Cardinalidade não é identidade:** o conjunto dos `15` compartilhados (D01) tem interseção de apenas `3` com este conjunto (`non-empty-title`, `non-empty-alt`, `has-visible-text`).
- `B4B-OC-D02-path-diff.csv` definitivo ainda não foi criado; os dados para produzi-lo agora existem.

## 8. CSV definitivo produzido (05/12/2026)

- **`B4B-OC-D02-path-diff.csv`** criado: `212` linhas, `27` colunas, `0` linhas malformadas; SHA-256 `cb98b2f71f85ea07a251563389e312355f12e18521ef4dc9be6d2fb1a57463df`.
- Status das linhas: `168 CAMINHOS_CONSISTENTES`, `44 DIRETORIO_DIVERGENTE`.
- **13** check IDs referenciados pelo J1 têm diretório JSON ≠ diretório evaluate. O histórico `15` inclui também `role-none` e `role-presentation`, que existem no universo oficial de checks mas não são referenciados por nenhuma regra do J1; por isso não têm linha neste CSV.
- `6` referências `after` com diretório JSON ≠ `after`; todas em `lib/checks/generic/`.
- Colunas preservam caminho original do J1, caminho canônico e caminho real, separados.
- Fonte de versão em cada linha: `axe-core 4.14.1; v4.14.1; c3f48c6357ceafa6677492091adbf89a72cad527`.
