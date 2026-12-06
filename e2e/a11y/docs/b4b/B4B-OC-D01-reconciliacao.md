# B4B-OC-D01 — reconciliação metodológica

## Escopo e estado

- Baseline: `feat/code-accessibility`, `b3d0e0b975262bb92acc40764277dfb2c6b14237`.
- Fontes: `B4B-OC-D01-denominators.csv`, `B4B-OC-partial-recovered-inventory.csv`, `B4B-reconciliation-report.md`, `B4B-J1-validation.md`, `B4B-F-validation.md`, `B4B-OC-D02-blocked.md`, `B4B-OC-D05-blocked.md`.
- Estado: `PARCIAL`. Não é `PASS`, não é conclusão da B4-B.

## 1. Denominadores e definições

| ID | Universo | Critério | Valor | Fonte | Estado |
|---|---|---|---|---|---|
| D01-01 | Referências regra→check | `count(J1 rows)` | `R=212` | J1 recuperado (histórico) | `PARCIAL` |
| D01-02 | IDs de check | `count(distinct check_id)` | `C=113` | J1 recuperado | `PARCIAL` |
| D01-03 | Ocorrências além da primeira por ID, global | `E_global=R-C` | `99` | J1 recuperado | `PARCIAL` |
| D01-04 | IDs em mais de uma regra/bucket | `count(check_id com >1 regra/bucket)` | `S=15` | J1 recuperado | `PARCIAL` |
| D01-05 | Entradas por regra vs distintas na mesma regra | `205+7=212` | `I=7` | Atribuído a F no CSV; fórmula também calculável em J1 | `EM CONFLITO` de fonte |
| D01-06 | Repetição interna histórica | denominador não demonstrado | `7` | Histórico | `BLOQUEADO` |
| D01-07 | Regras | `count(distinct rule_id)` | `105` | J1 recuperado | `PARCIAL` |
| D01-08 | `evaluate_ref` distintos | `count(distinct evaluate_ref)` | `96` | J1 recuperado | `PARCIAL` |
| D01-09/10 | `after_ref` | referências / distintos | `16` / `10` | J1 recuperado | `PARCIAL` (corrigido em 06/12/2026; `10/10` anterior não sustentado) |
| D01-11 | `check_json_found` somado | `sum` | `212` | F recuperado | `PARCIAL` |
| D01-12 | `check_js_found` somado | `sum` | `228` | F recuperado | `PARCIAL` |
| D01-13 | Checks oficiais | `count(lib/checks/**/*.json)` | `121` | JSONs oficiais | `PARCIAL` |
| D01-14 | Chaves do mapa | `count(keys)` | `167` | Mapa recuperado | `CONFIRMADO` no artefato |
| D01-17/18 | Fontes brutas | caminho | `0` | Termux | `BLOQUEADO` |

Aritmética verificada: `212-113=99`, `205+7=212`, `152+30+30=212`.

## 2. Por que 7, 99 e 15 não são o mesmo número

Os três valores respondem a perguntas diferentes:

- `E_global=99`: soma, por ID, de `(ocorrências-1)` no J1 inteiro. Mede repetição global.
- `S=15`: quantidade de IDs que aparecem em mais de uma regra/bucket. Mede compartilhamento entre regras.
- `I=7`: entradas repetidas dentro da lista da **mesma** regra (`check_evaluate_refs`), segundo o histórico `205+7=212`. Mede repetição interna.

Um ID pode ser compartilhado (`S`) sem repetir dentro da mesma regra (`I`), e a repetição global (`E_global`) inclui ambos. Portanto `7`, `99` e `15` podem coexistir sem contradição; a comparação direta entre eles é inválida.

**Achado:** o relatório recuperado compara `7` com `99/15` e classifica `EM CONFLITO`; a classificação correta é **denominadores distintos**, com a ressalva de que `I=7` não foi individualmente reproduzido.

## 3. Atribuição de fonte de `I=7`

- O CSV atribui `D01-05` a “F recovered validation”.
- A fórmula “entradas da lista por regra vs distintas na mesma regra” pode ser aplicada ao `check_evaluate_refs` do F **ou** a `(rule_id, evaluate_ref)` do J1.
- O J1 recuperado tem `evaluate_ref` não vazio `212` e distintos `96`; o F tem `check_evaluate_refs` em `105/105`.
- Nenhum artefato recuperado contém a lista individual que prova `205` e `7`.

**Conclusão:** a fonte de `I=7` não está demonstrada; permanece `EM CONFLITO` documental, não `PASS`.

## 4. Lista recuperada dos 15 IDs compartilhados

`aria-label`=23; `aria-labelledby`=23; `non-empty-title`=23; `non-empty-alt`=2; `presentational-role`=8; `has-visible-text`=9; `explicit-label`=5; `implicit-label`=5; `is-on-screen`=2; `landmark-is-top-level`=4; `no-focusable-content`=2; `no-implicit-explicit-label`=2; `hidden-explicit-label`=2; `caption`=2; `valid-lang`=2.

Fonte: `B4B-reconciliation-report.md`. Não há, nesses artefatos, a lista de regras/buckets de cada ID.

## 5. O que falta para fechar D01

1. J1 original: `CODE-A02R-J1-rule-check-matrix.csv` (SHA-256 histórico `c49711c5...`).
2. F original: `CODE-A02R-F-axe-core-4.14.1-rules-technical.csv` (SHA-256 histórico `313396ef...`).
3. Lista individual dos `7` itens `I`, com `rule_id`, `bucket`, `check_id`, `evaluate_ref`, ocorrência e caminho.
4. Lista dos `15` IDs compartilhados com regras e buckets associados.
5. Demonstração de interseção entre `I`, `S` e `E_global`.

Quando J1/F estiverem disponíveis, a verificação deve:

- contar `R`, `C`, `E_global`, `S` por linha;
- calcular `I` por regra e listar cada repetição;
- comparar `205+7` com `212`;
- registrar a fonte de cada número e não converter nenhum resultado em `PASS`.

## 6. Estado

`PARCIAL` / `BLOQUEADO` para as listas individuais. `denominadores distintos` é a classificação metodológica; `I=7` continua `NÃO VERIFICADO`. Nenhuma conversão `not-applicable→PASS`, `unknown→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS` ou `cleanupError→PASS`.

## 7. Bloqueio aceito pelo usuário (05/12/2026)

- O usuário aceitou formalmente manter o D01 `PARCIAL`/`BLOQUEADO` sem os arquivos originais J1/F.
- Isso **não** resolve `I=7`, **não** comprova as listas individuais e **não** converte o D01 em `PASS`.
- O aceite registra o limite documental; a pendência continua aberta para retomada quando J1/F forem fornecidos.
- Tentativa de recuperação dos anexos do Notion nesta data: `invalid_reference` para `notion-file-block://428cf6c0-c0bd-815a-a42a-cbc1b7d6dc6d/1282833a-f6ad-49c1-a9f3-5aa006e8eac0` (J1, `§30.11`) e `notion-file-block://428cf6c0-c0bd-8181-9cb0-ebd668638cfe/6b59e88f-0084-488d-ac4e-1c34c39dbfa5` (F, `§24`).

## 8. Atualização com fontes originais recuperadas (05/12/2026)

- A tentativa anterior falhou porque a referência foi truncada. Com a referência completa (incluindo `space_id` e `name`), o Notion forneceu URLs assinadas e os dois arquivos foram baixados para `/data/data/com.termux/files/usr/tmp/opencode/`.
- **J1 original:** `131022` bytes; SHA-256 `c49711c53b9ff3b5d8598ac223654609155e06424b67165448ce2bb982065e68`; SHA-512 `7b0f00ff...96bc2`; 212 registros, 14 colunas, 0 linhas malformadas.
- **F original:** `143212` bytes; SHA-256 `313396ef51581b7318497a29f0f9b4fdf50cfc1d7a0db2e98a42b7151a4cdbd1`; SHA-512 `96d94bc7...985b`; 105 registros, 38 colunas.
- Ambos conferem com os hashes históricos registrados.

### Contagens reexecutadas no J1 original

| Indicador | Resultado | Confirmação |
|---|---|---|
| `R` referências | `212` | confirmado |
| `C` IDs distintos | `113` | confirmado |
| `E_global = R − C` | `99` | confirmado |
| `S` IDs compartilhados | `15` | confirmado |
| `205 + 7 = 212` | `I = 7` | confirmado |
| `any/all/none` | `152/30/30` | confirmado |
| `evaluate_ref` distintos | `96` | confirmado |
| `after_ref` | `16` referências, `10` distintos | ver `after` |
| `status` | `155 CONFIRMADO ESTATICAMENTE`, `38 INFERIDO`, `19 PARCIAL` | confirmado |
| `enabled` | `ABSENT=202`, `false=10` (9 regras) | confirmado |
| `reviewOnFail` | `ABSENT=204`, `true=8` (5 regras) | confirmado |

### Lista individual dos 7 itens `I`

- `area-alt → attr-non-space-content-evaluate` ×2 (1 repetição);
- `avoid-inline-spacing → inline-style-property-evaluate` ×3 (2 repetições);
- `bypass → has-descendant-evaluate` ×2 (1);
- `input-button-name → attr-non-space-content-evaluate` ×2 (1);
- `input-image-alt → attr-non-space-content-evaluate` ×2 (1);
- `label → attr-non-space-content-evaluate` ×2 (1).

`1+2+1+1+1+1 = 7`.

### Os 15 IDs compartilhados (com nº de regras/buckets)

`aria-label` 23; `aria-labelledby` 23; `non-empty-title` 23; `has-visible-text` 9; `presentational-role` 8; `explicit-label` 5; `implicit-label` 5; `landmark-is-top-level` 4; `non-empty-alt` 2; `is-on-screen` 2; `no-focusable-content` 2; `no-implicit-explicit-label` 2; `hidden-explicit-label` 2; `caption` 2; `valid-lang` 2.

- Os 7 itens `I` são pares (regra, implementação `evaluate`), não check IDs; não se somam nem se confundem com `S` (check IDs) nem com `E_global`.
- **Estado atualizado:** D01 com contagens e listas **COMPROVADAS** contra os originais. O bloqueio aceito na seção 7 fica preservado historicamente, mas não é mais necessário para estes itens.

## 9. Consolidação final D01 (05/12/2026)

Fontes: J1 `/data/data/com.termux/files/usr/tmp/opencode/CODE-A02R-J1-rule-check-matrix.csv` (SHA-256 `c49711c53b9ff3b5d8598ac223654609155e06424b67165448ce2bb982065e68`) e F `.../CODE-A02R-F-axe-core-4.14.1-rules-technical.csv` (`313396ef...`), recuperados do Notion em 05/12/2026 e conferidos.

### 9.1. Contagens reproduzidas

| Indicador | Valor | Como foi obtido |
|---|---|---|
| R referências | 212 | linhas do J1 |
| C IDs distintos | 113 | `count(distinct check_id)` |
| E_global | 99 | `R - C` = `114 - 15` |
| S compartilhados | 15 | check_id com mais de um par (regra, bucket); 114 referências |
| Distintos por regra | 205 | soma de `distinct evaluate_ref` por regra |
| I repetições internas | 7 | `212 - 205` |
| Regras | 105 | `count(distinct rule_id)` |
| evaluate_ref distintos | 96 | global |
| after_ref | 16 referências / 10 IDs | J1 |

### 9.2. Seis grupos de repetição interna I — total de sete repetições

| # | rule_id | bucket | check_id | evaluate_ref | ocorrências | repetições | posições no J1 | implementação |
|---|---|---|---|---|---|---|---|---|
| 1 | `area-alt` | `any` | `non-empty-alt`, `non-empty-title` | `attr-non-space-content-evaluate` | 2 | 1 | 2, 5 | `axe-v4.14.1-checks/lib__checks__generic__attr-non-space-content-evaluate.js` |
| 2 | `avoid-inline-spacing` | `all` | `important-letter-spacing`, `important-word-spacing`, `important-line-height` | `inline-style-property-evaluate` | 3 | 2 | 68, 69, 70 | `axe-v4.14.1-checks/lib__checks__shared__inline-style-property-evaluate.js` |
| 3 | `bypass` | `any` | `header-present`, `landmark` | `has-descendant-evaluate` | 2 | 1 | 80, 81 | `axe-v4.14.1-checks/lib__checks__generic__has-descendant-evaluate.js` |
| 4 | `input-button-name` | `any` | `non-empty-value`, `non-empty-title` | `attr-non-space-content-evaluate` | 2 | 1 | 122, 125 | `axe-v4.14.1-checks/lib__checks__generic__attr-non-space-content-evaluate.js` |
| 5 | `input-image-alt` | `any` | `non-empty-alt`, `non-empty-title` | `attr-non-space-content-evaluate` | 2 | 1 | 129, 132 | `axe-v4.14.1-checks/lib__checks__generic__attr-non-space-content-evaluate.js` |
| 6 | `label` | `any` | `non-empty-title`, `non-empty-placeholder` | `attr-non-space-content-evaluate` | 2 | 1 | 141, 142 | `axe-v4.14.1-checks/lib__checks__generic__attr-non-space-content-evaluate.js` |

Soma das repetições: 1 + 2 + 1 + 1 + 1 + 1 = 7.

### 9.3. Quinze IDs compartilhados S

| check_id | referências | pares regra/bucket | regras | buckets | posições no J1 |
|---|---|---|---|---|---|
| `aria-label` | 23 | 23 | area-alt, aria-command-name, aria-dialog-name, aria-input-field-name, aria-meter-name, aria-progressbar-name, aria-tab-name, aria-toggle-field-name, aria-tooltip-name, aria-treeitem-name, button-name, empty-heading, frame-title, image-alt, input-button-name, input-image-alt, label, link-name, object-alt, role-img-alt, select-name, summary-name, svg-img-alt | any | 3, 14, 19, 26, 30, 33, 45, 50, 55, 59, 73, 93, 105, 115, 123, 130, 139, 157, 170, 179, 188, 196, 200 |
| `aria-labelledby` | 23 | 23 | area-alt, aria-command-name, aria-dialog-name, aria-input-field-name, aria-meter-name, aria-progressbar-name, aria-tab-name, aria-toggle-field-name, aria-tooltip-name, aria-treeitem-name, button-name, empty-heading, frame-title, image-alt, input-button-name, input-image-alt, label, link-name, object-alt, role-img-alt, select-name, summary-name, svg-img-alt | any | 4, 15, 20, 27, 31, 34, 46, 51, 56, 60, 74, 94, 106, 116, 124, 131, 140, 158, 171, 180, 189, 197, 201 |
| `non-empty-title` | 23 | 23 | area-alt, aria-command-name, aria-dialog-name, aria-input-field-name, aria-meter-name, aria-progressbar-name, aria-tab-name, aria-toggle-field-name, aria-tooltip-name, aria-treeitem-name, button-name, empty-heading, frame-title, image-alt, input-button-name, input-image-alt, label, link-name, object-alt, role-img-alt, select-name, summary-name, svg-img-alt | any | 5, 16, 21, 28, 32, 35, 47, 52, 57, 61, 75, 95, 104, 117, 125, 132, 141, 159, 172, 181, 190, 198, 202 |
| `has-visible-text` | 9 | 9 | aria-command-name, aria-tab-name, aria-toggle-field-name, aria-tooltip-name, aria-treeitem-name, empty-heading, empty-table-header, link-name, summary-name | any | 13, 44, 49, 54, 58, 92, 96, 156, 195 |
| `presentational-role` | 8 | 8 | button-name, empty-table-header, frame-title, image-alt, input-button-name, label, object-alt, select-name | any | 78, 97, 107, 118, 128, 143, 173, 191 |
| `implicit-label` | 5 | 5 | button-name, input-button-name, input-image-alt, label, select-name | any | 76, 126, 133, 137, 186 |
| `explicit-label` | 5 | 5 | button-name, input-button-name, input-image-alt, label, select-name | any | 77, 127, 134, 138, 187 |
| `landmark-is-top-level` | 4 | 4 | landmark-banner-is-top-level, landmark-complementary-is-top-level, landmark-contentinfo-is-top-level, landmark-main-is-top-level | any | 145, 146, 147, 148 |
| `non-empty-alt` | 2 | 2 | area-alt, input-image-alt | any | 2, 129 |
| `no-implicit-explicit-label` | 2 | 2 | aria-input-field-name, aria-toggle-field-name | none | 29, 53 |
| `no-focusable-content` | 2 | 2 | aria-text, nested-interactive | any | 48, 168 |
| `caption` | 2 | 2 | audio-caption, video-caption | none | 66, 212 |
| `is-on-screen` | 2 | 2 | blink, marquee | none | 71, 163 |
| `valid-lang` | 2 | 2 | html-lang-valid, valid-lang | none | 111, 211 |
| `hidden-explicit-label` | 2 | 2 | label, select-name | none | 144, 192 |

Todos os 15 IDs têm mais de um par (regra, bucket) na fonte J1, o que os define como compartilhados.

### 9.4. Metodologia e interseções

- **E_global=99** conta ocorrências além da primeira por `check_id` no J1 inteiro. Como todo ID repetido está em S, `E = 114 referências de S - 15 IDs = 99`.
- **S=15** conta IDs que aparecem em mais de uma regra/bucket; mede compartilhamento entre regras.
- **I=7** conta repetições de `evaluate_ref` dentro da lista de uma mesma regra; mede repetição interna. `avoid-inline-spacing` responde por 2 das 7.
- Não são o mesmo fenômeno: E é global por check; S é compartilhamento entre regras/buckets; I é repetição por regra.
- **I ∩ S** (check_ids): non-empty-alt, non-empty-title — 2 dos 15. I envolve 9 check IDs distintos; 13 IDs de S não participam de I.
- O conjunto de 15 IDs S **não** é o conjunto de 15 check IDs com divergência de diretório do D02 (interseção de 3: `non-empty-title`, `non-empty-alt`, `has-visible-text`).

### 9.5. Conclusões superadas

- A seção 7 (bloqueio aceito) permanece histórica; com os originais recuperados, o bloqueio não é mais necessário para D01.
- Na seção 8, o item "sem novas listas individuais; permanece PARCIAL" fica superado por esta consolidação.
- `I=7` deixa de ser `NÃO VERIFICADO`.
- A tabela da seção 1 e a conclusão da seção 3 refletem o estado **anterior** à recuperação (D01-05 `EM CONFLITO`, D01-06 `BLOQUEADO`, D01-17/18 `0`/`BLOQUEADO`, ausência de listas); o estado atual está nesta seção 9 e no CSV atualizado. Elas são mantidas como histórico.
- Observação de fonte: a coluna `check_json_found` do J1 contém o literal `undefined` nas 212 linhas; `check_js_found=yes` ocorre em 212. O CSV registra isso em D01-15/D01-16 sem converter em sucesso.

### 9.6. Estado proposto

`D01 CONSOLIDADO COM EVIDÊNCIA` (contagens e listas reproduzidas nos originais). Não é `PASS` contratual e aguarda revisão independente.
