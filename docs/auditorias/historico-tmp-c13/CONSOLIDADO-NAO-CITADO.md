# Evidências consolidadas (não citadas)

Arquivos de texto de `tmp-c13` que não eram referenciados por documentação nem por scripts, incorporados aqui para reduzir a contagem de arquivos. Cada seção preserva o caminho original.

> Nota: links relativos de imagem/caminho foram preservados do texto original e podem não resolver, pois as evidências binárias de `tmp-c13` foram removidas em 19/12/2026.

## Índice

- `tmp-c13/c6-1/RELATORIO-C6-1-INICIO.md`
- `tmp-c13/c6-2/ajuste-hierarquia/testes/diff-check.txt`
- `tmp-c13/c6-2/ajuste-hierarquia/testes/full.txt`
- `tmp-c13/c6-2/ajuste-hierarquia/testes/movimentacoes.txt`
- `tmp-c13/c6-2/ajuste-hierarquia/testes/oracles.txt`
- `tmp-c13/c6-2/ajuste-hierarquia/testes/security.txt`
- `tmp-c13/c6-2/ajuste-hierarquia/testes/smoke.txt`
- `tmp-c13/c6-2/ajuste-hierarquia/testes/syntax.txt`
- `tmp-c13/c6-2/complementar/antes/diagnosticos/MATRIZ-antes-block.md`
- `tmp-c13/c6-2/complementar/depois/diagnosticos/MATRIZ-depois-block.md`
- `tmp-c13/c6-2/complementar/diag-allow/diagnosticos/MATRIZ-diag-allow-allow.md`
- `tmp-c13/c6-2/complementar/diag-block/diagnosticos/MATRIZ-diag-block-block.md`
- `tmp-c13/c6-2/complementar/relatorios/COMPARATIVO-BANCOS.md`
- `tmp-c13/c6-2/complementar/relatorios/DIAGNOSTICO-ICONS.md`
- `tmp-c13/c6-2/complementar/relatorios/DIAGNOSTICO-OVERLAYS.md`
- `tmp-c13/c6-2/complementar/relatorios/RELATORIO-COMPLEMENTAR.md`
- `tmp-c13/c6-2/complementar/testes/e2e-local-blocked.txt`
- `tmp-c13/c6-2/complementar/testes/oracles.txt`
- `tmp-c13/c6-2/complementar/testes/security.txt`
- `tmp-c13/c6-3/refinamento-visual/profundo/RELATORIO-VARREDURA.md`
- `tmp-c13/c6-3/refinamento-visual/profundo/avoid-ai-design.txt`
- `tmp-c13/c6-3/refinamento-visual/profundo/fatos-cdp-stdout.txt`
- `tmp-c13/c6-3/refinamento-visual/profundo/skill-local.txt`
- `tmp-c13/c6-3/refinamento-visual/profundo/testes-oracles.txt`
- `tmp-c13/c6-3/refinamento-visual/profundo/testes-security.txt`
- `tmp-c13/c6-3/refinamento-visual/profundo/testes-smoke.txt`
- `tmp-c13/c6-3/refinamento-visual/profundo/testes-syntax.txt`
- `tmp-c13/c6-3/refinamento-visual/skills/RELATORIO-DETECCAO-AI.md`
- `tmp-c13/c6-3/refinamento-visual/skills/avoid-ai-design.txt`
- `tmp-c13/c6-3/refinamento-visual/testes/diff-check.txt`
- `tmp-c13/c6-3/refinamento-visual/testes/full.txt`
- `tmp-c13/c6-3/refinamento-visual/testes/movimentacoes.txt`
- `tmp-c13/c6-3/refinamento-visual/testes/oracles.txt`
- `tmp-c13/c6-3/refinamento-visual/testes/security.txt`
- `tmp-c13/c6-3/refinamento-visual/testes/smoke.txt`
- `tmp-c13/c6-3/refinamento-visual/testes/syntax.txt`
- `tmp-c13/c6-3/refinamento-visual/testes-correcao/diff-check.txt`
- `tmp-c13/c6-3/refinamento-visual/testes-correcao/full.txt`
- `tmp-c13/c6-3/refinamento-visual/testes-correcao/movimentacoes.txt`
- `tmp-c13/c6-3/refinamento-visual/testes-correcao/oracles.txt`
- `tmp-c13/c6-3/refinamento-visual/testes-correcao/security.txt`
- `tmp-c13/c6-3/refinamento-visual/testes-correcao/smoke.txt`
- `tmp-c13/c6-3/refinamento-visual/testes-correcao/syntax.txt`
- `tmp-c13/c6-4/auditoria/RELATORIO-AUDITORIA-C6-INICIO-04.md`
- `tmp-c13/c6-4/finalizacao/RELATORIO-FINALIZACAO-C6-INICIO-02.md`
- `tmp-c13/c6-5/RELATORIO-C6-INICIO-05.md`
- `tmp-c13/c6-8/RELATORIO-C6-INICIO-08.md`
- `tmp-c13/c6-9/RELATORIO-C6-INICIO-09.md`

---

## tmp-c13/c6-1/RELATORIO-C6-1-INICIO.md

# C.6.1 — Auditoria dinâmica da aba Início via OpenCode + CDP

> **Recorte histórico (baseline `82b9e1b`).** O botão local “Adicionar” foi removido em `1e78e2d`; Patrimônio saiu de `#viewInicio` em `124e600`/`9cc8e7c` e o bloco de Orçamentos foi adicionado em `f14955d`. Cobertura E2E e ARIA evoluíram até `bdfb965`. Os números e conclusões abaixo descrevem o baseline, não o estado atual; vide `tmp-c13/c6-2` a `c6-6` para a composição vigente.

## 1. Resumo executivo

- Auditoria dinâmica executada somente leitura sobre a aba Início (`#viewInicio`).
- Nenhum arquivo de produção, CSS, token, HTML ou JavaScript foi alterado.
- Nenhuma movimentação financeira foi criada, editada ou excluída.
- Nenhum dado do Firestore foi alterado. Nenhum login ou sessão QA real foi usado.
- Foram capturados 56 screenshots: 1 baseline de página completa, 50 combinações de viewport/tema e 5 capturas de indicadores específicos.
- A matriz visual não apresentou overflow horizontal do documento, sobreposição entre cards ou falha de aplicação de paleta.
- **Problema confirmado:** o botão local “Adicionar” no rodapé de `#viewInicio` não possui listener CDP observável e não abre o painel de novo lançamento ao ser clicado. O FAB global abre `#panelNovo` corretamente na mesma aba.
- **Limitação relevante:** não havia sessão QA real disponível. Os valores financeiros naturais eram vazios (`—`, `R$ 0,00`, “Nenhum pagamento pendente”). Estados com dados populados, valores monetários extensos e conteúdo longo não foram fabricados.

## 2. HEAD, branch e baseline efetivo

- Repositório: `antvjpg/LIVRO-CAIXA`.
- Branch: `feat/app-layout-redesign`.
- HEAD: `82b9e1beb12395d4ae9a0c513d4cdb09bb683d2d`.
- URL auditada: `http://127.0.0.1:8000/index.html`.
- Origem: `http://127.0.0.1:8000`.
- View ativa no baseline: `#viewInicio`, com `body.dataset.tab = "inicio"`.
- Viewport do baseline: 1280×800, DPR 1.
- Tema do baseline: oliva claro; `--accent = #5f7a43`, `--paper = #f7f5ef`.
- Header global presente: `header.app-header`.
- `#balanceStrip` presente e visível em Início.
- `#viewInicio` presente e ativo.
- Cards presentes: Patrimônio Total, Saúde Financeira e Próximo Pagamento.
- Canvas `#patrimonySparklineInicio` presente.

## 3. Endpoint e metodologia CDP

### 3.1 Endpoint realmente disponível

Não havia endpoint CDP persistente no ambiente OpenCode no início:

- nenhuma variável de ambiente `CDP`, `CHROME`, `BROWSER`, `PLAYWRIGHT`, `PORT` ou `DEBUG`;
- nenhum processo Chromium/Chrome ativo;
- nenhuma porta em `LISTEN` em `/proc/net/tcp` ou `/proc/net/tcp6`;
- apenas arquivos `DevToolsActivePort` residuais de sondas temporárias antigas, com portas fechadas.

A conexão foi estabelecida com o mesmo mecanismo documentado no repositório para auditorias visuais C.4/C.3:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
chromium-browser --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage \
  --remote-debugging-port=9222 --user-data-dir=<perfil-temporario> about:blank
```

O endpoint usado foi `http://127.0.0.1:9222`, descoberto nas referências do próprio repositório (`AGENTS.md`, `playwright.config.cjs`, `e2e/scripts/run-c4-r26.cjs`, `e2e/visual/*`), não presumido aleatoriamente.

### 3.2 Mecanismo de conexão

- Conexão externa ao Chromium com `chrome-remote-interface`, via `CDP({ port: 9222 })`.
- Não foi usado `chromium.connectOverCDP()` do Playwright; Playwright não é suportado neste ambiente Android/Termux.
- Não foi confundido `context.newCDPSession(page)` com conexão externa: o harness conectou diretamente ao endpoint HTTP/CDP do navegador.
-Domínios CDP habilitados: `Page`, `Runtime`, `DOM`, `DOMDebugger` e `Log`.
- Console e exceções capturados por `Runtime.consoleAPICalled`, `Runtime.exceptionThrown` e `Log.entryAdded`.
- Screenshots capturados com `Page.captureScreenshot`, incluindo `captureBeyondViewport` no baseline.
- Viewports aplicados com `Emulation.setDeviceMetricsOverride`.
- Telemetria e DOM lidos com `Runtime.evaluate`.
- Listeners acessíveis quando possível via `DOMDebugger.getEventListeners`.
- O navegador e o servidor HTTP foram provisionados pelo harness, usados exclusivamente para esta auditoria e encerrados ao final. Nenhum navegador do usuário foi tocado.
- Portas `8000` e `9222` estavam fechadas após a execução.

### 3.3 Autenticação e sessão QA

- `e2e/.state/qa-session.json` não existe.
- `CODE_TEST_EMAIL` e `CODE_TEST_PASSWORD` não estão disponíveis.
- `e2e/.state/qa-summary.json` contém apenas resumo mascarado de execução histórica.
- Para permitir a inspeção visual, `#authOverlay`, `#syncOverlay`, `#appDrawerOverlay` e `#panelThemePicker` foram ocultados **apenas em runtime via CDP**.
- Isso não constitui autenticação. A aplicação permaneceu em estado não autenticado/empty.

### 3.4 Arquivos de execução

- Harness: `tmp-c13/c6-1/audit-c6-inicio.cjs`.
- Evidências estruturadas: `tmp-c13/c6-1/evidencias.json`.
- Screenshots: `tmp-c13/c6-1/screenshots/`.

## 4. Matriz de viewports e temas executados

Foram executadas 50 combinações: 5 viewports × 10 temas.

| Contexto | Viewport | DPR |
|---|---:|---:|
| Mobile compacto | 320×720 | 2 |
| Mobile | 360×800 | 2 |
| Mobile amplo | 390×844 | 3 |
| Tablet | 768×1024 | 2 |
| Desktop | 1280×800 | 1 |

Temas claros: oliva, verde, lima, terracota e laranja.  
Temas escuros: oliva, verde, bege, terracota e laranja.

Resultados agregados:

- Paleta aplicada corretamente: 50/50.
- `#viewInicio` ativo: 50/50.
- Overflow horizontal do documento: 0/50.
- Sobreposição entre cards: 0/50.
- Elementos cortados: 10/50, todos em 320×720.
- Contraste aparente do valor principal contra o card: mínimo 7.88, máximo 19.95.

Dimensões representativas:

| Viewport | Cards Início (largura×altura) | Header | Faixa financeira | Gap do grid |
|---|---|---:|---:|---:|
| 320×720 | 292×170, 292×288, 292×144 | 237 px | 279 px | 14 px |
| 360×800 | 332×170, 332×288, 332×144 | 238 px | 279 px | 14 px |
| 390×844 | 362×170, 362×275, 362×144 | 240 px | 279 px | 14 px |
| 768×1024 | 353×192, 353×279, 353×146 | 140 px | 264 px | 14 px |
| 1280×800 | 348×192, 348×292, 348×146 | 152 px | 278 px | 14 px |

Em 320 px, o único elemento sinalizado como cortado foi `#patrimonySparklineInicio`: `x=29`, `largura=300`, `right=329`, ou seja, 9 px além da viewport. O documento não apresentou scroll horizontal porque o excesso ocorre dentro do card/container.

## 5. Screenshots identificados e organizados

Total: 56 PNGs, 16.882.700 bytes.

| Grupo | Quantidade | Local/padrão |
|---|---:|---|
| Baseline antes das interações de teste | 1 | `baseline-inicio-antes-interacao.png` |
| Matriz visual | 50 | `matriz-<viewport>-<tema>.png` |
| C6-INICIO-02 | 1 | `c6-inicio-02-hierarquia-patrimonio.png` |
| C6-INICIO-03 | 1 | `c6-inicio-03-isolamento.png` |
| C6-INICIO-07 | 2 | `c6-inicio-07-botao-local-click.png`, `c6-inicio-07-fab-click.png` |
| C6-INICIO-09 | 1 | `c6-inicio-09-grafico.png` |

Cada screenshot possui nome de arquivo, tamanho e SHA-256 registrados em `evidencias.json`.

Hashes principais:

| Artefato | SHA-256 |
|---|---|
| `audit-c6-inicio.cjs` | `b27c74c5f9ef89390da0e4fcf48b3b4d593bcaba91208d62beb01ff48e203248` |
| `evidencias.json` | `b9bcc8aed00ee39915dc1278e26b2c31f8ca3bfa8c480dc2705a7006fb8f821b` |
| `baseline-inicio-antes-interacao.png` | `de0147475bf851bfd91f23d8771db1d8849316a78caab3880f02cf55ea039c91` |
| `c6-inicio-07-botao-local-click.png` | `75de2fe781a2f968d691d321412b6bce097e8c62d267098255f8f037d1cc5707` |
| `c6-inicio-07-fab-click.png` | `fd0fd8e35cceef08da63ea931e93310adfe53c425ad4e40e4df0afb15f7434ac` |
| `c6-inicio-02-hierarquia-patrimonio.png` | `99e45dc3fb8cd09b8fa8541e097397361fbb5a99d72303976ee5fe933eed4186` |

## 6. Resultados por indicador C6-INICIO-01 a 09

### C6-INICIO-01 — cobertura/navegação da aba Início

- Navegação controlada executada por `window.switchTab('inicio')`.
- `#viewInicio` ficou ativo; `body.dataset.tab = "inicio"`.
- Evidência estática confirmada: `e2e/helpers/app.cjs` não declara a aba `inicio`; smoke não navega para Início.
- Resultado: **problema de cobertura confirmado estaticamente; navegação runtime da aba funcionou**.

### C6-INICIO-02 — hierarquia do patrimônio

- `#balanceStrip` visível em Início, com “Patrimônio Total — Bancos — Caixinhas — Invest.”.
- `#viewInicio` também contém card “Patrimônio Total”.
- Ambos exibem `—` no estado vazio.
- Em 360 px: valor da faixa com `37.8px`/peso 700; valor do card local com `19px`/peso 700.
- A faixa ocupa 332×279; o card local 332×94.
- Resultado: **repetição confirmada visualmente e por DOM**, com relevância visual maior na faixa. A decisão de hierarquia fica para a próxima etapa de proposta visual.

### C6-INICIO-03 — isolamento dos renderizadores

- Antes e depois de navegar para Visão Geral e voltar, os hosts permaneceram idênticos:
  - Saúde Financeira: 1 filho, mesmo texto e altura 182 px.
  - Resumo do Fluxo: 2 filhos, mesmo texto e altura 157 px.
  - Próximo Pagamento: 2 filhos, mesmo texto e altura 58 px.
- Não houve duplicação de conteúdo nos hosts de Início.
- `DOMDebugger` não encontrou listeners adicionais nos botões de aba antes/depois. Isso é uma observação limitada: handlers delegados/framework podem não aparecer no domínio CDP.
- Resultado: **sem regressão de conteúdo observada; duplicação de listeners não detectada**.

### C6-INICIO-04 — baseline visual e estados

- Baseline de página completa capturado em 1280×800.
- Matriz completa de 50 combinações executada.
- Estado carregado natural: cards e labels presentes.
- Estado vazio natural: `—`, `R$ 0,00` e “Nenhum pagamento pendente”.
- Conteúdo longo, valores monetários extensos e quebras de texto não ocorreram naturalmente; não foram fabricados.
- Resultado: **baseline capturado; estados dependentes de dados bloqueados pela ausência de sessão QA**.

### C6-INICIO-05 — CSS/cascata e computed styles

- Seis folhas locais carregadas na ordem documentada: `themes.css`, `base.css`, `components.css`, `layout.css`, `features.css`, `dashboard-chat.css`.
- Também carregadas fontes externas e CSS de ícones.
- Breakpoint `@media (max-width:360px)` aplicável ao grid de Início confirmado estaticamente.
- Computed styles coletados para header, faixa, cards, labels, valores e canvas em todas as combinações.
- Resultado: **cascata observada; nenhuma divergência funcional de layout detectada além do canvas em 320 px**.

### C6-INICIO-06 — computed styles/breakpoints

- Ver item C6-INICIO-05.
- Em 320 px, o canvas ultrapassa a viewport em 9 px, sem gerar overflow no documento.
- Resultado: **ponto de atenção confirmado em 320 px**.

### C6-INICIO-07 — botão local Adicionar

- Seletor auditado: `#viewInicio .inicio-footer button.primary[title="Adicionar"][aria-label="Adicionar"]`.
- Quantidade: 1.
- HTML: `<button type="button" class="primary" title="Adicionar" aria-label="Adicionar">...`.
- `DOMDebugger.getEventListeners`: nenhum listener no botão local.
- FAB global `#fabAdd`: 1 listener `click`.
- Clique no botão local: nenhum painel/modal abriu.
- Clique no FAB na mesma aba: abriu `#panelNovo` (`role="dialog"`, 328×550 em 360 px).
- O painel foi fechado sem salvar, sem submissão de formulário.
- Nenhum erro de console decorrente dos cliques.
- Resultado: **defeito funcional confirmado — botão local é inerte e não reutiliza o fluxo do FAB**.

### C6-INICIO-08 — cobertura E2E do botão local

- Não existe teste E2E dedicado ao botão local Adicionar.
- O runtime confirma a lacuna funcional do indicador C6-INICIO-07.
- Resultado: **lacuna de cobertura confirmada; consequência funcional também confirmada**.

### C6-INICIO-09 — controle do gráfico de patrimônio

- Controle local é `span[role="button"][tabindex="0"]`, primeiro elemento focável de `#viewInicio`.
- Estado inicial: `aria-expanded="true"`, `aria-label="Recolher gráfico do patrimônio"`, `aria-hidden="false"` no box.
- Foco: `outline: rgb(95, 122, 67) solid 2px` — foco visível confirmado.
- Clique: alternou para `aria-expanded="false"`, `aria-label="Mostrar gráfico ..."`, `aria-hidden="true"`, box colapsado.
- Enter: voltou para expandido.
- Espaço: recolheu novamente.
- Não houve erro de console durante as interações.
- O controle equivalente em `#balanceStrip` não foi encontrado no estado runtime auditado; portanto a sincronização entre os dois contextos não pôde ser comprovada.
- Canvas: atributos `300×150`; caixa CSS com altura variável (aprox. 63 px expandida, 0–1 px colapsada). Em 320 px, largura excede a viewport em 9 px.
- Após navegar para Visão Geral e voltar, o estado colapsado e as dimensões do canvas permaneceram consistentes.
- Resultado: **teclado, foco e ARIA locais aprovados; sincronização com a faixa bloqueada no estado sem dados; corte em 320 px confirmado**.

## 7. Console errors e exceções

- Exceções Runtime: 0.
- Erros de console: 0.
- Avisos: 1.
- Aviso observado: `@firebase/firestore: enableIndexedDbPersistence() will be deprecated in the future, you can use FirestoreSettings.cache instead.`

## 8. Problemas confirmados

1. **C6-INICIO-07 / 08:** botão local Adicionar sem listener e sem ação; FAB global funcional.
2. **C6-INICIO-02:** patrimônio total repetido entre faixa global e card local, com hierarquia visual distinta.
3. **C6-INICIO-06 / 09:** canvas do gráfico ultrapassa a viewport em 9 px no contexto 320×720.
4. **C6-INICIO-01:** aba Início ausente do helper E2E e do smoke (evidência estática).

## 9. Suspeitas não confirmadas

- Sincronização entre o controle do gráfico local e o controle da faixa global: o controle na faixa não estava presente no estado runtime auditado.
- Duplicação de listeners após navegação: nenhum listener adicional apareceu via `DOMDebugger`, mas handlers delegados podem não ser visíveis por CDP.
- Contraste real com dados financeiros: apenas o estado vazio foi observado; o contraste aparente calculado variou de 7.88 a 19.95.
- Comportamento visual com valores monetários extensos e conteúdo longo não foi exercitado.

## 10. Itens bloqueados

- Sessão QA autenticada indisponível.
- Dados financeiros reais/populados indisponíveis.
- Estados de carregamento e sincronização autenticada não observados.
- Sincronização do gráfico entre dois contextos não validada.
- C.O.D.E. E2E não executado nesta etapa; a auditoria foi CDP local.

## 11. Recomendações técnicas sem implementação

- Avaliar, na próxima etapa de proposta visual, se a faixa global deve manter o papel de síntese e o card local deve ser removido, condensado ou transformado em detalhe.
- Reutilizar o handler do FAB no botão local de Início, sem duplicar lógica de abertura do painel.
- Ajustar o dimensionamento responsivo do canvas para 320 px ou permitir scroll/overflow controlado.
- Incluir `inicio` no helper E2E de navegação e adicionar smoke específico da aba.
- Adicionar teste E2E do botão local Adicionar.
- Validar a sincronização do gráfico com uma sessão autenticada que renderize o controle da faixa.
- Registrar warnings do Firebase como dívida técnica separada, sem tratá-los como erro funcional desta auditoria.

## 12. Confirmação de preservação

- Nenhum arquivo de produção foi alterado.
- Nenhuma movimentação financeira foi criada, editada ou excluída.
- Nenhum dado Firestore foi alterado.
- Nenhum commit, push, merge, release ou deploy foi realizado.
- Nenhum navegador do usuário foi encerrado; o Chromium e o servidor HTTP usados foram temporários e próprios do harness, ambos encerrados ao final.
- Somente novos artefatos de auditoria foram criados em `tmp-c13/c6-1/`.

## Status final

**Auditoria dinâmica C.6.1 concluída com evidências suficientes para os critérios centrais e com limitações registradas.** Aguardando próxima etapa de C.6. Não foi elaborada proposta visual definitiva.

---

## tmp-c13/c6-2/ajuste-hierarquia/testes/diff-check.txt

```text

```

---

## tmp-c13/c6-2/ajuste-hierarquia/testes/full.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:test
npm notice run node e2e/scripts/run-code.cjs --code-report-strict
[C.O.D.E.] execução runId=local-bc3ba37a-e2ae-4bbf-8375-445c5da73544 tentativa=1 workflow=local
npm notice run livro-caixa-code-qa@0.1.0 npx
npm notice run 'playwright' test
sh: 1: playwright: not found
```

---

## tmp-c13/c6-2/ajuste-hierarquia/testes/movimentacoes.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:movimentacoes
npm notice run node e2e/scripts/run-code.cjs -- --project=movimentacoes
[C.O.D.E.] execução runId=local-8481ac82-3946-4228-8502-b42ada858e54 tentativa=1 workflow=local
npm notice run livro-caixa-code-qa@0.1.0 npx
npm notice run 'playwright' test --project=movimentacoes
sh: 1: playwright: not found
```

---

## tmp-c13/c6-2/ajuste-hierarquia/testes/oracles.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:oracles
npm notice run node --test "e2e/oracles/*.test.mjs"
✔ bank: initial é 0 quando ausente ou inválido (17.87974ms)
✔ bank: initial retorna o valor numérico (4.745937ms)
✔ bank: saldo de conta sem lançamentos é o initial (0.919948ms)
✔ bank: saldo soma entradas e subtrai saídas (6.912031ms)
✔ bank: saldo filtra por bankId (0.876615ms)
✔ bank: entries sem bank não são atribuídas a nenhuma conta (1.210989ms)
✔ bank: banksBalance soma o saldo de todas as contas (1.263958ms)
✔ bank: banksBalance com lista vazia retorna 0 (0.721979ms)
✔ bank: banksCount conta o número de bancos (2.097396ms)
✔ bank: bankNames retorna os nomes dos bancos (9.623698ms)
✔ fetchCollectionPage: TypeError fetch failed recupera na 2ª chamada (1039.649687ms)
✔ fetchCollectionPage: ECONNRESET recupera na 2ª chamada (1006.267499ms)
✔ fetchCollectionPage: ETIMEDOUT recupera na 2ª chamada (1005.439531ms)
✔ fetchCollectionPage: EAI_AGAIN recupera na 2ª chamada (1003.517969ms)
✔ fetchCollectionPage: HTTP 500–599 recupera na 2ª chamada (1004.616094ms)
✔ fetchCollectionPage: HTTP 401 e 403 não são repetidos (2.29349ms)
✔ listCollection: HTTP 404 continua retornando coleção vazia (3.191771ms)
✔ fetchCollectionPage: falha de rede persistente encerra após 3 chamadas com erro identificável (4008.126196ms)
✔ fetchCollectionPage: HTTP 5xx persistente encerra após 3 chamadas com erro identificável (4006.746249ms)
✔ fetchCollectionPage: HTTP 429 preserva exclusivamente o retry de quota (7009.476977ms)
✔ isTransientNetworkError: classifica apenas falhas recuperáveis (4.9725ms)
✔ firestore-rest: fetchCollectionPage não é usada por escrita ou exclusão (4.218854ms)
✔ meta: restante é alvo − atual e nunca fica negativo (24.222865ms)
✔ meta: progresso segue a razão atual/alvo com limites 0..100 (0.869791ms)
✔ meta: valores esperados das fixtures batem com o oracle (4.67599ms)
✔ meta: rótulos de status (0.756459ms)
✔ meta: rótulo PT-BR reverte para o status canônico (ida e volta) (2.510989ms)
✔ meta: ao salvar, vinculada no alvo conclui; sem fonte nunca conclui (0.832552ms)
✔ meta: ao salvar, Concluída abaixo do alvo reabre como Ativa (0.830834ms)
✔ meta: dias restantes e rótulo de prazo (1.04599ms)
✔ isValidTablerIcon: id válido cadastrado (26.556719ms)
✔ isValidTablerIcon: id inexistente ou malformado (0.747604ms)
✔ isValidTablerIcon: vazio, nulo e tipos inesperados (5.680313ms)
✔ isValidTablerIcon: rejeita espaços e HTML (0.721823ms)
✔ resolveIcon: emojis legados conhecidos viram IDs Tabler (2.189011ms)
✔ resolveIcon: IDs Tabler já armazenados são preservados (1.323229ms)
✔ resolveIcon: valores desconhecidos retornam o fallback (0.805417ms)
✔ getLegacyIconMapping: conhecido retorna id; desconhecido retorna null (0.73974ms)
✔ getIconClass: monta "ti ti-<id>" apenas com id validado (3.680572ms)
✔ segurança: strings arbitrárias nunca vazam para a classe (1.572708ms)
✔ catálogo: ids únicos, fallback cadastrado, tudo válido (1.47698ms)
✔ catálogo: cobre todos os emojis de js/data/emoji-catalog.js (5.194062ms)
✔ determinismo: chamadas repetidas retornam o mesmo valor e não mutam entrada (0.564688ms)
✔ getIconLabel: id e legado retornam o rótulo do catálogo (1.774584ms)
✔ getTablerIconCatalog: retorna cópia com entradas do catálogo (1.927396ms)
✔ setas de fluxo in/out resolvidas pelo catálogo (1.62151ms)
✔ tipos: crypto cobre Stablecoin/Criptomoeda/Bitcoin; outros não (20.217656ms)
✔ cryptoValueFromUnits: BTC converte SATS → BRL; stablecoin multiplica direto (0.961979ms)
✔ cryptoValueFromUnits: unidades/cotação não finitas retornam 0 (0.782864ms)
✔ movementDelta: aporte/rendimento positivos; resgate negativo; amount inválido vira 0 (0.837604ms)
✔ cryptoMovementTotal: soma unidades com sinal, ignora null e registros de outra entidade (1.401406ms)
✔ cryptoInitialUnits: usa initialUnits quando presente; senão deriva units − movimentações (2.160729ms)
✔ cryptoCurrentUnits: inicial + movimentações; BTC arredonda; senão 8 casas; nunca negativo (3.157604ms)
✔ renda fixa: movimentações somam com sinal; initialValue presente deriva saldo (1.377396ms)
✔ renda fixa: saldo corrente nunca fica negativo (0.887656ms)
✔ investmentDisplayValue: RF usa saldo corrente; crypto com value positivo usa value; senão unidades×cotação (3.085209ms)
✔ investmentsTotal: soma RF + crypto + outros; espelha totalInvestBalance (1.700886ms)
✔ rentability: sem rendimentos retorna null; positivo e negativo calculam pct sobre base (2.369271ms)
✔ rentability: base <= 0 deixa pct nulo (3.033906ms)
✔ cenario de integração: stablecoin com aporte+resgate+rendimento (7.114896ms)
✔ normalizeInstitutionKey: trim + lowercase + vazio reservado (3.242916ms)
✔ groupInvestmentsByInstitution: agrupa por chave normalizada, preserva ordem e cria grupo sem instituição (9.30349ms)
✔ groupInvestmentsByInstitution: preserva ordem original dentro do grupo (1.863854ms)
✔ groupInvestmentsByInstitution: lista vazia / entrada não array (1.631146ms)
✔ agrupamento controlado: Nubank (2) + XP (1) = 2 institution-cards (3.476927ms)
✔ agrupamento: normalização trim+lowercase — " Nubank " e "nubank" são o mesmo grupo (1.459896ms)
✔ agrupamento: instituição vazia/espaços → "Sem instituição" (1.319167ms)
✔ agrupamento: instituição com acento, apóstrofo e aspas (2.807396ms)
✔ agrupamento: soma dos totais dos grupos === total global (invariant arredondamento do domínio) (2.530313ms)
✔ agrupamento: rename — filtro por chave normalizada afeta só o grupo correto (2.63026ms)
✔ invoiceCycle: fechamento dia 10, período 2026-09 (10.828907ms)
✔ invoiceCycle: fechamento dia 10 cruza o ano (2026-01) (1.019584ms)
✔ invoiceCycle: fechamento dia 31 limitado ao fim do mês (fev/2026) (0.777343ms)
✔ invoiceCycle: fechamento dia 31 no mês seguinte a fevereiro (0.867916ms)
✔ invoiceCycle: fechamento dia 1 (1.114896ms)
✔ invoiceCycle: período inválido retorna null (0.944219ms)
✔ invoiceCycle: cartão ausente não lança erro (usa fechamento padrão) (0.794271ms)
✔ invoiceCycle: toda data da janela cai no mesmo períodoKey (inverso exato) (62.320625ms)
✔ invoiceCycle: datas fora da janela de qualquer período nunca apontam para ele (4.260677ms)
✔ invoiceCycle: vencimento nunca é anterior ao fim da janela (2.773906ms)
✔ metas: load real (setStateArray → normalizeGoals → normalizeAllGoalStatuses) converte emojis legados (110.436927ms)
✔ metas: diff de write-back (arrToMap) não destrutivo (50.528594ms)
✔ metas: goalMarkup() real renderiza ícones Tabler para valores históricos (216.243541ms)
✔ categorias: load preserva o valor armazenado (sem normalização nem write-back) (12.270729ms)
✔ categorias: render resolve emojis legados para classes Tabler (22.594375ms)
✔ money: parse pt-BR e formatação (10.120468ms)
✔ balance: saldo da conta = inicial + entradas − saídas (1.004844ms)
✔ balance: patrimônio soma contas + caixinhas + investimentos (6.407604ms)
✔ oracle do cenário fixture: 0 + 1000 − 250 = 750 (3.273073ms)
✔ movement: linhas ordenadas por data desc e depois id desc (52.963594ms)
✔ movement: filtro por descrição é exato (0.782656ms)
✔ lógica checkLocalPinLock: sem PIN local, lockOnOpen=false mantém bloqueado (7.746614ms)
✔ lógica checkLocalPinLock: PIN corrompido (hash inválido) mantém app bloqueado (6.088542ms)
✔ lógica checkLocalPinLock: PIN válido dentro do grace period desbloqueia (0.895521ms)
✔ lógica checkLocalPinLock: PIN válido fora do grace period bloqueia (0.722448ms)
✔ isolation por usuário: pendingOperations filtra por uid corretamente (4.768281ms)
✔ isolation por usuário: pendingOperations limpas ao trocar de usuário (0.79901ms)
✔ estado transitório loading: checkLocalPinLock early return (0.601666ms)
✔ estado transitório ready: checkLocalPinLock procede normalmente (0.583698ms)
✔ estado transitório error: checkLocalPinLock trata error gracefully (0.842031ms)
✔ divergência local/cloud: PIN configurado localmente respeitado após init complete (1.286667ms)
✔ divergência local/cloud: sem PIN local, lockOnOpen=false impede desbloqueio (0.796927ms)
✔ resumo: todos os cenários de divergência validados (0.664687ms)
✔ classifyPinRecord: raw null = ausência confirmada (não erro) (9.973125ms)
✔ classifyPinRecord: JSON malformado = parse_error (9.927343ms)
✔ classifyPinRecord: JSON null = registro existente inválido (1.638281ms)
✔ classifyPinRecord: tipo não-objeto = json_type_invalid (1.717187ms)
✔ classifyPinRecord: hash ausente ou curto = hash_missing_or_invalid (2.358437ms)
✔ classifyPinRecord: hash de 64 chars = válido (2.306302ms)
✔ evaluateLock: sem registro e lockOnOpen=true → bloqueado (1.486875ms)
✔ evaluateLock: sem registro e lockOnOpen=false → desbloqueado (0.901302ms)
✔ evaluateLock: registro inválido → fail-closed (bloqueado) (0.827031ms)
✔ evaluateLock: registro válido, grace zero → bloqueado (needs_unlock) (1.303802ms)
✔ evaluateLock: dentro do grace period → desbloqueado (5.410782ms)
✔ evaluateLock: fora do grace period → bloqueado (0.695834ms)
✔ evaluateLock: timestamp ausente/zero → bloqueado mesmo com grace (0.648073ms)
✔ evaluateLock: grace negativo/zero da PIN×correção indevida não aplica (0.52651ms)
✔ caixinha: saldo é apenas o valor inicial sem movimentações (15.335521ms)
✔ caixinha: aportes e rendimentos somam, resgates subtraem (8.356875ms)
✔ caixinha: casas decimais são arredondadas em 2 casas (2.335833ms)
✔ caixinha: progresso sem objetivo é nulo (2.320937ms)
✔ caixinha: progresso parcial segue a razão saldo/objetivo (4.030729ms)
✔ caixinha: progresso é limitado a 100% e não fica negativo (0.810781ms)
✔ caixinha: total soma os saldos de todas as caixinhas (1.266563ms)
✔ receivable: amount é 0 quando ausente ou inválido (28.109219ms)
✔ receivable: amount retorna o valor numérico (7.167188ms)
✔ receivable: status pendente/recebido/cancelado (1.104115ms)
✔ receivable: lista vazia retorna zeros (1.359063ms)
✔ receivable: total a receber soma só os pendentes (1.381094ms)
✔ receivable: todos pendentes → total a receber = total geral (0.940521ms)
✔ receivable: arredondamento de 2 casas decimais (0.729791ms)
✔ receivable: null/undefined como entrada não lança erro (0.617135ms)
✔ oráculo: status Normal para pct < 80 (7.947187ms)
✔ oráculo: status Atenção para 80 <= pct < 100 (0.648437ms)
✔ oráculo: status Excedido para pct >= 100 (0.785573ms)
✔ oráculo: nome da categoria NÃO contém emoji (0.748698ms)
✔ oráculo: status é apresentado separadamente (badge) (0.815104ms)
✔ oráculo: thresholds preservados (80% e 100%) (3.172084ms)
✔ oráculo: snapshot vazio → fallback (8.070833ms)
✔ oráculo: budgetOver prioridade máxima (17.330729ms)
✔ oráculo: budgetNearLimit quando próximo do limite (0.759791ms)
✔ oráculo: topExpenseCategory detectada (1.029322ms)
✔ oráculo: goalNearDeadline prioridade alta (1.748854ms)
✔ oráculo: goalNeedsFunding quando meta precisa aporte (0.857709ms)
✔ oráculo: hasInvestments quando há investimentos (0.788542ms)
✔ oráculo: negativeCashFlow detectado (0.898177ms)
✔ oráculo: exatamente 3 sugestões (1.429791ms)
✔ oráculo: determinístico (ordem alfabética) (3.326094ms)
✔ oráculo: sem duplicatas (0.935104ms)
ℹ tests 149
ℹ suites 0
ℹ pass 149
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 21078.027231
```

---

## tmp-c13/c6-2/ajuste-hierarquia/testes/security.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:security
npm notice run node --test "e2e/security/*.test.mjs"
✔ identidade local: runId local-<uuid v4>, tentativa 1, workflow local (1088.195156ms)
✔ identidade CI: runId de dígitos, tentativa do GITHUB_RUN_ATTEMPT, workflow do CI (743.185781ms)
✔ override CODE_EXECUTION_RUN_ID/RUN_ATTEMPT tem prioridade sobre GITHUB_* (774.822812ms)
✔ CI sem GITHUB_RUN_ATTEMPT válido é recusado com exit 4 (1009.179479ms)
✔ CODE_EXECUTION_RUN_ID local malformado é recusado com exit 4 (1358.635104ms)
✔ CODE_EXECUTION_RUN_ATTEMPT malformado é recusado com exit 4 (1260.213646ms)
✔ uso: --code-lock-only sem comando após -- sai com exit 4 (1367.177187ms)
✔ uso: flag --code-* desconhecida sai com exit 4 (861.203646ms)
✔ uso: --code-lock-only não aceita argumentos antes de -- (796.453593ms)
✔ uso: --code-lock-only não combina com flags de relatório (647.318645ms)
✔ modo A: passa args do Playwright, injeta CODE_EXECUTION_* e libera o lock (600.526822ms)
✔ modo A: falha do Playwright com --code-report-on-failure executa diagnósticos e mantém exit 3 (716.227187ms)
✔ modo A: falha do Playwright sem onFailure não executa diagnósticos (943.618072ms)
✔ modo A: sucesso sem flags de relatório não executa o gerador (713.135833ms)
✔ modo A: --code-report sozinho gera uma invocação sem --strict (934.126614ms)
✔ modo A: --code-report-strict sozinho gera uma invocação com --strict (886.691562ms)
✔ modo A: --code-report e --code-report-strict juntos geram uma única invocação estrita (790.426093ms)
✔ modo A: exit do diagnóstico propaga quando o Playwright passou (1068.321562ms)
✔ modo A: exit do Playwright tem precedência sobre o do diagnóstico (797.077812ms)
✔ modo A: npx indisponível resulta em exit 127 (495.335468ms)
✔ modo B: exit 0 do comando é repassado e o Playwright não roda (524.797135ms)
✔ modo B: exit diferente de zero do comando é repassado (512.23625ms)
✔ modo B: comando node é interceptado com args e CODE_EXECUTION_* no ambiente (564.099688ms)
✔ lock: recusa lock ativo com exit 3 e não altera o arquivo (487.086927ms)
✔ lock: recusa lock órfão com exit 3 e não remove o arquivo (861.157343ms)
✔ concorrência: segundo modo B é recusado enquanto o primeiro detém o lock (2594.33052ms)
✔ concorrência: modo A durante lock ativo sai 3 sem invocar o Playwright (2515.568645ms)
✔ lock: diretório .state como symlink é recusado com exit 3 (441.174635ms)
✔ lock: reentrância e liberação alheia são recusadas; liberação própria remove o arquivo (459.372604ms)
✔ lock: validateIdentity normaliza e rejeita identidades malformadas (58.884688ms)
✔ identity: sem variáveis compartilhadas nem GitHub gera runId local e tentativa 1 (458.003958ms)
✔ identity: fallback legado GitHub mantém gh<id>-aN e a tentativa correspondente (437.258229ms)
✔ identity: CODE_EXECUTION_RUN_ID/RUN_ATTEMPT vencem o fallback GitHub (453.770312ms)
✔ identity: tentativa compartilhada inválida cai no fallback GitHub (444.251927ms)
✔ identity: generate() no modo legado continua casando com o regex de security.test (440.685833ms)
✔ global-setup: persiste runAttempt nos metadados da run (443.695572ms)
✔ cleanup: sem metadados persiste runAttempt 1 e runId compartilhado (600.776302ms)
✔ cleanup: metadados com runAttempt 4 sobrescrevem o valor derivado (465.052396ms)
✔ cleanup: metadados com runAttempt inválido mantêm o valor derivado (438.70125ms)
✔ wiring: os 10 scripts do package.json apontam para o wrapper (1.570104ms)
✔ wiring: os scripts intactos do package.json permanecem sem wrapper (1.312135ms)
✔ lock: payload contém somente campos operacionais, sem segredos (446.710573ms)
✔ escopo: aceita o documento da própria conta QA (nome completo do Firestore) (48.185052ms)
✔ escopo: recusa qualquer caminho fora de livrocaixa/{uid-qa} (15.781823ms)
✔ escopo: uid vazio nunca libera caminho algum (2.030521ms)
✔ docPathOf: normaliza resource name completo e caminho relativo (1.431302ms)
✔ coleção: só nomes simples entram na URL (5.715ms)
✔ coleções resetáveis: lista fechada, sem curinga (2.024219ms)
✔ conta QA: e-mails fora do padrão são recusados (protege conta real) (5.745469ms)
✔ conta QA: override ex CODE_TEST_ALLOW_ANY_EMAIL=1 (0.972865ms)
✔ resolveCredentials: recusa e-mail não-QA e expõe o motivo (39.352188ms)
✔ resolveCredentials: aceita e-mail QA declarado (8.178958ms)
✔ gitignore: credenciais, estado e artefatos nunca vão para o Git (6.712604ms)
✔ segredos: nenhum padrão de credencial em arquivos versionados (5833.407394ms)
✔ playwright: setup não grava trace/screenshot (senha no corpo do login) (1.240937ms)
✔ workflow: sem deploy, sem permissões amplas, sem pull_request_target (0.988333ms)
✔ package.json: é privado, sem hooks de ciclo de vida (0.937917ms)
✔ sanitiza: relatório nunca contém e-mail completo, senha ou token longo (3.559479ms)
✔ identidade: senha/token nunca chegam ao disco (5.433229ms)
✔ identidade: credenciais efêmeras são fortes e no padrão QA (6.238594ms)
✔ propriedade: canDeleteIdentity recusa tudo que não for conta desta run (3.624844ms)
✔ propriedade: planCleanup nunca decide exclusão de conta preexistente (3.197969ms)
✔ cleanup: apaga só livrocaixa/{uid-qa} e exclui a conta só com idToken próprio (21.148802ms)
✔ cleanup: uid divergente bloqueia — nada é apagado e nada é excluído (4.454427ms)
✔ cleanup: conta preexistente é limpa no Firestore mas NUNCA excluída (7.384375ms)
✔ cleanup: sem senha em memória e conta criada pela run → BLOCKED visível (2.801459ms)
✔ cleanup: deleteOwnAccount recusa idToken ausente (sem rede) (4.782448ms)
✔ workflow: zero GitHub Secrets, zero environment, sem credencial em texto (0.796823ms)
✔ workflow: evidências nunca incluem e2e/.state (estado de sessão/identidade) (0.680573ms)
✔ workflow: nenhuma falha é mascarada e o runner fica pinado (1.130833ms)
✔ workflow: versões das actions rodam em runtime Node 24 (2.481667ms)
✔ workflow: toda action é pinada por SHA com tag documentada (supply chain) (7.540052ms)
✔ worker: smoke pós-deploy exige GET /health com falha explícita (0.715729ms)
✔ alerta model_failed: permissão mínima, token do repositório e script que falha alto (1.077187ms)
✔ relatório: seção QA ENVIRONMENT documenta modo, limpeza e exclusão (0.906771ms)
✔ teardown: sempre registrado e nunca derruba a run (0.957708ms)
✔ hintFor: erro de provider vira verificação do estado atual, nunca afirmação (2.011927ms)
✔ diagnóstico: nenhuma fonte do C.O.D.E. afirma provider desabilitado sem evidência (1.4725ms)
✔ FASE 4: logout/login reais existem e o relogin nunca rebaixa a propriedade (1.241042ms)
✔ provisionamento tenta cadastro quando o login falha (sem depender do texto do erro) (0.832761ms)
✔ suítes dependentes refazem o login real com trace pausado (senha nunca vira artefato) (1.023385ms)
✔ evidência de console é anexada mesmo em FALHA e o relatório embute o corpo (1.223645ms)
✔ cliques de salvamento esperam a trava anti-clique-duplo do app liberar (1.014531ms)
✔ signIn: cota de verificação de senha é retentada até o login voltar (470.032656ms)
✔ signIn: falha que NÃO é cota não é retentada e o motivo sobrevive (14.661667ms)
✔ signIn: cota persistente termina em erro explícito, nunca em loop (40.705365ms)
✔ V.20-02 segurança: JSON.stringify escapa strings maliciosas (21.21099ms)
✔ V.20-02 segurança: nomes de categoria não contêm padrões de instrução (4.425521ms)
✔ V.20-02 segurança: entradas maliciosas em nomes são detectadas (1.19099ms)
✔ V.20-02 segurança: categoria com nome malicioso não vira instrução no snapshot (14.484636ms)
✔ V.20-02 segurança: meta com nome malicioso (1.30026ms)
✔ V.20-02 segurança: investimento com nome malicioso (5.136823ms)
✔ V.20-02 segurança: descrição de lançamento maliciosa (1.051666ms)
✔ V.20-02 segurança: conta com nome malicioso (0.89651ms)
ℹ tests 94
ℹ suites 0
ℹ pass 94
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 32931.9678
```

---

## tmp-c13/c6-2/ajuste-hierarquia/testes/smoke.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:smoke
npm notice run node e2e/scripts/run-code.cjs -- --project=smoke
[C.O.D.E.] execução runId=local-60c67588-f21f-41a9-8c27-4829bfcfcc7d tentativa=1 workflow=local
npm notice run livro-caixa-code-qa@0.1.0 npx
npm notice run 'playwright' test --project=smoke
sh: 1: playwright: not found
```

---

## tmp-c13/c6-2/ajuste-hierarquia/testes/syntax.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:syntax
npm notice run node e2e/scripts/syntax-check.cjs
SINTAXE: OK (0 bloco(s) inline de index.html + 31 arquivo(s) .js)
```

---

## tmp-c13/c6-2/complementar/antes/diagnosticos/MATRIZ-antes-block.md

# C6-INICIO-02 complementar — matriz visual (antes, ícones block)

| Viewport | Tema | Overflow | Canvas | Triângulo | Fonte Bancos | Altura Bancos | Caixinhas | Invest. |
|---|---|---|---|---|---|---|---|---|
| 320x720 | light-1 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 320x720 | light-2 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 320x720 | light-3 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 320x720 | light-4 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 320x720 | light-5 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 320x720 | dark-1 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 320x720 | dark-2 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 320x720 | dark-3 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 320x720 | dark-4 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 320x720 | dark-5 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 360x800 | light-1 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 360x800 | light-2 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 360x800 | light-3 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 360x800 | light-4 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 360x800 | light-5 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 360x800 | dark-1 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 360x800 | dark-2 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 360x800 | dark-3 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 360x800 | dark-4 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 360x800 | dark-5 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 390x844 | light-1 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 390x844 | light-2 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 390x844 | light-3 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 390x844 | light-4 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 390x844 | light-5 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 390x844 | dark-1 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 390x844 | dark-2 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 390x844 | dark-3 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 390x844 | dark-4 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 390x844 | dark-5 | PASS | PASS | PASS | 18px / normal | 121.8px | 18px | 18px |
| 768x1024 | light-1 | PASS | PASS | PASS | 18.432px / normal | 125.8px | 18.432px | 18.432px |
| 768x1024 | light-2 | PASS | PASS | PASS | 18.432px / normal | 125.8px | 18.432px | 18.432px |
| 768x1024 | light-3 | PASS | PASS | PASS | 18.432px / normal | 125.8px | 18.432px | 18.432px |
| 768x1024 | light-4 | PASS | PASS | PASS | 18.432px / normal | 125.8px | 18.432px | 18.432px |
| 768x1024 | light-5 | PASS | PASS | PASS | 18.432px / normal | 125.8px | 18.432px | 18.432px |
| 768x1024 | dark-1 | PASS | PASS | PASS | 18.432px / normal | 125.8px | 18.432px | 18.432px |
| 768x1024 | dark-2 | PASS | PASS | PASS | 18.432px / normal | 125.8px | 18.432px | 18.432px |
| 768x1024 | dark-3 | PASS | PASS | PASS | 18.432px / normal | 125.8px | 18.432px | 18.432px |
| 768x1024 | dark-4 | PASS | PASS | PASS | 18.432px / normal | 125.8px | 18.432px | 18.432px |
| 768x1024 | dark-5 | PASS | PASS | PASS | 18.432px / normal | 125.8px | 18.432px | 18.432px |
| 1280x800 | light-1 | PASS | PASS | PASS | 22px / normal | 129.8px | 22px | 22px |
| 1280x800 | light-2 | PASS | PASS | PASS | 22px / normal | 129.8px | 22px | 22px |
| 1280x800 | light-3 | PASS | PASS | PASS | 22px / normal | 129.8px | 22px | 22px |
| 1280x800 | light-4 | PASS | PASS | PASS | 22px / normal | 129.8px | 22px | 22px |
| 1280x800 | light-5 | PASS | PASS | PASS | 22px / normal | 129.8px | 22px | 22px |
| 1280x800 | dark-1 | PASS | PASS | PASS | 22px / normal | 129.8px | 22px | 22px |
| 1280x800 | dark-2 | PASS | PASS | PASS | 22px / normal | 129.8px | 22px | 22px |
| 1280x800 | dark-3 | PASS | PASS | PASS | 22px / normal | 129.8px | 22px | 22px |
| 1280x800 | dark-4 | PASS | PASS | PASS | 22px / normal | 129.8px | 22px | 22px |
| 1280x800 | dark-5 | PASS | PASS | PASS | 22px / normal | 129.8px | 22px | 22px |

## Arquivos

- `tmp-c13/c6-2/complementar/antes/viewport/viewport-320x720-light-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-320x720-light-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-320x720-light-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-320x720-light-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-320x720-light-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-320x720-light-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-320x720-light-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-320x720-light-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-320x720-light-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-320x720-light-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-320x720-light-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-320x720-light-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-320x720-light-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-320x720-light-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-320x720-light-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-320x720-dark-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-320x720-dark-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-320x720-dark-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-320x720-dark-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-320x720-dark-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-320x720-dark-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-320x720-dark-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-320x720-dark-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-320x720-dark-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-320x720-dark-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-320x720-dark-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-320x720-dark-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-320x720-dark-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-320x720-dark-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-320x720-dark-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-360x800-light-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-360x800-light-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-360x800-light-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-360x800-light-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-360x800-light-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-360x800-light-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-360x800-light-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-360x800-light-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-360x800-light-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-360x800-light-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-360x800-light-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-360x800-light-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-360x800-light-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-360x800-light-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-360x800-light-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-360x800-dark-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-360x800-dark-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-360x800-dark-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-360x800-dark-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-360x800-dark-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-360x800-dark-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-360x800-dark-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-360x800-dark-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-360x800-dark-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-360x800-dark-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-360x800-dark-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-360x800-dark-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-360x800-dark-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-360x800-dark-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-360x800-dark-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-390x844-light-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-390x844-light-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-390x844-light-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-390x844-light-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-390x844-light-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-390x844-light-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-390x844-light-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-390x844-light-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-390x844-light-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-390x844-light-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-390x844-light-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-390x844-light-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-390x844-light-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-390x844-light-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-390x844-light-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-390x844-dark-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-390x844-dark-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-390x844-dark-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-390x844-dark-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-390x844-dark-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-390x844-dark-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-390x844-dark-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-390x844-dark-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-390x844-dark-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-390x844-dark-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-390x844-dark-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-390x844-dark-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-390x844-dark-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-390x844-dark-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-390x844-dark-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-768x1024-light-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-768x1024-light-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-768x1024-light-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-768x1024-light-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-768x1024-light-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-768x1024-light-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-768x1024-light-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-768x1024-light-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-768x1024-light-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-768x1024-light-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-768x1024-light-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-768x1024-light-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-768x1024-light-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-768x1024-light-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-768x1024-light-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-768x1024-dark-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-768x1024-dark-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-768x1024-dark-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-768x1024-dark-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-768x1024-dark-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-768x1024-dark-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-768x1024-dark-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-768x1024-dark-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-768x1024-dark-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-768x1024-dark-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-768x1024-dark-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-768x1024-dark-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-768x1024-dark-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-768x1024-dark-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-768x1024-dark-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-1280x800-light-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-1280x800-light-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-1280x800-light-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-1280x800-light-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-1280x800-light-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-1280x800-light-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-1280x800-light-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-1280x800-light-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-1280x800-light-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-1280x800-light-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-1280x800-light-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-1280x800-light-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-1280x800-light-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-1280x800-light-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-1280x800-light-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-1280x800-dark-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-1280x800-dark-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-1280x800-dark-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-1280x800-dark-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-1280x800-dark-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-1280x800-dark-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-1280x800-dark-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-1280x800-dark-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-1280x800-dark-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-1280x800-dark-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-1280x800-dark-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-1280x800-dark-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/antes/viewport/viewport-1280x800-dark-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/antes/fullpage/fullpage-1280x800-dark-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/antes/card-bancos/card-bancos-1280x800-dark-5.png` (recorte do card Bancos)

---

## tmp-c13/c6-2/complementar/depois/diagnosticos/MATRIZ-depois-block.md

# C6-INICIO-02 complementar — matriz visual (depois, ícones block)

| Viewport | Tema | Overflow | Canvas | Triângulo | Fonte Bancos | Altura Bancos | Caixinhas | Invest. |
|---|---|---|---|---|---|---|---|---|
| 320x720 | light-1 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 320x720 | light-2 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 320x720 | light-3 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 320x720 | light-4 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 320x720 | light-5 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 320x720 | dark-1 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 320x720 | dark-2 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 320x720 | dark-3 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 320x720 | dark-4 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 320x720 | dark-5 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 360x800 | light-1 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 360x800 | light-2 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 360x800 | light-3 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 360x800 | light-4 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 360x800 | light-5 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 360x800 | dark-1 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 360x800 | dark-2 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 360x800 | dark-3 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 360x800 | dark-4 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 360x800 | dark-5 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 390x844 | light-1 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 390x844 | light-2 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 390x844 | light-3 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 390x844 | light-4 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 390x844 | light-5 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 390x844 | dark-1 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 390x844 | dark-2 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 390x844 | dark-3 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 390x844 | dark-4 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 390x844 | dark-5 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 768x1024 | light-1 | PASS | PASS | PASS | 23.04px / 24.192px | 128.98px | 18.432px | 18.432px |
| 768x1024 | light-2 | PASS | PASS | PASS | 23.04px / 24.192px | 128.98px | 18.432px | 18.432px |
| 768x1024 | light-3 | PASS | PASS | PASS | 23.04px / 24.192px | 128.98px | 18.432px | 18.432px |
| 768x1024 | light-4 | PASS | PASS | PASS | 23.04px / 24.192px | 128.98px | 18.432px | 18.432px |
| 768x1024 | light-5 | PASS | PASS | PASS | 23.04px / 24.192px | 128.98px | 18.432px | 18.432px |
| 768x1024 | dark-1 | PASS | PASS | PASS | 23.04px / 24.192px | 128.98px | 18.432px | 18.432px |
| 768x1024 | dark-2 | PASS | PASS | PASS | 23.04px / 24.192px | 128.98px | 18.432px | 18.432px |
| 768x1024 | dark-3 | PASS | PASS | PASS | 23.04px / 24.192px | 128.98px | 18.432px | 18.432px |
| 768x1024 | dark-4 | PASS | PASS | PASS | 23.04px / 24.192px | 128.98px | 18.432px | 18.432px |
| 768x1024 | dark-5 | PASS | PASS | PASS | 23.04px / 24.192px | 128.98px | 18.432px | 18.432px |
| 1280x800 | light-1 | PASS | PASS | PASS | 32px / 33.6px | 138.39px | 22px | 22px |
| 1280x800 | light-2 | PASS | PASS | PASS | 32px / 33.6px | 138.39px | 22px | 22px |
| 1280x800 | light-3 | PASS | PASS | PASS | 32px / 33.6px | 138.39px | 22px | 22px |
| 1280x800 | light-4 | PASS | PASS | PASS | 32px / 33.6px | 138.39px | 22px | 22px |
| 1280x800 | light-5 | PASS | PASS | PASS | 32px / 33.6px | 138.39px | 22px | 22px |
| 1280x800 | dark-1 | PASS | PASS | PASS | 32px / 33.6px | 138.39px | 22px | 22px |
| 1280x800 | dark-2 | PASS | PASS | PASS | 32px / 33.6px | 138.39px | 22px | 22px |
| 1280x800 | dark-3 | PASS | PASS | PASS | 32px / 33.6px | 138.39px | 22px | 22px |
| 1280x800 | dark-4 | PASS | PASS | PASS | 32px / 33.6px | 138.39px | 22px | 22px |
| 1280x800 | dark-5 | PASS | PASS | PASS | 32px / 33.6px | 138.39px | 22px | 22px |

## Arquivos

- `tmp-c13/c6-2/complementar/depois/viewport/viewport-320x720-light-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-320x720-light-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-320x720-light-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-320x720-light-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-320x720-light-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-320x720-light-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-320x720-light-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-320x720-light-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-320x720-light-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-320x720-light-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-320x720-light-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-320x720-light-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-320x720-light-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-320x720-light-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-320x720-light-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-320x720-dark-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-320x720-dark-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-320x720-dark-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-320x720-dark-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-320x720-dark-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-320x720-dark-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-320x720-dark-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-320x720-dark-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-320x720-dark-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-320x720-dark-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-320x720-dark-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-320x720-dark-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-320x720-dark-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-320x720-dark-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-320x720-dark-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-360x800-light-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-360x800-light-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-360x800-light-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-360x800-light-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-360x800-light-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-360x800-light-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-360x800-light-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-360x800-light-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-360x800-light-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-360x800-light-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-360x800-light-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-360x800-light-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-360x800-light-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-360x800-light-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-360x800-light-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-360x800-dark-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-360x800-dark-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-360x800-dark-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-360x800-dark-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-360x800-dark-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-360x800-dark-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-360x800-dark-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-360x800-dark-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-360x800-dark-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-360x800-dark-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-360x800-dark-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-360x800-dark-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-360x800-dark-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-360x800-dark-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-360x800-dark-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-390x844-light-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-390x844-light-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-390x844-light-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-390x844-light-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-390x844-light-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-390x844-light-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-390x844-light-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-390x844-light-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-390x844-light-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-390x844-light-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-390x844-light-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-390x844-light-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-390x844-light-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-390x844-light-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-390x844-light-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-390x844-dark-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-390x844-dark-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-390x844-dark-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-390x844-dark-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-390x844-dark-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-390x844-dark-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-390x844-dark-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-390x844-dark-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-390x844-dark-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-390x844-dark-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-390x844-dark-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-390x844-dark-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-390x844-dark-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-390x844-dark-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-390x844-dark-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-768x1024-light-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-768x1024-light-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-768x1024-light-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-768x1024-light-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-768x1024-light-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-768x1024-light-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-768x1024-light-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-768x1024-light-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-768x1024-light-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-768x1024-light-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-768x1024-light-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-768x1024-light-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-768x1024-light-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-768x1024-light-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-768x1024-light-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-768x1024-dark-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-768x1024-dark-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-768x1024-dark-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-768x1024-dark-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-768x1024-dark-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-768x1024-dark-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-768x1024-dark-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-768x1024-dark-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-768x1024-dark-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-768x1024-dark-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-768x1024-dark-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-768x1024-dark-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-768x1024-dark-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-768x1024-dark-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-768x1024-dark-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-1280x800-light-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-1280x800-light-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-1280x800-light-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-1280x800-light-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-1280x800-light-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-1280x800-light-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-1280x800-light-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-1280x800-light-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-1280x800-light-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-1280x800-light-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-1280x800-light-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-1280x800-light-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-1280x800-light-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-1280x800-light-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-1280x800-light-5.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-1280x800-dark-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-1280x800-dark-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-1280x800-dark-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-1280x800-dark-2.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-1280x800-dark-2.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-1280x800-dark-2.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-1280x800-dark-3.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-1280x800-dark-3.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-1280x800-dark-3.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-1280x800-dark-4.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-1280x800-dark-4.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-1280x800-dark-4.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/depois/viewport/viewport-1280x800-dark-5.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/depois/fullpage/fullpage-1280x800-dark-5.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/depois/card-bancos/card-bancos-1280x800-dark-5.png` (recorte do card Bancos)

---

## tmp-c13/c6-2/complementar/diag-allow/diagnosticos/MATRIZ-diag-allow-allow.md

# C6-INICIO-02 complementar — matriz visual (diag-allow, ícones allow)

| Viewport | Tema | Overflow | Canvas | Triângulo | Fonte Bancos | Altura Bancos | Caixinhas | Invest. |
|---|---|---|---|---|---|---|---|---|
| 390x844 | light-1 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 1280x800 | light-1 | PASS | PASS | PASS | 32px / 33.6px | 138.39px | 22px | 22px |

## Arquivos

- `tmp-c13/c6-2/complementar/diag-allow/viewport/viewport-390x844-light-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/diag-allow/fullpage/fullpage-390x844-light-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/diag-allow/card-bancos/card-bancos-390x844-light-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/diag-allow/viewport/viewport-1280x800-light-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/diag-allow/fullpage/fullpage-1280x800-light-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/diag-allow/card-bancos/card-bancos-1280x800-light-1.png` (recorte do card Bancos)

---

## tmp-c13/c6-2/complementar/diag-block/diagnosticos/MATRIZ-diag-block-block.md

# C6-INICIO-02 complementar — matriz visual (diag-block, ícones block)

| Viewport | Tema | Overflow | Canvas | Triângulo | Fonte Bancos | Altura Bancos | Caixinhas | Invest. |
|---|---|---|---|---|---|---|---|---|
| 390x844 | light-1 | PASS | PASS | PASS | 22px / 23.1px | 123.89px | 18px | 18px |
| 1280x800 | light-1 | PASS | PASS | PASS | 32px / 33.6px | 138.39px | 22px | 22px |

## Arquivos

- `tmp-c13/c6-2/complementar/diag-block/viewport/viewport-390x844-light-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/diag-block/fullpage/fullpage-390x844-light-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/diag-block/card-bancos/card-bancos-390x844-light-1.png` (recorte do card Bancos)
- `tmp-c13/c6-2/complementar/diag-block/viewport/viewport-1280x800-light-1.png` (viewport — avalia FAB/navegação inferior)
- `tmp-c13/c6-2/complementar/diag-block/fullpage/fullpage-1280x800-light-1.png` (página inteira — documentação complementar)
- `tmp-c13/c6-2/complementar/diag-block/card-bancos/card-bancos-1280x800-light-1.png` (recorte do card Bancos)

---

## tmp-c13/c6-2/complementar/relatorios/COMPARATIVO-BANCOS.md

# C6-INICIO-02 — comparativo do card Bancos (antes/depois)

Fonte: capturas do harness CDP com dados fictícios e tema `light-1`.

## Medições consolidadas

| Viewport | Antes: fonte / altura | Depois: fonte / altura | Diferença |
|---|---|---|---|
| 320×720 | 18px / 121,80px | 22px / 123,89px | +4px na fonte, +2,09px na altura |
| 360×800 | 18px / 121,80px | 22px / 123,89px | +4px na fonte, +2,09px na altura |
| 390×844 | 18px / 121,80px | 22px / 123,89px | +4px na fonte, +2,09px na altura |
| 768×1024 | 18,432px / 125,80px | 23,04px / 128,98px | +4,61px na fonte, +3,18px na altura |
| 1280×800 | 22px / 129,80px | 32px / 138,39px | +10px na fonte, +8,59px na altura |

Caixinhas e Investimentos permaneceram com `18px` em 320/360/390, `18,432px` em 768 e `22px` em 1280.

## 390×844 — viewport mobile de referência

Antes:

![Bancos antes — 390x844](../antes/card-bancos/card-bancos-390x844-light-1.png)

Depois:

![Bancos depois — 390x844](../depois/card-bancos/card-bancos-390x844-light-1.png)

## 1280×800 — desktop

Antes:

![Bancos antes — 1280x800](../antes/card-bancos/card-bancos-1280x800-light-1.png)

Depois:

![Bancos depois — 1280x800](../depois/card-bancos/card-bancos-1280x800-light-1.png)

## Interpretação

O saldo passou a ser a informação dominante do card, sem alterar a largura ocupada, a posição na grade, o alinhamento ou a hierarquia dos módulos seguintes. O `line-height: 1.05` compensou parte do aumento da fonte, limitando o crescimento da altura a +2,09px no mobile e +8,59px no desktop.

---

## tmp-c13/c6-2/complementar/relatorios/DIAGNOSTICO-ICONS.md

# Diagnóstico — carregamento de ícones no Chromium/CDP

## Comparação controlada

| Modo | Requests | Responses | Falhas | `console.error` | Exceções JS |
|---|---:|---:|---:|---:|---:|
| `C6_ICON_MODE=block` (harness anterior) | 58 | 11 | 47 | 0 | 0 |
| `C6_ICON_MODE=allow` (recursos externos liberados) | 88 | 88 | 0 | 0 | 0 |

No modo `block`, as 47 falhas têm `blockedReason: "inspector"` — são bloqueios intencionais do próprio harness via `Network.setBlockedURLs`, incluindo 2 requisições para `cdn-uicons.flaticon.com`, além de `fonts.googleapis.com`, `gstatic.com`, `cdnjs.cloudflare.com`, `jsdelivr.net` e arquivos locais `/js/*`.

No modo `allow`, não houve falha de rede, CORS ou CSP registrada. O único aviso de console foi a depreciação futura de `enableIndexedDbPersistence()` do Firestore, sem relação com ícones.

## Evidência nos glifos da faixa

Modo `block`:

- `.fi.fi-rr-bank`, `.fi.fi-rr-piggy-bank`, `.fi.fi-rr-chat-arrow-grow`
- `font-family` calculado: `"Plus Jakarta Sans", sans-serif`
- `::before.content`: `none`

Modo `allow`:

- `::before.content`: `"\e186"`, `"\ee3a"`, `"\e3ce"`
- `::before.font-family`: `uicons-regular-rounded`

Capturas comparativas:

- `../diag-block/viewport/viewport-390x844-light-1.png` — quadrados vazios.
- `../diag-allow/viewport/viewport-390x844-light-1.png` — ícones renderizados.

## Observação sobre `document.fonts.check()`

`document.fonts.check('16px "uicons-regular-rounded"')` retornou `true` mesmo no modo bloqueado, portanto esse sinal isolado não é confiável aqui. O diagnóstico decisivo foi o conteúdo calculado de `::before` e a família de fonte efetiva do pseudo-elemento.

`tabler-icons` retornou `false` nos dois modos porque o harness injeta apenas os cards da faixa com classes `fi`; não há glifo `.ti` na amostra. Isso não é evidência de defeito na biblioteca local.

## Conclusão

**Limitação do harness, não defeito do produto.** Os ícones `fi` dependem do CSS/fonte externa Flaticon/Uicons. O harness da C6-INICIO-02 bloqueava esse domínio para acelerar a captura e isolar o app, produzindo os quadrados vazios. Com os recursos liberados, os ícones carregam corretamente no mesmo Chromium/CDP.

Nenhuma alteração de iconografia, biblioteca ou `index.html` foi feita nesta rodada.

---

## tmp-c13/c6-2/complementar/relatorios/DIAGNOSTICO-OVERLAYS.md

# Diagnóstico — capturas acinzentadas e overlays

## Evidências consultadas

- `../diag-block/diagnosticos/DIAGNOSTICO-diag-block-block.json`
- `../diag-allow/diagnosticos/DIAGNOSTICO-diag-allow-allow.json`
- Capturas viewport e fullpage de `390x844-light-1` e `1280x800-light-1`.

## Estado observado no harness atual

| Item | 390×844 light-1 | 1280×800 light-1 |
|---|---|---|
| URL | `http://127.0.0.1:8123/index.html` | idem |
| `document.body.className` | `""` | `""` |
| `body.dataset.tab` | `inicio` | `inicio` |
| `body.is-data-loading` | `false` | `false` |
| `body.tab-changing` | `false` | `false` |
| `authOverlay` | `display:none` | `display:none` |
| `syncOverlay` | `display:none` | `display:none` |
| `modalOverlay` | `display:none`, `opacity:0` | `display:none`, `opacity:0` |
| `.panel.open` | nenhum | nenhum |

Não havia painéis, modais, loading ou transição de navegação/tema pendente no momento das capturas. O harness aguarda dois frames + 260ms após cada troca de tema.

## Elementos fixos com opacidade/filtro

Em 390×844, o único elemento fixo visível com filtro é `.mobile-bottom-nav`:

- `position: fixed`
- `z-index: 70`
- `background-color: color(srgb 1 0.996078 0.980392 / 0.5)`
- `backdrop-filter: blur(8px) saturate(1.35)`

Trata-se da navegação inferior legítima, translúcida por design. Em 1280×800, nenhum elemento fixo com essas características foi encontrado.

## Causa das capturas acinzentadas históricas

As capturas antigas que mostravam uma faixa cinza foram produzidas por uma versão anterior do harness em que `#universalPeriodBar` não era ocultado. Ele aparecia como bloco cinza entre a faixa financeira e o cabeçalho da view Início.

O harness atual oculta explicitamente `#authOverlay`, `#syncOverlay`, `#modalOverlay`, `.modal-overlay`, `#toastContainer` e `#universalPeriodBar` — todos artefatos de estado/setup da captura — e não neutraliza FAB ou navegação inferior.

## Conclusão

**Limitação do harness, não defeito de produção.** Não foi encontrado overlay legítimo do aplicativo causando o cinza nas capturas atuais. Nenhuma alteração de CSS de produção foi feita para este item.

A distinção viewport/full-page é necessária porque elementos `position:fixed` podem aparecer sobre regiões centrais em capturas de página inteira. Para avaliar FAB e navegação inferior, usar somente as imagens de `viewport/`.

---

## tmp-c13/c6-2/complementar/relatorios/RELATORIO-COMPLEMENTAR.md

# C6-INICIO-02 — Relatório da rodada complementar

## 1. Identificação

- **Branch:** `feat/app-layout-redesign`
- **HEAD inicial:** `38b6b81e4f413db18ea7414309d4e77d55fffa75`
- **HEAD final:** `38b6b81e4f413db18ea7414309d4e77d55fffa75`
- **Ancestralidade:** `38b6b81` confirmada via `git merge-base --is-ancestor`.
- **Estado Git inicial:** limpo (`git status --short` sem saída).
- **Estado Git final:** `M style/features.css`; `?? tmp-c13/c6-2/complementar/`; `?? tmp-c13/c6-2/harness/`.

## 2. Arquivos alterados

### Produção

- `style/features.css` — 5 linhas adicionadas, nenhuma removida.

### Validação/evidência

- `tmp-c13/c6-2/harness/inicio-visual-audit.cjs` — harness versionado com captura viewport, fullpage, recorte do card, diagnóstico de overlays/fontes/redes.
- `tmp-c13/c6-2/complementar/` — 312 PNGs, 4 matrizes, 4 diagnósticos JSON, 3 relatórios, 3 saídas de teste.
- `tmp-c13/c6-2/SHA256-COMPLEMENTAR.sha256` — 327 hashes.

## 3. Alteração de produção

### Trecho anterior

```css
body[data-tab="inicio"] #balanceStrip .balance-card .amount{
  font-size:clamp(18px, 2.4vw, 22px);
  overflow-wrap:anywhere;
}
```

### Trecho novo

```css
body[data-tab="inicio"] #balanceStrip .balance-card .amount{
  font-size:clamp(18px, 2.4vw, 22px);
  overflow-wrap:anywhere;
}
body[data-tab="inicio"] #balanceStrip > .bank-summary-card .amount{
  font-size:clamp(22px, 3vw, 32px);
  line-height:1.05;
  letter-spacing:-.035em;
}
```

**Arquivo/seletor:** `style/features.css`, `body[data-tab="inicio"] #balanceStrip > .bank-summary-card .amount`.

**Justificativa:** o card Bancos ocupa toda a primeira linha, mas usava a mesma escala de Caixinhas e Investimentos. A nova escala responsiva vai de 22px no mobile a 32px no desktop, mantendo `line-height: 1.05` para compensar o aumento e evitar crescimento desnecessário da altura. O seletor é o mais específico possível e não alcança Livro-Caixa, Caixinhas, Investimentos, Patrimônio Total, Visão Geral ou qualquer outro componente.

## 4. Evidência antes/depois do card Bancos

| Viewport | Antes | Depois | Diferença de altura |
|---|---|---|---|
| 320×720 | 18px / 121,80px | 22px / 123,89px | +2,09px |
| 360×800 | 18px / 121,80px | 22px / 123,89px | +2,09px |
| 390×844 | 18px / 121,80px | 22px / 123,89px | +2,09px |
| 768×1024 | 18,432px / 125,80px | 23,04px / 128,98px | +3,18px |
| 1280×800 | 22px / 129,80px | 32px / 138,39px | +8,59px |

Caixinhas e Investimentos permaneceram em 18px (320–390), 18,432px (768) e 22px (1280).

Relatório visual: `tmp-c13/c6-2/complementar/relatorios/COMPARATIVO-BANCOS.md`.

## 5. Diagnóstico das capturas acinzentadas

- No harness atual, `body.className` está vazio, `is-data-loading=false`, `tab-changing=false`.
- `authOverlay`, `syncOverlay` e `modalOverlay` estão com `display:none`; não há `.panel.open`.
- O único elemento fixo com filtro em 390×844 é `.mobile-bottom-nav` (`backdrop-filter: blur(8px) saturate(1.35)`, fundo semitransparente), legítimo por design. Em 1280×800 não há elemento fixo desse tipo.
- As capturas acinzentadas históricas vieram de versão anterior do harness em que `#universalPeriodBar` permanecia visível; o harness atual oculta esse artefato de setup.

**Conclusão:** limitação do harness, não defeito de produção. Nenhum CSS de overlay/fundo foi alterado.

Relatório: `tmp-c13/c6-2/complementar/relatorios/DIAGNOSTICO-OVERLAYS.md`.

## 6. Diagnóstico dos ícones

- Modo `block`: 58 requests, 11 responses, 47 falhas `blockedReason: "inspector"` — bloqueios intencionais do harness, incluindo `cdn-uicons.flaticon.com`. Glifos `fi` com `::before.content: none` e fonte calculada `"Plus Jakarta Sans"`.
- Modo `allow`: 88 requests, 88 responses, 0 falhas. Glifos `fi` com `::before.content` `"\e186"`, `"\ee3a"`, `"\e3ce"` e `beforeFontFamily: uicons-regular-rounded`.
- `document.fonts.check()` isolado não foi conclusivo; o conteúdo calculado de `::before` foi o critério decisivo.
- Nenhum erro de rede, CORS ou CSP no modo `allow`. O único aviso foi depreciação futura do Firestore, sem relação com ícones.

**Conclusão:** limitação do harness, não defeito do produto. Nenhuma biblioteca, fonte ou ícone foi substituído.

Relatório: `tmp-c13/c6-2/complementar/relatorios/DIAGNOSTICO-ICONS.md`.

## 7. Viewport × full-page

- `viewport-*.png`: captura restrita à área visível; usada para avaliar FAB e navegação inferior na posição real. Em 390×844 e 320×720, ambos aparecem corretamente na viewport. Em 320px, o FAB sobrepõe lateralmente o texto do breakdown — comportamento pré-existente, fora do escopo C6-INICIO-07.
- `fullpage-*.png`: documentação complementar da composição completa; não usada isoladamente para concluir posicionamento de elementos fixos.
- `card-bancos-*.png`: recorte do card para comparação antes/depois.

Exemplo: `tmp-c13/c6-2/complementar/depois/viewport/viewport-768x1024-light-1.png` não apresenta faixa cinza; o mesmo é visto em `fullpage-768x1024-light-1.png` com o harness atual.

## 8. Matriz visual

- **5 viewports:** 320×720, 360×800, 390×844, 768×1024, 1280×800.
- **10 temas:** claro 1–5 e escuro 1–5.
- **50 combinações por rodada.**
- **150 capturas por rodada:** 50 viewport + 50 fullpage + 50 recortes do card Bancos.
- **Rodadas:** `antes` e `depois`, mais 2 diagnósticos controlados (`diag-block`, `diag-allow`).

Resultado consolidado nas matrizes `MATRIZ-antes-block.md` e `MATRIZ-depois-block.md`:

- Overflow horizontal: **PASS em 50/50**.
- Canvas sem corte: **PASS em 50/50**.
- Composição triangular: **PASS em 50/50**.
- Nenhuma falha de captura.

Matrizes: `tmp-c13/c6-2/complementar/{antes,depois}/diagnosticos/`.

## 9. Testes executados

| Comando/verificação | Resultado |
|---|---|
| `git diff --check` | PASS |
| `node --check tmp-c13/c6-2/harness/inicio-visual-audit.cjs` | PASS |
| `npm run code:syntax` | PASS — 31 arquivos `.js`, 0 blocos inline |
| `npm run code:oracles` | PASS — 149/149 |
| `npm run code:security` | PASS — 94/94 |
| Harness CDP `antes` (block) | PASS — 150 capturas, 0 falhas de layout |
| Harness CDP `depois` (block) | PASS — 150 capturas, 0 falhas de layout |
| Diagnóstico CDP block/allow | Concluído; 0 exceções JS |

## 10. Testes bloqueados

- `npm run code:smoke` / qualquer suíte Playwright local: **BLOCKED**, `playwright: not found`, exit `127`. Evidência em `tmp-c13/c6-2/complementar/testes/e2e-local-blocked.txt`.
- Não houve instalação de dependências nem simulação de sucesso. A execução devida é o workflow C.O.D.E. via disparo manual no GitHub, preservando a restrição atual de disparo apenas em `main`.

## 11. Regressão funcional

- Não houve alteração em JavaScript, cálculos, persistência, navegação, gráficos ou listeners — o diff de produção é exclusivamente CSS.
- O harness confirmou: faixa triangular preservada, canvas sem corte, Caixinhas/Investimentos com escala inalterada, nenhum overflow e nenhuma exceção JS.
- Livro-Caixa, Visão Geral, Saúde Financeira, Próximo Pagamento e Resumo do Fluxo não foram modificados nesta rodada e permanecem como na revisão anterior.

## 12. Pendências

- Revisão técnica cruzada do diff e das novas capturas.
- Execução manual do C.O.D.E. no GitHub para validar o teste E2E atualizado em ambiente autenticado.
- A etapa C6-INICIO-02 **não** é declarada concluída apenas por esta rodada; depende da revisão do solicitante.

## 13. Artefatos e hashes

- Diretório raiz: `tmp-c13/c6-2/complementar/`
- Harness: `tmp-c13/c6-2/harness/inicio-visual-audit.cjs`
- Hashes: `tmp-c13/c6-2/SHA256-COMPLEMENTAR.sha256` (328 entradas)
- Evidências históricas `tmp-c13/c6-2/MATRIZ.md` e `tmp-c13/c6-2/screenshots/` foram preservadas e não substituídas.

## 14. Confirmação de escopo

Nenhuma alteração foi feita em: composição triangular, Patrimônio Total, Saúde Financeira, Próximo Pagamento, Resumo do Fluxo, cálculos financeiros, Firebase/Firestore, autenticação, persistência, navegação, FAB, barra inferior, LIA, temas globais, iconografia, `main`, workflows, ou commits/push/merge/release/deploy.

---

## tmp-c13/c6-2/complementar/testes/e2e-local-blocked.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:smoke
npm notice run node e2e/scripts/run-code.cjs -- --project=smoke
[C.O.D.E.] execução runId=local-affd5313-52f0-405f-b48c-3993ec08500b tentativa=1 workflow=local
npm notice run livro-caixa-code-qa@0.1.0 npx
npm notice run 'playwright' test --project=smoke
sh: 1: playwright: not found
exit=127
```

---

## tmp-c13/c6-2/complementar/testes/oracles.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:oracles
npm notice run node --test "e2e/oracles/*.test.mjs"
✔ bank: initial é 0 quando ausente ou inválido (14.313645ms)
✔ bank: initial retorna o valor numérico (0.773125ms)
✔ bank: saldo de conta sem lançamentos é o initial (1.325365ms)
✔ bank: saldo soma entradas e subtrai saídas (1.638802ms)
✔ bank: saldo filtra por bankId (0.979792ms)
✔ bank: entries sem bank não são atribuídas a nenhuma conta (0.860208ms)
✔ bank: banksBalance soma o saldo de todas as contas (2.493958ms)
✔ bank: banksBalance com lista vazia retorna 0 (1.955885ms)
✔ bank: banksCount conta o número de bancos (1.126771ms)
✔ bank: bankNames retorna os nomes dos bancos (8.998906ms)
✔ fetchCollectionPage: TypeError fetch failed recupera na 2ª chamada (1048.060416ms)
✔ fetchCollectionPage: ECONNRESET recupera na 2ª chamada (1008.277864ms)
✔ fetchCollectionPage: ETIMEDOUT recupera na 2ª chamada (1004.015052ms)
✔ fetchCollectionPage: EAI_AGAIN recupera na 2ª chamada (1003.592187ms)
✔ fetchCollectionPage: HTTP 500–599 recupera na 2ª chamada (1006.121666ms)
✔ fetchCollectionPage: HTTP 401 e 403 não são repetidos (3.347969ms)
✔ listCollection: HTTP 404 continua retornando coleção vazia (4.014896ms)
✔ fetchCollectionPage: falha de rede persistente encerra após 3 chamadas com erro identificável (4011.00505ms)
✔ fetchCollectionPage: HTTP 5xx persistente encerra após 3 chamadas com erro identificável (4008.140311ms)
✔ fetchCollectionPage: HTTP 429 preserva exclusivamente o retry de quota (7010.843904ms)
✔ isTransientNetworkError: classifica apenas falhas recuperáveis (1.318125ms)
✔ firestore-rest: fetchCollectionPage não é usada por escrita ou exclusão (1.664375ms)
✔ meta: restante é alvo − atual e nunca fica negativo (10.262083ms)
✔ meta: progresso segue a razão atual/alvo com limites 0..100 (1.068229ms)
✔ meta: valores esperados das fixtures batem com o oracle (1.460782ms)
✔ meta: rótulos de status (0.772396ms)
✔ meta: rótulo PT-BR reverte para o status canônico (ida e volta) (1.160053ms)
✔ meta: ao salvar, vinculada no alvo conclui; sem fonte nunca conclui (1.539583ms)
✔ meta: ao salvar, Concluída abaixo do alvo reabre como Ativa (0.978281ms)
✔ meta: dias restantes e rótulo de prazo (1.367656ms)
✔ isValidTablerIcon: id válido cadastrado (33.022552ms)
✔ isValidTablerIcon: id inexistente ou malformado (2.613854ms)
✔ isValidTablerIcon: vazio, nulo e tipos inesperados (2.482344ms)
✔ isValidTablerIcon: rejeita espaços e HTML (2.262239ms)
✔ resolveIcon: emojis legados conhecidos viram IDs Tabler (4.13724ms)
✔ resolveIcon: IDs Tabler já armazenados são preservados (3.508802ms)
✔ resolveIcon: valores desconhecidos retornam o fallback (1.196302ms)
✔ getLegacyIconMapping: conhecido retorna id; desconhecido retorna null (0.774323ms)
✔ getIconClass: monta "ti ti-<id>" apenas com id validado (3.045937ms)
✔ segurança: strings arbitrárias nunca vazam para a classe (2.075834ms)
✔ catálogo: ids únicos, fallback cadastrado, tudo válido (1.455678ms)
✔ catálogo: cobre todos os emojis de js/data/emoji-catalog.js (3.128542ms)
✔ determinismo: chamadas repetidas retornam o mesmo valor e não mutam entrada (0.615468ms)
✔ getIconLabel: id e legado retornam o rótulo do catálogo (0.595417ms)
✔ getTablerIconCatalog: retorna cópia com entradas do catálogo (1.594947ms)
✔ setas de fluxo in/out resolvidas pelo catálogo (1.866563ms)
✔ tipos: crypto cobre Stablecoin/Criptomoeda/Bitcoin; outros não (11.847396ms)
✔ cryptoValueFromUnits: BTC converte SATS → BRL; stablecoin multiplica direto (2.903125ms)
✔ cryptoValueFromUnits: unidades/cotação não finitas retornam 0 (2.144115ms)
✔ movementDelta: aporte/rendimento positivos; resgate negativo; amount inválido vira 0 (2.549948ms)
✔ cryptoMovementTotal: soma unidades com sinal, ignora null e registros de outra entidade (4.144062ms)
✔ cryptoInitialUnits: usa initialUnits quando presente; senão deriva units − movimentações (2.873073ms)
✔ cryptoCurrentUnits: inicial + movimentações; BTC arredonda; senão 8 casas; nunca negativo (3.934583ms)
✔ renda fixa: movimentações somam com sinal; initialValue presente deriva saldo (3.825937ms)
✔ renda fixa: saldo corrente nunca fica negativo (3.075261ms)
✔ investmentDisplayValue: RF usa saldo corrente; crypto com value positivo usa value; senão unidades×cotação (6.044271ms)
✔ investmentsTotal: soma RF + crypto + outros; espelha totalInvestBalance (6.8725ms)
✔ rentability: sem rendimentos retorna null; positivo e negativo calculam pct sobre base (2.909011ms)
✔ rentability: base <= 0 deixa pct nulo (2.030677ms)
✔ cenario de integração: stablecoin com aporte+resgate+rendimento (1.030156ms)
✔ normalizeInstitutionKey: trim + lowercase + vazio reservado (1.274166ms)
✔ groupInvestmentsByInstitution: agrupa por chave normalizada, preserva ordem e cria grupo sem instituição (10.956771ms)
✔ groupInvestmentsByInstitution: preserva ordem original dentro do grupo (2.08974ms)
✔ groupInvestmentsByInstitution: lista vazia / entrada não array (1.760677ms)
✔ agrupamento controlado: Nubank (2) + XP (1) = 2 institution-cards (2.729948ms)
✔ agrupamento: normalização trim+lowercase — " Nubank " e "nubank" são o mesmo grupo (0.705677ms)
✔ agrupamento: instituição vazia/espaços → "Sem instituição" (0.767708ms)
✔ agrupamento: instituição com acento, apóstrofo e aspas (1.516198ms)
✔ agrupamento: soma dos totais dos grupos === total global (invariant arredondamento do domínio) (1.75875ms)
✔ agrupamento: rename — filtro por chave normalizada afeta só o grupo correto (1.329948ms)
✔ invoiceCycle: fechamento dia 10, período 2026-09 (29.18875ms)
✔ invoiceCycle: fechamento dia 10 cruza o ano (2026-01) (1.26677ms)
✔ invoiceCycle: fechamento dia 31 limitado ao fim do mês (fev/2026) (4.304271ms)
✔ invoiceCycle: fechamento dia 31 no mês seguinte a fevereiro (0.984479ms)
✔ invoiceCycle: fechamento dia 1 (1.20625ms)
✔ invoiceCycle: período inválido retorna null (1.10375ms)
✔ invoiceCycle: cartão ausente não lança erro (usa fechamento padrão) (0.878802ms)
✔ invoiceCycle: toda data da janela cai no mesmo períodoKey (inverso exato) (66.756198ms)
✔ invoiceCycle: datas fora da janela de qualquer período nunca apontam para ele (8.1675ms)
✔ invoiceCycle: vencimento nunca é anterior ao fim da janela (6.860469ms)
✔ metas: load real (setStateArray → normalizeGoals → normalizeAllGoalStatuses) converte emojis legados (89.46526ms)
✔ metas: diff de write-back (arrToMap) não destrutivo (30.554427ms)
✔ metas: goalMarkup() real renderiza ícones Tabler para valores históricos (213.334167ms)
✔ categorias: load preserva o valor armazenado (sem normalização nem write-back) (19.683177ms)
✔ categorias: render resolve emojis legados para classes Tabler (33.332032ms)
✔ money: parse pt-BR e formatação (9.961458ms)
✔ balance: saldo da conta = inicial + entradas − saídas (8.090208ms)
✔ balance: patrimônio soma contas + caixinhas + investimentos (3.936407ms)
✔ oracle do cenário fixture: 0 + 1000 − 250 = 750 (3.585833ms)
✔ movement: linhas ordenadas por data desc e depois id desc (66.103281ms)
✔ movement: filtro por descrição é exato (3.566198ms)
✔ lógica checkLocalPinLock: sem PIN local, lockOnOpen=false mantém bloqueado (9.816458ms)
✔ lógica checkLocalPinLock: PIN corrompido (hash inválido) mantém app bloqueado (1.110261ms)
✔ lógica checkLocalPinLock: PIN válido dentro do grace period desbloqueia (3.429427ms)
✔ lógica checkLocalPinLock: PIN válido fora do grace period bloqueia (0.94573ms)
✔ isolation por usuário: pendingOperations filtra por uid corretamente (3.634427ms)
✔ isolation por usuário: pendingOperations limpas ao trocar de usuário (1.070468ms)
✔ estado transitório loading: checkLocalPinLock early return (1.062292ms)
✔ estado transitório ready: checkLocalPinLock procede normalmente (0.832344ms)
✔ estado transitório error: checkLocalPinLock trata error gracefully (1.097187ms)
✔ divergência local/cloud: PIN configurado localmente respeitado após init complete (1.99375ms)
✔ divergência local/cloud: sem PIN local, lockOnOpen=false impede desbloqueio (1.100104ms)
✔ resumo: todos os cenários de divergência validados (0.829427ms)
✔ classifyPinRecord: raw null = ausência confirmada (não erro) (15.445052ms)
✔ classifyPinRecord: JSON malformado = parse_error (5.679062ms)
✔ classifyPinRecord: JSON null = registro existente inválido (0.779896ms)
✔ classifyPinRecord: tipo não-objeto = json_type_invalid (0.747969ms)
✔ classifyPinRecord: hash ausente ou curto = hash_missing_or_invalid (1.146927ms)
✔ classifyPinRecord: hash de 64 chars = válido (0.893854ms)
✔ evaluateLock: sem registro e lockOnOpen=true → bloqueado (1.372291ms)
✔ evaluateLock: sem registro e lockOnOpen=false → desbloqueado (1.047604ms)
✔ evaluateLock: registro inválido → fail-closed (bloqueado) (1.141042ms)
✔ evaluateLock: registro válido, grace zero → bloqueado (needs_unlock) (1.815364ms)
✔ evaluateLock: dentro do grace period → desbloqueado (1.118594ms)
✔ evaluateLock: fora do grace period → bloqueado (0.936354ms)
✔ evaluateLock: timestamp ausente/zero → bloqueado mesmo com grace (0.913541ms)
✔ evaluateLock: grace negativo/zero da PIN×correção indevida não aplica (0.624687ms)
✔ caixinha: saldo é apenas o valor inicial sem movimentações (22.218698ms)
✔ caixinha: aportes e rendimentos somam, resgates subtraem (1.043073ms)
✔ caixinha: casas decimais são arredondadas em 2 casas (0.907552ms)
✔ caixinha: progresso sem objetivo é nulo (0.978021ms)
✔ caixinha: progresso parcial segue a razão saldo/objetivo (0.886562ms)
✔ caixinha: progresso é limitado a 100% e não fica negativo (0.856198ms)
✔ caixinha: total soma os saldos de todas as caixinhas (1.534583ms)
✔ receivable: amount é 0 quando ausente ou inválido (10.660208ms)
✔ receivable: amount retorna o valor numérico (5.315729ms)
✔ receivable: status pendente/recebido/cancelado (1.224792ms)
✔ receivable: lista vazia retorna zeros (1.607709ms)
✔ receivable: total a receber soma só os pendentes (1.996146ms)
✔ receivable: todos pendentes → total a receber = total geral (0.993855ms)
✔ receivable: arredondamento de 2 casas decimais (1.060573ms)
✔ receivable: null/undefined como entrada não lança erro (0.781406ms)
✔ oráculo: status Normal para pct < 80 (12.366771ms)
✔ oráculo: status Atenção para 80 <= pct < 100 (0.961458ms)
✔ oráculo: status Excedido para pct >= 100 (0.997343ms)
✔ oráculo: nome da categoria NÃO contém emoji (0.965208ms)
✔ oráculo: status é apresentado separadamente (badge) (1.213334ms)
✔ oráculo: thresholds preservados (80% e 100%) (1.002031ms)
✔ oráculo: snapshot vazio → fallback (10.408906ms)
✔ oráculo: budgetOver prioridade máxima (23.581563ms)
✔ oráculo: budgetNearLimit quando próximo do limite (1.152657ms)
✔ oráculo: topExpenseCategory detectada (4.026822ms)
✔ oráculo: goalNearDeadline prioridade alta (1.854375ms)
✔ oráculo: goalNeedsFunding quando meta precisa aporte (0.980312ms)
✔ oráculo: hasInvestments quando há investimentos (0.895104ms)
✔ oráculo: negativeCashFlow detectado (1.05224ms)
✔ oráculo: exatamente 3 sugestões (1.575729ms)
✔ oráculo: determinístico (ordem alfabética) (3.784635ms)
✔ oráculo: sem duplicatas (1.010573ms)
ℹ tests 149
ℹ suites 0
ℹ pass 149
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 21097.344367
```

---

## tmp-c13/c6-2/complementar/testes/security.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:security
npm notice run node --test "e2e/security/*.test.mjs"
✔ identidade local: runId local-<uuid v4>, tentativa 1, workflow local (525.713281ms)
✔ identidade CI: runId de dígitos, tentativa do GITHUB_RUN_ATTEMPT, workflow do CI (473.942291ms)
✔ override CODE_EXECUTION_RUN_ID/RUN_ATTEMPT tem prioridade sobre GITHUB_* (466.864687ms)
✔ CI sem GITHUB_RUN_ATTEMPT válido é recusado com exit 4 (429.335729ms)
✔ CODE_EXECUTION_RUN_ID local malformado é recusado com exit 4 (422.62651ms)
✔ CODE_EXECUTION_RUN_ATTEMPT malformado é recusado com exit 4 (426.003645ms)
✔ uso: --code-lock-only sem comando após -- sai com exit 4 (402.042916ms)
✔ uso: flag --code-* desconhecida sai com exit 4 (400.578854ms)
✔ uso: --code-lock-only não aceita argumentos antes de -- (408.139948ms)
✔ uso: --code-lock-only não combina com flags de relatório (410.823073ms)
✔ modo A: passa args do Playwright, injeta CODE_EXECUTION_* e libera o lock (472.450104ms)
✔ modo A: falha do Playwright com --code-report-on-failure executa diagnósticos e mantém exit 3 (504.392343ms)
✔ modo A: falha do Playwright sem onFailure não executa diagnósticos (468.749011ms)
✔ modo A: sucesso sem flags de relatório não executa o gerador (475.070365ms)
✔ modo A: --code-report sozinho gera uma invocação sem --strict (506.482188ms)
✔ modo A: --code-report-strict sozinho gera uma invocação com --strict (504.587396ms)
✔ modo A: --code-report e --code-report-strict juntos geram uma única invocação estrita (503.599062ms)
✔ modo A: exit do diagnóstico propaga quando o Playwright passou (505.902813ms)
✔ modo A: exit do Playwright tem precedência sobre o do diagnóstico (489.887344ms)
✔ modo A: npx indisponível resulta em exit 127 (429.443176ms)
✔ modo B: exit 0 do comando é repassado e o Playwright não roda (450.131354ms)
✔ modo B: exit diferente de zero do comando é repassado (450.19349ms)
✔ modo B: comando node é interceptado com args e CODE_EXECUTION_* no ambiente (468.843177ms)
✔ lock: recusa lock ativo com exit 3 e não altera o arquivo (430.174636ms)
✔ lock: recusa lock órfão com exit 3 e não remove o arquivo (738.547083ms)
✔ concorrência: segundo modo B é recusado enquanto o primeiro detém o lock (2473.870572ms)
✔ concorrência: modo A durante lock ativo sai 3 sem invocar o Playwright (2480.380468ms)
✔ lock: diretório .state como symlink é recusado com exit 3 (427.98776ms)
✔ lock: reentrância e liberação alheia são recusadas; liberação própria remove o arquivo (442.7125ms)
✔ lock: validateIdentity normaliza e rejeita identidades malformadas (53.579271ms)
✔ identity: sem variáveis compartilhadas nem GitHub gera runId local e tentativa 1 (431.272499ms)
✔ identity: fallback legado GitHub mantém gh<id>-aN e a tentativa correspondente (428.837969ms)
✔ identity: CODE_EXECUTION_RUN_ID/RUN_ATTEMPT vencem o fallback GitHub (434.044635ms)
✔ identity: tentativa compartilhada inválida cai no fallback GitHub (438.705417ms)
✔ identity: generate() no modo legado continua casando com o regex de security.test (440.635781ms)
✔ global-setup: persiste runAttempt nos metadados da run (449.356823ms)
✔ cleanup: sem metadados persiste runAttempt 1 e runId compartilhado (454.302187ms)
✔ cleanup: metadados com runAttempt 4 sobrescrevem o valor derivado (453.2875ms)
✔ cleanup: metadados com runAttempt inválido mantêm o valor derivado (457.57224ms)
✔ wiring: os 10 scripts do package.json apontam para o wrapper (1.720105ms)
✔ wiring: os scripts intactos do package.json permanecem sem wrapper (1.429323ms)
✔ lock: payload contém somente campos operacionais, sem segredos (444.45802ms)
✔ escopo: aceita o documento da própria conta QA (nome completo do Firestore) (13.810989ms)
✔ escopo: recusa qualquer caminho fora de livrocaixa/{uid-qa} (3.136198ms)
✔ escopo: uid vazio nunca libera caminho algum (1.169375ms)
✔ docPathOf: normaliza resource name completo e caminho relativo (1.080729ms)
✔ coleção: só nomes simples entram na URL (7.580469ms)
✔ coleções resetáveis: lista fechada, sem curinga (2.387709ms)
✔ conta QA: e-mails fora do padrão são recusados (protege conta real) (2.195417ms)
✔ conta QA: override ex CODE_TEST_ALLOW_ANY_EMAIL=1 (0.940365ms)
✔ resolveCredentials: recusa e-mail não-QA e expõe o motivo (1.587657ms)
✔ resolveCredentials: aceita e-mail QA declarado (2.10526ms)
✔ gitignore: credenciais, estado e artefatos nunca vão para o Git (4.612083ms)
✔ segredos: nenhum padrão de credencial em arquivos versionados (1798.114583ms)
✔ playwright: setup não grava trace/screenshot (senha no corpo do login) (1.076094ms)
✔ workflow: sem deploy, sem permissões amplas, sem pull_request_target (1.765885ms)
✔ package.json: é privado, sem hooks de ciclo de vida (1.318125ms)
✔ sanitiza: relatório nunca contém e-mail completo, senha ou token longo (3.04125ms)
✔ identidade: senha/token nunca chegam ao disco (5.462657ms)
✔ identidade: credenciais efêmeras são fortes e no padrão QA (4.70776ms)
✔ propriedade: canDeleteIdentity recusa tudo que não for conta desta run (3.001198ms)
✔ propriedade: planCleanup nunca decide exclusão de conta preexistente (1.224688ms)
✔ cleanup: apaga só livrocaixa/{uid-qa} e exclui a conta só com idToken próprio (18.014532ms)
✔ cleanup: uid divergente bloqueia — nada é apagado e nada é excluído (3.568229ms)
✔ cleanup: conta preexistente é limpa no Firestore mas NUNCA excluída (5.110938ms)
✔ cleanup: sem senha em memória e conta criada pela run → BLOCKED visível (3.55323ms)
✔ cleanup: deleteOwnAccount recusa idToken ausente (sem rede) (2.28599ms)
✔ workflow: zero GitHub Secrets, zero environment, sem credencial em texto (0.874896ms)
✔ workflow: evidências nunca incluem e2e/.state (estado de sessão/identidade) (0.771615ms)
✔ workflow: nenhuma falha é mascarada e o runner fica pinado (1.21724ms)
✔ workflow: versões das actions rodam em runtime Node 24 (2.294114ms)
✔ workflow: toda action é pinada por SHA com tag documentada (supply chain) (3.406771ms)
✔ worker: smoke pós-deploy exige GET /health com falha explícita (0.834687ms)
✔ alerta model_failed: permissão mínima, token do repositório e script que falha alto (0.946094ms)
✔ relatório: seção QA ENVIRONMENT documenta modo, limpeza e exclusão (0.858698ms)
✔ teardown: sempre registrado e nunca derruba a run (0.778229ms)
✔ hintFor: erro de provider vira verificação do estado atual, nunca afirmação (1.868438ms)
✔ diagnóstico: nenhuma fonte do C.O.D.E. afirma provider desabilitado sem evidência (1.303334ms)
✔ FASE 4: logout/login reais existem e o relogin nunca rebaixa a propriedade (0.815417ms)
✔ provisionamento tenta cadastro quando o login falha (sem depender do texto do erro) (0.745572ms)
✔ suítes dependentes refazem o login real com trace pausado (senha nunca vira artefato) (0.951667ms)
✔ evidência de console é anexada mesmo em FALHA e o relatório embute o corpo (1.271303ms)
✔ cliques de salvamento esperam a trava anti-clique-duplo do app liberar (1.138073ms)
✔ signIn: cota de verificação de senha é retentada até o login voltar (75.021458ms)
✔ signIn: falha que NÃO é cota não é retentada e o motivo sobrevive (3.763437ms)
✔ signIn: cota persistente termina em erro explícito, nunca em loop (12.358073ms)
✔ V.20-02 segurança: JSON.stringify escapa strings maliciosas (9.290209ms)
✔ V.20-02 segurança: nomes de categoria não contêm padrões de instrução (4.03526ms)
✔ V.20-02 segurança: entradas maliciosas em nomes são detectadas (3.636719ms)
✔ V.20-02 segurança: categoria com nome malicioso não vira instrução no snapshot (0.961875ms)
✔ V.20-02 segurança: meta com nome malicioso (1.034896ms)
✔ V.20-02 segurança: investimento com nome malicioso (0.848281ms)
✔ V.20-02 segurança: descrição de lançamento maliciosa (0.855416ms)
✔ V.20-02 segurança: conta com nome malicioso (0.980885ms)
ℹ tests 94
ℹ suites 0
ℹ pass 94
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 22788.363637
```

---

## tmp-c13/c6-3/refinamento-visual/profundo/RELATORIO-VARREDURA.md

# Varredura profunda — padrões visuais, acessibilidade e design web

## 1. Metodologia

Executada sobre HEAD `1e78e2d2625756bb85512cb949d12a478734de86`, branch `feat/app-layout-redesign`, com alterações locais pendentes desta revisão.

Fontes aplicadas:

1. Skill local `.opencode/skills/anti-ai-ui-review/` (modo `detect`).
2. Vercel Web Interface Guidelines (via `command.md` oficial).
3. `avoid-ai-design` (`detect.mjs`, modo somente leitura).
4. `ui-craft` (`audit.mjs`/`score.mjs` sobre cópia dos arquivos da Início).
5. CDP com Chromium headless para fatos renderizados: `lang`, `color-scheme`, meta, skip links, overflow, alvos de toque, regras de foco/motion e estilos computados.
6. Capturas viewport/full-page em 320×720, 360×800, 390×844 e 1280×800 nos dez temas.
7. Teste da silhueta: captura reduzida a 25%, bordas em preto e branco.
8. Medições WCAG de contraste em 14 pares por tema, incluindo Patrimônio Total.

Artefatos em `tmp-c13/c6-3/refinamento-visual/profundo/`.

## 2. Achados corrigidos nesta revisão

| Achado da auditoria anterior | Ação |
|---|---|
| Bordas de Saúde/Próximo ainda com accent direto | Unificadas com `--inicio-card-border` em `style/features.css` |
| `RELATORIO-CORRECAO.md` com SHA final errado | SHA publicado corrigido para `1e78e2d…` |
| Matriz final com título antigo | Título e SHA atualizados |
| Skill com `allowed-tools` incompatível | Restrição removida do frontmatter |
| `ui-craft-score.json` inválido | Substituído por JSON válido com status e sumários |
| Contraste do Patrimônio sem evidência | Medido nos dez temas: 8,17–17,15:1 |
| Mini seletor sem teste de interação no E2E | Acrescentados clique claro/escuro, verificação de `aria-pressed` e restauração do tema |

Nenhuma dessas ações altera estrutura, ordem ou cálculos da Início.

## 3. Achados em aberto

### P1 — recomendável corrigir

1. **Alvo de toque do mini seletor é pequeno demais.** `fatos-cdp.json`: 10 botões com `14×14px`. WCAG 2.2 SC 2.5.8 recomenda no mínimo 24×24 px; 44×44 é a boa prática comum. Visual pode permanecer 14px, mas a área clicável deve ser ampliada via `::after` absoluto ou padding invisível. Evidência: `profundo/fatos-cdp.json`.
2. **`color-scheme` não está declarado.** `getComputedStyle(document.documentElement).colorScheme` retorna `normal` inclusive em tema escuro. Isso afeta scrollbars, inputs nativos e form controls. Recomendação: `html { color-scheme: light dark; }` ou sincronizar com `body.dark-mode`.
3. **Não há skip link.** `skipLinks: []`. Recomendação: link “Pular para conteúdo” antes do header, com `scroll-margin-top` no `main`.
4. **`transition: all` em `style/base.css:163` e `style/features.css:463`.** Detectado pelo skill local e pela regra T3 do Vercel. Substituir por propriedades explícitas.
5. **E2E oficial ainda não executado.** O novo teste de interação do mini seletor está local, mas `playwright` não está disponível; C.O.D.E. remoto permanece pendente.

### P2 — reforçar/validar

6. **`outline: none` em 9 regras.** Existem 31 regras `:focus-visible`, portanto a maioria provavelmente tem substituto. Ainda assim, requer verificação de teclado nos componentes da Início, especialmente mini seletor e cards com `role="button"`.
7. **`prefers-reduced-motion` existe em apenas 8 regras.** Para cada animação do escopo, confirmar fallback. Fora do escopo imediato da Início, mas é um ponto sistêmico de acessibilidade.
8. **`text-wrap` do título é `wrap`.** `main > .inicio-header h2` pode usar `text-wrap: balance`; impacto pequeno, útil em telas estreitas.
9. **`touch-action: auto` nos botões/cards.** `touch-action: manipulation` reduz atraso de double-tap em controles.
10. **Dois botões ícone sem `aria-label` no documento.** Foram contados fora da composição da Início; localizar e corrigir em rodada própria.
11. **Separador `·` no rodapé global.** Sinal dos detectors; é texto pré-existente e fora da composição da aba.
12. **Diferenciação fundo/card baixa (1,04–1,14).** Não é falha WCAG de texto; borda e sombra fazem a separação. Se o usuário quiser mais separação, usar tone shift um pouco maior ou borda levemente mais presente — não saturar.

## 4. Pontos que passaram

- Patrimônio Total: contraste 8,17–17,15:1 para título e valor sobre o gradiente nos dez temas.
- Score: 3,52–8,77:1; acima do limite de 3:1 para texto grande.
- Legendas do score: 8,22–17,57:1.
- Percentuais: 7,41–15,65:1.
- Kicker de Próximo Pagamento: 8,22–17,57:1.
- `lang="pt-BR"` presente.
- Viewport meta sem `user-scalable=no`.
- Ícones decorativos usam `aria-hidden="true"`.
- Mini seletor reusa handlers existentes; `aria-pressed` sincroniza entre perfil e Início (`mini-tema.json`).
- Bordas unificadas: `borderPatrimonio === borderBank`.
- Sem P0 real de AI look; o P0 do `avoid-ai-design` é o conhecido falso positivo de Inter opcional.
- Silhueta da aba Início é de dashboard financeiro com pesos diferentes, não “hero + três cards”.

## 5. Matriz e evidências

- 40 combinações (4 viewports × 10 temas), 50 capturas finais: `prints/`.
- Contraste completo: `metricas/contraste-profundo.json`.
- Fatos renderizados: `fatos-cdp.json`.
- Detectores: `skill-local.txt`, `avoid-ai-design.txt`, `ui-craft-audit.json`, `ui-craft-score.json`.
- Testes locais: `testes-syntax.txt`, `testes-oracles.txt` (149/149), `testes-security.txt` (94/94), `testes-smoke.txt` (BLOCKED — `playwright: not found`).

## 6. Veredito

**Aprovado com ressalvas.** A correção visual e a rastreabilidade estão consistentes; os pontos realmente novos desta varredura são sobretudo de acessibilidade e robustez (alvo de toque, `color-scheme`, skip link, `transition: all` e verificação de foco). Nenhum deles exige reabrir a composição aprovada. Recomenda-se tratá-los como pequena rodada de acessibilidade, com execução oficial do C.O.D.E. após publicação.

---

## tmp-c13/c6-3/refinamento-visual/profundo/avoid-ai-design.txt

```text
avoid-ai-design detect v0.5.0 · 5 files scanned

index.html  P0 0 · P1 4 · P2 2 · stack 5
  P1  I2   Emoji as interface icons  L92, L595
        Emoji standing in for iconography in features, nav, or footers.
  P1  K7   No visible keyboard focus  L1
        Interactive elements with no :focus-visible style: the polish gap, and an accessibility defect.
  P1  M6   Motion without prefers-reduced-motion  L93
        Animation that ignores reduced-motion settings fails users who asked for less movement.
  P1  T2   A face from the 'tasteful free font' cluster  L18  · Sora
        Space Grotesk, Geist, Syne, Sora, Instrument Serif, Fraunces, Cal Sans: the non-generic choices that became generic.
  P2  SD4d Template chrome: meta strings joined with middle dots  L54, L495, L862, L1008 (+1)
        'A · B · C' metadata strings are a stock chrome move, not a decision about this content.
  P2  SD4w Template chrome: 'WORD — fragment' labels  L495
        Labels built as an uppercase word + spaced em dash + fragment are a recurring generated pattern.

style/features.css  P0 1 · P1 3 · P2 2 · stack 5
  P0  T1   Inter as the primary face  L295
        Inter is the default of nearly every AI tool and component library.
  P1  K2   One radius + soft shadow on every surface  L3, L606, L674, L822 (+39)
        Identical radius and shadow everywhere flattens hierarchy into a template.
  P1  K3   Glassmorphism (backdrop-blur)  L672, L771, L817, L1026
        Frosted surfaces by reflex; keep blur only where layering is real, like a nav over scrolling content.
  P1  SD4  Template chrome: tracked ALL-CAPS labels  L35, L75, L172, L209 (+31)
        An uppercase, letter-spaced label on everything is chrome that appears whatever the subject.
  P2  M8   Every card lifts on hover  L713, L2444, L2796
        A rise-and-shadow on every card, clickable or not, is motion with no meaning; Anthropic lists 'hover transitions on every card'.
  P2  SD4w Template chrome: 'WORD — fragment' labels  L4288, L4718, L4734, L4784 (+4)
        Labels built as an uppercase word + spaced em dash + fragment are a recurring generated pattern.

style/themes.css  P0 0 · P1 1 · P2 1 · stack 2
  P1  K2   One radius + soft shadow on every surface  L317, L326, L343
        Identical radius and shadow everywhere flattens hierarchy into a template.
  P2  SD4w Template chrome: 'WORD — fragment' labels  L2, L9, L253
        Labels built as an uppercase word + spaced em dash + fragment are a recurring generated pattern.

style/base.css  P0 0 · P1 3 · P2 0 · stack 3
  P1  K2   One radius + soft shadow on every surface  L73, L115, L212
        Identical radius and shadow everywhere flattens hierarchy into a template.
  P1  K3   Glassmorphism (backdrop-blur)  L100
        Frosted surfaces by reflex; keep blur only where layering is real, like a nav over scrolling content.
  P1  SD4  Template chrome: tracked ALL-CAPS labels  L61, L71, L75, L116 (+2)
        An uppercase, letter-spaced label on everything is chrome that appears whatever the subject.

style/layout.css  P0 0 · P1 3 · P2 0 · stack 3
  P1  K2   One radius + soft shadow on every surface  L35, L41, L48, L49 (+7)
        Identical radius and shadow everywhere flattens hierarchy into a template.
  P1  K3   Glassmorphism (backdrop-blur)  L163, L252, L281
        Frosted surfaces by reflex; keep blur only where layering is real, like a nav over scrolling content.
  P1  SD4  Template chrome: tracked ALL-CAPS labels  L109, L283, L312, L381 (+1)
        An uppercase, letter-spaced label on everything is chrome that appears whatever the subject.

20 findings  P0 1 · P1 14 · P2 5
Stack = distinct tells per file; 6 or more reads as a template (57 of 120 AI-built pages in a 2026 count).
Code-certain signals only. Palette weight, rhythm, and hierarchy need a render (SKILL.md, step 2).
A finding is a default nobody chose, not proof an AI made it. If the brief asked for it, keep it: avoid-ai-design-ignore: <ID>.
```

---

## tmp-c13/c6-3/refinamento-visual/profundo/fatos-cdp-stdout.txt

```text
{
  "lang": "pt-BR",
  "colorScheme": "normal",
  "viewport": "width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content",
  "themeColor": "#1C2B24",
  "skipLinks": [],
  "overflowX": {
    "html": "hidden",
    "body": "hidden"
  },
  "themeButtons": [
    {
      "cls": "light-theme-option",
      "theme": "1",
      "label": "Tema claro Oliva",
      "title": "Claro: Oliva",
      "pressed": "true",
      "rect": {
        "w": 14,
        "h": 14
      },
      "touchAction": "auto"
    },
    {
      "cls": "light-theme-option",
      "theme": "2",
      "label": "Tema claro Verde",
      "title": "Claro: Verde",
      "pressed": "false",
      "rect": {
        "w": 14,
        "h": 14
      },
      "touchAction": "auto"
    },
    {
      "cls": "light-theme-option",
      "theme": "3",
      "label": "Tema claro Lima",
      "title": "Claro: Lima",
      "pressed": "false",
      "rect": {
        "w": 14,
        "h": 14
      },
      "touchAction": "auto"
    },
    {
      "cls": "light-theme-option",
      "theme": "4",
      "label": "Tema claro Terracota",
      "title": "Claro: Terracota",
      "pressed": "false",
      "rect": {
        "w": 14,
        "h": 14
      },
      "touchAction": "auto"
    },
    {
      "cls": "light-theme-option",
      "theme": "5",
      "label": "Tema claro Laranja",
      "title": "Claro: Laranja",
      "pressed": "false",
      "rect": {
        "w": 14,
        "h": 14
      },
      "touchAction": "auto"
    },
    {
      "cls": "dark-theme-option",
      "theme": "1",
      "label": "Tema escuro Oliva",
      "title": "Escuro: Oliva",
      "pressed": "true",
      "rect": {
        "w": 14,
        "h": 14
      },
      "touchAction": "auto"
    },
    {
      "cls": "dark-theme-option",
      "theme": "2",
      "label": "Tema escuro Verde",
      "title": "Escuro: Verde",
      "pressed": "false",
      "rect": {
        "w": 14,
        "h": 14
      },
      "touchAction": "auto"
    },
    {
      "cls": "dark-theme-option",
      "theme": "3",
      "label": "Tema escuro Bege",
      "title": "Escuro: Bege",
      "pressed": "false",
      "rect": {
        "w": 14,
        "h": 14
      },
      "touchAction": "auto"
    },
    {
      "cls": "dark-theme-option",
      "theme": "4",
      "label": "Tema escuro Terracota",
      "title": "Escuro: Terracota",
      "pressed": "false",
      "rect": {
        "w": 14,
        "h": 14
      },
      "touchAction": "auto"
    },
    {
      "cls": "dark-theme-option",
      "theme": "5",
      "label": "Tema escuro Laranja",
      "title": "Escuro: Laranja",
      "pressed": "false",
      "rect": {
        "w": 14,
        "h": 14
      },
      "touchAction": "auto"
    }
  ],
  "iconButtonsWithoutAria": 2,
  "divRoleButtonInInicio": 0,
  "keyStyles": {
    "patrimonioLabelSize": "13px",
    "patrimonioAmountSize": "27px",
    "bankAmountTabular": null,
    "headerH2TextWrap": "wrap",
    "healthLabelSize": "13px",
    "nextLabelSize": "13px"
  },
  "styleRuleCounts": {
    "focusVisible": 31,
    "reducedMotion": 8,
    "transitionAll": 0,
    "outlineNone": 9
  }
}
```

---

## tmp-c13/c6-3/refinamento-visual/profundo/skill-local.txt

```text
index.html
  P2 T10 L54 middle-dot separator; prefer layout spacing
  P2 T10 L495 middle-dot separator; prefer layout spacing
  P2 T10 L862 middle-dot separator; prefer layout spacing
  P2 T10 L1008 middle-dot separator; prefer layout spacing
  P2 T10 L1552 middle-dot separator; prefer layout spacing
  P2 T10 L1599 middle-dot separator; prefer layout spacing
style/base.css
  P1 T3 L163 transition:all
  P2 T5 L100 glassmorphism; justify real overlap
  P2 T6 L128 outline removed; verify :focus-visible replacement
  P2 T4 L191 three equal columns; verify it is data, not template cards
  P2 T7 L277 layout-property animation
style/features.css
  P1 T3 L463 transition:all
  P2 T6 L101 outline removed; verify :focus-visible replacement
  P2 T9 L103 zero-offset colored shadow/glow
  P2 T8 L295 Inter as a font choice; verify it is deliberate
  P2 T7 L382 layout-property animation
  P2 T7 L475 layout-property animation
  P2 T7 L583 layout-property animation
  P2 T5 L672 glassmorphism; justify real overlap
  P2 T6 L679 outline removed; verify :focus-visible replacement
  P2 T8 L727 Inter as a font choice; verify it is deliberate
  P2 T8 L762 Inter as a font choice; verify it is deliberate
  P2 T5 L771 glassmorphism; justify real overlap
  P2 T5 L817 glassmorphism; justify real overlap
  P2 T4 L836 three equal columns; verify it is data, not template cards
  P2 T4 L842 three equal columns; verify it is data, not template cards
  P2 T12 L849 fingernail accent border
  P2 T5 L1026 glassmorphism; justify real overlap
  P2 T4 L1028 three equal columns; verify it is data, not template cards
  P2 T4 L1126 three equal columns; verify it is data, not template cards
  P2 T4 L1307 three equal columns; verify it is data, not template cards
  P2 T4 L1459 three equal columns; verify it is data, not template cards
  P2 T9 L2324 zero-offset colored shadow/glow
  P2 T6 L2325 outline removed; verify :focus-visible replacement
  P2 T9 L2749 zero-offset colored shadow/glow
  P2 T6 L2750 outline removed; verify :focus-visible replacement
  P2 T6 L3025 outline removed; verify :focus-visible replacement
  P2 T4 L3651 three equal columns; verify it is data, not template cards
  P2 T4 L3705 three equal columns; verify it is data, not template cards
  P2 T12 L4001 fingernail accent border
  P2 T12 L4004 fingernail accent border
  P2 T4 L4088 three equal columns; verify it is data, not template cards
  P2 T9 L4367 zero-offset colored shadow/glow
  P2 T4 L4624 three equal columns; verify it is data, not template cards
  P2 T7 L5392 layout-property animation
  P2 T12 L6610 fingernail accent border
  P2 T6 L7295 outline removed; verify :focus-visible replacement
  P2 T6 L7298 outline removed; verify :focus-visible replacement
  P2 T7 L7367 layout-property animation
style/layout.css
  P2 T13 L0 animations without prefers-reduced-motion
  P2 T9 L38 zero-offset colored shadow/glow
  P2 T4 L46 three equal columns; verify it is data, not template cards
  P2 T4 L86 three equal columns; verify it is data, not template cards
  P2 T5 L163 glassmorphism; justify real overlap
  P2 T9 L218 zero-offset colored shadow/glow
  P2 T5 L252 glassmorphism; justify real overlap
  P2 T5 L281 glassmorphism; justify real overlap
  P2 T9 L655 zero-offset colored shadow/glow
style/themes.css
  P2 T9 L325 zero-offset colored shadow/glow
  P2 T9 L334 zero-offset colored shadow/glow
  P2 T9 L345 zero-offset colored shadow/glow
61 findings  P0 0  P1 2  P2 59
Code-certain only. Visual tells and intentional choices require the rendered review.
```

---

## tmp-c13/c6-3/refinamento-visual/profundo/testes-oracles.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:oracles
npm notice run node --test "e2e/oracles/*.test.mjs"
✔ bank: initial é 0 quando ausente ou inválido (7.330416ms)
✔ bank: initial retorna o valor numérico (1.799011ms)
✔ bank: saldo de conta sem lançamentos é o initial (7.081823ms)
✔ bank: saldo soma entradas e subtrai saídas (0.86026ms)
✔ bank: saldo filtra por bankId (1.688281ms)
✔ bank: entries sem bank não são atribuídas a nenhuma conta (0.665156ms)
✔ bank: banksBalance soma o saldo de todas as contas (1.079375ms)
✔ bank: banksBalance com lista vazia retorna 0 (0.803854ms)
✔ bank: banksCount conta o número de bancos (1.20677ms)
✔ bank: bankNames retorna os nomes dos bancos (3.743385ms)
✔ fetchCollectionPage: TypeError fetch failed recupera na 2ª chamada (1037.175989ms)
✔ fetchCollectionPage: ECONNRESET recupera na 2ª chamada (1004.220521ms)
✔ fetchCollectionPage: ETIMEDOUT recupera na 2ª chamada (1005.950312ms)
✔ fetchCollectionPage: EAI_AGAIN recupera na 2ª chamada (1007.98927ms)
✔ fetchCollectionPage: HTTP 500–599 recupera na 2ª chamada (1011.176563ms)
✔ fetchCollectionPage: HTTP 401 e 403 não são repetidos (8.791927ms)
✔ listCollection: HTTP 404 continua retornando coleção vazia (5.966407ms)
✔ fetchCollectionPage: falha de rede persistente encerra após 3 chamadas com erro identificável (4013.037811ms)
✔ fetchCollectionPage: HTTP 5xx persistente encerra após 3 chamadas com erro identificável (4066.461352ms)
✔ fetchCollectionPage: HTTP 429 preserva exclusivamente o retry de quota (7011.892446ms)
✔ isTransientNetworkError: classifica apenas falhas recuperáveis (3.504427ms)
✔ firestore-rest: fetchCollectionPage não é usada por escrita ou exclusão (1.891771ms)
✔ meta: restante é alvo − atual e nunca fica negativo (31.212969ms)
✔ meta: progresso segue a razão atual/alvo com limites 0..100 (0.920833ms)
✔ meta: valores esperados das fixtures batem com o oracle (5.097343ms)
✔ meta: rótulos de status (0.841875ms)
✔ meta: rótulo PT-BR reverte para o status canônico (ida e volta) (1.353698ms)
✔ meta: ao salvar, vinculada no alvo conclui; sem fonte nunca conclui (1.023594ms)
✔ meta: ao salvar, Concluída abaixo do alvo reabre como Ativa (0.877813ms)
✔ meta: dias restantes e rótulo de prazo (1.167657ms)
✔ isValidTablerIcon: id válido cadastrado (16.865937ms)
✔ isValidTablerIcon: id inexistente ou malformado (0.717813ms)
✔ isValidTablerIcon: vazio, nulo e tipos inesperados (0.759375ms)
✔ isValidTablerIcon: rejeita espaços e HTML (0.764219ms)
✔ resolveIcon: emojis legados conhecidos viram IDs Tabler (1.558125ms)
✔ resolveIcon: IDs Tabler já armazenados são preservados (1.196823ms)
✔ resolveIcon: valores desconhecidos retornam o fallback (1.050625ms)
✔ getLegacyIconMapping: conhecido retorna id; desconhecido retorna null (0.746303ms)
✔ getIconClass: monta "ti ti-<id>" apenas com id validado (1.140157ms)
✔ segurança: strings arbitrárias nunca vazam para a classe (3.100833ms)
✔ catálogo: ids únicos, fallback cadastrado, tudo válido (1.369375ms)
✔ catálogo: cobre todos os emojis de js/data/emoji-catalog.js (13.25776ms)
✔ determinismo: chamadas repetidas retornam o mesmo valor e não mutam entrada (1.575364ms)
✔ getIconLabel: id e legado retornam o rótulo do catálogo (3.224271ms)
✔ getTablerIconCatalog: retorna cópia com entradas do catálogo (4.848802ms)
✔ setas de fluxo in/out resolvidas pelo catálogo (2.27901ms)
✔ tipos: crypto cobre Stablecoin/Criptomoeda/Bitcoin; outros não (9.733386ms)
✔ cryptoValueFromUnits: BTC converte SATS → BRL; stablecoin multiplica direto (2.012187ms)
✔ cryptoValueFromUnits: unidades/cotação não finitas retornam 0 (2.069323ms)
✔ movementDelta: aporte/rendimento positivos; resgate negativo; amount inválido vira 0 (2.285573ms)
✔ cryptoMovementTotal: soma unidades com sinal, ignora null e registros de outra entidade (1.775677ms)
✔ cryptoInitialUnits: usa initialUnits quando presente; senão deriva units − movimentações (1.043802ms)
✔ cryptoCurrentUnits: inicial + movimentações; BTC arredonda; senão 8 casas; nunca negativo (1.040573ms)
✔ renda fixa: movimentações somam com sinal; initialValue presente deriva saldo (1.464635ms)
✔ renda fixa: saldo corrente nunca fica negativo (1.19151ms)
✔ investmentDisplayValue: RF usa saldo corrente; crypto com value positivo usa value; senão unidades×cotação (1.88125ms)
✔ investmentsTotal: soma RF + crypto + outros; espelha totalInvestBalance (1.656666ms)
✔ rentability: sem rendimentos retorna null; positivo e negativo calculam pct sobre base (1.417917ms)
✔ rentability: base <= 0 deixa pct nulo (0.829895ms)
✔ cenario de integração: stablecoin com aporte+resgate+rendimento (1.352917ms)
✔ normalizeInstitutionKey: trim + lowercase + vazio reservado (0.920052ms)
✔ groupInvestmentsByInstitution: agrupa por chave normalizada, preserva ordem e cria grupo sem instituição (3.446614ms)
✔ groupInvestmentsByInstitution: preserva ordem original dentro do grupo (0.734219ms)
✔ groupInvestmentsByInstitution: lista vazia / entrada não array (0.554583ms)
✔ agrupamento controlado: Nubank (2) + XP (1) = 2 institution-cards (1.553698ms)
✔ agrupamento: normalização trim+lowercase — " Nubank " e "nubank" são o mesmo grupo (0.602135ms)
✔ agrupamento: instituição vazia/espaços → "Sem instituição" (0.56526ms)
✔ agrupamento: instituição com acento, apóstrofo e aspas (0.842031ms)
✔ agrupamento: soma dos totais dos grupos === total global (invariant arredondamento do domínio) (3.789896ms)
✔ agrupamento: rename — filtro por chave normalizada afeta só o grupo correto (5.774323ms)
✔ invoiceCycle: fechamento dia 10, período 2026-09 (10.67776ms)
✔ invoiceCycle: fechamento dia 10 cruza o ano (2026-01) (1.005938ms)
✔ invoiceCycle: fechamento dia 31 limitado ao fim do mês (fev/2026) (0.919323ms)
✔ invoiceCycle: fechamento dia 31 no mês seguinte a fevereiro (0.763646ms)
✔ invoiceCycle: fechamento dia 1 (0.931667ms)
✔ invoiceCycle: período inválido retorna null (1.056979ms)
✔ invoiceCycle: cartão ausente não lança erro (usa fechamento padrão) (0.896458ms)
✔ invoiceCycle: toda data da janela cai no mesmo períodoKey (inverso exato) (64.054114ms)
✔ invoiceCycle: datas fora da janela de qualquer período nunca apontam para ele (3.740469ms)
✔ invoiceCycle: vencimento nunca é anterior ao fim da janela (2.655052ms)
✔ metas: load real (setStateArray → normalizeGoals → normalizeAllGoalStatuses) converte emojis legados (50.365521ms)
✔ metas: diff de write-back (arrToMap) não destrutivo (15.668125ms)
✔ metas: goalMarkup() real renderiza ícones Tabler para valores históricos (199.393698ms)
✔ categorias: load preserva o valor armazenado (sem normalização nem write-back) (15.7875ms)
✔ categorias: render resolve emojis legados para classes Tabler (12.61349ms)
✔ money: parse pt-BR e formatação (13.28349ms)
✔ balance: saldo da conta = inicial + entradas − saídas (1.359375ms)
✔ balance: patrimônio soma contas + caixinhas + investimentos (1.267657ms)
✔ oracle do cenário fixture: 0 + 1000 − 250 = 750 (1.167448ms)
✔ movement: linhas ordenadas por data desc e depois id desc (18.446666ms)
✔ movement: filtro por descrição é exato (1.012657ms)
✔ lógica checkLocalPinLock: sem PIN local, lockOnOpen=false mantém bloqueado (9.721875ms)
✔ lógica checkLocalPinLock: PIN corrompido (hash inválido) mantém app bloqueado (10.335ms)
✔ lógica checkLocalPinLock: PIN válido dentro do grace period desbloqueia (0.870625ms)
✔ lógica checkLocalPinLock: PIN válido fora do grace period bloqueia (0.68026ms)
✔ isolation por usuário: pendingOperations filtra por uid corretamente (2.621511ms)
✔ isolation por usuário: pendingOperations limpas ao trocar de usuário (0.80776ms)
✔ estado transitório loading: checkLocalPinLock early return (0.768854ms)
✔ estado transitório ready: checkLocalPinLock procede normalmente (0.615261ms)
✔ estado transitório error: checkLocalPinLock trata error gracefully (0.958333ms)
✔ divergência local/cloud: PIN configurado localmente respeitado após init complete (1.213958ms)
✔ divergência local/cloud: sem PIN local, lockOnOpen=false impede desbloqueio (0.685052ms)
✔ resumo: todos os cenários de divergência validados (0.652761ms)
✔ classifyPinRecord: raw null = ausência confirmada (não erro) (8.325834ms)
✔ classifyPinRecord: JSON malformado = parse_error (11.425312ms)
✔ classifyPinRecord: JSON null = registro existente inválido (2.816406ms)
✔ classifyPinRecord: tipo não-objeto = json_type_invalid (0.786041ms)
✔ classifyPinRecord: hash ausente ou curto = hash_missing_or_invalid (0.959583ms)
✔ classifyPinRecord: hash de 64 chars = válido (1.334635ms)
✔ evaluateLock: sem registro e lockOnOpen=true → bloqueado (1.124844ms)
✔ evaluateLock: sem registro e lockOnOpen=false → desbloqueado (0.921354ms)
✔ evaluateLock: registro inválido → fail-closed (bloqueado) (5.365729ms)
✔ evaluateLock: registro válido, grace zero → bloqueado (needs_unlock) (1.488437ms)
✔ evaluateLock: dentro do grace period → desbloqueado (1.025157ms)
✔ evaluateLock: fora do grace period → bloqueado (0.708958ms)
✔ evaluateLock: timestamp ausente/zero → bloqueado mesmo com grace (0.698802ms)
✔ evaluateLock: grace negativo/zero da PIN×correção indevida não aplica (0.608542ms)
✔ caixinha: saldo é apenas o valor inicial sem movimentações (18.856875ms)
✔ caixinha: aportes e rendimentos somam, resgates subtraem (1.09875ms)
✔ caixinha: casas decimais são arredondadas em 2 casas (0.696615ms)
✔ caixinha: progresso sem objetivo é nulo (0.79276ms)
✔ caixinha: progresso parcial segue a razão saldo/objetivo (0.812656ms)
✔ caixinha: progresso é limitado a 100% e não fica negativo (0.703542ms)
✔ caixinha: total soma os saldos de todas as caixinhas (1.22125ms)
✔ receivable: amount é 0 quando ausente ou inválido (7.714219ms)
✔ receivable: amount retorna o valor numérico (0.706458ms)
✔ receivable: status pendente/recebido/cancelado (7.56151ms)
✔ receivable: lista vazia retorna zeros (1.331615ms)
✔ receivable: total a receber soma só os pendentes (1.170625ms)
✔ receivable: todos pendentes → total a receber = total geral (0.683645ms)
✔ receivable: arredondamento de 2 casas decimais (0.682605ms)
✔ receivable: null/undefined como entrada não lança erro (0.84026ms)
✔ oráculo: status Normal para pct < 80 (8.568697ms)
✔ oráculo: status Atenção para 80 <= pct < 100 (0.650209ms)
✔ oráculo: status Excedido para pct >= 100 (0.620156ms)
✔ oráculo: nome da categoria NÃO contém emoji (0.675521ms)
✔ oráculo: status é apresentado separadamente (badge) (0.923489ms)
✔ oráculo: thresholds preservados (80% e 100%) (0.682605ms)
✔ oráculo: snapshot vazio → fallback (7.333907ms)
✔ oráculo: budgetOver prioridade máxima (16.1425ms)
✔ oráculo: budgetNearLimit quando próximo do limite (0.786354ms)
✔ oráculo: topExpenseCategory detectada (13.118334ms)
✔ oráculo: goalNearDeadline prioridade alta (3.166406ms)
✔ oráculo: goalNeedsFunding quando meta precisa aporte (1.534583ms)
✔ oráculo: hasInvestments quando há investimentos (1.501771ms)
✔ oráculo: negativeCashFlow detectado (0.995938ms)
✔ oráculo: exatamente 3 sugestões (1.686041ms)
✔ oráculo: determinístico (ordem alfabética) (3.23151ms)
✔ oráculo: sem duplicatas (0.99401ms)
ℹ tests 149
ℹ suites 0
ℹ pass 149
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 20988.301658
```

---

## tmp-c13/c6-3/refinamento-visual/profundo/testes-security.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:security
npm notice run node --test "e2e/security/*.test.mjs"
✔ identidade local: runId local-<uuid v4>, tentativa 1, workflow local (616.104375ms)
✔ identidade CI: runId de dígitos, tentativa do GITHUB_RUN_ATTEMPT, workflow do CI (483.165313ms)
✔ override CODE_EXECUTION_RUN_ID/RUN_ATTEMPT tem prioridade sobre GITHUB_* (401.377031ms)
✔ CI sem GITHUB_RUN_ATTEMPT válido é recusado com exit 4 (401.268489ms)
✔ CODE_EXECUTION_RUN_ID local malformado é recusado com exit 4 (432.855365ms)
✔ CODE_EXECUTION_RUN_ATTEMPT malformado é recusado com exit 4 (361.119114ms)
✔ uso: --code-lock-only sem comando após -- sai com exit 4 (401.020104ms)
✔ uso: flag --code-* desconhecida sai com exit 4 (530.536093ms)
✔ uso: --code-lock-only não aceita argumentos antes de -- (358.146927ms)
✔ uso: --code-lock-only não combina com flags de relatório (378.644219ms)
✔ modo A: passa args do Playwright, injeta CODE_EXECUTION_* e libera o lock (449.484323ms)
✔ modo A: falha do Playwright com --code-report-on-failure executa diagnósticos e mantém exit 3 (560.454427ms)
✔ modo A: falha do Playwright sem onFailure não executa diagnósticos (458.176875ms)
✔ modo A: sucesso sem flags de relatório não executa o gerador (482.910261ms)
✔ modo A: --code-report sozinho gera uma invocação sem --strict (468.742812ms)
✔ modo A: --code-report-strict sozinho gera uma invocação com --strict (472.989375ms)
✔ modo A: --code-report e --code-report-strict juntos geram uma única invocação estrita (459.394271ms)
✔ modo A: exit do diagnóstico propaga quando o Playwright passou (459.732761ms)
✔ modo A: exit do Playwright tem precedência sobre o do diagnóstico (464.449062ms)
✔ modo A: npx indisponível resulta em exit 127 (399.739115ms)
✔ modo B: exit 0 do comando é repassado e o Playwright não roda (544.908594ms)
✔ modo B: exit diferente de zero do comando é repassado (449.706406ms)
✔ modo B: comando node é interceptado com args e CODE_EXECUTION_* no ambiente (437.610989ms)
✔ lock: recusa lock ativo com exit 3 e não altera o arquivo (813.662917ms)
✔ lock: recusa lock órfão com exit 3 e não remove o arquivo (1787.807134ms)
✔ concorrência: segundo modo B é recusado enquanto o primeiro detém o lock (2458.066822ms)
✔ concorrência: modo A durante lock ativo sai 3 sem invocar o Playwright (2802.24953ms)
✔ lock: diretório .state como symlink é recusado com exit 3 (787.05578ms)
✔ lock: reentrância e liberação alheia são recusadas; liberação própria remove o arquivo (527.548594ms)
✔ lock: validateIdentity normaliza e rejeita identidades malformadas (59.498386ms)
✔ identity: sem variáveis compartilhadas nem GitHub gera runId local e tentativa 1 (493.21302ms)
✔ identity: fallback legado GitHub mantém gh<id>-aN e a tentativa correspondente (431.804166ms)
✔ identity: CODE_EXECUTION_RUN_ID/RUN_ATTEMPT vencem o fallback GitHub (386.786458ms)
✔ identity: tentativa compartilhada inválida cai no fallback GitHub (373.781666ms)
✔ identity: generate() no modo legado continua casando com o regex de security.test (394.786562ms)
✔ global-setup: persiste runAttempt nos metadados da run (374.730208ms)
✔ cleanup: sem metadados persiste runAttempt 1 e runId compartilhado (368.504011ms)
✔ cleanup: metadados com runAttempt 4 sobrescrevem o valor derivado (369.574167ms)
✔ cleanup: metadados com runAttempt inválido mantêm o valor derivado (427.391927ms)
✔ wiring: os 10 scripts do package.json apontam para o wrapper (1.688594ms)
✔ wiring: os scripts intactos do package.json permanecem sem wrapper (1.126198ms)
✔ lock: payload contém somente campos operacionais, sem segredos (446.956615ms)
✔ escopo: aceita o documento da própria conta QA (nome completo do Firestore) (12.14974ms)
✔ escopo: recusa qualquer caminho fora de livrocaixa/{uid-qa} (2.576615ms)
✔ escopo: uid vazio nunca libera caminho algum (1.12474ms)
✔ docPathOf: normaliza resource name completo e caminho relativo (0.990313ms)
✔ coleção: só nomes simples entram na URL (2.225364ms)
✔ coleções resetáveis: lista fechada, sem curinga (1.812395ms)
✔ conta QA: e-mails fora do padrão são recusados (protege conta real) (1.95224ms)
✔ conta QA: override ex CODE_TEST_ALLOW_ANY_EMAIL=1 (0.975521ms)
✔ resolveCredentials: recusa e-mail não-QA e expõe o motivo (1.62599ms)
✔ resolveCredentials: aceita e-mail QA declarado (1.855313ms)
✔ gitignore: credenciais, estado e artefatos nunca vão para o Git (8.913438ms)
✔ segredos: nenhum padrão de credencial em arquivos versionados (3021.343176ms)
✔ playwright: setup não grava trace/screenshot (senha no corpo do login) (1.17099ms)
✔ workflow: sem deploy, sem permissões amplas, sem pull_request_target (0.936406ms)
✔ package.json: é privado, sem hooks de ciclo de vida (1.199063ms)
✔ sanitiza: relatório nunca contém e-mail completo, senha ou token longo (2.334428ms)
✔ identidade: senha/token nunca chegam ao disco (4.311823ms)
✔ identidade: credenciais efêmeras são fortes e no padrão QA (4.55698ms)
✔ propriedade: canDeleteIdentity recusa tudo que não for conta desta run (1.468021ms)
✔ propriedade: planCleanup nunca decide exclusão de conta preexistente (1.058438ms)
✔ cleanup: apaga só livrocaixa/{uid-qa} e exclui a conta só com idToken próprio (20.679375ms)
✔ cleanup: uid divergente bloqueia — nada é apagado e nada é excluído (4.089479ms)
✔ cleanup: conta preexistente é limpa no Firestore mas NUNCA excluída (6.289636ms)
✔ cleanup: sem senha em memória e conta criada pela run → BLOCKED visível (9.592917ms)
✔ cleanup: deleteOwnAccount recusa idToken ausente (sem rede) (10.021458ms)
✔ workflow: zero GitHub Secrets, zero environment, sem credencial em texto (2.673645ms)
✔ workflow: evidências nunca incluem e2e/.state (estado de sessão/identidade) (1.151614ms)
✔ workflow: nenhuma falha é mascarada e o runner fica pinado (1.194739ms)
✔ workflow: versões das actions rodam em runtime Node 24 (2.352813ms)
✔ workflow: toda action é pinada por SHA com tag documentada (supply chain) (3.278802ms)
✔ worker: smoke pós-deploy exige GET /health com falha explícita (1.123386ms)
✔ alerta model_failed: permissão mínima, token do repositório e script que falha alto (0.88125ms)
✔ relatório: seção QA ENVIRONMENT documenta modo, limpeza e exclusão (0.870312ms)
✔ teardown: sempre registrado e nunca derruba a run (0.941614ms)
✔ hintFor: erro de provider vira verificação do estado atual, nunca afirmação (1.814062ms)
✔ diagnóstico: nenhuma fonte do C.O.D.E. afirma provider desabilitado sem evidência (1.461198ms)
✔ FASE 4: logout/login reais existem e o relogin nunca rebaixa a propriedade (1.06677ms)
✔ provisionamento tenta cadastro quando o login falha (sem depender do texto do erro) (0.930468ms)
✔ suítes dependentes refazem o login real com trace pausado (senha nunca vira artefato) (1.320938ms)
✔ evidência de console é anexada mesmo em FALHA e o relatório embute o corpo (1.545312ms)
✔ cliques de salvamento esperam a trava anti-clique-duplo do app liberar (1.196667ms)
✔ signIn: cota de verificação de senha é retentada até o login voltar (114.104323ms)
✔ signIn: falha que NÃO é cota não é retentada e o motivo sobrevive (4.636406ms)
✔ signIn: cota persistente termina em erro explícito, nunca em loop (5.756875ms)
✔ V.20-02 segurança: JSON.stringify escapa strings maliciosas (9.460416ms)
✔ V.20-02 segurança: nomes de categoria não contêm padrões de instrução (4.287135ms)
✔ V.20-02 segurança: entradas maliciosas em nomes são detectadas (2.123177ms)
✔ V.20-02 segurança: categoria com nome malicioso não vira instrução no snapshot (4.95823ms)
✔ V.20-02 segurança: meta com nome malicioso (1.098333ms)
✔ V.20-02 segurança: investimento com nome malicioso (0.831563ms)
✔ V.20-02 segurança: descrição de lançamento maliciosa (1.805052ms)
✔ V.20-02 segurança: conta com nome malicioso (1.163906ms)
ℹ tests 94
ℹ suites 0
ℹ pass 94
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 24461.667803
```

---

## tmp-c13/c6-3/refinamento-visual/profundo/testes-smoke.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:smoke
npm notice run node e2e/scripts/run-code.cjs -- --project=smoke
[C.O.D.E.] execução runId=local-5decc0bb-772d-4ff9-bd62-151ecce61f2d tentativa=1 workflow=local
npm notice run livro-caixa-code-qa@0.1.0 npx
npm notice run 'playwright' test --project=smoke
sh: 1: playwright: not found
```

---

## tmp-c13/c6-3/refinamento-visual/profundo/testes-syntax.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:syntax
npm notice run node e2e/scripts/syntax-check.cjs
SINTAXE: OK (0 bloco(s) inline de index.html + 31 arquivo(s) .js)
```

---

## tmp-c13/c6-3/refinamento-visual/skills/RELATORIO-DETECCAO-AI.md

# Detecção de “AI look” — skills executadas sobre a aba Início

## 1. Objetivo

Auditar o estado atual da aba Início do LIVRO-CAIXA quanto a padrões visuais genéricos de interfaces geradas por IA, usando skills especializadas encontradas na web. Execução somente leitura: nenhum código da aplicação foi alterado.

## 2. Metodologia

1. **Busca local:** nenhuma skill instalada detecta especificamente “AI look”. A skill local mais próxima é `web-design-guidelines` (Vercel), carregada manualmente porque a ferramenta `skill` falhou com `ripgrep execution failed`.
2. **Busca na web:** encontradas `funboy322/avoid-ai-design`, `airtaxi/frontend-slop-guard`, `XSW-1123/ui-craft`, `rwcod/anti-ai-slop-ui`, `pbakaus/impeccable` e outras.
3. **Download:** quatro repositórios com modos detect/audit foram clonados em `/data/data/com.termux/files/usr/tmp/opencode/skills/` com `git clone --depth 1`. Nada foi instalado globalmente e nada foi escrito no projeto.
4. **Inspeção prévia:** li os `SKILL.md` e os scripts antes de executar. Node `v26.12.1`.
5. **Execução:**
   - `avoid-ai-design/scripts/detect.mjs --min=P2` sobre `index.html`, `style/features.css`, `style/themes.css`, `style/base.css` e `style/layout.css` (modo detect, sem edições).
   - `ui-craft/scripts/audit.mjs` e `score.mjs` sobre uma cópia temporária apenas dos arquivos da Início (`index.html`, quatro CSS e o spec), para evitar ruído de backups e relatórios.
   - Checklists manuais de `frontend-slop-guard` e `anti-ai-slop-ui` aplicadas ao estado renderizado.
6. **Render:** capturas CDP já produzidas em `../corrigido4/prints/` foram usadas para julgar os tells visuais e aplicar o teste da silhueta (redução a 25% + detecção de bordas com Pillow).
7. **Critério interpretativo:** achados de scanner são candidatos, não prova de autoria nem defeito confirmado. Padrões pedidos pelo produto ou existentes no design system foram marcados como justificados.

## 3. Comandos executados

```bash
node .../avoid-ai-design/scripts/detect.mjs --min=P2 index.html style/features.css style/themes.css style/base.css style/layout.css
node .../avoid-ai-design/scripts/detect.mjs --json --min=P2 ...
node .../ui-craft/scripts/audit.mjs <target> --json
node .../ui-craft/scripts/score.mjs <target> --json
```

Saídas salvas em `skills/`: `avoid-ai-design.txt`, `avoid-ai-design.json`, `ui-craft-audit.json`, `ui-craft-score.json`, `ui-craft-inicio-audit.json`, `ui-craft-inicio-score.json` e as silhuetas.

## 4. Resultados por skill

### 4.1 avoid-ai-design (detect)

- **20 achados:** P0 1, P1 14, P2 5.
- **Stack por arquivo:** `features.css` 5, `themes.css` 2, `base.css` 3, `layout.css` 3 — nenhum atinge o limite de 6 que caracteriza template.
- **P0:** `T1 Inter as the primary face` em `features.css:295`.
  - **Avaliação:** falso positivo para a Início. A linha é `body[data-font="inter"]` / toggle de fonte do Perfil; o padrão da aplicação é `Plus Jakarta Sans`.
- **P1 recorrentes:**
  - `K2` raio+sombra uniformes em várias superfícies — padrão do design system existente; manter, mas é um candidato legítimo de achatamento de hierarquia.
  - `K3` glassmorphism — bottom nav e overlays/modais; justificado por camadas sobrepostas.
  - `SD4` labels uppercase com tracking — linguagem já adotada pelo produto; justificado.
- **P2:** hover em cards e labels “WORD — fragment”; fora do escopo da Início ou históricos.

### 4.2 ui-craft (audit/score)

Varredura completa do repositório: 121 arquivos, 16 BLOCKING, 792 WARN, 212 SLOP, Slop Index 51.

Varredura focada nos 6 arquivos da Início:

| Métrica | Valor |
|---|---:|
| BLOCKING | 10 |
| WARN | 529 |
| SLOP | 31 |
| INFO | 9 |
| Slop Index | 79 (“is the default”) |
| Cores únicas | 174 |
| Valores de espaçamento | 124 |
| Fontes | Plus Jakarta Sans, Inter, Segoe UI Symbol, Noto Sans Symbols, Georgia |

`score.mjs`: total 10 (teto), Content 10/10 (sem placeholder copy), demais dimensões zeradas pelo volume de candidatos.

BLOCKING mais relevantes:

- `focus-removed` em `base.css:128`, `features.css:101`, `679`, `2325`, `2750`, `3025`, `7295`, `7298`.
  - **Avaliação:** candidatos. Os trechos inspecionados substituem `outline` por `border-color` + `box-shadow` em estados `:focus`, portanto podem ser válidos. Confirmação exige teste de teclado renderizado, não apenas scanner.
- `flash-rate` em `features.css:784` — animação `v1616-pulse` de 1,2s contínua usada no skeleton de carregamento.
  - **Avaliação:** fora da Início e provavelmente falso positivo de frequência; skeleton existente.
- `no-reduced-motion` em `layout.css` — problema global histórico, não introduzido nesta rodada.

SLOP mais relevantes:

- `glassmorphism` em bottom nav/modal — justificado.
- `three-equal-cards` em vários pontos — na Início, o grid de cards foi sobrescrito para largura total + 2 colunas; os `repeat(3)` restantes pertencem a indicadores/métricas, não ao herói.
- `emoji-as-icon` —主要在 áreas fora da Início; a Início usa ícones `fi` consistentes.
- `inter-default` — toggle opcional de fonte, não o padrão da Início.

### 4.3 frontend-slop-guard (checklist manual)

| Tell | Resultado na Início |
|---|---|
| Gradientes | Um gradiente suave no Patrimônio Total; sem gradiente de texto; não é abuso. |
| Rainbow vomit | Cores vêm dos tokens de tema; papéis semânticos definidos. Sem arco-íris. |
| Badges pulsantes/redundantes | Nenhum na Início. |
| Fingernail cards | Nenhuma borda colorida unilateral. |
| Emoji slop | Nenhum ícone emoji na Início; conjunto `fi` consistente. |
| Alinhamento | Cabeçalho, cards e indicadores alinhados por grid/flex; ver capturas. |
| Fontes | Plus Jakarta Sans como padrão; Inter apenas opção explícita. |
| Texto redundante de chat | Nenhum. |
| Glassmorphism | Apenas bottom nav, justificado por sobreposição. |
| Taglines hype | Nenhuma; textos funcionais (“Início”, “Seu momento financeiro”, “Próximo pagamento”). |
| Middle dot | Presente no rodapé global (“livro-caixa · dados sincronizados…”), fora da composição da Início e pré-existente. |
| Card dentro de card | Resolvido: `.next-pay-inner` sem borda/fundo próprios. |
| Glows radiais | Nenhum na Início após a correção. |
| Eyebrow kickers | “Seu momento financeiro” é diagnóstico funcional da Saúde Financeira, não kicker de marketing. |

### 4.4 anti-ai-slop-ui (checklist manual)

- **Classificação:** app dashboard / tela financeira.
- **Direção concreta:** Financial Dashboard —— tokens semânticos, superfícies neutras com leve diferenciação, hierarquia por peso e tamanho, não por cor.
- **Layout:** resumo financeiro —— Patrimônio Total, faixa hierárquica e módulos secundários; não é o template “hero central + três cards”.
- **Gate anti-slop:**
  - Não há paleta purple/neon.
  - Cards não são três iguais; há largura total, 2-colunas e módulos internos distintos.
  - Ícones consistentes.
  - Sem bento decorativo e sem motion decorativa.
  - Sem card aninhado após a remoção do contorno interno.
  - Mini seletor de tema reusa componentes existentes, sem novo sistema.

### 4.5 Teste da silhueta

Silhuetas em `skills/silhueta-inicio-390x844-*.png`: a forma é a de um dashboard financeiro com bloco principal, faixa hierárquica e módulos inferiores. Não é a silhueta genérica de landing page com herói centralizado e três cards iguais. Isso é evidência visual de apoio, não aprovação automática.

## 5. Conclusão

- Nenhuma das skills encontrou um P0 real na aba Início. O único P0 do `avoid-ai-design` é um falso positivo de fonte opcional.
- Os achados restantes são主要mente padrões globais históricos ou escolhas justificadas pelo design system/bottom nav/métricas.
- A aba Início atual não apresenta os tells clássicos de “AI look”: não há purple/neon, não há três cards idênticos, não há card aninhado, não há emoji-icon, não há glow/aurora e não há copy de hype.
- O Slop Index alto do `ui-craft` é influenciado por 174 cores e 124 valores de espaçamento no conjunto de arquivos, majoritariamente fora da composição da Início. Não justifica reescrita ampla nesta etapa.

## 6. Limitações

- `impeccable` e `hallmark` não foram executados porque exigem instalação/hooks que poderiam alterar a configuração do projeto; não foram baixados.
- A ferramenta `skill` do OpenCode falhou; as skills foram carregadas por leitura direta dos `SKILL.md`.
- Detectores estáticos não provêm defeitos renderizados; os candidatos `focus-removed` precisam de validação de teclado no E2E oficial.

## 7. Estado final

Nenhum arquivo do projeto foi alterado por esta auditoria de skills. Os artefatos estão apenas em `tmp-c13/c6-3/refinamento-visual/skills/` e no diretório temporário de skills.

---

## tmp-c13/c6-3/refinamento-visual/skills/avoid-ai-design.txt

```text
avoid-ai-design detect v0.5.0 · 5 files scanned

index.html  P0 0 · P1 4 · P2 2 · stack 5
  P1  I2   Emoji as interface icons  L92, L595
        Emoji standing in for iconography in features, nav, or footers.
  P1  K7   No visible keyboard focus  L1
        Interactive elements with no :focus-visible style: the polish gap, and an accessibility defect.
  P1  M6   Motion without prefers-reduced-motion  L93
        Animation that ignores reduced-motion settings fails users who asked for less movement.
  P1  T2   A face from the 'tasteful free font' cluster  L18  · Sora
        Space Grotesk, Geist, Syne, Sora, Instrument Serif, Fraunces, Cal Sans: the non-generic choices that became generic.
  P2  SD4d Template chrome: meta strings joined with middle dots  L54, L495, L862, L1008 (+1)
        'A · B · C' metadata strings are a stock chrome move, not a decision about this content.
  P2  SD4w Template chrome: 'WORD — fragment' labels  L495
        Labels built as an uppercase word + spaced em dash + fragment are a recurring generated pattern.

style/features.css  P0 1 · P1 3 · P2 2 · stack 5
  P0  T1   Inter as the primary face  L295
        Inter is the default of nearly every AI tool and component library.
  P1  K2   One radius + soft shadow on every surface  L3, L606, L674, L822 (+39)
        Identical radius and shadow everywhere flattens hierarchy into a template.
  P1  K3   Glassmorphism (backdrop-blur)  L672, L771, L817, L1026
        Frosted surfaces by reflex; keep blur only where layering is real, like a nav over scrolling content.
  P1  SD4  Template chrome: tracked ALL-CAPS labels  L35, L75, L172, L209 (+31)
        An uppercase, letter-spaced label on everything is chrome that appears whatever the subject.
  P2  M8   Every card lifts on hover  L713, L2444, L2796
        A rise-and-shadow on every card, clickable or not, is motion with no meaning; Anthropic lists 'hover transitions on every card'.
  P2  SD4w Template chrome: 'WORD — fragment' labels  L4288, L4718, L4734, L4784 (+4)
        Labels built as an uppercase word + spaced em dash + fragment are a recurring generated pattern.

style/themes.css  P0 0 · P1 1 · P2 1 · stack 2
  P1  K2   One radius + soft shadow on every surface  L317, L326, L343
        Identical radius and shadow everywhere flattens hierarchy into a template.
  P2  SD4w Template chrome: 'WORD — fragment' labels  L2, L9, L253
        Labels built as an uppercase word + spaced em dash + fragment are a recurring generated pattern.

style/base.css  P0 0 · P1 3 · P2 0 · stack 3
  P1  K2   One radius + soft shadow on every surface  L73, L115, L212
        Identical radius and shadow everywhere flattens hierarchy into a template.
  P1  K3   Glassmorphism (backdrop-blur)  L100
        Frosted surfaces by reflex; keep blur only where layering is real, like a nav over scrolling content.
  P1  SD4  Template chrome: tracked ALL-CAPS labels  L61, L71, L75, L116 (+2)
        An uppercase, letter-spaced label on everything is chrome that appears whatever the subject.

style/layout.css  P0 0 · P1 3 · P2 0 · stack 3
  P1  K2   One radius + soft shadow on every surface  L35, L41, L48, L49 (+7)
        Identical radius and shadow everywhere flattens hierarchy into a template.
  P1  K3   Glassmorphism (backdrop-blur)  L163, L252, L281
        Frosted surfaces by reflex; keep blur only where layering is real, like a nav over scrolling content.
  P1  SD4  Template chrome: tracked ALL-CAPS labels  L109, L283, L312, L381 (+1)
        An uppercase, letter-spaced label on everything is chrome that appears whatever the subject.

20 findings  P0 1 · P1 14 · P2 5
Stack = distinct tells per file; 6 or more reads as a template (57 of 120 AI-built pages in a 2026 count).
Code-certain signals only. Palette weight, rhythm, and hierarchy need a render (SKILL.md, step 2).
A finding is a default nobody chose, not proof an AI made it. If the brief asked for it, keep it: avoid-ai-design-ignore: <ID>.
```

---

## tmp-c13/c6-3/refinamento-visual/testes/diff-check.txt

```text

```

---

## tmp-c13/c6-3/refinamento-visual/testes/full.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:test
npm notice run node e2e/scripts/run-code.cjs --code-report-strict
[C.O.D.E.] execução runId=local-cff32f1f-876c-4285-b6f0-17c87ddb39af tentativa=1 workflow=local
npm notice run livro-caixa-code-qa@0.1.0 npx
npm notice run 'playwright' test
sh: 1: playwright: not found
```

---

## tmp-c13/c6-3/refinamento-visual/testes/movimentacoes.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:movimentacoes
npm notice run node e2e/scripts/run-code.cjs -- --project=movimentacoes
[C.O.D.E.] execução runId=local-caf27f8b-1e89-49aa-8346-29d157d1c205 tentativa=1 workflow=local
npm notice run livro-caixa-code-qa@0.1.0 npx
npm notice run 'playwright' test --project=movimentacoes
sh: 1: playwright: not found
```

---

## tmp-c13/c6-3/refinamento-visual/testes/oracles.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:oracles
npm notice run node --test "e2e/oracles/*.test.mjs"
✔ bank: initial é 0 quando ausente ou inválido (12.014167ms)
✔ bank: initial retorna o valor numérico (21.944896ms)
✔ bank: saldo de conta sem lançamentos é o initial (9.417917ms)
✔ bank: saldo soma entradas e subtrai saídas (24.450208ms)
✔ bank: saldo filtra por bankId (5.167604ms)
✔ bank: entries sem bank não são atribuídas a nenhuma conta (1.004948ms)
✔ bank: banksBalance soma o saldo de todas as contas (8.890729ms)
✔ bank: banksBalance com lista vazia retorna 0 (0.875468ms)
✔ bank: banksCount conta o número de bancos (6.255417ms)
✔ bank: bankNames retorna os nomes dos bancos (4.904792ms)
✔ fetchCollectionPage: TypeError fetch failed recupera na 2ª chamada (1072.054791ms)
✔ fetchCollectionPage: ECONNRESET recupera na 2ª chamada (1003.920468ms)
✔ fetchCollectionPage: ETIMEDOUT recupera na 2ª chamada (1004.384739ms)
✔ fetchCollectionPage: EAI_AGAIN recupera na 2ª chamada (1005.063542ms)
✔ fetchCollectionPage: HTTP 500–599 recupera na 2ª chamada (1007.192916ms)
✔ fetchCollectionPage: HTTP 401 e 403 não são repetidos (3.909792ms)
✔ listCollection: HTTP 404 continua retornando coleção vazia (4.545521ms)
✔ fetchCollectionPage: falha de rede persistente encerra após 3 chamadas com erro identificável (4014.948124ms)
✔ fetchCollectionPage: HTTP 5xx persistente encerra após 3 chamadas com erro identificável (4006.646977ms)
✔ fetchCollectionPage: HTTP 429 preserva exclusivamente o retry de quota (7017.715518ms)
✔ isTransientNetworkError: classifica apenas falhas recuperáveis (4.117448ms)
✔ firestore-rest: fetchCollectionPage não é usada por escrita ou exclusão (4.872135ms)
✔ meta: restante é alvo − atual e nunca fica negativo (64.028698ms)
✔ meta: progresso segue a razão atual/alvo com limites 0..100 (15.801406ms)
✔ meta: valores esperados das fixtures batem com o oracle (4.554584ms)
✔ meta: rótulos de status (2.158177ms)
✔ meta: rótulo PT-BR reverte para o status canônico (ida e volta) (9.754687ms)
✔ meta: ao salvar, vinculada no alvo conclui; sem fonte nunca conclui (2.550937ms)
✔ meta: ao salvar, Concluída abaixo do alvo reabre como Ativa (2.683021ms)
✔ meta: dias restantes e rótulo de prazo (5.391354ms)
✔ isValidTablerIcon: id válido cadastrado (27.228698ms)
✔ isValidTablerIcon: id inexistente ou malformado (3.548646ms)
✔ isValidTablerIcon: vazio, nulo e tipos inesperados (0.935052ms)
✔ isValidTablerIcon: rejeita espaços e HTML (0.909844ms)
✔ resolveIcon: emojis legados conhecidos viram IDs Tabler (11.900312ms)
✔ resolveIcon: IDs Tabler já armazenados são preservados (3.615989ms)
✔ resolveIcon: valores desconhecidos retornam o fallback (2.967135ms)
✔ getLegacyIconMapping: conhecido retorna id; desconhecido retorna null (6.250208ms)
✔ getIconClass: monta "ti ti-<id>" apenas com id validado (1.790521ms)
✔ segurança: strings arbitrárias nunca vazam para a classe (14.325ms)
✔ catálogo: ids únicos, fallback cadastrado, tudo válido (5.287135ms)
✔ catálogo: cobre todos os emojis de js/data/emoji-catalog.js (3.129323ms)
✔ determinismo: chamadas repetidas retornam o mesmo valor e não mutam entrada (10.16375ms)
✔ getIconLabel: id e legado retornam o rótulo do catálogo (1.230781ms)
✔ getTablerIconCatalog: retorna cópia com entradas do catálogo (2.144062ms)
✔ setas de fluxo in/out resolvidas pelo catálogo (1.018073ms)
✔ tipos: crypto cobre Stablecoin/Criptomoeda/Bitcoin; outros não (20.939219ms)
✔ cryptoValueFromUnits: BTC converte SATS → BRL; stablecoin multiplica direto (1.14151ms)
✔ cryptoValueFromUnits: unidades/cotação não finitas retornam 0 (0.737292ms)
✔ movementDelta: aporte/rendimento positivos; resgate negativo; amount inválido vira 0 (1.2225ms)
✔ cryptoMovementTotal: soma unidades com sinal, ignora null e registros de outra entidade (1.625677ms)
✔ cryptoInitialUnits: usa initialUnits quando presente; senão deriva units − movimentações (1.153229ms)
✔ cryptoCurrentUnits: inicial + movimentações; BTC arredonda; senão 8 casas; nunca negativo (1.624583ms)
✔ renda fixa: movimentações somam com sinal; initialValue presente deriva saldo (2.264792ms)
✔ renda fixa: saldo corrente nunca fica negativo (1.00349ms)
✔ investmentDisplayValue: RF usa saldo corrente; crypto com value positivo usa value; senão unidades×cotação (2.38ms)
✔ investmentsTotal: soma RF + crypto + outros; espelha totalInvestBalance (1.523333ms)
✔ rentability: sem rendimentos retorna null; positivo e negativo calculam pct sobre base (1.566458ms)
✔ rentability: base <= 0 deixa pct nulo (0.811406ms)
✔ cenario de integração: stablecoin com aporte+resgate+rendimento (0.98651ms)
✔ normalizeInstitutionKey: trim + lowercase + vazio reservado (0.836094ms)
✔ groupInvestmentsByInstitution: agrupa por chave normalizada, preserva ordem e cria grupo sem instituição (3.808542ms)
✔ groupInvestmentsByInstitution: preserva ordem original dentro do grupo (1.024011ms)
✔ groupInvestmentsByInstitution: lista vazia / entrada não array (0.715521ms)
✔ agrupamento controlado: Nubank (2) + XP (1) = 2 institution-cards (1.690521ms)
✔ agrupamento: normalização trim+lowercase — " Nubank " e "nubank" são o mesmo grupo (1.448125ms)
✔ agrupamento: instituição vazia/espaços → "Sem instituição" (0.972188ms)
✔ agrupamento: instituição com acento, apóstrofo e aspas (1.233854ms)
✔ agrupamento: soma dos totais dos grupos === total global (invariant arredondamento do domínio) (4.834479ms)
✔ agrupamento: rename — filtro por chave normalizada afeta só o grupo correto (4.011563ms)
✔ invoiceCycle: fechamento dia 10, período 2026-09 (30.456927ms)
✔ invoiceCycle: fechamento dia 10 cruza o ano (2026-01) (1.123958ms)
✔ invoiceCycle: fechamento dia 31 limitado ao fim do mês (fev/2026) (0.917395ms)
✔ invoiceCycle: fechamento dia 31 no mês seguinte a fevereiro (0.830364ms)
✔ invoiceCycle: fechamento dia 1 (3.583907ms)
✔ invoiceCycle: período inválido retorna null (1.285937ms)
✔ invoiceCycle: cartão ausente não lança erro (usa fechamento padrão) (1.062136ms)
✔ invoiceCycle: toda data da janela cai no mesmo períodoKey (inverso exato) (75.963906ms)
✔ invoiceCycle: datas fora da janela de qualquer período nunca apontam para ele (6.285781ms)
✔ invoiceCycle: vencimento nunca é anterior ao fim da janela (4.510313ms)
✔ metas: load real (setStateArray → normalizeGoals → normalizeAllGoalStatuses) converte emojis legados (59.11099ms)
✔ metas: diff de write-back (arrToMap) não destrutivo (18.107031ms)
✔ metas: goalMarkup() real renderiza ícones Tabler para valores históricos (301.994844ms)
✔ categorias: load preserva o valor armazenado (sem normalização nem write-back) (26.579323ms)
✔ categorias: render resolve emojis legados para classes Tabler (19.658646ms)
✔ money: parse pt-BR e formatação (19.267448ms)
✔ balance: saldo da conta = inicial + entradas − saídas (2.953334ms)
✔ balance: patrimônio soma contas + caixinhas + investimentos (3.814323ms)
✔ oracle do cenário fixture: 0 + 1000 − 250 = 750 (3.331771ms)
✔ movement: linhas ordenadas por data desc e depois id desc (78.537865ms)
✔ movement: filtro por descrição é exato (2.29849ms)
✔ lógica checkLocalPinLock: sem PIN local, lockOnOpen=false mantém bloqueado (9.790781ms)
✔ lógica checkLocalPinLock: PIN corrompido (hash inválido) mantém app bloqueado (16.181042ms)
✔ lógica checkLocalPinLock: PIN válido dentro do grace period desbloqueia (3.951406ms)
✔ lógica checkLocalPinLock: PIN válido fora do grace period bloqueia (2.793907ms)
✔ isolation por usuário: pendingOperations filtra por uid corretamente (17.425886ms)
✔ isolation por usuário: pendingOperations limpas ao trocar de usuário (3.610261ms)
✔ estado transitório loading: checkLocalPinLock early return (2.278906ms)
✔ estado transitório ready: checkLocalPinLock procede normalmente (2.365729ms)
✔ estado transitório error: checkLocalPinLock trata error gracefully (3.467708ms)
✔ divergência local/cloud: PIN configurado localmente respeitado após init complete (5.146198ms)
✔ divergência local/cloud: sem PIN local, lockOnOpen=false impede desbloqueio (4.166197ms)
✔ resumo: todos os cenários de divergência validados (3.013282ms)
✔ classifyPinRecord: raw null = ausência confirmada (não erro) (68.975886ms)
✔ classifyPinRecord: JSON malformado = parse_error (5.392657ms)
✔ classifyPinRecord: JSON null = registro existente inválido (15.079896ms)
✔ classifyPinRecord: tipo não-objeto = json_type_invalid (0.96849ms)
✔ classifyPinRecord: hash ausente ou curto = hash_missing_or_invalid (0.989167ms)
✔ classifyPinRecord: hash de 64 chars = válido (0.907187ms)
✔ evaluateLock: sem registro e lockOnOpen=true → bloqueado (4.901302ms)
✔ evaluateLock: sem registro e lockOnOpen=false → desbloqueado (1.314375ms)
✔ evaluateLock: registro inválido → fail-closed (bloqueado) (1.286198ms)
✔ evaluateLock: registro válido, grace zero → bloqueado (needs_unlock) (1.746927ms)
✔ evaluateLock: dentro do grace period → desbloqueado (1.066042ms)
✔ evaluateLock: fora do grace period → bloqueado (0.941042ms)
✔ evaluateLock: timestamp ausente/zero → bloqueado mesmo com grace (0.98651ms)
✔ evaluateLock: grace negativo/zero da PIN×correção indevida não aplica (4.644063ms)
✔ caixinha: saldo é apenas o valor inicial sem movimentações (8.021458ms)
✔ caixinha: aportes e rendimentos somam, resgates subtraem (6.272864ms)
✔ caixinha: casas decimais são arredondadas em 2 casas (0.723021ms)
✔ caixinha: progresso sem objetivo é nulo (0.871146ms)
✔ caixinha: progresso parcial segue a razão saldo/objetivo (3.598229ms)
✔ caixinha: progresso é limitado a 100% e não fica negativo (1.709636ms)
✔ caixinha: total soma os saldos de todas as caixinhas (2.604427ms)
✔ receivable: amount é 0 quando ausente ou inválido (8.825365ms)
✔ receivable: amount retorna o valor numérico (0.824114ms)
✔ receivable: status pendente/recebido/cancelado (16.204635ms)
✔ receivable: lista vazia retorna zeros (12.108125ms)
✔ receivable: total a receber soma só os pendentes (2.866041ms)
✔ receivable: todos pendentes → total a receber = total geral (0.858907ms)
✔ receivable: arredondamento de 2 casas decimais (1.221511ms)
✔ receivable: null/undefined como entrada não lança erro (1.837813ms)
✔ oráculo: status Normal para pct < 80 (13.552187ms)
✔ oráculo: status Atenção para 80 <= pct < 100 (1.601354ms)
✔ oráculo: status Excedido para pct >= 100 (0.931927ms)
✔ oráculo: nome da categoria NÃO contém emoji (0.974635ms)
✔ oráculo: status é apresentado separadamente (badge) (1.105834ms)
✔ oráculo: thresholds preservados (80% e 100%) (6.990833ms)
✔ oráculo: snapshot vazio → fallback (8.829219ms)
✔ oráculo: budgetOver prioridade máxima (20.485365ms)
✔ oráculo: budgetNearLimit quando próximo do limite (1.003698ms)
✔ oráculo: topExpenseCategory detectada (3.976979ms)
✔ oráculo: goalNearDeadline prioridade alta (1.75125ms)
✔ oráculo: goalNeedsFunding quando meta precisa aporte (0.94ms)
✔ oráculo: hasInvestments quando há investimentos (0.900729ms)
✔ oráculo: negativeCashFlow detectado (0.911094ms)
✔ oráculo: exatamente 3 sugestões (1.563073ms)
✔ oráculo: determinístico (ordem alfabética) (3.725937ms)
✔ oráculo: sem duplicatas (1.069323ms)
ℹ tests 149
ℹ suites 0
ℹ pass 149
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 21374.567752
```

---

## tmp-c13/c6-3/refinamento-visual/testes/security.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:security
npm notice run node --test "e2e/security/*.test.mjs"
✔ identidade local: runId local-<uuid v4>, tentativa 1, workflow local (539.502239ms)
✔ identidade CI: runId de dígitos, tentativa do GITHUB_RUN_ATTEMPT, workflow do CI (497.277552ms)
✔ override CODE_EXECUTION_RUN_ID/RUN_ATTEMPT tem prioridade sobre GITHUB_* (515.844427ms)
✔ CI sem GITHUB_RUN_ATTEMPT válido é recusado com exit 4 (389.362656ms)
✔ CODE_EXECUTION_RUN_ID local malformado é recusado com exit 4 (409.116667ms)
✔ CODE_EXECUTION_RUN_ATTEMPT malformado é recusado com exit 4 (436.025729ms)
✔ uso: --code-lock-only sem comando após -- sai com exit 4 (443.595833ms)
✔ uso: flag --code-* desconhecida sai com exit 4 (380.461197ms)
✔ uso: --code-lock-only não aceita argumentos antes de -- (443.336875ms)
✔ uso: --code-lock-only não combina com flags de relatório (323.119271ms)
✔ modo A: passa args do Playwright, injeta CODE_EXECUTION_* e libera o lock (397.592709ms)
✔ modo A: falha do Playwright com --code-report-on-failure executa diagnósticos e mantém exit 3 (472.845365ms)
✔ modo A: falha do Playwright sem onFailure não executa diagnósticos (469.429948ms)
✔ modo A: sucesso sem flags de relatório não executa o gerador (438.439687ms)
✔ modo A: --code-report sozinho gera uma invocação sem --strict (413.531562ms)
✔ modo A: --code-report-strict sozinho gera uma invocação com --strict (566.713646ms)
✔ modo A: --code-report e --code-report-strict juntos geram uma única invocação estrita (440.935156ms)
✔ modo A: exit do diagnóstico propaga quando o Playwright passou (554.286875ms)
✔ modo A: exit do Playwright tem precedência sobre o do diagnóstico (479.988333ms)
✔ modo A: npx indisponível resulta em exit 127 (449.859323ms)
✔ modo B: exit 0 do comando é repassado e o Playwright não roda (396.746041ms)
✔ modo B: exit diferente de zero do comando é repassado (396.498125ms)
✔ modo B: comando node é interceptado com args e CODE_EXECUTION_* no ambiente (467.204843ms)
✔ lock: recusa lock ativo com exit 3 e não altera o arquivo (395.855677ms)
✔ lock: recusa lock órfão com exit 3 e não remove o arquivo (657.800938ms)
✔ concorrência: segundo modo B é recusado enquanto o primeiro detém o lock (2467.08578ms)
✔ concorrência: modo A durante lock ativo sai 3 sem invocar o Playwright (2427.845832ms)
✔ lock: diretório .state como symlink é recusado com exit 3 (397.766406ms)
✔ lock: reentrância e liberação alheia são recusadas; liberação própria remove o arquivo (428.029166ms)
✔ lock: validateIdentity normaliza e rejeita identidades malformadas (59.969375ms)
✔ identity: sem variáveis compartilhadas nem GitHub gera runId local e tentativa 1 (424.16052ms)
✔ identity: fallback legado GitHub mantém gh<id>-aN e a tentativa correspondente (399.000625ms)
✔ identity: CODE_EXECUTION_RUN_ID/RUN_ATTEMPT vencem o fallback GitHub (409.249583ms)
✔ identity: tentativa compartilhada inválida cai no fallback GitHub (389.746459ms)
✔ identity: generate() no modo legado continua casando com o regex de security.test (388.013021ms)
✔ global-setup: persiste runAttempt nos metadados da run (386.677917ms)
✔ cleanup: sem metadados persiste runAttempt 1 e runId compartilhado (411.03849ms)
✔ cleanup: metadados com runAttempt 4 sobrescrevem o valor derivado (390.575885ms)
✔ cleanup: metadados com runAttempt inválido mantêm o valor derivado (453.636718ms)
✔ wiring: os 10 scripts do package.json apontam para o wrapper (1.468958ms)
✔ wiring: os scripts intactos do package.json permanecem sem wrapper (0.918073ms)
✔ lock: payload contém somente campos operacionais, sem segredos (429.489271ms)
✔ escopo: aceita o documento da própria conta QA (nome completo do Firestore) (17.151093ms)
✔ escopo: recusa qualquer caminho fora de livrocaixa/{uid-qa} (10.413073ms)
✔ escopo: uid vazio nunca libera caminho algum (1.333281ms)
✔ docPathOf: normaliza resource name completo e caminho relativo (0.947708ms)
✔ coleção: só nomes simples entram na URL (4.082917ms)
✔ coleções resetáveis: lista fechada, sem curinga (2.335156ms)
✔ conta QA: e-mails fora do padrão são recusados (protege conta real) (4.436302ms)
✔ conta QA: override ex CODE_TEST_ALLOW_ANY_EMAIL=1 (16.191146ms)
✔ resolveCredentials: recusa e-mail não-QA e expõe o motivo (5.110052ms)
✔ resolveCredentials: aceita e-mail QA declarado (7.717761ms)
✔ gitignore: credenciais, estado e artefatos nunca vão para o Git (9.343073ms)
✔ segredos: nenhum padrão de credencial em arquivos versionados (3335.232342ms)
✔ playwright: setup não grava trace/screenshot (senha no corpo do login) (1.146146ms)
✔ workflow: sem deploy, sem permissões amplas, sem pull_request_target (0.850885ms)
✔ package.json: é privado, sem hooks de ciclo de vida (1.345104ms)
✔ sanitiza: relatório nunca contém e-mail completo, senha ou token longo (2.490364ms)
✔ identidade: senha/token nunca chegam ao disco (4.292292ms)
✔ identidade: credenciais efêmeras são fortes e no padrão QA (3.759531ms)
✔ propriedade: canDeleteIdentity recusa tudo que não for conta desta run (1.361302ms)
✔ propriedade: planCleanup nunca decide exclusão de conta preexistente (1.44151ms)
✔ cleanup: apaga só livrocaixa/{uid-qa} e exclui a conta só com idToken próprio (20.763386ms)
✔ cleanup: uid divergente bloqueia — nada é apagado e nada é excluído (5.580416ms)
✔ cleanup: conta preexistente é limpa no Firestore mas NUNCA excluída (8.339636ms)
✔ cleanup: sem senha em memória e conta criada pela run → BLOCKED visível (2.837553ms)
✔ cleanup: deleteOwnAccount recusa idToken ausente (sem rede) (3.933698ms)
✔ workflow: zero GitHub Secrets, zero environment, sem credencial em texto (0.90823ms)
✔ workflow: evidências nunca incluem e2e/.state (estado de sessão/identidade) (0.795782ms)
✔ workflow: nenhuma falha é mascarada e o runner fica pinado (1.171562ms)
✔ workflow: versões das actions rodam em runtime Node 24 (4.00625ms)
✔ workflow: toda action é pinada por SHA com tag documentada (supply chain) (4.4675ms)
✔ worker: smoke pós-deploy exige GET /health com falha explícita (2.308802ms)
✔ alerta model_failed: permissão mínima, token do repositório e script que falha alto (1.192969ms)
✔ relatório: seção QA ENVIRONMENT documenta modo, limpeza e exclusão (1.231614ms)
✔ teardown: sempre registrado e nunca derruba a run (0.860312ms)
✔ hintFor: erro de provider vira verificação do estado atual, nunca afirmação (2.119896ms)
✔ diagnóstico: nenhuma fonte do C.O.D.E. afirma provider desabilitado sem evidência (1.809896ms)
✔ FASE 4: logout/login reais existem e o relogin nunca rebaixa a propriedade (1.109427ms)
✔ provisionamento tenta cadastro quando o login falha (sem depender do texto do erro) (3.337083ms)
✔ suítes dependentes refazem o login real com trace pausado (senha nunca vira artefato) (1.989062ms)
✔ evidência de console é anexada mesmo em FALHA e o relatório embute o corpo (1.267188ms)
✔ cliques de salvamento esperam a trava anti-clique-duplo do app liberar (1.475261ms)
✔ signIn: cota de verificação de senha é retentada até o login voltar (90.797344ms)
✔ signIn: falha que NÃO é cota não é retentada e o motivo sobrevive (5.11375ms)
✔ signIn: cota persistente termina em erro explícito, nunca em loop (5.150573ms)
✔ V.20-02 segurança: JSON.stringify escapa strings maliciosas (15.440209ms)
✔ V.20-02 segurança: nomes de categoria não contêm padrões de instrução (7.107656ms)
✔ V.20-02 segurança: entradas maliciosas em nomes são detectadas (1.169531ms)
✔ V.20-02 segurança: categoria com nome malicioso não vira instrução no snapshot (9.508854ms)
✔ V.20-02 segurança: meta com nome malicioso (3.857292ms)
✔ V.20-02 segurança: investimento com nome malicioso (1.003177ms)
✔ V.20-02 segurança: descrição de lançamento maliciosa (1.31ms)
✔ V.20-02 segurança: conta com nome malicioso (2.021146ms)
ℹ tests 94
ℹ suites 0
ℹ pass 94
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 21952.331189
```

---

## tmp-c13/c6-3/refinamento-visual/testes/smoke.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:smoke
npm notice run node e2e/scripts/run-code.cjs -- --project=smoke
[C.O.D.E.] execução runId=local-9ba7e6ad-4377-4296-9335-5d55b05b5f5a tentativa=1 workflow=local
npm notice run livro-caixa-code-qa@0.1.0 npx
npm notice run 'playwright' test --project=smoke
sh: 1: playwright: not found
```

---

## tmp-c13/c6-3/refinamento-visual/testes/syntax.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:syntax
npm notice run node e2e/scripts/syntax-check.cjs
SINTAXE: OK (0 bloco(s) inline de index.html + 31 arquivo(s) .js)
```

---

## tmp-c13/c6-3/refinamento-visual/testes-correcao/diff-check.txt

```text

```

---

## tmp-c13/c6-3/refinamento-visual/testes-correcao/full.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:test
npm notice run node e2e/scripts/run-code.cjs --code-report-strict
[C.O.D.E.] execução runId=local-bb7c3947-fdd4-4a96-871c-a981cfa4f8fc tentativa=1 workflow=local
npm notice run livro-caixa-code-qa@0.1.0 npx
npm notice run 'playwright' test
sh: 1: playwright: not found
```

---

## tmp-c13/c6-3/refinamento-visual/testes-correcao/movimentacoes.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:movimentacoes
npm notice run node e2e/scripts/run-code.cjs -- --project=movimentacoes
[C.O.D.E.] execução runId=local-a784cd1f-9103-4b8f-bdbc-ec7a3d7a6787 tentativa=1 workflow=local
npm notice run livro-caixa-code-qa@0.1.0 npx
npm notice run 'playwright' test --project=movimentacoes
sh: 1: playwright: not found
```

---

## tmp-c13/c6-3/refinamento-visual/testes-correcao/oracles.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:oracles
npm notice run node --test "e2e/oracles/*.test.mjs"
✔ bank: initial é 0 quando ausente ou inválido (8.684896ms)
✔ bank: initial retorna o valor numérico (8.694792ms)
✔ bank: saldo de conta sem lançamentos é o initial (2.432447ms)
✔ bank: saldo soma entradas e subtrai saídas (1.041094ms)
✔ bank: saldo filtra por bankId (1.224948ms)
✔ bank: entries sem bank não são atribuídas a nenhuma conta (0.733385ms)
✔ bank: banksBalance soma o saldo de todas as contas (1.220261ms)
✔ bank: banksBalance com lista vazia retorna 0 (0.72349ms)
✔ bank: banksCount conta o número de bancos (1.514427ms)
✔ bank: bankNames retorna os nomes dos bancos (9.500677ms)
✔ fetchCollectionPage: TypeError fetch failed recupera na 2ª chamada (1019.28802ms)
✔ fetchCollectionPage: ECONNRESET recupera na 2ª chamada (1004.623333ms)
✔ fetchCollectionPage: ETIMEDOUT recupera na 2ª chamada (1003.669896ms)
✔ fetchCollectionPage: EAI_AGAIN recupera na 2ª chamada (1003.754063ms)
✔ fetchCollectionPage: HTTP 500–599 recupera na 2ª chamada (1008.126874ms)
✔ fetchCollectionPage: HTTP 401 e 403 não são repetidos (3.983697ms)
✔ listCollection: HTTP 404 continua retornando coleção vazia (4.942187ms)
✔ fetchCollectionPage: falha de rede persistente encerra após 3 chamadas com erro identificável (4012.775155ms)
✔ fetchCollectionPage: HTTP 5xx persistente encerra após 3 chamadas com erro identificável (4009.486718ms)
✔ fetchCollectionPage: HTTP 429 preserva exclusivamente o retry de quota (7011.104424ms)
✔ isTransientNetworkError: classifica apenas falhas recuperáveis (1.433542ms)
✔ firestore-rest: fetchCollectionPage não é usada por escrita ou exclusão (2.953489ms)
✔ meta: restante é alvo − atual e nunca fica negativo (32.184896ms)
✔ meta: progresso segue a razão atual/alvo com limites 0..100 (3.107344ms)
✔ meta: valores esperados das fixtures batem com o oracle (3.356823ms)
✔ meta: rótulos de status (1.86224ms)
✔ meta: rótulo PT-BR reverte para o status canônico (ida e volta) (3.579166ms)
✔ meta: ao salvar, vinculada no alvo conclui; sem fonte nunca conclui (2.540886ms)
✔ meta: ao salvar, Concluída abaixo do alvo reabre como Ativa (0.849896ms)
✔ meta: dias restantes e rótulo de prazo (1.111093ms)
✔ isValidTablerIcon: id válido cadastrado (19.385573ms)
✔ isValidTablerIcon: id inexistente ou malformado (1.34448ms)
✔ isValidTablerIcon: vazio, nulo e tipos inesperados (0.893854ms)
✔ isValidTablerIcon: rejeita espaços e HTML (0.85401ms)
✔ resolveIcon: emojis legados conhecidos viram IDs Tabler (2.195469ms)
✔ resolveIcon: IDs Tabler já armazenados são preservados (1.095938ms)
✔ resolveIcon: valores desconhecidos retornam o fallback (2.049011ms)
✔ getLegacyIconMapping: conhecido retorna id; desconhecido retorna null (0.676511ms)
✔ getIconClass: monta "ti ti-<id>" apenas com id validado (1.045521ms)
✔ segurança: strings arbitrárias nunca vazam para a classe (1.616042ms)
✔ catálogo: ids únicos, fallback cadastrado, tudo válido (1.138698ms)
✔ catálogo: cobre todos os emojis de js/data/emoji-catalog.js (2.491406ms)
✔ determinismo: chamadas repetidas retornam o mesmo valor e não mutam entrada (0.613802ms)
✔ getIconLabel: id e legado retornam o rótulo do catálogo (0.58125ms)
✔ getTablerIconCatalog: retorna cópia com entradas do catálogo (0.650052ms)
✔ setas de fluxo in/out resolvidas pelo catálogo (0.690573ms)
✔ tipos: crypto cobre Stablecoin/Criptomoeda/Bitcoin; outros não (9.089948ms)
✔ cryptoValueFromUnits: BTC converte SATS → BRL; stablecoin multiplica direto (0.992969ms)
✔ cryptoValueFromUnits: unidades/cotação não finitas retornam 0 (0.675521ms)
✔ movementDelta: aporte/rendimento positivos; resgate negativo; amount inválido vira 0 (1.054271ms)
✔ cryptoMovementTotal: soma unidades com sinal, ignora null e registros de outra entidade (1.554896ms)
✔ cryptoInitialUnits: usa initialUnits quando presente; senão deriva units − movimentações (1.028697ms)
✔ cryptoCurrentUnits: inicial + movimentações; BTC arredonda; senão 8 casas; nunca negativo (3.31901ms)
✔ renda fixa: movimentações somam com sinal; initialValue presente deriva saldo (1.469688ms)
✔ renda fixa: saldo corrente nunca fica negativo (0.873333ms)
✔ investmentDisplayValue: RF usa saldo corrente; crypto com value positivo usa value; senão unidades×cotação (2.55651ms)
✔ investmentsTotal: soma RF + crypto + outros; espelha totalInvestBalance (2.368437ms)
✔ rentability: sem rendimentos retorna null; positivo e negativo calculam pct sobre base (1.221094ms)
✔ rentability: base <= 0 deixa pct nulo (0.72125ms)
✔ cenario de integração: stablecoin com aporte+resgate+rendimento (1.112605ms)
✔ normalizeInstitutionKey: trim + lowercase + vazio reservado (0.800677ms)
✔ groupInvestmentsByInstitution: agrupa por chave normalizada, preserva ordem e cria grupo sem instituição (12.906146ms)
✔ groupInvestmentsByInstitution: preserva ordem original dentro do grupo (0.726041ms)
✔ groupInvestmentsByInstitution: lista vazia / entrada não array (0.611771ms)
✔ agrupamento controlado: Nubank (2) + XP (1) = 2 institution-cards (1.419323ms)
✔ agrupamento: normalização trim+lowercase — " Nubank " e "nubank" são o mesmo grupo (0.579635ms)
✔ agrupamento: instituição vazia/espaços → "Sem instituição" (1.049427ms)
✔ agrupamento: instituição com acento, apóstrofo e aspas (0.92625ms)
✔ agrupamento: soma dos totais dos grupos === total global (invariant arredondamento do domínio) (1.07276ms)
✔ agrupamento: rename — filtro por chave normalizada afeta só o grupo correto (1.700886ms)
✔ invoiceCycle: fechamento dia 10, período 2026-09 (19.010156ms)
✔ invoiceCycle: fechamento dia 10 cruza o ano (2026-01) (0.944636ms)
✔ invoiceCycle: fechamento dia 31 limitado ao fim do mês (fev/2026) (0.903646ms)
✔ invoiceCycle: fechamento dia 31 no mês seguinte a fevereiro (0.735417ms)
✔ invoiceCycle: fechamento dia 1 (0.90375ms)
✔ invoiceCycle: período inválido retorna null (0.964636ms)
✔ invoiceCycle: cartão ausente não lança erro (usa fechamento padrão) (0.821406ms)
✔ invoiceCycle: toda data da janela cai no mesmo períodoKey (inverso exato) (50.271406ms)
✔ invoiceCycle: datas fora da janela de qualquer período nunca apontam para ele (4.224687ms)
✔ invoiceCycle: vencimento nunca é anterior ao fim da janela (2.985364ms)
✔ metas: load real (setStateArray → normalizeGoals → normalizeAllGoalStatuses) converte emojis legados (120.296979ms)
✔ metas: diff de write-back (arrToMap) não destrutivo (33.100625ms)
✔ metas: goalMarkup() real renderiza ícones Tabler para valores históricos (156.539635ms)
✔ categorias: load preserva o valor armazenado (sem normalização nem write-back) (13.532864ms)
✔ categorias: render resolve emojis legados para classes Tabler (19.200312ms)
✔ money: parse pt-BR e formatação (12.267813ms)
✔ balance: saldo da conta = inicial + entradas − saídas (7.075157ms)
✔ balance: patrimônio soma contas + caixinhas + investimentos (1.344375ms)
✔ oracle do cenário fixture: 0 + 1000 − 250 = 750 (1.06849ms)
✔ movement: linhas ordenadas por data desc e depois id desc (41.136355ms)
✔ movement: filtro por descrição é exato (2.322239ms)
✔ lógica checkLocalPinLock: sem PIN local, lockOnOpen=false mantém bloqueado (22.856094ms)
✔ lógica checkLocalPinLock: PIN corrompido (hash inválido) mantém app bloqueado (1.161458ms)
✔ lógica checkLocalPinLock: PIN válido dentro do grace period desbloqueia (6.522344ms)
✔ lógica checkLocalPinLock: PIN válido fora do grace period bloqueia (0.75901ms)
✔ isolation por usuário: pendingOperations filtra por uid corretamente (2.883281ms)
✔ isolation por usuário: pendingOperations limpas ao trocar de usuário (0.871979ms)
✔ estado transitório loading: checkLocalPinLock early return (0.74526ms)
✔ estado transitório ready: checkLocalPinLock procede normalmente (0.635365ms)
✔ estado transitório error: checkLocalPinLock trata error gracefully (1.003021ms)
✔ divergência local/cloud: PIN configurado localmente respeitado após init complete (3.195208ms)
✔ divergência local/cloud: sem PIN local, lockOnOpen=false impede desbloqueio (0.827448ms)
✔ resumo: todos os cenários de divergência validados (0.737448ms)
✔ classifyPinRecord: raw null = ausência confirmada (não erro) (17.63224ms)
✔ classifyPinRecord: JSON malformado = parse_error (13.333489ms)
✔ classifyPinRecord: JSON null = registro existente inválido (0.724635ms)
✔ classifyPinRecord: tipo não-objeto = json_type_invalid (0.743906ms)
✔ classifyPinRecord: hash ausente ou curto = hash_missing_or_invalid (5.304583ms)
✔ classifyPinRecord: hash de 64 chars = válido (0.803385ms)
✔ evaluateLock: sem registro e lockOnOpen=true → bloqueado (1.0725ms)
✔ evaluateLock: sem registro e lockOnOpen=false → desbloqueado (6.618177ms)
✔ evaluateLock: registro inválido → fail-closed (bloqueado) (5.795625ms)
✔ evaluateLock: registro válido, grace zero → bloqueado (needs_unlock) (4.810833ms)
✔ evaluateLock: dentro do grace period → desbloqueado (2.224948ms)
✔ evaluateLock: fora do grace period → bloqueado (1.435937ms)
✔ evaluateLock: timestamp ausente/zero → bloqueado mesmo com grace (0.691562ms)
✔ evaluateLock: grace negativo/zero da PIN×correção indevida não aplica (1.639219ms)
✔ caixinha: saldo é apenas o valor inicial sem movimentações (8.190625ms)
✔ caixinha: aportes e rendimentos somam, resgates subtraem (0.911771ms)
✔ caixinha: casas decimais são arredondadas em 2 casas (0.966875ms)
✔ caixinha: progresso sem objetivo é nulo (0.878437ms)
✔ caixinha: progresso parcial segue a razão saldo/objetivo (0.965208ms)
✔ caixinha: progresso é limitado a 100% e não fica negativo (0.889323ms)
✔ caixinha: total soma os saldos de todas as caixinhas (0.990885ms)
✔ receivable: amount é 0 quando ausente ou inválido (15.918386ms)
✔ receivable: amount retorna o valor numérico (7.080157ms)
✔ receivable: status pendente/recebido/cancelado (1.255312ms)
✔ receivable: lista vazia retorna zeros (1.409115ms)
✔ receivable: total a receber soma só os pendentes (1.416093ms)
✔ receivable: todos pendentes → total a receber = total geral (0.797656ms)
✔ receivable: arredondamento de 2 casas decimais (1.114219ms)
✔ receivable: null/undefined como entrada não lança erro (0.735365ms)
✔ oráculo: status Normal para pct < 80 (8.499167ms)
✔ oráculo: status Atenção para 80 <= pct < 100 (0.833125ms)
✔ oráculo: status Excedido para pct >= 100 (0.781354ms)
✔ oráculo: nome da categoria NÃO contém emoji (0.780729ms)
✔ oráculo: status é apresentado separadamente (badge) (0.985208ms)
✔ oráculo: thresholds preservados (80% e 100%) (3.804688ms)
✔ oráculo: snapshot vazio → fallback (7.999479ms)
✔ oráculo: budgetOver prioridade máxima (17.877865ms)
✔ oráculo: budgetNearLimit quando próximo do limite (1.125625ms)
✔ oráculo: topExpenseCategory detectada (3.018125ms)
✔ oráculo: goalNearDeadline prioridade alta (1.752605ms)
✔ oráculo: goalNeedsFunding quando meta precisa aporte (0.913594ms)
✔ oráculo: hasInvestments quando há investimentos (0.93349ms)
✔ oráculo: negativeCashFlow detectado (0.833385ms)
✔ oráculo: exatamente 3 sugestões (1.342605ms)
✔ oráculo: determinístico (ordem alfabética) (3.355885ms)
✔ oráculo: sem duplicatas (1.062813ms)
ℹ tests 149
ℹ suites 0
ℹ pass 149
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 21018.172805
```

---

## tmp-c13/c6-3/refinamento-visual/testes-correcao/security.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:security
npm notice run node --test "e2e/security/*.test.mjs"
✔ identidade local: runId local-<uuid v4>, tentativa 1, workflow local (403.655156ms)
✔ identidade CI: runId de dígitos, tentativa do GITHUB_RUN_ATTEMPT, workflow do CI (368.629688ms)
✔ override CODE_EXECUTION_RUN_ID/RUN_ATTEMPT tem prioridade sobre GITHUB_* (364.185364ms)
✔ CI sem GITHUB_RUN_ATTEMPT válido é recusado com exit 4 (348.123438ms)
✔ CODE_EXECUTION_RUN_ID local malformado é recusado com exit 4 (320.827187ms)
✔ CODE_EXECUTION_RUN_ATTEMPT malformado é recusado com exit 4 (300.898072ms)
✔ uso: --code-lock-only sem comando após -- sai com exit 4 (295.083281ms)
✔ uso: flag --code-* desconhecida sai com exit 4 (291.205938ms)
✔ uso: --code-lock-only não aceita argumentos antes de -- (299.231614ms)
✔ uso: --code-lock-only não combina com flags de relatório (301.862656ms)
✔ modo A: passa args do Playwright, injeta CODE_EXECUTION_* e libera o lock (346.725676ms)
✔ modo A: falha do Playwright com --code-report-on-failure executa diagnósticos e mantém exit 3 (362.882917ms)
✔ modo A: falha do Playwright sem onFailure não executa diagnósticos (339.073646ms)
✔ modo A: sucesso sem flags de relatório não executa o gerador (339.765416ms)
✔ modo A: --code-report sozinho gera uma invocação sem --strict (368.831302ms)
✔ modo A: --code-report-strict sozinho gera uma invocação com --strict (376.274739ms)
✔ modo A: --code-report e --code-report-strict juntos geram uma única invocação estrita (368.824322ms)
✔ modo A: exit do diagnóstico propaga quando o Playwright passou (365.295104ms)
✔ modo A: exit do Playwright tem precedência sobre o do diagnóstico (367.945625ms)
✔ modo A: npx indisponível resulta em exit 127 (315.611302ms)
✔ modo B: exit 0 do comando é repassado e o Playwright não roda (328.995365ms)
✔ modo B: exit diferente de zero do comando é repassado (320.572135ms)
✔ modo B: comando node é interceptado com args e CODE_EXECUTION_* no ambiente (336.424166ms)
✔ lock: recusa lock ativo com exit 3 e não altera o arquivo (315.890885ms)
✔ lock: recusa lock órfão com exit 3 e não remove o arquivo (546.613542ms)
✔ concorrência: segundo modo B é recusado enquanto o primeiro detém o lock (2374.662968ms)
✔ concorrência: modo A durante lock ativo sai 3 sem invocar o Playwright (2354.572968ms)
✔ lock: diretório .state como symlink é recusado com exit 3 (313.629375ms)
✔ lock: reentrância e liberação alheia são recusadas; liberação própria remove o arquivo (327.459063ms)
✔ lock: validateIdentity normaliza e rejeita identidades malformadas (41.302865ms)
✔ identity: sem variáveis compartilhadas nem GitHub gera runId local e tentativa 1 (320.489062ms)
✔ identity: fallback legado GitHub mantém gh<id>-aN e a tentativa correspondente (324.243281ms)
✔ identity: CODE_EXECUTION_RUN_ID/RUN_ATTEMPT vencem o fallback GitHub (317.823489ms)
✔ identity: tentativa compartilhada inválida cai no fallback GitHub (319.139687ms)
✔ identity: generate() no modo legado continua casando com o regex de security.test (323.127448ms)
✔ global-setup: persiste runAttempt nos metadados da run (333.885676ms)
✔ cleanup: sem metadados persiste runAttempt 1 e runId compartilhado (327.695937ms)
✔ cleanup: metadados com runAttempt 4 sobrescrevem o valor derivado (339.922656ms)
✔ cleanup: metadados com runAttempt inválido mantêm o valor derivado (331.384375ms)
✔ wiring: os 10 scripts do package.json apontam para o wrapper (1.183854ms)
✔ wiring: os scripts intactos do package.json permanecem sem wrapper (1.052187ms)
✔ lock: payload contém somente campos operacionais, sem segredos (325.695468ms)
✔ escopo: aceita o documento da própria conta QA (nome completo do Firestore) (13.461563ms)
✔ escopo: recusa qualquer caminho fora de livrocaixa/{uid-qa} (2.16401ms)
✔ escopo: uid vazio nunca libera caminho algum (1.036667ms)
✔ docPathOf: normaliza resource name completo e caminho relativo (0.857396ms)
✔ coleção: só nomes simples entram na URL (1.601927ms)
✔ coleções resetáveis: lista fechada, sem curinga (1.573281ms)
✔ conta QA: e-mails fora do padrão são recusados (protege conta real) (1.400156ms)
✔ conta QA: override ex CODE_TEST_ALLOW_ANY_EMAIL=1 (3.624271ms)
✔ resolveCredentials: recusa e-mail não-QA e expõe o motivo (1.46776ms)
✔ resolveCredentials: aceita e-mail QA declarado (1.505573ms)
✔ gitignore: credenciais, estado e artefatos nunca vão para o Git (3.802344ms)
✔ segredos: nenhum padrão de credencial em arquivos versionados (1461.985573ms)
✔ playwright: setup não grava trace/screenshot (senha no corpo do login) (0.711354ms)
✔ workflow: sem deploy, sem permissões amplas, sem pull_request_target (0.597604ms)
✔ package.json: é privado, sem hooks de ciclo de vida (0.671666ms)
✔ sanitiza: relatório nunca contém e-mail completo, senha ou token longo (1.9425ms)
✔ identidade: senha/token nunca chegam ao disco (4.564323ms)
✔ identidade: credenciais efêmeras são fortes e no padrão QA (3.284323ms)
✔ propriedade: canDeleteIdentity recusa tudo que não for conta desta run (0.948229ms)
✔ propriedade: planCleanup nunca decide exclusão de conta preexistente (0.824792ms)
✔ cleanup: apaga só livrocaixa/{uid-qa} e exclui a conta só com idToken próprio (14.369688ms)
✔ cleanup: uid divergente bloqueia — nada é apagado e nada é excluído (2.891615ms)
✔ cleanup: conta preexistente é limpa no Firestore mas NUNCA excluída (4.761823ms)
✔ cleanup: sem senha em memória e conta criada pela run → BLOCKED visível (2.439479ms)
✔ cleanup: deleteOwnAccount recusa idToken ausente (sem rede) (1.617552ms)
✔ workflow: zero GitHub Secrets, zero environment, sem credencial em texto (0.653802ms)
✔ workflow: evidências nunca incluem e2e/.state (estado de sessão/identidade) (0.566093ms)
✔ workflow: nenhuma falha é mascarada e o runner fica pinado (0.767396ms)
✔ workflow: versões das actions rodam em runtime Node 24 (2.073385ms)
✔ workflow: toda action é pinada por SHA com tag documentada (supply chain) (3.68875ms)
✔ worker: smoke pós-deploy exige GET /health com falha explícita (0.781979ms)
✔ alerta model_failed: permissão mínima, token do repositório e script que falha alto (0.765781ms)
✔ relatório: seção QA ENVIRONMENT documenta modo, limpeza e exclusão (0.641303ms)
✔ teardown: sempre registrado e nunca derruba a run (0.624531ms)
✔ hintFor: erro de provider vira verificação do estado atual, nunca afirmação (1.466302ms)
✔ diagnóstico: nenhuma fonte do C.O.D.E. afirma provider desabilitado sem evidência (1.195ms)
✔ FASE 4: logout/login reais existem e o relogin nunca rebaixa a propriedade (0.868177ms)
✔ provisionamento tenta cadastro quando o login falha (sem depender do texto do erro) (0.739427ms)
✔ suítes dependentes refazem o login real com trace pausado (senha nunca vira artefato) (0.888698ms)
✔ evidência de console é anexada mesmo em FALHA e o relatório embute o corpo (0.958958ms)
✔ cliques de salvamento esperam a trava anti-clique-duplo do app liberar (0.825364ms)
✔ signIn: cota de verificação de senha é retentada até o login voltar (70.361771ms)
✔ signIn: falha que NÃO é cota não é retentada e o motivo sobrevive (3.061615ms)
✔ signIn: cota persistente termina em erro explícito, nunca em loop (5.035781ms)
✔ V.20-02 segurança: JSON.stringify escapa strings maliciosas (8.563906ms)
✔ V.20-02 segurança: nomes de categoria não contêm padrões de instrução (3.118906ms)
✔ V.20-02 segurança: entradas maliciosas em nomes são detectadas (0.878802ms)
✔ V.20-02 segurança: categoria com nome malicioso não vira instrução no snapshot (0.976667ms)
✔ V.20-02 segurança: meta com nome malicioso (4.366302ms)
✔ V.20-02 segurança: investimento com nome malicioso (0.664792ms)
✔ V.20-02 segurança: descrição de lançamento maliciosa (0.7625ms)
✔ V.20-02 segurança: conta com nome malicioso (0.756666ms)
ℹ tests 94
ℹ suites 0
ℹ pass 94
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 17913.920254
```

---

## tmp-c13/c6-3/refinamento-visual/testes-correcao/smoke.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:smoke
npm notice run node e2e/scripts/run-code.cjs -- --project=smoke
[C.O.D.E.] execução runId=local-dc182ee7-763f-4251-a3be-7fedb442d18a tentativa=1 workflow=local
npm notice run livro-caixa-code-qa@0.1.0 npx
npm notice run 'playwright' test --project=smoke
sh: 1: playwright: not found
```

---

## tmp-c13/c6-3/refinamento-visual/testes-correcao/syntax.txt

```text
npm notice run livro-caixa-code-qa@0.1.0 code:syntax
npm notice run node e2e/scripts/syntax-check.cjs
SINTAXE: OK (0 bloco(s) inline de index.html + 31 arquivo(s) .js)
```

---

## tmp-c13/c6-4/auditoria/RELATORIO-AUDITORIA-C6-INICIO-04.md

# RELATÓRIO TÉCNICO DE AUDITORIA — C6-INICIO-04

> Auditoria interna somente leitura. Não é auditoria independente, pois o mesmo agente executou a implementação avaliada. Recorte histórico no SHA `9cc8e7c`; HEAD de referência atual: `bdfb965`. AUD-01 não foi corrigido nesses commits.

## 1. Identificação

- **Auditoria:** C6-INICIO-04 — composição visual e hierarquia dos saldos.
- **Data:** 2026-11-26.
- **Repositório:** LIVRO-CAIXA.
- **Branch:** `feat/app-layout-redesign`.
- **Commit-base:** `41dcdfa118636774a5fa4bd18721bfea5aa8223a`.
- **Commit examinado:** `9cc8e7c15de86a091a9be6905e9e4092c7823f6c`.
- **Responsável:** OpenCode (validação interna).
- **Estado do working tree:** limpo no início; ao final, apenas novos artefatos de evidência em `tmp-c13/c6-4/auditoria/`. Nenhum arquivo de aplicação foi alterado.

## 2. Objetivo e escopo

- **Objetivo:** verificar os quatro pontos propostos sem alterar a composição aprovada.
- **Escopo:**
  1. largura dos três cards;
  2. Patrimônio Total e percentual;
  3. gráfico patrimonial independente;
  4. Saúde Financeira e Próximo Pagamento.
- **Fora do escopo:** correções, refatoração, commit, push, deploy e Notion.
- **Critérios:** capturas de viewport, rastreabilidade de dados, interação e preservação funcional.

## 3. Metodologia

- **Estratégia:** inspeção estática cruzada + medições reais de DOM via Chromium/CDP + capturas de viewport.
- **Ferramentas:** `git diff`, leitura de arquivos, `grep`, Chromium headless com CDP, Node.js.
- **Limitações:** Playwright indisponível no Termux; credenciais QA ausentes (`resolveCredentials()` retornou vazio); dados exibidos nas capturas são de demonstração injetados somente na sessão CDP, não Firestore real.

## 4. Inventário de evidências

| ID | Arquivo | Finalidade |
|---|---|---|
| E1 | `tmp-c13/c6-4/auditoria/viewport-320.png` | Responsividade 320×720 |
| E2 | `tmp-c13/c6-4/auditoria/viewport-360.png` | Responsividade 360×800 |
| E3 | `tmp-c13/c6-4/auditoria/viewport-390.png` | Responsividade 390×844 |
| E4 | `tmp-c13/c6-4/auditoria/viewport-1280.png` | Responsividade 1280×800 |
| E5 | `tmp-c13/c6-4/auditoria/fullpage-390.png` | Distribuição vertical |
| E6 | `tmp-c13/c6-4/auditoria/auditoria-c6-04.json` | Medições e interações |
| E7 | `tmp-c13/c6-4/auditoria/fixed-bottom-390.json` | Elementos fixos no fim do scroll |
| E8 | `tmp-c13/c6-4/prints/*.png` | 10 temas, 390×844 |
| E9 | `tmp-c13/c6-4/prints/manifest.json` | Tema/modo/cor das barras por captura |

## 5. Achados

### AUD-01 — Elementos fixos cobrem conteúdo no topo do viewport

- **Gravidade:** baixa/média, dependente de decisão de produto.
- **Localização:** FAB `#fabAdd` e `.mobile-bottom-nav`.
- **Problema observado:** em 320/360/390, no topo do scroll, houve sobreposição entre elementos fixos e a seção de Saúde Financeira; em 320 também houve sobreposição com a Evolução.
- **Causa-raiz:** controles `position:fixed`; área útil reservada apenas no fim do documento.
- **Impacto:** informação pode parecer cortada até o usuário rolar.
- **Evidência:** E6 (`fixed.overlapTop`) e capturas E1–E3.
- **Reprodução:** reproduzido em CDP.
- **Correção recomendada:** não executada; avaliar apenas se desejar nova rodada.
- **Critério de encerramento:** nova medição com sobreposição zero no topo, se aprovado.

Nenhum outro problema funcional foi reproduzido nos quatro pontos auditados.

## 6. Testes e verificações

| ID | Objetivo | Status | Evidência |
|---|---|---|---|
| T1 | 320×720 — cards na mesma linha, títulos de uma linha, sem corte de valor | PASS | E1, E6 |
| T2 | 360×800 — mesma verificação | PASS | E2, E6 |
| T3 | 390×844 — mesma verificação | PASS | E3, E6 |
| T4 | 1280×800 — mesma verificação | PASS | E4, E6 |
| T5 | Título truncado mantém nome acessível | PASS | E6 — `Caixinhas` usa ellipsis em 320/360 e `title="Caixinhas"` |
| T6 | Patrimônio fora de card | PASS | E6 — `isCard=false`, `background=none` |
| T7 | Origem e período do percentual | PASS (código) | `18-render-core.js:731-744,766-767,821-822`; `20-dashboard.js:67-79` |
| T8 | Percentual com dados Firestore reais | BLOCKED | Sem credenciais QA |
| T9 | Gráfico independente, sem superfície/borda | PASS | E6 — `background=none`, `border=0`, gap 21/33px |
| T10 | Gráfico nos 10 temas | PASS (visual) | E8, E9 |
| T11 | Seletor 3m/6m/1y | PASS | E6 — 3/6/12 pontos |
| T12 | Tooltip por clique e clique fora | PASS | E6 — `hidden=false` após clique na barra; `hidden=true` após clique fora |
| T13 | Controle de visibilidade do gráfico | PASS | E6 — `aria-expanded` true→false e chart ativo→destruído |
| T14 | Ausência de sobreposição no topo | FAIL | AUD-01 |
| T15 | Ausência de sobreposição no fim do scroll | PASS | E7 — zeros para FAB e nav |
| T16 | Preservação estática de Saúde Financeira | PASS | Diff `41dcdfa..9cc8e7c`; E2E mantido |
| T17 | Preservação estática de Próximo Pagamento | PASS | Kicker duplicado removido; nome/valor/vencimento preservados |
| T18 | Execução do Playwright/C.O.D.E. | BLOCKED | `playwright: not found` |
| T19 | Valores concretos de Saúde/Próximo com dados reais | BLOCKED | Sem sessão QA |

**Contagens derivadas:** PASS 15, FAIL 1, BLOCKED 3, NOT RUN 0.

## 7. Consistência e integridade

- **Divergências:** fullpage foi usado apenas para distribuição vertical; não foi usado para provar ausência de sobreposição fixa.
- **Hashes:** commit examinado `9cc8e7c`; working tree limpo.
- **Manifestos:** E9 registra os 10 temas e as cores das barras.
- **Verificações independentes:** não houve auditoria independente; este documento é validação interna.

## 8. Limitações e incertezas

- Não foi possível validar dados Firestore reais.
- Não foi possível executar Playwright local.
- A hipótese de assimetria entre `current` ao vivo e `previous` em corte de fim de mês não foi confirmada com dataset real.
- Prints de tema usam valores de demonstração para visualização; não representam saldo do usuário.

## 9. Veredito

- **Veredito:** **INCONCLUSIVA**.
- **Fundamentação:** os critérios visuais e de interação foram atendidos, mas há um problema reproduzido (AUD-01) e verificações bloqueadas por falta de sessão QA/Playwright.
- **Critérios atendidos:** pontos 1, 3 e 4 no queDepende de layout/interação e preservação estática; ponto 2 na rastreabilidade do cálculo.
- **Critérios não atendidos:** sobreposição de elementos fixos no topo do viewport.
- **Condições para nova avaliação:** sessão QA real, execução do C.O.D.E. e decisão sobre AUD-01.

## 10. Próximos passos

- **Correções necessárias:** nenhuma executada nesta auditoria.
- **Evidências adicionais:** capturas com sessão QA real e execução remota do smoke.
- **Próxima etapa autorizada:** somente após decisão do usuário sobre AUD-01.

---

## tmp-c13/c6-4/finalizacao/RELATORIO-FINALIZACAO-C6-INICIO-02.md

# RELATÓRIO FINAL — C6-INICIO-02

> Auditoria/validação interna. Não é auditoria independente; o aceite depende de revisão externa. Recorte histórico em `db5bdb9`; HEAD de referência atual: `bdfb965`. P-01 permanece sem correção confirmada; alterações locais descritas aqui foram posteriormente commitadas em `db5bdb9`.

## 1. Diagnóstico do estado inicial

- Branch: `feat/app-layout-redesign`; base: `c50cf11`; árvore limpa no início.
- A composição aprovada já estava implementada: Patrimônio Total fora de card, três cards na mesma linha, gráfico independente, Saúde Financeira e Próximo Pagamento preservados.
- Lacunas da auditoria anterior:
  - **P-01:** sobreposição dos elementos fixos no topo; evidência de fim de scroll existia apenas para 390 px.
  - **P-02:** rótulo `Invest.` era abreviação manual, não reticência visual; nome completo estava em `title`/`aria-label`.
  - **P-03/P-04:** dados Firestore reais e Playwright indisponíveis neste ambiente.

## 2. Arquivos inspecionados

- `index.html`
- `js/18-render-core.js`
- `js/20-dashboard.js`
- `js/99-init.js`
- `js/00-bootstrap.js`
- `style/features.css`
- `style/layout.css`
- `style/base.css`
- `e2e/smoke/inicio.spec.js`
- Evidências em `tmp-c13/c6-4/auditoria/`.

## 3. Arquivos alterados

| Arquivo | Alteração | Justificativa |
|---|---|---|
| `js/18-render-core.js` | Texto visível do rótulo `Invest.` → `Investimentos` | Corrigir P-02 sem alterar cálculo, navegação ou acessibilidade |
| `e2e/smoke/inicio.spec.js` | Expectativa atualizada para `Investimentos` | Manter o teste coerente com o DOM |

Nenhum arquivo de layout do gráfico, tema, cálculo financeiro ou nav foi alterado nesta etapa.

## 4. Requisitos atendidos

| Requisito | Status | Evidência |
|---|---|---|
| RF-01 — unicidade do Patrimônio Total na Início | PASS | `dom-ciclo-vida.json` |
| RF-02 — Livro-Caixa preservado em 3 ciclos | PASS | `dom-ciclo-vida.json` |
| RF-03 — saldos usam fontes/cálculos existentes | PASS (estático) | leitura de `renderBalances()` |
| RF-04 — gráfico independente, 3/6/12 meses, tooltip e visibilidade | PASS | `finalizacao-c6-02.json` |
| RF-05 — percentual derivado e sem valor fixo | PASS (código) | `18-render-core.js:731-744,766-767` |
| RF-06 — Saúde/Próximo preservados | PASS (estático) | diff `41dcdfa..c50cf11` |
| RV-01 — composição aprovada preservada | PASS | capturas de viewport |
| RV-02 — cards na mesma linha e títulos sem quebra | PASS | `finalizacao-c6-02.json` |
| RV-03 — dez temas | PASS (visual) | `prints/*.png`, `manifest.json` |
| RV-04 — viewports | PASS para layout; ressalva P-01 | `viewport-*.png` |

## 4.1 Correção pós-relatório — gráfico após reload

- **Defeito relatado:** ao atualizar a página, a Evolução do Patrimônio não renderizava.
- **Causa raiz:** `renderBalances()` forçava `patrimonySparkVisible = true` durante a restauração da aba, mas a inicialização posterior em `js/99-init.js` lia `localStorage` e sobrescrevia o valor para `false` quando a preferência salva era `0`.
- **Correção:** inicialização de `PATRIMONY_SPARK_STORAGE_KEY` e `patrimonySparkVisible` movida para antes da restauração da última aba.
- **Validação:** `Page.reload` via CDP com preferências `0` e `1`; gráfico presente em ambos os casos. Evidência em `reload-correcao.json`.

## 4.2 Mapeamento do espaçamento inferior

- **Mobile 390 px:** Início = `96px` no `body` + `24px` no `main` = `120px`, com footer de ~`56px`; demais abas = `106px` + `20px` = `126px`.
- **Desktop 1280 px:** Início = `0px` + `24px` = `24px`; demais abas = `0px` + `80px` = `80px`.
- **Origem mobile comum:** `style/layout.css:249` e `style/layout.css:40`.
- **Origem específica da Início:** `style/features.css:4820-4825` (mobile) e `style/features.css:4370-4372` (desktop).
- **Conteúdo real na faixa inferior:** apenas o `<footer>` com `livro-caixa · dados sincronizados com a nuvem pela sua conta` (`index.html:1623`). No mobile ele tem `padding` inferior de `122px + env(safe-area-inset-bottom)` (`features.css:816`), resultando em ~154px de altura; abaixo dele há só o `padding-bottom` do `body`, e acima dele o `padding-bottom` do `main`.
- **Elementos fixos sobrepostos à faixa:** `.mobile-bottom-nav` (`layout.css:252`) e `#fabAdd` (`layout.css:266`), que não ocupam fluxo, mas reservam a área visual.
- Evidência: `bottom-spacing-map.json`. Nenhum valor foi alterado nesta etapa.

## 5. Pendências não resolvidas

- **P-01 (visual/responsiva):** FAB e navegação ainda sobrepõem conteúdo no topo em 320/360/390. Corrigir exigiria mudar a reserva superior ou o comportamento dos elementos fixos, o que alteraria a composição aprovada; não foi autorizado nesta etapa.
- **P-03 (dados reais):** sem credenciais QA, não foi possível validar Firestore real.
- **P-04 (testes):** Playwright indisponível no Termux; C.O.D.E. local bloqueado.

## 6. Resultados dos testes

| ID | Teste | Status |
|---|---|---|
| T-01 | Unicidade do Patrimônio | PASS |
| T-02 | Alternância Início ↔ Livro-Caixa ×3 | PASS |
| T-03a | Integridade estática dos saldos e fontes | PASS |
| T-03b | Valores concretos com Firebase real | BLOCKED |
| T-04 | Ciclo de vida Chart.js e detalhamento | PASS |
| T-05 | Responsividade 320/360/390/1280 | PASS |
| T-06 | Matriz de dez temas | PASS |
| T-07 | Playwright/C.O.D.E. | BLOCKED |
| T-08 | Último conteúdo livre no fim do scroll (4 viewports) | PASS |
| T-09 | Sobreposição no topo | FAIL |
| T-10 | Rótulo `Investimentos` com ellipsis e nome acessível | PASS |
| T-11 | Preservação estática de Saúde/Próximo | PASS |
| T-12 | Valores reais de Saúde/Próximo | BLOCKED |

**Contagens:** PASS 10, FAIL 1, BLOCKED 3, NOT RUN 0.

## 7. Evidências

- `tmp-c13/c6-4/finalizacao/finalizacao-c6-02.json`
- `tmp-c13/c6-4/finalizacao/dom-ciclo-vida.json`
- `tmp-c13/c6-4/finalizacao/viewport-320.png`
- `tmp-c13/c6-4/finalizacao/viewport-360.png`
- `tmp-c13/c6-4/finalizacao/viewport-390.png`
- `tmp-c13/c6-4/finalizacao/viewport-1280.png`
- `tmp-c13/c6-4/finalizacao/fullpage-390.png`
- `tmp-c13/c6-4/finalizacao/prints/*.png`
- `tmp-c13/c6-4/finalizacao/prints/manifest.json`

## 8. SHA efetivamente validado

- Base commit: `c50cf11`.
- Validação executada com duas alterações locais não commitadas: `js/18-render-core.js` e `e2e/smoke/inicio.spec.js`.
- Working tree ao final: 2 arquivos modificados + artefatos novos em `tmp-c13/c6-4/finalizacao/`.

## 9. Parecer técnico

**Não recomendo aceite completo da C6-INICIO-02 neste momento.**

Recomendo aceite parcial apenas dos itens comprovados: unicidade, regressão do Livro-Caixa, ciclo de vida do gráfico, responsividade estrutural, temas e P-02. O aceite final depende de decisão sobre P-01 e de execução autenticada/E2E em ambiente com Playwright.

## 10. Próxima etapa autorizada

Somente após definição do usuário:
1. decidir se P-01 será tratado como defeito bloqueante ou ressalva visual aceita;
2. executar C.O.D.E. em CI com sessão QA;
3. anexar evidências autenticadas ao SHA final.

---

## tmp-c13/c6-5/RELATORIO-C6-INICIO-05.md

# Relatório de implementação — C6-INICIO-05

**Base:** `de4ee7f` (`feat/app-layout-redesign`) · **Commit de implementação/HEAD:** `bdfb965`
**Data:** 2026-11-26  
**Escopo:** acessibilidade do gráfico de evolução patrimonial da Início.  
**Fora do escopo:** validação dinâmica de teclado/foco/ARIA em cenários de interação — reservada à C6-INICIO-09.

## 1. Diagnóstico revisado

| Indicador | Diagnóstico anterior | Resultado |
|---|---|---|
| A-01 | `aria-label` fixo em “últimos 6 meses” | Corrigido |
| A-02 | Série histórica sem alternativa textual | Corrigido |
| A-03 | Estado vazio sem anúncio dinâmico explícito | Corrigido e validado em CDP |
| A-04 | Estrutura do controle de expansão | Preservada |

## 2. Correções implementadas

### A-01 — descrição do período

**Antes:** `index.html` mantinha:
```html
<canvas id="patrimonySparklineInicio" role="img" aria-label="Evolução do patrimônio nos últimos 6 meses"></canvas>
```

**Depois:** o renderer passa a atualizar o rótulo conforme `inicioPeriodKey()`:
```js
if (isInicioEvolution && canvas) {
  canvas.setAttribute('aria-label', `Evolução do patrimônio ${inicioEvolutionPeriodPhrase()}`);
}
```

Frases: `3m` → “nos últimos 3 meses”; `6m` → “nos últimos 6 meses”; `1y` → “no último ano”.

### A-02 — alternativa textual

**Antes:** não havia descrição textual da série; apenas tooltip por clique em um ponto.

**Depois:**
- `<canvas ... aria-describedby="inicioEvolutionData">`
- `<div id="inicioEvolutionData" class="card-visually-hidden"></div>`
- `updateInicioEvolutionData(series)` gera o texto a partir da **mesma série** usada pelo Chart.js (`dashboardMonthSeries`), sem nova fonte de dados.

Trecho:
```js
host.textContent = `Evolução do patrimônio ${inicioEvolutionPeriodPhrase()}: ${values}.`;
```

A chamada foi colocada após `setInicioEvolutionEmpty(false)` nas duas rotas de render (criação e atualização da instância), para que a descrição não seja apagada pelo fluxo de reconstrução do gráfico.

### A-03 — anúncio do estado vazio

**Antes:**
```html
<p class="inicio-patrimony-evolution-empty" id="inicioPatrimonyEvolutionEmpty" hidden>...</p>
```

**Depois:**
```html
<p class="inicio-patrimony-evolution-empty" id="inicioPatrimonyEvolutionEmpty" role="status" aria-live="polite" hidden>...</p>
```

Quando o gráfico é destruído/oculto, `setInicioEvolutionEmpty(true)` mostra a mensagem e limpa a alternativa textual.

## 3. Preservação

- Visual do gráfico inalterado.
- Seletor `#inicioPeriodSelect` e opções `3m/6m/1y` inalterados.
- Instâncias separadas `inicio`/`strip` preservadas.
- Toggle de visibilidade, tooltip e pílula percentual preservados.
- Nenhuma alteração na BNI, no Header, na Visão Geral ou em outras abas.

## 4. Arquivos alterados

| Arquivo | Motivo |
|---|---|
| `index.html` | `aria-describedby`, host da alternativa textual e `role=status`/`aria-live` no estado vazio. |
| `js/18-render-core.js` | Descrição dinâmica do período, geração da alternativa textual e limpeza no estado vazio. |
| `e2e/smoke/inicio.spec.js` | Asserções de rótulo, descrição, quantidade de pontos e atributos do estado vazio. |

## 5. Validações

| Validação | Estado | Resultado |
|---|---|---|
| `node --check` | PASS | JS alterados válidos. |
| `git diff --check` | PASS | Sem erros. |
| `npm run code:syntax` | PASS | `SINTAXE: OK (0 bloco(s) inline de index.html + 31 arquivo(s) .js)`. |
| `npm run code:oracles` | PASS | 149 testes, 149 pass, 0 fail. |
| `npm run code:security` | PASS | 94 testes, 94 pass, 0 fail. |
| CDP — rótulo 3m | PASS | “Evolução do patrimônio nos últimos 3 meses”. |
| CDP — rótulo 6m | PASS | “Evolução do patrimônio nos últimos 6 meses”. |
| CDP — rótulo 1y | PASS | “Evolução do patrimônio no último ano”. |
| CDP — alternativa textual | PASS | 3, 6 e 12 entradas respectivamente; host oculto visualmente. |
| CDP — estado vazio | PASS | AX tree com `role=status`, `live=polite`, `atomic=true`, `relevant=additions text`. |
| `e2e/smoke/inicio.spec.js` | BLOCKED | Playwright indisponível no Android. |
| C.O.D.E. remoto | NOT RUN | Não autorizado. |
| Auditoria independente | NOT RUN | Aguardando revisão externa. |

Evidência: `tmp-c13/c6-3/validacao-acessibilidade-grafico.json`.

## 6. Limitações

- A validação CDP usa dados fictícios e força a visibilidade do gráfico; não substitui execução com usuário autenticado.
- Teclado, foco real e sincronização dinâmica de ARIA continuam em C6-INICIO-09.
- Não foi feito commit, push, merge, release ou deploy.

## 7. Resultado

A-01, A-02 e A-03 estão corrigidos no escopo estático e validados localmente por CDP. A-04 permanece aprovado sem alteração. A tarefa C6-INICIO-05 fica pronta para revisão, mas não é apresentada como aceite final enquanto o E2E e a auditoria independente não forem executados.

---

## tmp-c13/c6-8/RELATORIO-C6-INICIO-08.md

# RELATÓRIO DE IMPLEMENTAÇÃO — C6-INICIO-08

**Base:** `d0e9be2` (`feat/app-layout-redesign`)  
**Data:** 2026-11-26  
**Escopo:** cobertura E2E do fluxo `Início → FAB global → novo lançamento`.  
**Restrição respeitada:** C.O.D.E. e suíte Smoke **não executados**; sem commit/push.

## 1. Diagnóstico inicial

| Arquivo | Achado |
|---|---|
| `e2e/smoke/inicio.spec.js` | Já verificava `#viewInicio .inicio-footer button` com contagem 0, mas não acionava o FAB na Início. |
| `e2e/smoke/smoke.spec.js` | Verificava apenas `#fabAdd` visível (`smoke.spec.js:53`). |
| `e2e/helpers/app.cjs` | `openNewEntry()` já clica `#fabAdd`, trata `#panelBanco.open` e espera `#panelNovo.open` (`app.cjs:207-220`). |
| `js/99-init.js` | Handler do FAB (`js/99-init.js:3642-3655`) chama `openNewEntryModal()` para `inicio`; não há controle local na Início. |
| `index.html` | `#fabAdd` em `:711`; `#panelNovo` em `:714+`. |

Conclusão: a funcionalidade continua necessária; a cobertura estava desatualizada em relação à interface. Nenhuma lógica de produção foi alterada.

## 2. Implementação

### Código anterior (trecho representativo)

```js
// e2e/smoke/inicio.spec.js
await expect(page.locator('#viewInicio .inicio-footer button')).toHaveCount(0);
// não havia acionamento do #fabAdd na aba Início
```

### Código novo

Adicionado em `e2e/smoke/inicio.spec.js`:

- import `fixtures` (`:10`);
- teste **`FAB global abre novo lançamento na aba Início`** (`:494`).

Trecho representativo:

```js
await app.openTab(page, 'inicio');
await expect(page.locator('#viewInicio')).toHaveClass(/active/);
await expect(page.locator('body')).toHaveAttribute('data-tab', 'inicio');
await expect(page.locator('#viewInicio .inicio-footer button')).toHaveCount(0);

await app.ensureBankExists(page, fixtures.bank.name, fixtures.bank.initial);
const ledgerAntes = await app.ledgerCount(page);

await app.openNewEntry(page, fixtures.bank.name);

await expect(page.locator('#panelNovo')).toHaveClass(/open/);
await expect(page.locator('#panelNovoTitle')).toContainText('Novo lançamento');
await expect(page.locator('body')).toHaveAttribute('data-tab', 'inicio');
```

Fechamento sem salvar:

```js
await page.evaluate(() => window.closeAllPanels?.());
await expect(page.locator('#panelNovo')).not.toHaveClass(/open/);
expect(await app.ledgerCount(page), 'nenhum lançamento deve ser salvo ao fechar o painel').toBe(ledgerAntes);
```

## 3. Justificativa do helper

`app.openNewEntry(page, bankName)` foi reutilizado porque:

- já aciona `#fabAdd`;
- detecta `#panelBanco.open` no fluxo de primeira utilização;
- cria banco com marcador `CODE_TEST_*` quando necessário;
- espera `#panelNovo.open`.

Não foi criado novo helper. `app.ensureBankExists()` foi usado antes do teste para tornar o cenário determinístico e evitar depender da abertura de `#panelBanco` durante a validação principal. Ambos usam a conta QA efêmera.

## 4. Arquivos alterados

| Arquivo | Alteração |
|---|---|
| `e2e/smoke/inicio.spec.js` | Import de fixtures e novo teste do FAB global na Início. |
| `tmp-c13/c6-8/RELATORIO-C6-INICIO-08.md` | Este relatório. |

Nenhum arquivo de produção foi alterado.

## 5. Critérios de aceite

| Critério | Evidência estática | Estado |
|---|---|---|
| Teste identificável para o FAB na Início | `inicio.spec.js:494` | PASS estático |
| `#panelNovo.open` | expectativa no novo teste | PASS estático |
| Aba Início permanece ativa | `body[data-tab]` e `#viewInicio.active` após abertura | PASS estático |
| Formulário fechado sem salvar | `closeAllPanels()` + comparação de `ledgerCount` | PASS estático |
| Cenário sem banco tratado | `ensureBankExists()` + `openNewEntry()` | PASS estático com ressalva dinâmica |
| Ausência do botão local preservada | contagem 0 no teste existente e no novo | PASS estático |
| Nenhum controle duplicado | nenhuma alteração em `index.html`/`js/` | PASS |
| Lógica de produção inalterada | `git status` mostra apenas spec e relatório | PASS |
| Infraestrutura reutilizada | `openNewEntry`, `ensureBankExists`, `ledgerCount`, QA/fixtures | PASS |
| Execução E2E real | Playwright indisponível no Android; C.O.D.E. não executado por restrição | NOT RUN / BLOCKED |

`testInfo.attach('inicio-fab-novo-lancamento.txt')` registra URL, usuário, aba, estado do painel, contagem do ledger e contadores de console/dialog quando o teste for executado em ambiente compatível.

## 6. Validação estática

| Comando | Resultado |
|---|---|
| `node --check e2e/smoke/inicio.spec.js` | PASS — sem erro de sintaxe. |
| `git diff --check` | PASS — sem erros. |
| `npm run code:syntax` | Não executado nesta etapa por restrição de escopo. |
| C.O.D.E. / Smoke / suíte completa | NOT RUN — explicitamente não executados. |

## 7. Pendências

- Executar o spec em CI/PC com Playwright disponível e sessão QA.
- Confirmar dinamicamente o caminho sem banco (`#panelBanco.open` → criação → reabertura do FAB).
- Confirmar que `closeAllPanels()` não dispara efeito colateral de persistência.
- Revisão independente do teste pelo usuário.

## 8. Parecer

**PASS COM RESSALVAS.** A cobertura E2E específica foi escrita com reutilização da infraestrutura existente e validação estática aprovada. O aceite final depende da execução dinâmica e da auditoria independente.

**Não foi feito commit ou push.**

---

## tmp-c13/c6-9/RELATORIO-C6-INICIO-09.md

# RELATÓRIO DE VALIDAÇÃO DINÂMICA — C6-INICIO-09

**Base das medições:** `470de21` · **Correção das evidências C09-01/C09-07:** `7b5ba72` · **README `tmp-c13/`:** `80edf45` (`feat/app-layout-redesign`)
**Data:** 2026-11-26  
**Escopo:** teclado, foco, ARIA, estado vazio, sincronização de período e estabilidade do gráfico patrimonial da Início.  
**Restrições:** C.O.D.E. e Smoke não executados; sem commit/push; nenhuma alteração em C6-05 reaberta.

## 1. Diagnóstico inicial e método

- Estado inicial das medições: árvore limpa, HEAD `470de21` sincronizado com `origin/feat/app-layout-redesign`. As evidências corrigidas foram publicadas em `7b5ba72`; o README de `tmp-c13/` em `80edf45`.
- Exploração estática prévia mapeou listeners, guards, escritas ARIA, persistência e ciclo de vida do Chart.js.
- Validação dinâmica: Chromium headless + CDP, com `Input.dispatchKeyEvent` real para `Tab`, `Shift+Tab`, `Enter`, `Espaço`, `ArrowUp` e `ArrowDown`. **Não houve `dispatchEvent()` nem `.focus()` como substituto de interação de teclado.**
- Dados determinísticos fictícios em memória (`CODE_TEST_BANK`), com `currentUser`/`firstLoadDone` simulados para habilitar o readiness do gráfico. Nenhum dado real foi apagado ou modificado.
- Console/erros capturados por `Runtime.exceptionThrown` e `Log.entryAdded`.

Script reproduzível: `tmp-c13/c6-9/cdp-c9.mjs`.  
Resultados brutos: `tmp-c13/c6-9/c9-resultados.json`.
Resultados originais preservados: `tmp-c13/c6-9/c9-resultados-v1.json`.

## 2. Resultados por cenário

| Cenário | Resultado | Evidência |
|---|---|---|
| **C09-01** — foco e navegação por teclado | **PASS (evidência corrigida)** | Controle correto alcançado em 18 Tabs; `:focus-visible=true`; `outline: rgb(95,122,67) solid 2px`; `outline-offset: 3px`; seletor alcançado com 2 Tabs adicionais; Tab seguinte chegou ao botão de orçamentos (sem armadilha de foco). |
| **C09-02** — Enter | **PASS** | Expandido → `aria-expanded=false`, `aria-label="Mostrar gráfico do patrimônio"`, `aria-hidden=true`, `is-collapsed=true`, instância destruída. Segundo Enter restaurou tudo; contador de toggle: 1 por tecla. |
| **C09-03** — Espaço | **PASS** | Mesmas transições de C09-02; `scrollY=49` antes e depois; contador: 1 por tecla. |
| **C09-04** — sincronização de estados | **PASS** | Em Início e Caixa, `aria-expanded`, `aria-label`, `aria-hidden`, classes visuais, preferência `livro-caixa-patrimony-spark="1"` e instâncias Chart.js coerentes. Gráfico da Caixa preservado; gráfico da Início recriado ao retornar. |
| **C09-05** — seletor de período por teclado | **PASS** | `ArrowUp` → `3m`, `ArrowDown` → `6m`, `ArrowUp` → `3m`; pontos 3/6/3; `aria-label` do canvas atualizado; `#inicioEvolutionData` com 3/6/3 entradas e mesmos valores. |
| **C09-06** — estado vazio | **PASS (automático)** / **BLOCKED (leitor de tela real)** | Sem contas: mensagem visível, `role=status`, `aria-live=polite`, `aria-hidden=true`, sem instância, texto alternativo vazio. Com dados: mensagem oculta, instância recriada, texto restaurado. Anúncio real por leitor de tela não executado. |
| **C09-07** — regressão e estabilidade | **PASS (evidência corrigida)** | Após Shift+Tab real, `document.activeElement` confirmado como o controle; contador zerado; 6 transições reais (Enter/Espaço alternados) com contagens 1–6; estados `false/true` alternados; instância Chart.js destruída/recriada em cada par; 0 erros de console. |

## 3. Defeitos encontrados e correções

### Defeito 1 — estado “Sem histórico” era usado para collapse/troca de aba

**Antes:** `destroyPatrimonySparkline('inicio')` chamava `setInicioEvolutionEmpty(true)` sempre. Ao recolher o gráfico ou trocar para Caixa, a mensagem “Sem histórico disponível...” aparecia e o texto alternativo era apagado, mesmo existindo dados.

**Depois:** `destroyPatrimonySparkline()` apenas limpa a apresentação da Início (`setInicioEvolutionEmpty(false)`). O estado vazio é sinalizado explicitamente apenas quando não há histórico.

### Defeito 2 — ausência de histórico não era detectada

**Antes:** com `banks`, `pockets` e `investments` vazios, o gráfico era renderizado com barras zeradas e o texto alternativo anunciava `R$ 0,00`, enquanto a mensagem de ausência permanecia oculta.

**Depois:**
```js
const hasHistory = (Array.isArray(banks) && banks.length > 0)
  || (Array.isArray(pockets) && pockets.length > 0)
  || (Array.isArray(investments) && investments.length > 0);
if (isInicioEvolution && !hasHistory) {
  destroyPatrimonySparkline(ctx);
  setInicioEvolutionEmpty(true);
  return;
}
```

### Defeito 3 — `aria-hidden` e `aria-expanded` podiam contradizer o estado visual

**Antes:** `setInicioEvolutionEmpty(false)` escrevia `aria-hidden` incorretamente; `renderBalances()` e `togglePatrimonySparkline()` sobrescreviam os atributos sem considerar `is-empty`.

**Depois:** todos os pontos de escrita derivam de `isEmpty` e `patrimonySparkVisible`:
- `aria-hidden = isEmpty || !patrimonySparkVisible`;
- `aria-expanded = patrimonySparkVisible && !isEmpty`;
- `aria-label` acompanha `aria-expanded`.

## 4. Arquivos alterados

| Arquivo | Justificativa |
|---|---|
| `js/18-render-core.js` | Correções de estado vazio, limpeza da apresentação e sincronização ARIA. |
| `tmp-c13/c6-9/cdp-c9.mjs` | Script CDP reproduzível com teclado real. |
| `tmp-c13/c6-9/c9-resultados.json` | Snapshots completos antes/depois de cada interação. |
| `tmp-c13/c6-9/prints/c9-sem-historico.png` | Evidência visual do estado vazio. |
| `tmp-c13/c6-9/prints/c9-recuperado.png` | Evidência visual da recuperação com dados. |
| `tmp-c13/c6-9/RELATORIO-C6-INICIO-09.md` | Este relatório. |

Nenhum arquivo de teste E2E, HTML, CSS ou outro módulo foi alterado.

## 5. Evidências

- `c9-resultados.json` contém snapshots com `active`, `focus`, `ctrl`, `box`, `canvas`, `dataText`, `empty`, `select`, preferências, `scrollY`, contador de toggles e estado dos dois gráficos.
- Sequência de foco registrada: controle → seletor → botão de orçamentos.
- `outline` do controle após Tab: `rgb(95, 122, 67) solid 2px`, `outline-offset: 3px`, `:focus-visible=true`.
- Erros de console: **0**.
- Screenshots em `tmp-c13/c6-9/prints/`.

### 5.1 Correções de evidências após auditoria independente

A auditoria independente apontou duas inconsistências no script/relatório original. O JSON anterior foi preservado como `tmp-c13/c6-9/c9-resultados-v1.json` para rastreabilidade.

| Item | Situação anterior | Correção | Resultado |
|---|---|---|---|
| C09-01 | O script media `outline` do controle, mas a primeira sequência de Tab havia parado em outro `.balance-symbol`; registrou `outline-style: none` e o relatório afirmava 3 px. | O laço agora exige `focus.activeIsControl`; o `getComputedStyle` é lido do `document.activeElement`; foram registrados `:focus-visible`, estilo, largura, cor e offset. | Reexecutado: `activeIsControl=true`, `:focus-visible=true`, `outline=solid 2px`, `outline-offset=3px`. **PASS**. |
| C09-07 | O foco permaneceu em `#inicioPeriodSelect` após C09-06; `toggleCount=0` não comprovou estabilidade. | Shift+Tab real até o controle; confirmação de `document.activeElement`; contador zerado depois; 6 teclas reais com snapshot por transição. | Reexecutado: 6 transições, contagens 1–6, estados alternados, gráfico destruído/recriado. **PASS**. |

Nenhuma alteração de produção foi necessária para essas duas correções: o indicador de foco já existia (`solid 2px`) e o controle já respondia corretamente; apenas a captura da evidência estava errada.

Classificação dos testes:
- **Executados e aprovados:** C09-01, C09-02, C09-03, C09-04, C09-05, C09-06 (automático), C09-07.
- **Executados e falharam na primeira versão:** C09-01 e C09-07 por erro do script de medição; corrigidos e repetidos.
- **Bloqueados:** anúncio real com leitor de tela.
- **Não executados:** C.O.D.E., Smoke completa, sessão QA real.

## 6. Limitações

- Ausência de credenciais QA reais: dados foram injetados em memória; `__inicioSparkForcedVisible` e `dashFilters` foram usados apenas como estado de teste.
- Leitor de tela real não executado: presença e conteúdo de `aria-live` foram validados automaticamente, mas o anúncio perceptível permanece **BLOCKED** para teste humano.
- Playwright local: BLOCKED (`Unsupported platform: android`); C.O.D.E. e Smoke não executados por restrição explícita.
- O readiness (`currentUser`/`firstLoadDone`) foi simulado para exercitar os mesmos caminhos da aplicação autenticada.

## 7. Validações estáticas

| Comando | Resultado |
|---|---|
| `node --check tmp-c13/c6-9/cdp-c9.mjs` | PASS |
| `node --check js/18-render-core.js` | PASS |
| `git diff --check` | PASS |
| CDP real (teclado + ARIA + gráfico) | PASS nos cenários 01–07, exceto leitor de tela real |

## 8. Parecer final

**PASS COM RESSALVAS.** Os sete cenários foram executados com evidência reproduzível; os três defeitos encontrados foram corrigidos no escopo da C6-INICIO-09. Permanece pendente apenas a verificação de anúncio com leitor de tela real e a execução futura em CI/PC com sessão QA.

**Não foi feito commit ou push.**
