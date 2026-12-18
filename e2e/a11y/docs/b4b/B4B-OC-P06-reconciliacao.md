# P06 / B4 — metadata-function-map: o que falta para concluir

## Escopo e estado

- Baseline documental: `feat/code-accessibility`, `37844b1` (após commit local de 05/12/2026; sem push).
- `P06` no contrato B1/B3/B4: `BLOQUEADO` / `NÃO VERIFICADO` / `PENDENTE DE COMPROVAÇÃO`.
- Estado após esta execução: **P06 CONCLUÍDO DOCUMENTALMENTE/ESTATICAMENTE** (05/12/2026), com revisão independente por subagente.
- Fronteira: o binding runtime do mapa no motor durante execução real é `P07/B7`; não faz parte da conclusão documental do P06 e permanece `NÃO VERIFICADO`.

## 1. O que o P06 exige

1. Fonte oficial do `metadata-function-map` com proveniência inequívoca.
2. Geração reproduzível do mapa a partir dessa fonte.
3. Comparação com os baselines do contrato (105 regras, 212 referências, 113 IDs, 44 matches).
4. Demonstração do binding efetivo no LIVRO-CAIXA (o mapa usado pelo motor em execução).
5. Revisão independente e aceite.

## 2. Evidência obtida

| Requisito | Evidência | Estado |
|---|---|---|
| Fonte oficial | tarball npm `4.14.1`: `708405` bytes, `SHA-256 e6b0ce02...`, `SHA-512 1477dafa...`, `SHA-1 14d8a6f3...` (3/3) | `COMPROVADO` |
| Tree oficial | tag `v4.14.1`; gerador com blob `e1882045d94c80f8d7f004d0e865639f3d8c3eed` | `COMPROVADO` |
| Geração reproduzível | `runMetadataFunctionMap({ root })` com `glob@13.0.6` local: `exit=0`, `23607` bytes, `SHA-256 2af4f308...`, byte-idêntico ao mapa recuperado | `COMPROVADO` |
| Baselines | 105 regras, 212 referências, 113 IDs, 121 checks, 44 matches, 10 after | `COMPROVADO` |
| Binding runtime no LIVRO-CAIXA | Alpha-02 usa fake adapter; axe-core não instalado; sem `Page`/Playwright | `NÃO VERIFICADO` |
| Build completo | `pnpm run build` bloqueado por `revalidator` ausente | `BLOQUEADO` |
| Revisão independente | executada em 05/12/2026 (§3) | `CONFIRMADA` |
| Aceite do usuário | aceite delegado no encerramento documental da B4-B (06/12/2026) | `ACEITO COM RESSALVAS` |

## 3. Itens da conclusão

1. **Revisão independente por subagente (05/12/2026): CONFIRMED.** Sete itens verificados: hashes do tarball (3/3), blob do gerador, mapa gerado `23607`/`2af4f308...` byte-idêntico ao recuperado, `167 = 107 + 10 + 50`, baselines `105/121/212/113/102/44/10`, `0` referências J1 ausentes do mapa, e `revalidator` ausente com o build completo incapaz de produzir o mapa neste ambiente.
2. **Build completo**: `BLOCKED` por `revalidator`; não impede a conclusão documental porque a geração direta foi reproduzida. Instalação não autorizada.
3. **Binding runtime**: `P07/B7`, `NÃO VERIFICADO`; requer integração axe/Playwright (`Alpha-03`, `NOT RUN`).
4. **Aceite do usuário**: pendente sobre o estado documental; não converte nada em `PASS`.

## 3.1. Veredito

`P06` **CONCLUÍDO DOCUMENTALMENTE**: fonte oficial inequívoca, gerador executável, mapa reproduzido byte-idêntico, baselines conferidos e revisão independente realizada. `NÃO VERIFICADO` apenas quanto ao binding runtime, que pertence a `P07/B7`.

## 4. Distinções preservadas

- Geração do mapa ≠ binding runtime ≠ resultado de acessibilidade.
- Mapa byte-idêntico ao artefato recuperado prova reprodução e integridade da cópia, não autenticidade do artefato original no Notion.
- `CONFIRMADO EM RUNTIME` não se aplica: não houve runtime.
- `P06` permanece `NÃO VERIFICADO` quanto ao binding; a geração está comprovada.

## 5. Comandos executados

```bash
ln -sfn /data/data/com.termux/files/home/.npm/_npx/b8d86e6551a4f492/node_modules node_modules
node --input-type=module -e "import { runMetadataFunctionMap } from './build/run-build/metadata-function-map.mjs'; runMetadataFunctionMap({ root: process.cwd() });"
sha256sum lib/core/base/metadata-function-map.js
```

Resultado: `exit=0`; `2af4f308359199831a6f07f6ada2e957434943c8869de78de98657d807bcd41c`.

## 6. Estado final

`P06`: **CONCLUÍDO DOCUMENTALMENTE** com revisão independente. Binding runtime `NÃO VERIFICADO` (`P07/B7`); build completo `BLOCKED` (`revalidator`). `B4` **NÃO CONCLUÍDA**. Nenhuma conversão `not-applicable→PASS`, `unknown→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS` ou `PASS`.
