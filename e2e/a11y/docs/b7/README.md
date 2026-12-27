# B7 — Runtime A11Y real

Incremento inicial de 11/12/2026. Não concede `PASS` contratual, aprovação independente ou aceite humano.

## Escopo deste incremento

- Adaptador real `adapters/axe-adapter.cjs`: axe-core, recebe uma Page emprestada; o runner (`runtime/axe-runner.cjs`) é dono do ciclo de vida de Browser/BrowserContext/Page e o libera com registro de ownership/cleanup.
- Executor `runtime/run-axe.cjs`: monta um request válido do B5, chama o Caller/Core reais e imprime resumo estruturado.
- Job `Runtime A11Y (axe + Chromium)` no workflow `.github/workflows/a11y.yml`.
- Testes puros do mapeamento em `tests/axe-adapter.test.cjs`.

## Regras preservadas

- Sem violações **não** é `PASS`: o estado permanece `unknown`; axe cobre apenas as regras executadas no escopo.
- Violações e incompletos são preservados como achados brutos; nenhum estado é normalizado.
- Saída minimizada: apenas id de regra, impacto e contagem. Nenhum HTML, texto de nó ou seletor sai do adaptador.
- `executionStatus` continua `completed|incomplete|failed|rejected`; o executor sai 0 somente com `completed`.
- C10: o diretório da execução (`e2e/.artifacts/a11y/<runId>/`) é publicado como artifact do GitHub com retenção de 30 dias; o JSON do registro também pode ir para `$RUNNER_TEMP` (modo 0600). Nenhum dado bruto é publicado.

## Como executar

```
node e2e/a11y/runtime/run-axe.cjs --url http://127.0.0.1:8000/index.html \
  [--tags wcag2a,wcag2aa,wcag21a,wcag21aa,wcag22aa] [--json-out arquivo.json]
```

- **Termux/Android:** `NOT RUN` — Playwright aborta com `Unsupported platform: android`. Não simular execução.
- **CI (ubuntu):** job do workflow `C.O.D.E. A11Y`, com servidor estático local e Chromium instalado.

## O que este incremento NÃO prova

- Cobertura de todas as páginas/estados do aplicativo.
- Conformidade WCAG (ausência de violações não é conformidade).
- Interrupção física, cancelamento em runtime ou cleanup de sessão real.
- Retenção operacional dos artefatos de runtime (C15).

## Evidência de CI (11/12/2026)

- Workflow `C.O.D.E. A11Y`, run `48823477928` no commit `b03001c8`, branch `feat/code-accessibility`: **ambos os jobs aprovados** (`Contrato A11Y` e `Runtime A11Y (axe + Chromium)`).
- Resultado do runtime contra `index.html` servido localmente: `executionStatus: completed`, `accessibilityState: violations`, `operationError: null`.
- Violações observadas (1 nó cada): `aria-prohibited-attr` (serious), `aria-valid-attr-value` (critical), `nested-interactive` (serious).
- Interpretação: o encanamento de runtime funciona; as violações são achados reais de acessibilidade a tratar numa rodada corretiva da B7. **Não são PASS e não são conformidade WCAG.**
- Cobertura limitada à tela inicial pública; estados autenticados e demais páginas permanecem `NOT RUN`.

## Correção das violações axe da Início (11/12/2026)

- **Diagnóstico local** (Chromium headless + CDP + axe no Termux, imprimindo somente seletores): `#contasPeriodSummary` (`aria-prohibited-attr`), `span[aria-controls="patrimonySparkBox"]` (`aria-valid-attr-value`), `.invest-summary-card` (`nested-interactive`).
- **Correções:** `role="group"` em `#contasPeriodSummary`; `aria-controls` somente quando a caixa controlada é renderizada; card de investimentos vira `group` (sem botão aninhado) e o toggle de detalhamento mantém suporte a teclado.
- **Verificação local real:** violações 0 (antes 3). Permanecem 5 itens `color-contrast` como `incomplete` (inspeção necessária, não são violações).
- **CI:** `C.O.D.E. A11Y` run `48832692835` no commit `fe56d9b5` aprovada com `--fail-on-violations`; `C.O.D.E. E2E` run `48832743291` no mesmo commit aprovada (sem regressão da suíte do app).
- **Commits:** `313730b5` (correção), `fe56d9b5` (gate de violações no runtime).
- **Limites:** a verificação cobre a tela inicial pública; itens de contraste seguem sem inspeção manual; cobertura de estados autenticados permanece `NOT RUN`.

## Varredura autenticada com credenciais efêmeras (11/12/2026)

- **Implementação:** `e2e/livro-caixa/smoke/a11y-runtime.spec.js` reutiliza a sessão QA efêmera do fluxo E2E existente (conta criada pela UI, sem GitHub Secrets, excluída no teardown) e o axe-core já declarado.
- **Minimização:** o resultado é reduzido dentro do navegador; somente id de regra, impacto e contagem saem da página.
- **Gate:** falha em qualquer violação; ausência de violações não é aprovação.
- **Evidência real:** `C.O.D.E. E2E` run `48840355049` no commit `53dd70cb`: `success`; o spec aparece no `results.json` e no relatório sanitizado publicado.
- **Limites:** a versão versionada percorre as 9 abas principais; o run 48885289513 passou sem violações. Estados/interações internos e demais páginas seguem não cobertos. Os 5 itens de contraste seguem `incomplete` (inspeção visual manual indisponível no Termux).

## Contraste verificado por amostragem de pixels (11/12/2026)

- **Método:** Chromium headless + CDP no Termux; screenshot decodificado (PNG) e amostragem de cores dentro da caixa de cada alvo, excluindo a cor do texto, com limite WCAG por tamanho/peso. Nenhum texto da página foi impresso.
- **Razões medidas (com o overlay de login oculto apenas no diagnóstico):** h1 10,55; saudação 6,87; data 7,82; label do card total 8,24; chevron 15,90 — todos acima do limite (3 para texto grande, 4,5 para os demais).
- **Defeito real corrigido:** `.balance-card.total .label` era escuro sobre card escuro em larguras acima de 680px, porque a regra de cor clara estava presa ao `@media (max-width:680px)`. A regra equivalente passou a valer em qualquer largura (`style/layout.css`).
- **Limites:** medição no estado público com o overlay oculto; o estado autenticado é coberto pela varredura axe do E2E; demais abas não amostradas.

## Registro B5 no runtime (11/12/2026)

- `--json-out` passa a gravar o **registro B5** (`toRuntimeRecord` → `toA11yRecord` + `assertArtifactOfType('a11y-record')`), não o resultado bruto do Core.
- O registro é projetado e validado antes da persistência; proveniência só entra como `provenance.source` permitido.
- Testes: `axe-runner.test.cjs` 7/7; A11Y **260/260**. Runtime A11Y/B7 segue `NOT RUN` no Termux; a execução real é a do CI.

## Armazenamento por execução (11/12/2026)

Decisão do proprietário: manifesto e resumo axe em diretório isolado por `runId`, referências cruzadas e destino físico autorizado.

- `runtime/artifact-store.cjs` grava em `e2e/.artifacts/a11y/<runId>/`:
  - `proveniencia/minimization-manifest.json` — schema `a11y-minimization-manifest/1.0`, determinístico, só campo/ação/motivo, com SHA-256 do resumo. Retenção: classe `PROVENIENCIA` (30 dias).
  - `axe-summary.json` — schema `axe-summary/1.0`, só id de regra, impacto, contagens e tags; nenhum nó/HTML/texto. Retenção: `DERIVADO-LOCAL` (30 dias).
- O runner usa `--store`; o CI publica somente `proveniencia/minimization-manifest.json` e `axe-summary.json` (allowlist do registry) como artifact do GitHub, com retenção de 30 dias.
- `runId` é validado como segmento de caminho seguro (sem `..`/separadores).
- Testes: `artifact-store.test.cjs` 5/5; A11Y **281/281** (snapshot daquele momento; atual 294/294 em 13/12/2026, após o schema semântico do `a11y-record`).


## Retificação vigente — estado de runtime no GitLab (15/12/2026)

Fonte atual: GitLab `antvjpg/LIVRO-CAIXA`, branch `feat/code-accessibility`, HEAD `a0527f3f2b8fcf4715217be0f9802f670b4b8cc1`.

- Pipeline #34 (`3204586125`) SUCCESS executou apenas `a11y-contract` e `worker-tests`; `a11y-runtime` e `code-e2e` não foram executados.
- O job `a11y-runtime` está configurado como manual e não foi disparado nesta execução. Logo, este pipeline não comprova execução axe/Chromium.
- Pipeline #33 (`3204554847`, SHA `79dce287`) falhou em `code-e2e`: duas violações serious `label-content-name-mismatch` na aba Caixa e timeout ao aguardar o fechamento de `#panelInvestMovement` no teste de Investimentos (job `19014443227`). Não há comprovação de correção desses achados.
- O teste histórico de nove abas não é prova de cobertura reproduzida no HEAD atual.
- Estado B7: **PARCIAL / ABERTA**. Permanecem necessários runtime real executado no SHA candidato, inspeção dos artefatos, reconciliação dos achados E2E e revisão/aceite aplicáveis. Nenhum PASS contratual.


## Atualização de execução cruzada GitHub × GitLab (15/12/2026)

- O runtime A11Y passa a executar automaticamente em push/merge request com mudanças no escopo A11Y nos dois provedores.
- O runtime PERF (CDP + Chromium) ganha job próprio nos dois provedores, com coletas de movimento normal (componentes/animações/paint) e `prefers-reduced-motion: reduce`; os JSONs são publicados como artifacts por 30 dias.
- A verificação da allowlist dos artifacts A11Y passa a fazer parte do resultado do job GitLab; falha de verificação não pode ser ignorada por `after_script`.
- Execução automatizada não converte achados em aprovação: violações axe continuam falhando o gate e os artefatos precisam ser inspecionados no SHA efetivo.


## Runtime autenticado B7 nos dois provedores (15/12/2026)

Além do scan axe público, GitHub Actions e GitLab CI executam a suíte B7 autenticada de nove abas com conta QA efêmera, usando o global setup/teardown já existente e sem credenciais persistentes. A execução só é evidência de runtime no SHA quando o job correspondente termina com sucesso; violações axe mantêm o job vermelho. O teste não publica HTML, texto de nó ou seletores.


## Evidência atualizada no GitLab (16/12/2026)

- Branch: `feat/code-accessibility`.
- HEAD: `8655ad9f6137c1687e972b43693efeb1c32e2705` (`fix(a11y): remove mismatched labels from balance cards`).
- Pipeline #53: `3205428742` — **SUCCESS**.
- `a11y-runtime`: job `19021053166` — SUCCESS.
- `a11y-authenticated-runtime`: job `19021053167` — SUCCESS; executou `B7: abas autenticadas sem violações de axe`, cobrindo as 9 abas principais; Playwright reportou `2 passed` (25,0 s).
- `a11y-contract` e `worker-tests`: SUCCESS.
- Esta pipeline não executou `code-e2e`; portanto, não revalida as falhas de CRUD de orçamento/investimentos registradas na execução E2E anterior.
- Limite: aprovação dos jobs confirma a execução técnica no SHA indicado, não constitui PASS contratual, revisão independente nem aceite humano.


## Evidência atualizada — GitLab pipeline #58 (16/12/2026)

- Branch: `feat/code-accessibility`.
- SHA: `35c82105581b45167818873f70bfa9116fa4a5bf`.
- Pipeline #58: `3207571284` — SUCCESS; os cinco jobs terminaram SUCCESS.
- `a11y-runtime` (`19036734528`): `executionStatus: completed`, `accessibilityState: unknown`, 0 violações, 1 item `incomplete`, `operationError: null`. O item incompleto exige inspeção; zero violações não equivale a PASS.
- `a11y-authenticated-runtime` (`19036734529`): executou o spec multiaba (9 abas), teclado/foco (Tab/Shift+Tab, modal/Esc e reduced motion) e interrupção física CAN-02. Playwright: **6 passed** (inclui setup), 0 falhas; execução de testes 30,9 s.
- CAN-02: verificado em CI no SHA acima. CAN-01 e CAN-03–CAN-07 continuam `NOT VERIFIED`.
- O teste de modal registra `focoRetornou`, mas não faz asserção de retorno ao gatilho. O achado F-01 permanece aberto; a correção depende da coordenação com a branch de redesign.
- Limites restantes: estados internos de cada aba e demais páginas não cobertos sistematicamente; leitor de tela, contraste manual e matriz responsiva não comprovados; revisão independente e aceite humano não realizados.

**Parecer B7:** runtime real e gates automatizados executados no SHA candidato; B7 continua **PARCIAL / ABERTA**. Não há PASS contratual nem declaração de conformidade WCAG global.

Fonte: [pipeline #58](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/pipelines/3207571284), [job runtime autenticado](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/jobs/19036734529), [job runtime público](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/jobs/19036734528).


## Retificação de integração Caller/Core/Adapter — GitLab pipeline #60 (16/12/2026)

- SHA: `61155e8a4e953692b396914d79d2c4b546a81972`.
- Pipeline #60: `3207599760` — SUCCESS; `a11y-contract`, `a11y-runtime` e `a11y-authenticated-runtime` SUCCESS.
- O spec autenticado foi corrigido para percorrer **Caller → Core → Adapter axe-core** com a Page emprestada pelo fixture; não chama mais `window.axe.run()` diretamente. Cada aba usa request com perfil autenticado, capability `collectAccessibility` e validação do registro canônico via `toRuntimeRecord`.
- Job autenticado `19036955991`: nove abas axe + CAN-02 + três cenários de teclado/foco/reduced-motion; **5 passed**, 0 falhas.
- Job público `19036955990`: completed, 0 violações, 1 incomplete, accessibility unknown, sem operationError.
- F-01 segue aberto: o teste de modal registra o retorno do foco, mas não o exige; correção continua coordenada com `feat/app-layout-redesign`.

**Parecer:** integração do runtime autenticado ao contrato Caller/Core/Adapter comprovada no GitLab. B7 permanece **PARCIAL / ABERTA** por cobertura interna/assistiva incompleta, CAN-01/CAN-03–07 não verificados, F-01, item axe incomplete, revisão independente e aceite humano pendentes.

Fonte: [pipeline #60](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/pipelines/3207599760), [job autenticado](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/jobs/19036955991).


## Evidência final alinhada — GitLab pipeline #61 (16/12/2026)

- SHA documental e de execução: `ad1b3c6fc67c8997be20edda5010316157c60580`.
- Pipeline #61 (`3207617729`) **SUCCESS**, quatro jobs SUCCESS: contrato, runtime público, runtime autenticado e PERF.
- A11Y 327/327; PERF 124/124; helpers/relatórios 95/95; sintaxe OK.
- Runtime autenticado no mesmo SHA: nove abas pelo Caller → Core → Adapter, validação do registro B5, teclado/foco/reduced-motion e CAN-02; **6 passed** incluindo setup.
- Runtime público: completed, 0 violações, 1 incomplete, accessibility unknown, operationError null.
- CAN-01 e CAN-03–CAN-07 continuam NOT VERIFIED. F-01 retorno de foco segue aberto e não é asserido pelo spec.
- Estados internos além dos cenários listados, leitor de tela, contraste manual e matriz responsiva permanecem sem comprovação sistemática.

**Estado B7: PARCIAL / ABERTA.** A execução integrada e a CI no SHA candidato estão comprovadas; não estão satisfeitos todos os critérios de encerramento (cobertura, cancelamento, revisão independente e aceite explícito). Nenhum PASS contratual nem conformidade WCAG global.

Fonte: [pipeline #61](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/pipelines/3207617729).


## Ampliação de estados internos e campanha CAN — 16/12/2026

- O spec autenticado foi ampliado para executar axe-core também em dois estados internos reais: drawer aberto e modal de novo lançamento aberto, além das nove abas.
- A campanha CAN agora inclui testes separados de harness para CAN-02 a CAN-06. Eles demonstram encerramento físico de contexto/páginas e ausência de continuação no navegador, mas **não** provam cancelamento cooperativo do runner A11Y.
- CAN-01 e CAN-07 permanecem NOT VERIFIED. O runner `runAxe` não aceita AbortSignal; não atribuir status de cancelamento do Core com base nesses testes.
- Esta ampliação aguarda execução CI antes de qualquer mudança de status.


## Matriz responsiva autenticada — implementação 16/12/2026

O spec `e2e/livro-caixa/smoke/a11y-runtime.spec.js` amplia a varredura das nove abas para viewports de 320×640, 768×1024 e 1280×800. Em cada combinação, executa axe pelo Caller → Core → Adapter, valida o registro B5 e verifica ausência de overflow horizontal no documento. O anexo `matriz-responsiva.json` registra larguras, quantidade de scans e eventuais transbordamentos. A implementação está no código; resultados dependem da próxima execução do workflow e não são presumidos.


## Retificação — implementação B7 em 16/12/2026

As limitações históricas acima são snapshots. No HEAD atual `c523d108`:

- cancelamento externo e deadline global foram implementados em `runtime/axe-runner.cjs`, com fechamento do Browser e registro de ownership/cleanup; a API de Playwright ainda não cancela um `launch()` que nunca retorna;
- retorno de foco ao gatilho foi implementado em `openModal()` / `closeAllPanels()`, com teste que agora exige retorno verdadeiro;
- o runtime autenticado percorre nove abas em 320, 768 e 1280 px e reprova overflow horizontal, além das violações axe;
- diagnóstico ampliado de contraste registra os alvos externos ao modal e os checks de cor sem HTML/texto de nó.

**Não executado após estas alterações:** testes unitários, Playwright e workflow. A implementação está no GitLab; validação técnica permanece pendente. Leitor de tela real, inspeção manual de contraste/incompletos e revisão/aceite não são substituídos por axe nem por viewport automatizado.


## Leitor de tela — critério automatizado adotado para B7

**Decisão do proprietário (16/12/2026):** o ponto de validação de leitor de tela será atendido pelo auditor semântico do próprio A11Y. Não será exigida leitura física com TalkBack, NVDA ou VoiceOver para concluir este item da B7.

O auditor automatizado deve ser validado no runtime autenticado e no relatório final, cobrindo as nove abas:

- inspeção da árvore de acessibilidade AX do Chromium via CDP;
- inspeção semântica DOM de controles, nomes acessíveis, títulos, regiões live e diálogos;
- reconciliação DOM ↔ AX por identidade do mesmo elemento;
- classificação separada de violações confirmadas, conformidades observadas e verificações inconclusivas;
- registro de indisponibilidade da árvore AX como inconclusivo, sem transformar falha de coleta em aprovação;
- publicação dos achados e totais no JSON/HTML sem expor conteúdo sensível.

**Limite assumido:** este auditor não simula fala, pronúncia, entonação, gestos, nem comprova a experiência com tecnologias assistivas reais. Essa limitação deve permanecer explícita no relatório, mas a execução física com leitor de tela não é gate obrigatório de fechamento da B7 conforme a decisão acima. Não declarar certificação WCAG nem compatibilidade universal com leitores reais com base nesta automação.


## Retificação de critério e escopo do auditor semântico — 16/12/2026

- A execução física com NVDA, TalkBack ou VoiceOver **não é gate obrigatório** da B7, conforme decisão do proprietário. O relatório classifica esses itens como `LIMITATION_ACCEPTED`, e não como `MANUAL_REQUIRED`.
- A inspeção de regiões `aria-live`, `status` e `alert` verifica sua presença no DOM; não comprova fala, temporização nem anúncio audível. Essa limitação também é aceita e declarada.
- A coleta semântica é executada nas nove abas principais em **1280 px**. A varredura axe/cobertura responsiva ocorre em 320, 768 e 1280 px, mas isso não significa que o auditor semântico AX/DOM rode nos três viewports.
- Drawer aberto, modal aberto e viewports 320×640/768×1024 permanecem fora do escopo semântico automatizado atual. O JSON e o HTML registram explicitamente esse recorte; não inferir cobertura que não foi coletada.
- Quando a árvore AX ultrapassa 5.000 nós, o auditor registra `sr-ax-tree-truncated` como `incomplete`, informa total e quantidade processada e não apresenta a coleta parcial como completa.


## Bloqueio de preflight e teardown seguro (16/12/2026)

- Os bloqueios anteriores ao signup no setup QA agora registram estado operacional explícito `blocked-preflight:auth-probe`, `blocked-preflight:firestore-quota` ou `blocked-preflight:credentials-missing`, além de falhar com prefixo `BLOCKED:`.
- O projeto Playwright `setup` usa `retries: 0`: indisponibilidade de Auth/cota não repete sondagens e não consome tentativas adicionais.
- O teardown reconhece exclusivamente esses estados pré-provisionamento, não tenta autenticar nem acessar Auth/Firestore para limpar uma conta que ainda não foi criada. Falhas posteriores ao início do signup continuam seguindo o fluxo normal de recuperação/limpeza; não são confundidas com preflight.
- A classificação `BLOCKED` é preservada no relatório estrito; o workflow inclui o Markdown gerado no artifact, além dos diretórios de evidência A11Y/HTML.
- Teste adicionado em `e2e/helpers/global-teardown.test.cjs` cobre os três motivos de preflight e garante que estados com propriedade criada não sejam ignorados.
- **Validação pendente:** testes locais, sintaxe, conciliação OpenCode→GitHub e nova execução CI. A implementação está no GitLab; nenhum workflow foi iniciado nesta alteração.


## Matriz de cobertura B7 (16/12/2026)

- `matriz-cobertura-a11y.json` agora possui schema próprio `a11y-coverage-matrix/1.0`, separado da matriz responsiva.
- Declara abas e viewports esperados, coleta observada por combinação, contagem de controles, resultados axe, escopo semântico AX/DOM, teclado, movimento reduzido e limitações aceitas.
- Combinações não coletadas permanecem `NOT_COLLECTED`; não são promovidas a PASS. O escopo semântico continua restrito a 1280px e às nove abas navegadas.
- A função pura possui testes unitários de cobertura parcial e validação de entrada.
- Validação local/CI pendente após conciliação; nenhuma execução foi iniciada nesta alteração.

- A matriz de cobertura agora é um artefato independente da matriz responsiva (`a11y-coverage-matrix/1.0`): declara a grade esperada, registra combinações observadas/ausentes e preserva os estados reais da coleta AX e DOM. AX indisponível não é apresentado como coleta semântica bem-sucedida.
