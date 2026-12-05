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
| D01-09/10 | `after_ref` | referências / distintos | `10` / `10` | J1 recuperado | `PARCIAL` |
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
