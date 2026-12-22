# Anexo de auditoria — hashes declarados e confiança dos resultados (C.4/R2.26)

> **Natureza:** anexo de auditoria. Os relatórios originais **não foram reescritos**. Este documento registra divergências identificadas e como reinterpretá-las.
> **SHA-base da comparação histórica:** `a2eae76d6b642ffd65c680074d63126ba12f1465` · **branch:** `feat/app-layout-redesign`
> **Gerado em:** 2026-12-22T18:04:13.114Z
> **Escopo:** fotografia da árvore existente naquele SHA; os números abaixo não representam o HEAD atual após a reorganização posterior.
> **Dados completos:** `ANEXO-HASHES.json` (hash declarado → arquivos correspondentes na árvore comparada).

## 1. Hashes de fontes nos relatórios

Os relatórios de revisão citam SHA-256 dos arquivos usados na execução. Muitos desses valores **não correspondiam aos arquivos da árvore comparada**, por três motivos comprovados:

1. a árvore foi migrada de `tmp-c13` para `e2e/c4/r26` (edição de caminhos dentro de validadores, casos e runner);
2. validadores foram ajustados depois (ex.: adoção da API central `api.cjs`);
3. alguns núcleos foram refinados entre revisões (ex.: AUD-C → D).

Os hashes declarados continuam válidos como **registro do que foi executado** na árvore de origem; não são hashes dos arquivos atuais.

| Relatório | Hashes declarados | Correspondem à árvore comparada |
|---|---:|---:|
| `evidencias/r2-6-4/RELATORIO-FASE0.md` | 3 | 1 |
| `evidencias/r2-6-4/RELATORIO-FASE1.md` | 5 | 2 |
| `evidencias/r2-6-4/RELATORIO-FASE2.md` | 1 | 1 |
| `evidencias/r2-6-4/RELATORIO-FASE3.md` | 1 | 1 |
| `evidencias/r2-6-4/RELATORIO-FASE4.md` | 1 | 1 |
| `evidencias/r2-6-4/RELATORIO-FASE5.md` | 3 | 2 |
| `evidencias/r2-6-4/RELATORIO-FASE6.md` | 3 | 1 |
| `evidencias/r2-6-4/RELATORIO-R2-6-4.md` | 7 | 2 |
| `evidencias/r2-6-5/RELATORIO-R2-6-5.md` | 11 | 2 |
| `evidencias/r2-6-6/RELATORIO-R2-6-6.md` | 6 | 2 |
| `evidencias/r2-6-6-a01/RELATORIO-A01.md` | 7 | 2 |
| `evidencias/r2-6-6-a01b/RELATORIO-A01B.md` | 8 | 2 |
| `evidencias/r2-6-6-a02/RELATORIO-A02.md` | 7 | 1 |
| `evidencias/r2-6-6-a02b/RELATORIO-A02B.md` | 7 | 1 |
| `evidencias/r2-6-6-a03/RELATORIO-A03.md` | 8 | 2 |
| `evidencias/r2-6-6-a03b/RELATORIO-A03B.md` | 8 | 3 |
| `evidencias/r2-6-6-d/RELATORIO-R266-AUD-D.md` | 11 | 6 |
| `evidencias/r2-6-6-r266-aud/RELATORIO-R266-AUD.md` | 10 | 4 |
| `evidencias/r2-6-6-r266-aud-b/RELATORIO-R266-AUD-B.md` | 11 | 7 |
| `evidencias/r2-6-6-r266-aud-c/RELATORIO-R266-AUD-C.md` | 12 | 6 |
| **Total** | **130** | **49** |

Onde um hash casa, ele identifica o arquivo correspondente naquela árvore (ex.: núcleos `cores/c4-v05-b-*-core.cjs`, fixtures compartilhadas). Onde não casa, o valor é histórico.

## 2. Confiança dos resultados (AUD-B/C/D)

Os artefatos registram `winnerConfidence`:

| Revisão | Casos | `condicionado` | `confiavel` | `cascadeLimitations` preservado |
|---|---:|---:|---:|---|
| AUD-B | 7 | 7 | 0 | **sim** (`"delimitado"`) |
| AUD-C | 5 | 5 | 0 | não |
| AUD-D | 10 | 10 | 0 | não |

O núcleo só declara `confiavel` quando os cinco mecanismos da cascata estão `ausente-confiavel`. **PASS significa que o valor e a declaração vencedora coincidem com os oráculos; não significa resolução de cascata plenamente verificada.** Nos casos `condicionado`, faltam os dados de qual mecanismo gerou a condição (exceto em AUD-B).

## 3. Contrato de estados

O relatório da AUD-D descreve quatro estados (`PASS/FAIL/BLOCKED/INSUFFICIENT`). No código, `contrato-disputa.cjs` produz apenas `PASS/FAIL/INSUFFICIENT`; `BLOCKED` vem do tratamento de exceção do validador. A descrição do relatório é mais ampla que o contrato implementado.

## 4. Nomenclatura e outros registros

- Campos equivalentes com nomes diferentes entre revisões: `cromiumReal` × `chromiumReal`; `nucleoSha256` × `coreSha256`.
- O relatório da AUD-D menciona “C2 corrigido”. O C2 da AUD-C não foi alterado; a correção existe no teste unitário da AUD-D.

## 5. O que este anexo não faz

- Não altera os relatórios, os resultados ou os estados originais.
- Não declara os resultados atuais reproduzidos: a reprodução depende de reexecução autorizada do harness.


## 6. Atualização de conformidade após a reorganização

Esta tabela é uma referência histórica e não deve ser reutilizada como verificação de checksums do HEAD posterior. A correção da API central e a execução dos testes de contrato são verificações distintas da comparação histórica dos 130 hashes.

Na revisão posterior, a contenção de caminhos foi endurecida com comparação por `path.relative()`, incluindo proteção contra diretórios irmãos com prefixo semelhante e travessia em `file()`. Os testes de contrato correspondentes são executados pelo job GitLab `c4-r26` antes da suíte com Chromium. Isso não recalcula nem substitui os hashes históricos registrados neste anexo.


## 6. Atualização de conformidade após a reorganização

Esta tabela é uma referência histórica e não deve ser reutilizada como verificação de checksums do HEAD posterior. A correção da API central e a execução dos testes de contrato são verificações distintas da comparação histórica dos 130 hashes.

Na revisão posterior, a contenção de caminhos foi endurecida com comparação por `path.relative()`, incluindo proteção contra diretórios irmãos com prefixo semelhante e travessia em `file()`. Os testes de contrato correspondentes são executados pelo job GitLab `c4-r26` antes da suíte com Chromium. Isso não recalcula nem substitui os hashes históricos registrados neste anexo.
