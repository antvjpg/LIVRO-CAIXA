# B4B-OC-D06 — build completo versus geração direta

## Escopo e estado

- Baseline: `feat/code-accessibility`, `b3d0e0b975262bb92acc40764277dfb2c6b14237`.
- Estado: build completo `BLOCKED`; geração direta histórica `RELATADA`, não reexecutada. Não é `PASS`.

## 1. Dois estados distintos, não contradição

| Estado | Evidência histórica | Situação atual |
|---|---|---|
| Build completo | `pnpm run build` → `node build/run-build.mjs`; `BLOCKED`, `ERR_MODULE_NOT_FOUND: revalidator`, `Cannot find package 'revalidator'` importado de `build/validate-files.mjs` | `BLOCKED` naquela tentativa (histórico); checkout obtido e build reproduzido depois (§5/§8) |
| Geração direta do mapa | `runMetadataFunctionMap`; `node --input-type=module -e "import { runMetadataFunctionMap } from './build/run-build/metadata-function-map.mjs'; runMetadataFunctionMap({ root: process.cwd() });"`; `exit=0`; `BYTE_IDENTICAL=yes`; `23607` bytes; SHA-256 `2af4f308...`; SHA-512 `8a1822dd...`; `glob@13.0.6` | Naquela sessão `NÃO REPRODUZIDA` (checkout/gerador ausentes); depois reproduzida byte-idêntica (§5/§8) |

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

> **Nota (06/12/2026):** estado da sessão inicial; ver §5/§8 para o build reproduzido.

- Build completo: `BLOCKED` (naquela tentativa).
- Geração direta: histórica `RELATADA`; atual `NOT RUN`.
- Mapa recuperado: integridade de cópia confirmada; autenticidade e reprodutibilidade **NÃO VERIFICADAS**.
- Nenhuma conversão `not-applicable→PASS`, `unknown→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral` ou `PASS`.

## 5. Atualização com fontes recuperadas (05/12/2026)

- Fonte oficial obtida: tarball npm `axe-core-4.14.1.tgz` com `708405` bytes, `SHA-256 e6b0ce02...`, `SHA-512 1477dafa...` e `SHA-1 14d8a6f3...`, todos conferentes com o contrato. O tarball npm contém apenas o build (`axe.js`), sem `lib/`.
- Código-fonte da tag `v4.14.1` obtido do GitHub; `package.json` `version=4.14.1`; o blob SHA do gerador `build/run-build/metadata-function-map.mjs` é `e1882045d94c80f8d7f004d0e865639f3d8c3eed`, idêntico ao registrado no contrato. Isso valida o conteúdo do gerador, não todo o checkout.
- **Geração direta: REPRODUZIDA em 05/12/2026.** Com symlink temporário do `node_modules` do cache npx (`glob@13.0.6`) para o checkout temporário, o comando `runMetadataFunctionMap({ root: process.cwd() })` terminou com `exit=0` e produziu `lib/core/base/metadata-function-map.js` de `23607` bytes, SHA-256 `2af4f308359199831a6f07f6ada2e957434943c8869de78de98657d807bcd41c`, byte-idêntico ao mapa recuperado. Nenhuma dependência foi instalada; o symlink existe apenas no checkout temporário.
- A tentativa anterior com `NODE_PATH` falhou com `ERR_MODULE_NOT_FOUND` porque a resolução ESM não usa `NODE_PATH`; permanece registrada como método inválido.
- **Build completo: continua `BLOCKED`.** `revalidator` segue ausente e não foi instalado.
- `glob` disponível no projeto: `10.5.0`; cache npx: `13.0.6` (histórico).
- Mapa recuperado: integridade de cópia confirmada; `167 = 107 + 10 + 50`; `metadata-map-READ.md` idêntico ao mapa após remover wrapper e numeração.
- Para reproduzir: autorização para instalar `revalidator` (build) e `glob@13.0.6` (ou aceitar `10.5.0`) em ambiente isolado, ou fornecer um ambiente já preparado.

## 6. Inventário de dependências do build completo (05/12/2026)

O `package.json` da fonte oficial `v4.14.1` declara `55` dependências de desenvolvimento. Cruzando com o `node_modules` do projeto e o cache npx local:

- disponíveis: `6` (`@babel/core`, `chalk`, `chokidar`, `emoji-regex`, `execa`, `glob`);
- ausentes: `49`, incluindo `revalidator`, `esbuild`, `jsdom`, `selenium-webdriver`, `typescript`, `prettier`, `eslint`, `mocha`, `chai`, `sinon`, `jsdoc` e outras.

Consequência: o build completo não pode ser executado sem instalar dezenas de dependências, o que não foi autorizado. A falha inicial em `revalidator` é apenas a primeira da cadeia.

## 7. Conclusão do D06

- **Geração direta do `metadata-function-map`: CONCLUÍDA.** Executada e verificada byte-idêntica (`23607`, SHA-256 `2af4f308...`), com revisão independente por subagente (7 itens `CONFIRMED`).
- **Build completo: BLOQUEADO** naquele momento. O usuário autorizou depois o ambiente isolado (Opção A); o resultado está na seção 8.
- Nenhum dos dois estados é `PASS`; o D06 não declara runtime nem binding na aplicação.

## 8. Build completo executado em ambiente isolado (05/12/2026)

Autorizado pelo usuário (Opção A). Tudo ocorreu no checkout temporário `/data/data/com.termux/files/usr/tmp/opencode/B4B-OC/axe-core-4.14.1-source`; nada foi alterado no repositório LIVRO-CAIXA.

### Ambiente

- `pnpm 12.26.0`, `npm 12.2.3`, Node `v26.14.0`, Termux/Android.
- `pnpm install --ignore-scripts --frozen-lockfile`: `956` pacotes, lockfile respeitado.
- `pnpm rebuild esbuild`: postinstall executado para `esbuild@0.10.2`; o pacote suporta `android arm64` e o binário foi obtido.
- Nenhuma instalação no projeto; nenhum `package.json`, lockfile, workflow ou código do LIVRO-CAIXA alterado.

### Execução e resultado

```bash
cd /data/data/com.termux/files/usr/tmp/opencode/B4B-OC/axe-core-4.14.1-source
npm_config_manage_package_manager_versions=false node build/run-build.mjs
```

- `build-exit=0`.
- `axe.js`: `1482679` bytes, SHA-256 `fd334aa2da229d401b8f58a11644cd1ae520d8a2418a74905988f2db940ffd4b`.
- `axe.min.js`: `653780` bytes, SHA-256 `29348999450cdf2849a8e70b7912fc2da85a849da39c0d0d5394f51d4a9ed95c`.
- `lib/core/base/metadata-function-map.js`: `23607` bytes, SHA-256 `2af4f308359199831a6f07f6ada2e957434943c8869de78de98657d807bcd41c`, byte-idêntico ao mapa recuperado.

### Comparação com a distribuição oficial do npm

- O tarball oficial (`708405` bytes, SHA-256 `e6b0ce02...`) foi extraído separadamente.
- `axe.js` gerado é **byte-idêntico** ao `axe.js` publicado.
- `axe.min.js` gerado é **byte-idêntico** ao `axe.min.js` publicado.
- Consequência: a árvore da tag `v4.14.1` + lockfile reproduz exatamente os artefatos publicados.

### Auditoria independente por subagente

- `CONFIRMED`: nenhuma alteração no repositório (somente os dois arquivos já não commitados na época); hash e byte-identidade do mapa; hash e byte-identidade de `axe.js` e `axe.min.js` contra o pacote npm; hash do tarball; `167 = 107 + 10 + 50`; nenhum arquivo do LIVRO-CAIXA tocado pelo build (mtimes anteriores ao build).
- `NOT VERIFIED`: o `exit code` do comando de build não foi reexecutado pelo auditor; o `exit=0` é observado nesta execução, e os artefatos são consistentes com sucesso. Não é `PASS` contratual.

### Estado do D06

- Build completo: **REPRODUZIDO** em ambiente isolado, com artefatos byte-idênticos à distribuição oficial.
- Geração direta: **REPRODUZIDA** (seção 5).
- Runtime/binding no LIVRO-CAIXA: continua `NÃO VERIFICADO` (`P07/B7`).
- Nenhuma conversão no-PASS; nenhum `PASS` contratual.
