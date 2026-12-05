# B4B-OC-D06 — build completo versus geração direta

## Escopo e estado

- Baseline: `feat/code-accessibility`, `b3d0e0b975262bb92acc40764277dfb2c6b14237`.
- Estado: build completo `BLOCKED`; geração direta histórica `RELATADA`, não reexecutada. Não é `PASS`.

## 1. Dois estados distintos, não contradição

| Estado | Evidência histórica | Situação atual |
|---|---|---|
| Build completo | `pnpm run build` → `node build/run-build.mjs`; `BLOCKED`, `ERR_MODULE_NOT_FOUND: revalidator`, `Cannot find package 'revalidator'` importado de `build/validate-files.mjs` | `BLOCKED`; sem checkout axe-core |
| Geração direta do mapa | `runMetadataFunctionMap`; `node --input-type=module -e "import { runMetadataFunctionMap } from './build/run-build/metadata-function-map.mjs'; runMetadataFunctionMap({ root: process.cwd() });"`; `exit=0`; `BYTE_IDENTICAL=yes`; `23607` bytes; SHA-256 `2af4f308...`; SHA-512 `8a1822dd...`; `glob@13.0.6` | `NÃO REPRODUZIDA`: checkout, gerador e dependências ausentes |

O sucesso da função geradora isolada não prova o build completo; a falha do build não invalida a geração histórica.

## 2. Verificações executadas agora

| Verificação | Resultado |
|---|---|
| `require.resolve('revalidator')` | `MODULE_NOT_FOUND` |
| `package.json` declara `revalidator`? | Não |
| `require.resolve('glob')` | `node_modules/glob`, versão `10.5.0` (não `13.0.6`) |
| `axe-core` / `@axe-core/playwright` instalados? | Não |
| Checkout `axe-core-4.14.1-source` presente? | Não |
| `build/run-build/metadata-function-map.mjs` localizado? | Não |
| `B4B-metadata-function-map` recuperado | `23607` bytes; SHA-256 `2af4f308359199831a6f07f6ada2e957434943c8869de78de98657d807bcd41c`; SHA-512 `8a1822dd66c8636859f55a618bd9081b6ece98cba0429d77e929b123990c822bbb706f171997d6c2b4072098c0c4cc5758d192adce0529dfa1b56c8beec0575a` |
| Hash confere com `B4B-evidence-manifest.md`? | Sim (integridade da cópia) |
| Chaves do mapa | `167 = 107 evaluate + 10 after + 50 matches` |
| `metadata-map-READ.md` (leitura formatada) versus mapa | Conteúdo idêntico após remover o wrapper e os números de linha |

Nenhum comando de build ou de geração foi executado: não há fonte local e não é autorizado instalar dependências.

## 3. O que falta para reproduzir

1. Checkout oficial `axe-core v4.14.1` no commit `c3f48c6357ceafa6677492091adbf89a72cad527` (ou tarball original `e6b0ce02...`).
2. Dependência `revalidator` para o build completo (instalação exige autorização explícita).
3. `glob@13.0.6` para corresponder ao ambiente histórico (o atual é `10.5.0`).

## 4. Estado

- Build completo: `BLOCKED`.
- Geração direta: histórica `RELATADA`; atual `NOT RUN`.
- Mapa recuperado: integridade de cópia confirmada; autenticidade e reprodutibilidade **NÃO VERIFICADAS**.
- Nenhuma conversão `not-applicable→PASS`, `unknown→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral` ou `PASS`.

## 5. Atualização com fontes recuperadas (05/12/2026)

- Fonte oficial obtida: tarball npm `axe-core-4.14.1.tgz` com `708405` bytes, `SHA-256 e6b0ce02...`, `SHA-512 1477dafa...` e `SHA-1 14d8a6f3...`, todos conferentes com o contrato. O tarball npm contém apenas o build (`axe.js`), sem `lib/`.
- Código-fonte da tag `v4.14.1` obtido do GitHub; `package.json` `version=4.14.1`; o blob SHA do gerador `build/run-build/metadata-function-map.mjs` é `e1882045d94c80f8d7f004d0e865639f3d8c3eed`, idêntico ao registrado no contrato. Isso valida o conteúdo do gerador, não todo o checkout.
- **Geração direta: ainda NÃO REPRODUZIDA.** A tentativa com `NODE_PATH` apontando para o `node_modules` do projeto falhou com `ERR_MODULE_NOT_FOUND`: a resolução ESM não usa `NODE_PATH`, e `glob` não está no checkout. Nada foi instalado.
- **Build completo: continua `BLOCKED`.** `revalidator` segue ausente e não foi instalado.
- `glob` disponível no projeto: `10.5.0`; histórico `13.0.6`.
- Mapa recuperado: integridade de cópia confirmada; `167 = 107 + 10 + 50`; `metadata-map-READ.md` idêntico ao mapa após remover wrapper e numeração.
- Para reproduzir: autorização para instalar `revalidator` (build) e `glob@13.0.6` (ou aceitar `10.5.0`) em ambiente isolado, ou fornecer um ambiente já preparado.
