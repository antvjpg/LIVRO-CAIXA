# B4-C — revisão independente e parecer final

## 1. Escopo e independência

- **Data:** 05/12/2026 (Termux/Android).
- **Revisor:** subagente independente, sem participação na implementação da B4-C; mandato somente leitura (nenhum arquivo modificado, nenhum commit).
- **Base:** `feat/code-accessibility`, HEAD `8a1595a`, mais as alterações locais da B4-C (código de `B4C-P01`, índice e documentos).
- **Escopo:** versão consolidada da B4-C — proveniência, índice por entrada, decisões `B4C-P01..P08`, invariante no-PASS, encaminhamentos B5/B6/B7.
- **Fora de escopo:** runtime axe/Playwright/Page/CDP/Firebase, CI, produção, aceite do produto.

## 2. Método

Leitura integral de `proveniencia.md`, `traceability.md` e `revisao-integrada.md`; inspeção de `core.cjs`, `core.test.cjs`, CSVs e Git; execução de `node --check` e `node --test`; sondas próprias em `node -e`; parser CSV próprio; `sha256sum`; regeneração do índice com escrita interceptada em memória.

## 3. Resultados por verificação

| # | Verificação | Resultado observado | Status |
|---|---|---|---|
| 1 | Documentos | Lidos integralmente; na época, declaravam B4-C `PARCIAL`, sem schema e sem `PASS`; B4 `NÃO CONCLUÍDA` | `CONFIRMED` |
| 2 | Código e testes | `node --check` OK; **25 testes, 25 pass**, 0 fail (21 em `core.test.cjs` + 4 em `caller.test.cjs`); sondas (a)–(e) confirmadas: requestId da execução nos dois caminhos, `context.capabilityRequestId` preservado, colisão não sobrescrita, ausência não cria chave, `undefined`→`null` | `CONFIRMED` |
| 3 | Índice | 212 registros, 20 colunas; chaves 212/212/212 no índice/J1/D02, 1:1; `j1_row`/`d02_row` corretos; **0 divergências** campo a campo; distribuições 155/38/19, 168/44, 202/10, 204/8; SHA-256 `964c8850...` conferido; regeneração em memória byte-idêntica (63951 bytes) | `CONFIRMED`; “duas execuções em disco” `NOT VERIFIED` |
| 4 | Atribuição D01/D02 | D01 é resumo (`id,origem,universo,criterio_de_contagem,quantidade,observacoes`, 18 registros); D02 tem as 212 relações; nenhuma atribuição errada fora de citação histórica | `CONFIRMED`; registro Notion `NOT VERIFIED` |
| 5 | Decisões | P01/P02 executados (commit `34f99a2` ancestral do HEAD); P08 com 3 testes; P03→B5/B6, P04→B5/B7, P05→B5, P06→B6, P07→B5; nenhuma decisão pendente implementada silenciosamente | `CONFIRMED` com ressalvas documentais |
| 6 | No-PASS | Nenhum literal `PASS` no código; nenhuma conversão proibida sem negação; estados nativos preservados; `cleanupError`/`CLEANUP_WARNING` descartados pelo Core (documentado em P03, sem promoção) | `CONFIRMED`; lacuna de cleanup registrada |
| 7 | Consistência documental | Snapshots antigos não marcados localmente e afirmações contradizendo o estado atual (CSVs “não produzidos”, “sem diff rastreado”, 19/19, 22 testes, status antigos) | `DIVERGENT` |
| 8 | Encaminhamentos | B4-C não bloqueada por B5/B6/B7; nenhum schema B5 antecipado; `context.capabilityRequestId` declarado provisório | `CONFIRMED` |

## 4. Lacunas encontradas e disposição

| # | Lacuna | Disposição |
|---|---|---|
| 1 | D02/after/D05 “não produzidos” sem marca histórica local (`proveniencia.md`, `revisao-integrada.md`) | Marcado localmente como histórico; estado atual referenciado |
| 2 | Base `7314375` e “sem diff rastreado” contradizendo o estado atual | Nota local estendida em `revisao-integrada.md` |
| 3 | Contagens obsoletas: `22` testes e `19/19` | Anotadas com “na época” e valor atual 25/25 |
| 4 | `j1_row`/`d02_row` descritos como “linha” | Esclarecido: ordinal de registro de dados (1-based, sem cabeçalho) |
| 5 | Status “AGUARDA DECISÃO” remanescente em P03/P04/P05/P07 | Marcados como “estado anterior”; decisão registrada abaixo |
| 6 | `cleanupError`/`CLEANUP_WARNING` não preservados | Já documentado em `B4C-P03`; encaminhado a B5/B6 |
| 7 | Notion informa D01 com 20 linhas/19 registros; medição 19/18 | Divergência declarada; não resolvida por suposição |

## 5. Não verificado

- Conteúdo do Notion (sem acesso no ambiente do revisor).
- Literal “SHA-256 idêntico em duas execuções em disco” (feita uma regeneração em memória byte-idêntica).
- Runtime axe-core/Playwright/browser/CDP/C4/Firebase, CI, produção.
- Autenticidade/proveniência dos J1/F originais (os hashes provam integridade da cópia, não origem).
- Reprodução das revisões independentes anteriores e das listas completas §9.2/§9.3 do D01.

## 6. Veredito da revisão independente

**APROVADO COM RESSALVAS** para os artefatos técnicos da B4-C: índice, distribuições, hash, 1:1, sondas de P01/P02, 25/25 e no-PASS reproduzidos com evidência própria; decisões e encaminhamentos registrados. Ressalvas: inconsistências documentais listadas na §4 e lacuna conhecida de cleanup.

Este veredito **não é `PASS` contratual, não é aceite do produto e não aprova a B4 como um todo**.

## 7. Parecer final da B4-C

**B4-C CONCLUÍDA DOCUMENTALMENTE COM RESSALVAS E ENCAMINHAMENTOS**; aceite registrado em 06/12/2026 (`ENCERRADA DOCUMENTALMENTE COM RESSALVAS`).

- **Fundamento:** modelo de proveniência definido; índice por entrada completo para as 212 relações; P01/P02 executados e testados; P03–P07 decididos com destino explícito; P08 com testes; revisão independente `APROVADO COM RESSALVAS`.
- **Ressalvas mantidas:** cobertura de prova `PARCIAL` (155/38/19); `cleanupError`/`CLEANUP_WARNING` não preservados pelo Core; `context.capabilityRequestId` provisório até a B5; divergência de contagem do D01 no Notion.
- **Encaminhamentos:** cleanup→B5/B6; `contractVersion`→B5/B7; IDs→B5; nomenclatura→B5; sanitização→B6; runtime→B7; `Alpha-03` não iniciada.
- **Estado:** aceite registrado em 06/12/2026; `B4-C ENCERRADA DOCUMENTALMENTE COM RESSALVAS`. Nenhum `PASS`; a B4 permanece `NÃO CONCLUÍDA`.

## 8. Retificação pós-publicação (B4C-R01..R05, 05/12/2026)

Revisão externa do commit `485f400` apontou cinco ressalvas. Cada uma foi verificada e registrada abaixo.

### `B4C-R01` — vínculo do parecer com o SHA final

- **Fato:** a revisão independente foi executada na árvore de trabalho baseada em `8a1595a`, **antes** das correções documentais da §4. Não existe hash da árvore revisada.
- **O que é verificável:** os artefatos técnicos revisados (`core.cjs`, `core.test.cjs`, `B4C-provenance-index.csv`) não mudaram depois: `git diff 485f400 -- <esses arquivos>` é vazio. Hashes atuais: `core.cjs` `58f8dec9...`, `core.test.cjs` `d5384761...`, índice `964c8850...`. As únicas mudanças pós-revisão foram documentais (`proveniencia.md`, `revisao-integrada.md`) e a criação deste documento.
- **O que não é verificável:** a identidade byte a byte da árvore revisada. Estado: `NÃO PRESERVADO`.
- **Consequência:** o veredito vale para os artefatos técnicos publicados; as ressalvas documentais da §4 foram corrigidas depois. Não é `PASS`.

### `B4C-R02` — estado atual contradizia o parecer

- **Fato:** `proveniencia.md` dizia que revisão e parecer estavam pendentes.
- **Correção:** a linha agora registra que revisão (`APROVADO COM RESSALVAS`) e parecer (`B4-C CONCLUÍDA DOCUMENTALMENTE COM RESSALVAS E ENCAMINHAMENTOS`) existem; o aceite formal foi registrado depois, em 06/12/2026.
- **Estado:** `CORRIGIDO DOCUMENTALMENTE`.

### `B4C-R03` — “duas execuções” do índice

- **Fato:** o gerador versionado foi executado em disco nesta retificação (2 execuções primeiro; reforço com mais 5, total 7); todas produziram SHA-256 `964c885078d3c042a21a69cd87128ea15c4c88c6e9b8420da13412fed05c4f63`.
- **Fato do revisor independente:** ele fez uma regeneração em memória byte-idêntica, não duas execuções em disco; a limitação era da verificação dele.
- **Correção:** o texto agora distingue as duas coisas. **Estado:** `COMPROVADO` para as duas execuções do implementador; `NOT VERIFIED` permanece apenas para a repetição pelo revisor independente.

### `B4C-R04` — gerador fora do repositório

- **Fato:** o gerador estava em `/data/data/com.termux/files/usr/tmp/opencode/`.
- **Correção:** versionado em `e2e/a11y/tools/b4c-generate-provenance-index.cjs`, com uso `node e2e/a11y/tools/b4c-generate-provenance-index.cjs <J1.csv> [D02.csv] [saida.csv]`. Executado duas vezes: saída idêntica (`964c8850...`).
- **Limitação remanescente:** o J1 original continua externo ao repositório (recuperado do Notion). **Estado:** `CORRIGIDO`; origem externa permanece documentada.

### `B4C-R05` — snapshots sem identificação local

- **Fato:** a matriz `A02-*` de `traceability.md` e seções antigas de `revisao-integrada.md` mantêm `19/19`, commits antigos e “não rastreados”.
- **Correção:** nota local antes da matriz A02 e nota no topo de `revisao-integrada.md`, marcando os valores como snapshots históricos e apontando o estado atual. Nenhum histórico foi apagado.
- **Estado:** `CORRIGIDO DOCUMENTALMENTE`.

### Estado consolidado

| ID | Estado |
|---|---|
| `B4C-R01` | `NÃO PRESERVADO` (limitação registrada) |
| `B4C-R02` | `CORRIGIDO DOCUMENTALMENTE` |
| `B4C-R03` | `COMPROVADO` (duas execuções; revisor independente não repetiu) |
| `B4C-R04` | `CORRIGIDO` (gerador versionado; J1 externo) |
| `B4C-R05` | `CORRIGIDO DOCUMENTALMENTE` |

Nenhum item é `PASS`; o aceite formal foi registrado em 06/12/2026 (`B4-C ENCERRADA DOCUMENTALMENTE COM RESSALVAS`).

### Apêndice de evidências capturadas (05/12/2026)

Execuções do gerador versionado (5 execuções de reforço, além das 2 anteriores):

```text
run 1: 964c885078d3c042a21a69cd87128ea15c4c88c6e9b8420da13412fed05c4f63
run 2: 964c885078d3c042a21a69cd87128ea15c4c88c6e9b8420da13412fed05c4f63
run 3: 964c885078d3c042a21a69cd87128ea15c4c88c6e9b8420da13412fed05c4f63
run 4: 964c885078d3c042a21a69cd87128ea15c4c88c6e9b8420da13412fed05c4f63
run 5: 964c885078d3c042a21a69cd87128ea15c4c88c6e9b8420da13412fed05c4f63
```

Comando:

```text
node e2e/a11y/tools/b4c-generate-provenance-index.cjs <J1.csv>
sha256sum e2e/a11y/docs/b4c/B4C-provenance-index.csv
```

Artefatos técnicos inalterados desde `485f400`:

```text
$ git diff --stat 485f400 -- e2e/a11y/core/core.cjs e2e/a11y/tests/core.test.cjs e2e/a11y/docs/b4c/B4C-provenance-index.csv
(sem saída = diff vazio)
```

Hashes e tamanho:

```text
58f8dec90ff22aaac9a9e27c5c339f3360698700e99cb616a5a8c18c34a46eae  e2e/a11y/core/core.cjs
d53847614b1f77cde323d2c53f05a59e5c2e55c93147b8b6e87d19138989dcdc  e2e/a11y/tests/core.test.cjs
964c885078d3c042a21a69cd87128ea15c4c88c6e9b8420da13412fed05c4f63  e2e/a11y/docs/b4c/B4C-provenance-index.csv
3151388edf8f3384df688d2f08b3310ef52f0c2fb7a0e9b53981ec176e2863c4  e2e/a11y/tools/b4c-generate-provenance-index.cjs
213 e2e/a11y/docs/b4c/B4C-provenance-index.csv
```

Estado da árvore no momento da captura (as mudanças são somente documentais + o gerador versionado):

```text
 M e2e/a11y/docs/b4c/proveniencia.md
 M e2e/a11y/docs/b4c/revisao-independente.md
 M e2e/a11y/docs/b4d/revisao-integrada.md
 M e2e/a11y/docs/traceability.md
?? e2e/a11y/tools/
```

Limites: esses dados provam determinismo da geração, integridade dos artefatos e ausência de mudança técnica após a revisão. Não provam autenticidade dos J1/F originais nem runtime; e a identidade da árvore efetivamente revisada continua `NÃO PRESERVADA` (`B4C-R01`).
