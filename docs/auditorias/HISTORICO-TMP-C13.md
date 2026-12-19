# Histórico consolidado de tmp-c13

> Gerado ao consolidar `tmp-c13` antes da exclusão. Preserva um resumo dos relatos históricos; os arquivos originais permanecem no histórico do git.

- Arquivos de texto restantes: **166**
- Tamanho: **4.67 MB**
- Gerado em: 2026-12-19T17:49:23.758Z

Reduções anteriores: o harness C4 R2.6 foi movido para `e2e/c4/r26`; 979 evidências binárias foram removidas e 48 relatórios não citados foram incorporados em `tmp-c13/CONSOLIDADO-NAO-CITADO.md` (índice preservado lá).

Registros preservados fora de `tmp-c13` em `docs/auditorias/historico-tmp-c13/`: consolidado dos 48 relatórios, índice das 979 evidências removidas (com sha256), `C4-FINAL-RECORD.md`, README, relatório final de implantação e a lista do HEAD. O conteúdo integral dos 166 arquivos resumidos abaixo permanece no histórico do git.


## (raiz) (67 arquivos, 2284 KB)

### `c0-baseline-ficha.json`
- Tipo: json · 18.2 KB
- Estrutura: meta: {task, branch, head, upstream, statusEntries, excludedFromStatus, originMain, localMain, …}; startedAt: string; server: {url, command, httpStatus}; environment: {browserProduct, browserRevision, browserUserAgent, runtime, domReady, blockedExternalRequests, blockedExamples, consoleErrors, …}; …

### `c0-baseline-ficha.md`
- Tipo: md · 4.8 KB
- # C.0 — Ficha de baseline técnico
- Seções: ## Identificação · ## Servidor e ambiente · ## SHA servido · ## Critérios · ## Veredito · ## Limitações
- • **SHA servido = HEAD:** PASS
- • | PASS | branch feat/app-layout-redesign; HEAD 95b92c6a = upstream 95b92c6a |
- • | PASS | working tree: 0 entradas |
- • | PASS | origin/main...HEAD = 0 84 |
- • | PASS | servidor local http://127.0.0.1:8000 respondeu HTTP 200 |

### `c0-baseline.cjs`
- Tipo: cjs · 14.0 KB
- (script sem comentário de cabeçalho)

### `c0-chromium.log`
- Tipo: log · 6.5 KB
- • [8270:8289:1120/210330.721599:ERROR:./../src/base/files/file_path_watcher_inotify.cc:925] Failed to read /proc/sys/fs/inotify/max_user_watches
- • [8279:8279:1120/210330.727726:ERROR:./../src/base/files/file_path_watcher_inotify.cc:925] Failed to read /proc/sys/fs/inotify/max_user_watches
- • [8280:8280:1120/210330.730762:ERROR:./../src/base/files/file_path_watcher_inotify.cc:925] Failed to read /proc/sys/fs/inotify/max_user_watches
- • [8270:8288:1120/210330.787347:ERROR:./../src/dbus/bus.cc:405] Failed to connect to the bus: Failed to connect to socket /data/data/com.termux/files/u…

### `c0-http-server.log`
- Tipo: log · 29.5 KB
- • Traceback (most recent call last):
- • File "<frozen runpy>", line 203, in _run_module_as_main
- • File "<frozen runpy>", line 88, in _run_code
- • File "/data/data/com.termux/files/usr/lib/python3.14/http/server.py", line 1432, in <module>

### `c1-ampliacao-chromium.log`
- Tipo: log · 6.4 KB
- • [25099:25099:1120/212401.540658:ERROR:./../src/base/files/file_path_watcher_inotify.cc:925] Failed to read /proc/sys/fs/inotify/max_user_watches
- • [25098:25098:1120/212401.540618:ERROR:./../src/base/files/file_path_watcher_inotify.cc:925] Failed to read /proc/sys/fs/inotify/max_user_watches
- • [25085:25103:1120/212401.656854:ERROR:./../src/base/files/file_path_watcher_inotify.cc:925] Failed to read /proc/sys/fs/inotify/max_user_watches
- • [25085:25107:1120/212401.662333:ERROR:./../src/dbus/bus.cc:405] Failed to connect to the bus: Failed to connect to socket /data/data/com.termux/files…

### `c1-ampliacao-http.log`
- Tipo: log · 1.3 KB
- • Traceback (most recent call last):
- • File "<frozen runpy>", line 203, in _run_module_as_main
- • File "<frozen runpy>", line 88, in _run_code
- • File "/data/data/com.termux/files/usr/lib/python3.14/http/server.py", line 1432, in <module>

### `c1-ampliacao.cjs`
- Tipo: cjs · 13.5 KB
- (script sem comentário de cabeçalho)

### `c1-ampliacao.json`
- Tipo: json · 131.6 KB
- Estrutura: task: string; startedAt: string; branch: string; head: string; views: array(11); breakpoints: array(42); themes: array(10); blockedExternal: array(13); consoleErrors: array(0); exceptions: array(0); browser: {protocolVersion, product, revision, userAgent, jsVersion}; domReady: boolean; viewCount: n…
- • status: {"domReady":true,"viewsTotal":11,"viewsWithMatchedRules":11,"nodeSamples":78,"nodesWithRules":78,"breakpointsSweep":42,"widthConditionsTotal":15,"widthConditio…

### `c1-auditoria-css.cjs`
- Tipo: cjs · 11.3 KB
- (script sem comentário de cabeçalho)

### `c1-auditoria-css.json`
- Tipo: json · 55.3 KB
- Estrutura: task: string; startedAt: string; branch: string; head: string; views: array(3); nodes: array(9); blockedExternal: array(13); consoleErrors: array(0); exceptions: array(0); limitations: array(3); browser: {protocolVersion, product, revision, userAgent, jsVersion}; domReady: boolean; cssOrder: {expec…

### `c1-chromium.log`
- Tipo: log · 6.4 KB
- • [21278:21294:1120/211848.036381:ERROR:./../src/dbus/bus.cc:405] Failed to connect to the bus: Failed to connect to socket /data/data/com.termux/files…
- • [21278:21294:1120/211848.036619:ERROR:./../src/dbus/bus.cc:405] Failed to connect to the bus: Could not parse server address: Unknown address type (e…
- • [21278:21294:1120/211848.080632:ERROR:./../src/dbus/bus.cc:405] Failed to connect to the bus: Failed to connect to socket /data/data/com.termux/files…
- • [21287:21287:1120/211848.081083:ERROR:./../src/base/files/file_path_watcher_inotify.cc:925] Failed to read /proc/sys/fs/inotify/max_user_watches

### `c1-http-server.log`
- Tipo: log · 1.3 KB
- • Traceback (most recent call last):
- • File "<frozen runpy>", line 203, in _run_module_as_main
- • File "<frozen runpy>", line 88, in _run_code
- • File "/data/data/com.termux/files/usr/lib/python3.14/http/server.py", line 1432, in <module>

### `c1-relatorio.md`
- Tipo: md · 6.9 KB
- # C.1 — Auditoria de carregamento e cobertura CSS
- Seções: ## 1. Documentação de variáveis existente — resposta direta · ## 2. Carregamento CSS · ## 3. Tokens · ## 4. Breakpoints e comportamento responsivo · ## 5. DOM ↔ CSS (cobertura por tela) · ## 6. Conflitos/sobrescritas identificados · ## 7. Veredito por critério · ## 8. Evidências e limitações
- • **Ressalvas:** aliases removidos sobrevivem em `style/features.css.bak:103,944` (não carregado); a frase "coleta completa de consumidores d…
- • A primeira passada (9 seletores do shell/Início) permanece em `tmp-c13/c1-auditoria-css.json`; a cobertura completa está em `tmp-c13/c1-amp…
- • **Achado documental:** `themes.css:4-7` descreve corretamente a ordem das seis folhas `style/*.css`, mas "primeiro entre as folhas locais" …
- • | Existe documentação das variáveis desta branch | PASS |
- • | Inventário documentado confere com o código | PASS |

### `c2-chromium.log`
- Tipo: log · 6.3 KB
- • [7369:7369:1120/213809.991718:ERROR:./../src/base/files/file_path_watcher_inotify.cc:925] Failed to read /proc/sys/fs/inotify/max_user_watches
- • [7370:7370:1120/213809.991668:ERROR:./../src/base/files/file_path_watcher_inotify.cc:925] Failed to read /proc/sys/fs/inotify/max_user_watches
- • [7352:7380:1120/213810.089473:ERROR:./../src/base/files/file_path_watcher_inotify.cc:925] Failed to read /proc/sys/fs/inotify/max_user_watches
- • [7352:7382:1120/213810.092559:ERROR:./../src/dbus/bus.cc:405] Failed to connect to the bus: Failed to connect to socket /data/data/com.termux/files/u…

### `c2-http-server.log`
- Tipo: log · 1.3 KB
- • Traceback (most recent call last):
- • File "<frozen runpy>", line 203, in _run_module_as_main
- • File "<frozen runpy>", line 88, in _run_code
- • File "/data/data/com.termux/files/usr/lib/python3.14/http/server.py", line 1432, in <module>

### `c2-navegacao.cjs`
- Tipo: cjs · 11.8 KB
- (script sem comentário de cabeçalho)

### `c2-navegacao.json`
- Tipo: json · 26.1 KB
- Estrutura: task: string; startedAt: string; branch: string; head: string; bottomNav: array(5); drawer: array(12); persistence: array(2); desktop: array(7); blockedExternal: array(30); consoleErrors: array(0); exceptions: array(0); browser: {protocolVersion, product, revision, userAgent, jsVersion}; domReady: …
- • summary: {"bottomChecks":"5/5","drawerChecks":"12/12","persistenceChecks":"2/2","desktopChecks":"7/7","consoleErrors":0,"exceptions":0}

### `c3-chromium-claro.log`
- Tipo: log · 7.4 KB
- • [15672:15672:1120/214902.382783:ERROR:./../src/base/files/file_path_watcher_inotify.cc:925] Failed to read /proc/sys/fs/inotify/max_user_watches
- • [15673:15673:1120/214902.382782:ERROR:./../src/base/files/file_path_watcher_inotify.cc:925] Failed to read /proc/sys/fs/inotify/max_user_watches
- • [15661:15677:1120/214902.434577:ERROR:./../src/base/files/file_path_watcher_inotify.cc:925] Failed to read /proc/sys/fs/inotify/max_user_watches
- • [15661:15681:1120/214902.440106:ERROR:./../src/dbus/bus.cc:405] Failed to connect to the bus: Failed to connect to socket /data/data/com.termux/files…

### `c3-chromium-escuro.log`
- Tipo: log · 7.2 KB
- • [16867:16883:1120/215359.192494:ERROR:./../src/dbus/bus.cc:405] Failed to connect to the bus: Failed to connect to socket /data/data/com.termux/files…
- • [16867:16883:1120/215359.193497:ERROR:./../src/dbus/bus.cc:405] Failed to connect to the bus: Could not parse server address: Unknown address type (e…
- • [16867:16883:1120/215359.197574:ERROR:./../src/dbus/bus.cc:405] Failed to connect to the bus: Failed to connect to socket /data/data/com.termux/files…
- • [16867:16883:1120/215359.198216:ERROR:./../src/dbus/bus.cc:405] Failed to connect to the bus: Failed to connect to socket /data/data/com.termux/files…

### `c3-http-server.log`
- Tipo: log · 1.3 KB
- • Traceback (most recent call last):
- • File "<frozen runpy>", line 203, in _run_module_as_main
- • File "<frozen runpy>", line 88, in _run_code
- • File "/data/data/com.termux/files/usr/lib/python3.14/http/server.py", line 1432, in <module>

### `c4-accent-chromium.log`
- Tipo: log · 7.2 KB
- • [6962:6985:1121/103015.786445:ERROR:./../src/base/files/file_path_watcher_inotify.cc:925] Failed to read /proc/sys/fs/inotify/max_user_watches
- • [6962:6984:1121/103015.788185:ERROR:./../src/dbus/bus.cc:405] Failed to connect to the bus: Failed to connect to socket /data/data/com.termux/files/u…
- • [6975:6975:1121/103015.794323:ERROR:./../src/base/files/file_path_watcher_inotify.cc:925] Failed to read /proc/sys/fs/inotify/max_user_watches
- • [6976:6976:1121/103015.794322:ERROR:./../src/base/files/file_path_watcher_inotify.cc:925] Failed to read /proc/sys/fs/inotify/max_user_watches

### `c4-accent-coleta.cjs`
- Tipo: cjs · 15.7 KB
- (script sem comentário de cabeçalho)

### `c4-accent-http.log`
- Tipo: log · 19.4 KB
- • Traceback (most recent call last):
- • File "<frozen runpy>", line 203, in _run_module_as_main
- • File "<frozen runpy>", line 88, in _run_code
- • File "/data/data/com.termux/files/usr/lib/python3.14/http/server.py", line 1432, in <module>

### `c4-accent-relatorio.md`
- Tipo: md · 4.4 KB
- # C.4 — Coleta completa de consumidores de `--accent`
- Seções: ## 1. Escopo e definição · ## 2. Matriz executada · ## 3. Resultado por propriedade · ## 4. Regras vencedoras · ## 5. Integridade · ## 6. Comparação com o histórico · ## 7. Veredito · ## 8. Limitações e próximos passos
- • Foram capturadas declarações vencedoras candidatas em **5.724 / 7.388** registros (77,5%). Nos **1.664** restantes o CDP retornou `no-match…
- • | Coleta completa no HEAD atual | PASS |
- • | 660 estados coletados sem skip | PASS |
- • | 7.388 consumidores exatos registrados | PASS |
- • | Hash determinístico verificado | PASS |

### `c4-ci-e2e.log`
- Tipo: log · 959.1 KB
- • Smoke + Movimentações (QA) Set up job 2026-11-21T13:49:33.5065255Z Current runner version: '2.338.2'
- • Smoke + Movimentações (QA) Set up job 2026-11-21T13:49:33.5081593Z ##[group]Runner Image Provisioner
- • Smoke + Movimentações (QA) Set up job 2026-11-21T13:49:33.5082693Z Hosted Compute Agent
- • Smoke + Movimentações (QA) Set up job 2026-11-21T13:49:33.5083127Z Version: 20261111.635
- Contagem: PASS=5 FAIL=1

### `c4-control-validation.cjs`
- Tipo: cjs · 11.1 KB
- • C.4 - Validacao controlada do harness na aplicacao real
- • Versao: minimal sample validation with CDP CSS.getComputedStyleForNode
- • Apenas selecao de 16 elementos representativos + isAccentConsumer
- • Sem alteracao de CSS de producao

### `C4-FINAL-RECORD.md`
- Tipo: md · 6.7 KB
- # C.4 — Registro Final da Tentativa de Validação Controlada
- Seções: ## Data da execução: 2026-11-15 · ## Responsável: OpenCode (agente de automação) · ## Branch: feat/code-c4-integration (tentativa de integração); base: feat/app-navigation-redesign @ a5a915d · ## Commit base: a5a915d (retificação final R2.5.7) · ## Status Geral · ## O que foi Tentado · ## Principais Falhas Identificadas pela Auditoria Independente · ## Por que C.4 NÃO Pode Ser Considerada Aprovada Neste Momento · ## O que Permanece Validado · ## O Que Seria Necessário para C.4 Ficar APROVADA
- • **R2.5.7: APROVADA** — Retificação documental concluída, todos os artefatos técnicos validados, 36/36 consistência cruzada aprovada, `allHa…
- • 1. **Primeira tentativa (commit 7b585fa):** Script e relatório publicados, mas a auditoria independente identificou falhas críticas:
- • 2. **Tentativa de correção:** Tentativa subsequente de script corrigido que também falhou devido à complexidade das APIs CDP no ambiente Te…
- • ## Principais Falhas Identificadas pela Auditoria Independente
- • | C4-04 | O script não demonstrou execução do fluxo principal do harness aprovado. Importar funções do core não equivale a executar o harne…

### `c4-relatorio-tecnico.md`
- Tipo: md · 26.5 KB
- # RELATÓRIO TÉCNICO DE AUDITORIA C.4
- Seções: ## 1. Identificação · ## 2. Objetivo e escopo · ## 3. Metodologia · ## 4. Inventário de evidências · ### Amostra Selecionada (C.4 — 16 elementos) · ### Resultados por Categoria · ## 5. Achados · ### ID: C.4-F1 — Classificação de consumidores diretos de --accent · ### ID: C.4-F2 — Classificação de elementos derivados (hint classes) · ### ID: C.4-F3 — Classificação de elementos ocultos
- • - **Estado do working tree:** limpo (sem alterações pendentes)
- • - **Critérios de aprovação:** Cada amostra precisa possuir identificador único, localização na aplicação, seletor ou referência DOM, propri…
- • 1. Leitura integral do AGENTS.md vigente e do modelo de relatório de auditoria aprovado
- • 6. Tentativa de execução do fluxo real de inicialização e coleta contra a aplicação via CDP (conexão estabelecida, mas coleta completa não …
- • 9. Verificação da leitura de estilos computados e declarações vencedoras conforme o mecanismo implementado

### `CONSOLIDADO-NAO-CITADO.md`
- Tipo: md · 245.0 KB
- # Evidências consolidadas (não citadas)
- Seções: ## Índice · ## tmp-c13/c6-1/RELATORIO-C6-1-INICIO.md · ## 1. Resumo executivo · ## 2. HEAD, branch e baseline efetivo · ## 3. Endpoint e metodologia CDP · ### 3.1 Endpoint realmente disponível · ### 3.2 Mecanismo de conexão · ### 3.3 Autenticação e sessão QA · ### 3.4 Arquivos de execução · ## 4. Matriz de viewports e temas executados
- • - `tmp-c13/c6-2/complementar/testes/e2e-local-blocked.txt`
- • - **Limitação relevante:** não havia sessão QA real disponível. Os valores financeiros naturais eram vazios (`—`, `R$ 0,00`, “Nenhum pagame…
- • - `CODE_TEST_EMAIL` e `CODE_TEST_PASSWORD` não estão disponíveis.
- • - Estado vazio natural: `—`, `R$ 0,00` e “Nenhum pagamento pendente”.
- • - Resultado: **baseline capturado; estados dependentes de dados bloqueados pela ausência de sessão QA**.

### `d01-validacao-resultados.json`
- Tipo: json · 3.9 KB
- Estrutura: meta: {task, url, timestamp, browser, method}; summary: {total, pass, fail}; checks: array(13); consoleErrors: array(2); note: string
- • summary: {"total":13,"pass":13,"fail":0}

### `d01-validacao.cjs`
- Tipo: cjs · 9.8 KB
- • D-01 — Validação funcional real no navegador via CDP
- • BLOCK_MODE: aborta requisições externas (sem rede no Termux) para que o DOM carregue.
- • Usa Runtime.evaluate no contexto da página para inspecionar elementos DOM reais.
- • Injeta stub mínimo do Firebase ANTES dos scripts da página, para que o JS real

### `d02-validacao-resultados.json`
- Tipo: json · 2.9 KB
- Estrutura: meta: {task, url, timestamp, browser, method}; summary: {total, pass, fail}; checks: array(9); consoleErrors: array(1); note: string
- • summary: {"total":9,"pass":9,"fail":0}

### `d02-validacao.cjs`
- Tipo: cjs · 7.7 KB
- • D-02 — Validação funcional real: Entrada de Início no Drawer
- • Metodologia: docs/padroes/METODOLOGIA-VALIDACAO-NAVEGACAO-CDP.md
- • V1: botão existe no grupo principal do drawer
- • V2: abrir drawer (si disponível) e clicar Início

### `d03-validacao-resultados.json`
- Tipo: json · 2.4 KB
- Estrutura: meta: {task, url, timestamp, browser, method}; summary: {total, pass, fail}; checks: array(6); consoleErrors: array(1); note: string
- • summary: {"total":6,"pass":6,"fail":0}

### `d03-validacao.cjs`
- Tipo: cjs · 7.4 KB
- • D-03 — Validação funcional real: Próximo Pagamento em Início
- • Metodologia: docs/padroes/METODOLOGIA-VALIDACAO-NAVEGACAO-CDP.md
- • Dispara renderAdvancedDashboard via switchTab('inicio') — o caminho real
- • V4: sem IDs duplicados

### `d04-validacao-resultados.json`
- Tipo: json · 2.9 KB
- Estrutura: meta: {task, url, timestamp, browser, method, dados, injetado}; summary: {total, pass, fail}; checks: array(8); consoleErrors: array(1); note: string
- • summary: {"total":8,"pass":8,"fail":0}

### `d04-validacao.cjs`
- Tipo: cjs · 9.5 KB
- • D-04 — Validação funcional real: Resumo do Fluxo em Início
- • Metodologia: docs/padroes/METODOLOGIA-VALIDACAO-NAVEGACAO-CDP.md
- • Dados: Opção A (sintéticos determinísticos) — ver seção 5.1 da metodologia
- • === OPÇÃO A: injetar dados sintéticos determinísticos ===

### `d05-baseline-antes.json`
- Tipo: json · 13.2 KB
- Estrutura: meta: {task, phase, timestamp, app}; cenarios: array(4)

### `d05-baseline-depois.json`
- Tipo: json · 13.4 KB
- Estrutura: meta: {task, phase, timestamp, app}; cenarios: array(4)

### `d05-baseline.cjs`
- Tipo: cjs · 6.1 KB
- • D-05 — Baseline visual e estrutural da view Início (ANTES/DEPOIS do CSS)
- • Uso: node d05-baseline.cjs <antes|depois>
- • Metodologia: docs/padroes/METODOLOGIA-VALIDACAO-NAVEGACAO-CDP.md
- • O stub do Firebase nao completa o boot: oculta overlays de teste para expor a view

### `d05-validacao-resultados.json`
- Tipo: json · 5.9 KB
- Estrutura: meta: {task, url, timestamp, browser, method}; summary: {total, pass, fail}; checks: array(19); consoleErrors: array(1); baseline: {antes, depois, screenshots}; note: string
- • summary: {"total":19,"pass":19,"fail":0}

### `d05-validacao.cjs`
- Tipo: cjs · 7.2 KB
- • D-05 — Validação dos critérios de aceite + regressão das demais views
- • auto-fit com minmax(280px,1fr): n colunas = floor((largura+gap)/(280+gap)), min 1
- • Resumo visível em Início (D-04 + exceção D-05)
- • Regressão: demais views continuam funcionando

### `f0-inventario-baseline.json`
- Tipo: json · 35.2 KB
- Estrutura: fase: string; gerado_em_utc: string; branch: string; head: string; merge_base_origin_main: string; merge_base_main_local: string; total_arquivos: number; por_area: {auditorias/c4-v05-b/, padroes/, raiz de docs/}; por_extensao: {.cjs, .html, .json, .log, .md}; hash_manifestos_ou_soma: object; arquiv…

### `f0-mapeamento-referencias.json`
- Tipo: json · 174.0 KB
- Estrutura: fase: string; gerado_em_utc: string; observacao: string; total_arquivos_com_referencias: number; total_targets_referenciados: number; por_target: {docs/AUDITORIA-ARQUITETURA-AUTH-PERSISTENCIA.md, docs/AUDITORIA-GROQ-EXCLUSIVA.md, docs/AUDITORIA-IA-RESUMO.md, docs/AUDITORIA-VISUAL-MODAIS.md, docs/AU…

### `f0-relatorio.md`
- Tipo: md · 6.8 KB
- # Fase 0 — Congelamento e inventário do baseline
- Seções: ## 1. Identificação · ## 2. Baseline observado · ## 3. Inventário e hashes · ## 4. Referências mapeadas · ## 5. Pacote C.4 e manifestos · ## 6. Alterações realizadas · ## 7. Comandos executados (resumo) · ## 8. Verificações não executadas nesta fase · ## 9. Estado por critério da Fase 0 · ## 10. Riscos, limitações e próximo passo
- • | Responsável | agente de código (implementação); revisão independente **NÃO** realizada |
- • | Correções semânticas F1.1–F1.5 | NOT RUN | Dependem da confirmação do escopo após F0 |
- • | Movimentações `git mv` (F3) | NOT RUN | Fase posterior |
- • | Criação de `docs/README.md` (F4) | NOT RUN | Fase posterior |
- • | Validação de links e hashes C.4 (F5) | NOT RUN | Fase posterior |

### `f1.1-relatorio.md`
- Tipo: md · 3.9 KB
- # F1.1 — Semântica de IDs e contagem de asserções (R2.5.7)
- Seções: ## Escopo autorizado · ## Estado anterior observado · ## Recálculo executado (dados brutos, não copiados) · ## Alterações realizadas · ## Comandos e resultados · ## Verificações não executadas · ## Estado por critério · ## Riscos e limitações
- • **Identificação:** branch `feat/app-navigation-redesign` · HEAD antes/depois `23444f0a62f5e5c2b45eed0905442a6e6069ca44` · 20/11/2026 · exec…
- • | Status | 392 PASS, 0 FAIL, 1 BLOCKED (V32) |
- • - `RELATORIO-FINAL-R2-5-7.md`, seção 6.1: linha corrigida e tabela ampliada com as três unidades (registro de asserção, ID do caso, chave ú…
- • - Verificação final somente-leitura → 11/11 artefatos conformes; metadados históricos preservados.
- • Auditoria independente da R2.5.7 (F6); reexecução da suíte CDP (fora de escopo — planos R2.5.7 originais permanecem).

### `f1.2-relatorio.md`
- Tipo: md · 3.1 KB
- # F1.2 — Documento auxiliar da Fase B (`docs/NOTION_PHASE_B_CONTENT.md`)
- Seções: ## Escopo autorizado · ## Estado anterior observado · ## Verificação contra o código atual · ## Alterações realizadas · ## Comandos e resultados · ## Verificações não executadas · ## Estado por critério · ## Riscos e limitações
- • **Identificação:** branch `feat/app-navigation-redesign` · HEAD `23444f0a62f5e5c2b45eed0905442a6e6069ca44` · 20/11/2026 · execução por agen…
- • Confrontar cada afirmação do documento com HTML, JS, CSS e commits atuais; separar histórico de estado posterior; registrar D-01 a D-08 com…
- • - Seção "Ainda pendente" dizia: "D-06 a D-08: documentação — em execução".
- • - Tabela "Integrações concluídas": estendida a D-08, com coluna de commit e total de 55 verificações CDP PASS (0 FAIL).
- • - "Ainda pendente": item "D-06 a D-08 em execução" substituído por item sobre C.1–C.8 não concluídas.

### `f1.3-relatorio.md`
- Tipo: md · 3.8 KB
- # F1.3 — Auditoria e correção Groq
- Seções: ## Escopo autorizado · ## Estado anterior observado · ## Cronologia construída · ## Estado atual confirmado no código · ## Alterações realizadas · ## Comandos e resultados · ## Verificações não executadas · ## Estado por critério · ## Riscos e limitações
- • **Identificação:** branch `feat/app-navigation-redesign` · HEAD `23444f0` · 20/11/2026 · execução por agente de código; revisão independent…
- • - Ambos os documentos tinham nota histórica no topo, mas o primeiro trazia `## Status: CONCLUIDO` e "Fases executadas: 1 (Diagnóstico) — Ag…
- • - **Referências passivas remanescentes (registradas, não alteradas):** comentários em `worker/src/shared/validation.js:4`, `worker/src/fina…
- • - `CORRECOES-GROQ-EXCLUSIVO.md`: classificação como relatório de implementação/validação; cronologia diagnóstico → testes → remoção; arquit…
- • Reexecução dos 53 testes de IA (fora de escopo; funcionalidade removida); auditoria independente (F6).

### `f1.4-relatorio.md`
- Tipo: md · 3.4 KB
- # F1.4 — Arquitetura de IA e autenticação
- Seções: ## Escopo autorizado · ## Recortes identificados · ## Confronto com o código atual · ## Alterações realizadas · ## Comandos e resultados · ## Verificações não executadas · ## Estado por critério · ## Riscos e limitações
- • **Identificação:** branch `feat/app-navigation-redesign` · HEAD `23444f0` · 20/11/2026 · execução por agente de código; revisão independent…
- • - O resultado de CI `PASS=34 FAIL=0` citado no diagnóstico de auth é de 07/11/2026 e não foi reexecutado nesta reconciliação.
- • - `AUDITORIA-ARQUITETURA-AUTH-PERSISTENCIA.md`: parágrafo de relação com `REFATORACAO-AUTENTICACAO-RELATORIO.md` (`7f806e5`), separando ach…
- • Login/logout reais, sessão Firebase, sincronização Firestore ponta a ponta, reexecução do CI de 07/11, auditoria independente (F6).
- • | Data/branch/commit por auditoria | PASS |

### `f1.5-relatorio.md`
- Tipo: md · 3.2 KB
- # F1.5 — Documentos visuais, CSS e cobertura financeira
- Seções: ## Escopo autorizado · ## Estado anterior e classificação adotada · ## Verificação pontual no código · ## Alterações realizadas · ## Comandos e resultados · ## Verificações não executadas · ## Estado por critério · ## Riscos e limitações
- • **Identificação:** branch `feat/app-navigation-redesign` · HEAD `23444f0` · 20/11/2026 · execução por agente de código; revisão independent…
- • Execução das suítes E2E/segurança/worker; auditoria visual em navegador; coleta de consumidores `--accent`; auditoria independente (F6).
- • | Títulos, datas, escopos confirmados | PASS |
- • | Função de cada documento distinguida | PASS |
- • | Matriz não apresentada como cobertura vigente | PASS |

### `f2-f4-relatorio.md`
- Tipo: md · 4.0 KB
- # Fases 2–4 — Estrutura funcional, movimentação e índice
- Seções: ## Escopo autorizado · ## Estrutura-alvo executada · ## Movimentações (11 `git mv`, nomes preservados) · ## Referências atualizadas · ## Índice criado · ## Comandos e resultados · ## Estado por critério · ## Riscos e limitações
- • **Identificação:** branch `feat/app-navigation-redesign` · HEAD `23444f0` · 20/11/2026 · execução por agente de código; revisão independent…
- • `mkdir -p` para os destinos; 11 × `git mv`; varredura Python de referências; edições com `Edit`; `node --check` em `security.test.mjs` e `a…
- • | Git reconhece as movimentações (R) | PASS (11 renames) |
- • | Arquivos existem no destino | PASS |
- • | Nenhum ID/classe/arquivo renomeado | PASS |

### `f5-relatorio.md`
- Tipo: md · 4.2 KB
- # Fase 5 — Validação estrutural, documental e de integridade
- Seções: ## Resultado consolidado · ## 5.1 Integridade do repositório — PASS · ## 5.2 Links e referências · ## 5.3 Evidências C.4 · ## 5.4 Qualidade documental — PASS · ## Verificações não executadas · ## Estado por critério · ## Riscos e limitações
- • **Identificação:** branch `feat/app-navigation-redesign` · HEAD `23444f0` · 20/11/2026 · execução por agente de código; revisão independent…
- • **17 PASS / 0 FAIL / 2 BLOCKED** — evidência integral em `tmp-c13/f5-validacao-resultados.json`; script reprodutível em `tmp-c13/f5-validac…
- • ## 5.1 Integridade do repositório — PASS
- • - **PASS** — 34 links Markdown relativos verificados; **0 quebrados** em documentos movidos, índice e READMEs de raiz.
- • - **PASS** — 0 referências a caminhos antigos fora das evidências históricas `tmp-c13/`.

### `f5-security-test.log`
- Tipo: log · 3.7 KB
- • ✔ escopo: aceita o documento da própria conta QA (nome completo do Firestore) (11.116146ms)
- • ✔ escopo: recusa qualquer caminho fora de livrocaixa/{uid-qa} (2.378333ms)
- • ✔ escopo: uid vazio nunca libera caminho algum (0.963334ms)
- • ✔ docPathOf: normaliza resource name completo e caminho relativo (0.855677ms)

### `f5-validacao-resultados.json`
- Tipo: json · 4.8 KB
- Estrutura: executado_em_utc: string; branch: string; head: string; total: number; pass: number; fail: number; blocked: number; checks: array(19)
- • total: 19

### `f5-validacao.py`
- Tipo: py · 10.2 KB
- • --- A. integridade do repositorio ---
- • --- B. inventario / contagem ---
- • --- C. links Markdown relativos ---
- • --- D. referencias a caminhos antigos (fora do baseline) ---

### `f6-relatorio.md`
- Tipo: md · 2.8 KB
- # Fase 6 — Revisão independente
- Seções: ## Natureza da revisão · ## Veredito do revisor · ## Verificações reproduzidas pelo revisor · ## Limitações declaradas pelo revisor (NOT RUN) · ## Conclusão
- • # Fase 6 — Revisão independente
- • **APROVADA** — sem FAIL, sem regressões; os dois achados preexistentes permanecem BLOCKED e fora do escopo autorizado.
- • | Escopo do diff | PASS | Apenas `docs/`, READMEs, skill, `e2e/*`, `tmp-c13/`; zero mudança em `js/`, `style/`, `index.html`, `worker/`; `g…
- • | Contagem `docs/` | PASS | `git ls-tree ... HEAD -- docs | wc -l` = 155; `find` = 156; +1 `docs/README.md` |
- • | Renames | PASS | 11 entradas `R100` em `git diff --cached --name-status`; nomes preservados |

### `f7-auditoria-independente.md`
- Tipo: md · 2.7 KB
- # Auditoria independente — Fase 7
- Seções: ## Natureza · ## Veredito · ## Medições do revisor · ## Ressalvas do revisor (corrigidas pelo implementador após o veredito) · ## Limitações (NOT RUN — não convertidas em PASS) · ## Preservação
- • # Auditoria independente — Fase 7
- • **APROVADA.** Os dois BLOCKED da F5 estão resolvidos no estado corrente: 4 alvos reparados e 8 divergências de manifesto eliminadas, com in…
- • | Git/escopo/renames | PASS | Branch local = remota, 0 commits à frente, `git diff --check` limpo, 11 renames `R100`, nenhuma mudança em `j…
- • | Links | PASS | Varredura própria: 61 `.md`, 34 links relativos, **0 quebrados**; 4 alvos corrigidos existem |
- • | Manifestos | PASS | Recálculo direto: **74 declarados / 74 conferem / 0 divergem** em 8 manifestos; atenção ao manifesto R2.5 com caminho…

### `f7-recalcular-manifestos.py`
- Tipo: py · 2.6 KB
- (script sem comentário de cabeçalho)

### `f7-relatorio.md`
- Tipo: md · 4.2 KB
- # F7 — Correção dos itens BLOCKED (autorização do usuário, 20/11/2026)
- Seções: ## Escopo autorizado · ## Estado anterior (fato observado em F5) · ## Alterações realizadas · ### Links (4) · ### Manifestos (5) · ### Estado atual da branch · ## Comandos e resultados · ## Verificações não executadas · ## Estado por critério · ## Riscos e limitações
- • # F7 — Correção dos itens BLOCKED (autorização do usuário, 20/11/2026)
- • Corrigir os dois itens classificados como BLOCKED em F5: (1) 4 links relativos quebrados em índices do pacote C.4; (2) 8 divergências entre…
- • - `python3 tmp-c13/f7-validacao.py` → **12 PASS / 0 FAIL / 0 BLOCKED** (`tmp-c13/f7-validacao-resultados.json`).
- • - `node --test e2e/security/security.test.mjs` → **44/44 PASS** (`tmp-c13/f7-security-test.log`).
- • Auditoria visual, reexecução das validações CDP de D-01–D-05, suítes E2E/worker completas, links externos. Nenhuma nova auditoria independe…

### `f7-security-test.log`
- Tipo: log · 3.7 KB
- • ✔ escopo: aceita o documento da própria conta QA (nome completo do Firestore) (12.738907ms)
- • ✔ escopo: recusa qualquer caminho fora de livrocaixa/{uid-qa} (2.822083ms)
- • ✔ escopo: uid vazio nunca libera caminho algum (1.160417ms)
- • ✔ docPathOf: normaliza resource name completo e caminho relativo (1.099062ms)

### `f7-validacao-resultados.json`
- Tipo: json · 1.7 KB
- Estrutura: executado_em_utc: string; branch: string; head: string; total: number; pass: number; fail: number; blocked: number; checks: array(12)
- • total: 12

### `f7-validacao.py`
- Tipo: py · 6.9 KB
- (script sem comentário de cabeçalho)

### `INDICE-EVIDENCIAS.json`
- Tipo: json · 189.7 KB
- Estrutura: generatedAt: string; motivo: string; totalFiles: number; totalBytes: number; entries: array(979)

### `LISTA-ARQUIVOS-HEAD.txt`
- Tipo: txt · 44.3 KB
- • .github/scripts/eol-check.sh
- • .github/scripts/model-failed-alert.sh
- • .github/workflows/c4-r26.yml
- • .github/workflows/code-e2e.yml

### `README.md`
- Tipo: md · 3.8 KB
- # README — `tmp-c13/`
- Seções: ## Convenções de nomenclatura · ## Índice por área · ### Fase C6 — aba Início · ### Coletas e validações anteriores · ## Regras de uso · ## Como localizar informação
- • - `f0-*` a `f7-*` — inventários, validação de documentação e auditorias independentes.

### `RELATORIO-FINAL-IMPLANTACAO.md`
- Tipo: md · 6.2 KB
- # Relatório final — Correção documental e organização funcional de `docs/`
- Seções: ## 1. Identificação da tarefa e versão-base · ## 2. Objetivo, escopo e exclusões · ## 3. Inspeção inicial e dependências · ## 4. Diagnóstico dos problemas · ## 5. Implementação e justificativas · ## 6. Arquivos alterados, criados e removidos · ## 7. Validações executadas e resultados · ## 8. Revisão do diff · ## 9. Limitações e riscos · ## 10. Resultado da implementação
- • Corrigir inconsistências documentais e reorganizar `docs/` por função, preservando histórico, evidências e rastreabilidade. Foram executada…
- • - `NOTION_PHASE_B_CONTENT.md` citava HEAD antigo e D-06–D-08 como pendentes.
- • - Achados preexistentes (fora de escopo): 4 links quebrados em índices C.4; 8 divergências de manifesto em R2.5.1/R2.5.3.
- • - **F1.1:** corrigida a semântica em relatório/índice R2.5.7; manifesto regenerado pela rotina existente com metadados históricos preservad…
- • - **F1.2:** Phase B reconciliada com HEAD `23444f0`, D-01–D-08 com commits, aviso de que C.1–C.8 não foram concluídas.

## c6-1 (2 arquivos, 322 KB)

### `c6-1/audit-c6-inicio.cjs`
- Tipo: cjs · 33.1 KB
- (script sem comentário de cabeçalho)

### `c6-1/evidencias.json`
- Tipo: json · 289.2 KB
- Estrutura: meta: {geradoEm, head, branch, base, origin, mecanismo, endpoint, sessaoQA, …}; console: array(1); excecoes: array(0); indicadores: {C6_INICIO_01, C6_INICIO_07, C6_INICIO_09, C6_INICIO_02, C6_INICIO_03, C6_INICIO_04, C6_INICIO_05, C6_INICIO_06, …}; matriz: array(50); screenshots: array(56)

## c6-2 (25 arquivos, 727 KB)

### `c6-2/ajuste-hierarquia/ISOLAMENTO.json`
- Tipo: json · 0.9 KB
- Estrutura: inicio: {tab, headerDisplay, patrimonioDisplay, stripHidden, stripCards, inicioHealthCount, dashboardHealthCount, dashboardInicioMarkupCount, …}; caixa: {tab, headerDisplay, patrimonioDisplay, stripHidden, stripCards, inicioHealthCount, dashboardHealthCount, dashboardInicioMarkupCount, …}; dashboar…

### `c6-2/ajuste-hierarquia/prints/MATRIZ.md`
- Tipo: md · 7.9 KB
- # Ajuste de hierarquia — validação visual
- Seções: ## Evidências
- • | 320x720 | claro-1-oliva | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-2-verde | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-3-lima | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-4-terracota | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-5-laranja | PASS | PASS | PASS | AUSENTE | PASS | PASS |

### `c6-2/ajuste-hierarquia/RELATORIO.md`
- Tipo: md · 7.4 KB
- # C6-INICIO-02 — Ajuste da hierarquia visual e simplificação da Início
- Seções: ## 1. Identificação · ## 2. Diagnóstico da estrutura anterior · ## 3. Arquivos modificados e justificativas · ## 4. Reposicionamento do Patrimônio Total · ## 5. Espaçamentos ajustados · ## 6. Remoção do Resumo do Fluxo · ## 7. Detalhamento por instituição · ## 8. Preservação de Livro-Caixa e Visão Geral · ## 9. Validação visual · ## 10. Testes executados
- • O `.cashflow-mini-summary` foi removido somente de `#viewInicio`. A verificação prévia mostrou que ele continha apenas Entradas, Saídas e S…
- • - Resultado: 40/40 PASS para overflow, ordem cabeçalho→Patrimônio→faixa, ausência do Resumo, detalhamento recolhido e score visível.
- • | `node --check js/18-render-core.js` | PASS |
- • | `node --check e2e/smoke/inicio.spec.js` | PASS |
- • | `npm run code:syntax` | PASS |

### `c6-2/ajuste-hierarquia/testes/list.txt`
- Tipo: txt · 0.2 KB
- • npm notice run livro-caixa-code-qa@0.1.0 code:list
- • npm notice run node e2e/scripts/list-tests.cjs
- • npm notice run livro-caixa-code-qa@0.1.0 npx
- • npm notice run 'playwright' test --list --reporter=list

### `c6-2/complementacao-e2e/01-syntax.txt`
- Tipo: txt · 0.2 KB
- • npm notice run livro-caixa-code-qa@0.1.0 code:syntax
- • npm notice run node e2e/scripts/syntax-check.cjs
- • SINTAXE: OK (0 bloco(s) inline de index.html + 31 arquivo(s) .js)

### `c6-2/complementacao-e2e/02-list.txt`
- Tipo: txt · 0.2 KB
- • npm notice run livro-caixa-code-qa@0.1.0 code:list
- • npm notice run node e2e/scripts/list-tests.cjs
- • npm notice run livro-caixa-code-qa@0.1.0 npx
- • npm notice run 'playwright' test --list --reporter=list

### `c6-2/complementacao-e2e/diff-check.txt`
- Tipo: txt · 0.0 KB

### `c6-2/complementacao-e2e/full.txt`
- Tipo: txt · 0.3 KB
- • npm notice run livro-caixa-code-qa@0.1.0 code:test
- • npm notice run node e2e/scripts/run-code.cjs --code-report-strict
- • [C.O.D.E.] execução runId=local-bdfc25f9-315b-4c4f-8c1e-a6591ec6a147 tentativa=1 workflow=local
- • npm notice run livro-caixa-code-qa@0.1.0 npx

### `c6-2/complementacao-e2e/git-status.txt`
- Tipo: txt · 0.1 KB
- • M e2e/smoke/inicio.spec.js
- • ?? tmp-c13/c6-2/complementacao-e2e/

### `c6-2/complementacao-e2e/movimentacoes.txt`
- Tipo: txt · 0.4 KB
- • npm notice run livro-caixa-code-qa@0.1.0 code:movimentacoes
- • npm notice run node e2e/scripts/run-code.cjs -- --project=movimentacoes
- • [C.O.D.E.] execução runId=local-2d9b5552-15d1-4685-876d-2fe7b4794d84 tentativa=1 workflow=local
- • npm notice run livro-caixa-code-qa@0.1.0 npx

### `c6-2/complementacao-e2e/oracles.txt`
- Tipo: txt · 11.4 KB
- • npm notice run livro-caixa-code-qa@0.1.0 code:oracles
- • npm notice run node --test "e2e/oracles/*.test.mjs"
- • ✔ bank: initial é 0 quando ausente ou inválido (8.563073ms)
- • ✔ bank: initial retorna o valor numérico (3.758646ms)

### `c6-2/complementacao-e2e/RELATORIO.md`
- Tipo: md · 6.4 KB
- # C6-INICIO-02 — Complementação da cobertura E2E
- Seções: ## 1. Identificação · ## 2. Arquivos alterados · ## 3. Assertions novas · ## 4. Score financeiro · ## 5. Indicadores e cálculos reais · ## 6. Proteção da Visão Geral · ## 7. Comandos oficiais do C.O.D.E. executados · ## 8. Execução remota do novo teste · ## 9. Falhas, bloqueios e limitações · ## 10. Evidências
- • - **Commit/push/merge/release/deploy:** nenhum, conforme solicitado.
- • | `node --check e2e/smoke/inicio.spec.js` | PASS | saída direta |
- • | `npm run code:syntax` | PASS | `01-syntax.txt` |
- • | `npm run code:list` | BLOCKED — `playwright: not found` | `02-list.txt` |
- • | `npm run code:oracles` | PASS — 149/149 | `oracles.txt` |

### `c6-2/complementacao-e2e/security.txt`
- Tipo: txt · 8.0 KB
- • npm notice run livro-caixa-code-qa@0.1.0 code:security
- • npm notice run node --test "e2e/security/*.test.mjs"
- • ✔ identidade local: runId local-<uuid v4>, tentativa 1, workflow local (437.716719ms)
- • ✔ identidade CI: runId de dígitos, tentativa do GITHUB_RUN_ATTEMPT, workflow do CI (400.559114ms)

### `c6-2/complementacao-e2e/smoke.txt`
- Tipo: txt · 0.3 KB
- • npm notice run livro-caixa-code-qa@0.1.0 code:smoke
- • npm notice run node e2e/scripts/run-code.cjs -- --project=smoke
- • [C.O.D.E.] execução runId=local-faa265ab-312f-4eff-9b8d-3808c75a212a tentativa=1 workflow=local
- • npm notice run livro-caixa-code-qa@0.1.0 npx

### `c6-2/complementacao-e2e/test-diff.txt`
- Tipo: txt · 6.2 KB
- • diff --git a/e2e/smoke/inicio.spec.js b/e2e/smoke/inicio.spec.js
- • index dfd998e..a4c8ede 100644
- • --- a/e2e/smoke/inicio.spec.js
- • +++ b/e2e/smoke/inicio.spec.js

### `c6-2/complementar/antes/diagnosticos/DIAGNOSTICO-antes-block.json`
- Tipo: json · 255.0 KB
- Estrutura: round: string; iconMode: string; scope: string; combos: array(50); diagnostics: array(50); network: {requests, responses, failures, consoleErrors, exceptions}; generatedAt: string

### `c6-2/complementar/depois/diagnosticos/DIAGNOSTICO-depois-block.json`
- Tipo: json · 255.0 KB
- Estrutura: round: string; iconMode: string; scope: string; combos: array(50); diagnostics: array(50); network: {requests, responses, failures, consoleErrors, exceptions}; generatedAt: string

### `c6-2/complementar/diag-allow/diagnosticos/DIAGNOSTICO-diag-allow-allow.json`
- Tipo: json · 66.9 KB
- Estrutura: round: string; iconMode: string; scope: string; combos: array(2); diagnostics: array(2); network: {requests, responses, failures, consoleErrors, exceptions}; generatedAt: string

### `c6-2/complementar/diag-block/diagnosticos/DIAGNOSTICO-diag-block-block.json`
- Tipo: json · 27.8 KB
- Estrutura: round: string; iconMode: string; scope: string; combos: array(2); diagnostics: array(2); network: {requests, responses, failures, consoleErrors, exceptions}; generatedAt: string

### `c6-2/harness/inicio-visual-audit.cjs`
- Tipo: cjs · 17.8 KB
- (script sem comentário de cabeçalho)

### `c6-2/MATRIZ.md`
- Tipo: md · 8.8 KB
- # C6-INICIO-02 — matriz visual (Chromium headless + CDP)
- Seções: ## Consistência de layout por viewport (10 temas) · ## Evidências · ## Capturas completas
- • | 320x720 | light-1 | PASS | PASS | PASS |
- • | 320x720 | light-2 | PASS | PASS | PASS |
- • | 320x720 | light-3 | PASS | PASS | PASS |
- • | 320x720 | light-4 | PASS | PASS | PASS |
- • | 320x720 | light-5 | PASS | PASS | PASS |

### `c6-2/prints-temas/MATRIZ.md`
- Tipo: md · 2.3 KB
- # Prints da aba Início — um por tema
- Seções: ## Arquivos
- • | claro-1-oliva | PASS | PASS | PASS | #5F7A43 | #FFFEFA |
- • | claro-2-verde | PASS | PASS | PASS | #327957 | #FFFEFA |
- • | claro-3-lima | PASS | PASS | PASS | #40916C | #ffffff |
- • | claro-4-terracota | PASS | PASS | PASS | #C66F50 | #FFFDF8 |
- • | claro-5-laranja | PASS | PASS | PASS | #E85002 | #FFFFFF |

### `c6-2/saude-financeira/MATRIZ.md`
- Tipo: md · 1.8 KB
- # C6-INICIO-02 — Saúde Financeira (validação visual)
- Seções: ## Evidências
- • | 360x800-light-1 | PASS | PASS | 83.6562px 83.6719px 83.6562px | 240.7px | Entradas / Saídas / Resultado | R$ 4.200,00 / R$ 2.850,00 / R$ …
- • | 360x800-dark-1 | PASS | PASS | 83.6562px 83.6719px 83.6562px | 240.7px | Entradas / Saídas / Resultado | R$ 4.200,00 / R$ 2.850,00 / R$ 1…
- • | 390x844-light-1 | PASS | PASS | 93.6562px 93.6719px 93.6562px | 240.7px | Entradas / Saídas / Resultado | R$ 4.200,00 / R$ 2.850,00 / R$ …
- • | 390x844-dark-1 | PASS | PASS | 93.6562px 93.6719px 93.6562px | 240.7px | Entradas / Saídas / Resultado | R$ 4.200,00 / R$ 2.850,00 / R$ 1…
- • | 1280x800-light-1 | PASS | PASS | 154px 154px 154px | 233.9px | Entradas / Saídas / Resultado | R$ 4.200,00 / R$ 2.850,00 / R$ 1.350,00 |

### `c6-2/saude-financeira/RELATORIO.md`
- Tipo: md · 1.9 KB
- # C6-INICIO-02 — Saúde Financeira em superfície única
- Seções: ## Estado · ## Arquivos alterados · ## Validações executadas · ## Matriz visual · ## Limitações
- • | `node --check js/20-dashboard.js` | PASS |
- • | `git diff --check` | PASS |
- • | `npm run code:syntax` | PASS |
- • | `npm run code:oracles` | PASS — 149/149 |
- • | `npm run code:security` | PASS — 94/94 |

### `c6-2/SHA256-COMPLEMENTAR.sha256`
- Tipo: sha256 · 40.1 KB
- • 4b7a90d4b1e55bfcd6bc069e35a30d285bc91187c551c64641b394f59b0d076b complementar/antes/card-bancos/card-bancos-1280x800-dark-1.png 3945b90bf591803825fd9…

## c6-3 (40 arquivos, 1129 KB)

### `c6-3/diagnostico-pos-correcao.json`
- Tipo: json · 1.6 KB
- Estrutura: A05: {periodStorage, visaoGeral, dash, interpretacao}; A06: {inicio, caixa, interpretacao}; A07: {render1, render2, afterToggle}; A08: {counts}; P01_misto: {percent, status, flags}; P02: {cycle, prev, found, rows}

### `c6-3/diagnostico-pre-correcao.json`
- Tipo: json · 1.6 KB
- Estrutura: _origem: string; A05: {periodStorage, visaoGeral, dash}; A06: {inicio, caixa}; A07: {render1, render2, afterToggle}; A08: {counts}; P01_misto: {percent, status, flags}; P02: {cycle, prev, found, rows}

### `c6-3/evidencias-finais.json`
- Tipo: json · 0.9 KB
- Estrutura: fonts: {320, 360, 390, 1280}; values: {}; prints: array(10)

### `c6-3/INDICE-EVIDENCIAS.md`
- Tipo: md · 5.9 KB
- # Índice de metodologia e evidências — C6-INICIO-03
- Seções: ## 1. Metodologia · ## 2. Resultados consolidados · ## 3. Evidências · ### Relatórios · ### Bloco de Orçamentos · ### Barra de navegação inferior · ### Testes · ## 4. Limitações
- • | Renderização do bloco | PASS | 53%, R$ 2.670,00 / R$ 5.000,00 / R$ 2.330,00 no fixture CDP. |
- • | Prioridade de categorias | PASS | 105% Excedido, 80% Atenção, 64% Normal; quarta categoria excluída do topo. |
- • | Percentual acima de 100% | PASS | Texto 105%, `data-real-percent=105.00`, `aria-valuenow=100`. |
- • | Estado vazio | PASS | Mensagem “Você ainda não tem orçamentos...”, sem percentual e sem barras. |
- • | Limite zero | PASS | Mensagem “Defina limites...”, sem percentual e sem barras. |

### `c6-3/nav-uniformizada.json`
- Tipo: json · 0.5 KB
- Estrutura: 320: {gaps, activeW, pill, overflow}; 360: {gaps, activeW, pill, overflow}; 390: {gaps, activeW, pill, overflow}

### `c6-3/refinamento-visual/corrigido/prints/MATRIZ.md`
- Tipo: md · 8.4 KB
- # Ajuste de hierarquia — validação visual
- Seções: ## Evidências
- • | 320x720 | claro-1-oliva | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-2-verde | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-3-lima | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-4-terracota | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-5-laranja | PASS | PASS | PASS | AUSENTE | PASS | PASS |

### `c6-3/refinamento-visual/corrigido2/prints/MATRIZ.md`
- Tipo: md · 8.5 KB
- # Ajuste de hierarquia — validação visual
- Seções: ## Evidências
- • | 320x720 | claro-1-oliva | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-2-verde | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-3-lima | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-4-terracota | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-5-laranja | PASS | PASS | PASS | AUSENTE | PASS | PASS |

### `c6-3/refinamento-visual/corrigido3/prints/MATRIZ.md`
- Tipo: md · 8.5 KB
- # Ajuste de hierarquia — validação visual
- Seções: ## Evidências
- • | 320x720 | claro-1-oliva | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-2-verde | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-3-lima | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-4-terracota | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-5-laranja | PASS | PASS | PASS | AUSENTE | PASS | PASS |

### `c6-3/refinamento-visual/corrigido4/prints/MATRIZ.md`
- Tipo: md · 8.6 KB
- # C6-INICIO-03B — matriz visual final da correção
- Seções: ## Evidências
- • | 320x720 | claro-1-oliva | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-2-verde | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-3-lima | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-4-terracota | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-5-laranja | PASS | PASS | PASS | AUSENTE | PASS | PASS |

### `c6-3/refinamento-visual/depois/prints/MATRIZ.md`
- Tipo: md · 8.3 KB
- # Ajuste de hierarquia — validação visual
- Seções: ## Evidências
- • | 320x720 | claro-1-oliva | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-2-verde | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-3-lima | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-4-terracota | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-5-laranja | PASS | PASS | PASS | AUSENTE | PASS | PASS |

### `c6-3/refinamento-visual/ISOLAMENTO.json`
- Tipo: json · 1.0 KB
- Estrutura: inicio: {tab, headerDisplay, patrimonioDisplay, stripHidden, stripCards, inicioHealthCount, dashboardHealthCount, dashboardInicioMarkupCount, …}; caixa: {tab, headerDisplay, patrimonioDisplay, stripHidden, stripCards, inicioHealthCount, dashboardHealthCount, dashboardInicioMarkupCount, …}; dashboar…

### `c6-3/refinamento-visual/metricas/contraste-antes.json`
- Tipo: json · 57.9 KB
- Estrutura: label: string; rows: array(10)

### `c6-3/refinamento-visual/metricas/contraste-corrigido.json`
- Tipo: json · 59.5 KB
- Estrutura: label: string; rows: array(10)

### `c6-3/refinamento-visual/metricas/contraste-corrigido2.json`
- Tipo: json · 59.3 KB
- Estrutura: label: string; rows: array(10)

### `c6-3/refinamento-visual/metricas/contraste-corrigido3.json`
- Tipo: json · 59.9 KB
- Estrutura: label: string; rows: array(10)

### `c6-3/refinamento-visual/metricas/contraste-corrigido4.json`
- Tipo: json · 59.9 KB
- Estrutura: label: string; rows: array(10)

### `c6-3/refinamento-visual/metricas/contraste-depois.json`
- Tipo: json · 59.2 KB
- Estrutura: label: string; rows: array(10)

### `c6-3/refinamento-visual/metricas/contraste-profundo.json`
- Tipo: json · 61.1 KB
- Estrutura: label: string; rows: array(10)

### `c6-3/refinamento-visual/MINI-TEMA-FINAL.json`
- Tipo: json · 1.6 KB
- Estrutura: before: {tab, darkMode, lightTheme, darkTheme, lightButtons, darkButtons, lightPressed, darkPressed, …}; light: {tab, darkMode, lightTheme, darkTheme, lightButtons, darkButtons, lightPressed, darkPressed, …}; dark: {tab, darkMode, lightTheme, darkTheme, lightButtons, darkButtons, lightPressed, dark…

### `c6-3/refinamento-visual/MINI-TEMA.json`
- Tipo: json · 1.6 KB
- Estrutura: before: {tab, darkMode, lightTheme, darkTheme, lightButtons, darkButtons, lightPressed, darkPressed, …}; light: {tab, darkMode, lightTheme, darkTheme, lightButtons, darkButtons, lightPressed, darkPressed, …}; dark: {tab, darkMode, lightTheme, darkTheme, lightButtons, darkButtons, lightPressed, dark…

### `c6-3/refinamento-visual/profundo/fatos-cdp.json`
- Tipo: json · 3.1 KB
- Estrutura: lang: string; colorScheme: string; viewport: string; themeColor: string; skipLinks: array(0); overflowX: {html, body}; themeButtons: array(10); iconButtonsWithoutAria: number; divRoleButtonInInicio: number; keyStyles: {patrimonioLabelSize, patrimonioAmountSize, bankAmountTabular, headerH2TextWrap, …

### `c6-3/refinamento-visual/profundo/mini-tema.json`
- Tipo: json · 1.6 KB
- Estrutura: before: {tab, darkMode, lightTheme, darkTheme, lightButtons, darkButtons, lightPressed, darkPressed, …}; light: {tab, darkMode, lightTheme, darkTheme, lightButtons, darkButtons, lightPressed, darkPressed, …}; dark: {tab, darkMode, lightTheme, darkTheme, lightButtons, darkButtons, lightPressed, dark…

### `c6-3/refinamento-visual/profundo/prints/MATRIZ.md`
- Tipo: md · 8.4 KB
- # Ajuste de hierarquia — validação visual
- Seções: ## Evidências
- • | 320x720 | claro-1-oliva | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-2-verde | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-3-lima | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-4-terracota | PASS | PASS | PASS | AUSENTE | PASS | PASS |
- • | 320x720 | claro-5-laranja | PASS | PASS | PASS | AUSENTE | PASS | PASS |

### `c6-3/refinamento-visual/profundo/ui-craft-audit.json`
- Tipo: json · 161.0 KB
- Estrutura: summary: {files, blocking, warn, slop, info, slopIndex, slopBand, uniqueColors, …}; findings: array(579)
- • summary: {"files":6,"blocking":10,"warn":529,"slop":31,"info":9,"slopIndex":79,"slopBand":"is the default","uniqueColors":174,"uniqueSpacings":124,"fonts":["plus jakart…

### `c6-3/refinamento-visual/profundo/ui-craft-score.json`
- Tipo: json · 1.1 KB
- Estrutura: total: number; cappedTotal: number; slopIndex: number; slopBand: string; band: string; dimensions: {Floor, System, Craft, Originality, Content}; summary: {files, blocking, warn, slop, info, slopIndex, slopBand, uniqueColors, …}
- • summary: {"files":6,"blocking":10,"warn":529,"slop":31,"info":9,"slopIndex":79,"slopBand":"is the default","uniqueColors":174,"uniqueSpacings":124,"fonts":["plus jakart…
- • total: 10

### `c6-3/refinamento-visual/RELATORIO-CORRECAO.md`
- Tipo: md · 8.1 KB
- # C6-INICIO-03B — Correção de superfícies, contraste e identidade dos temas
- Seções: ## 1. HEAD e estado · ## 2. Diagnóstico das alterações anteriores · ## 3. Tokens e mudanças por tema · ## 4. Contraste e superfícies · ## 5. Ajustes adicionais solicitados · ## 6. Validação visual · ## 7. Testes · ## 8. Skills e limitações · ## 9. Veredito
- • - **Estado desta revisão pós-auditoria:** alterações pendentes em `style/features.css`, `e2e/smoke/inicio.spec.js`, `.opencode/skills/anti-…
- • 1. Cards de saldo e Saúde Financeira passaram a usar `color-mix(in srgb, var(--paper-2) 72%, var(--accent-subtle))`. Isso injetou 28% da co…
- • 2. Patrimônio Total passou a usar gradiente integral `--surface-accent → --accent` (claro) e `--surface-accent → --accent-subtle` (escuro),…
- • - Seletor corrigido para `body.dark-mode[data-tab="inicio"]`.
- • - Verde não foi considerado aprovado; todos os cinco temas foram tratados pela mesma redução de saturação.

### `c6-3/refinamento-visual/RELATORIO.md`
- Tipo: md · 10.0 KB
- # C6-INICIO-03 — Refinamento visual, tipografia e tokens semânticos
- Seções: ## 1. Identificação · ## 2. Diagnóstico dos tokens existentes · ### Superfícies · ### Tipografia · ### Cores semânticas · ### Inconsistências encontradas · ## 3. Mapeamento aplicado aos componentes da Início · ## 4. Comparação com os cards do Livro-Caixa · ## 5. Contraste e legibilidade · ## 6. Tipografia e espaçamento interno
- • A posição, a ordem, a composição da grade, os componentes removidos/preservados e o DOM da aba Início permanecem exatamente como no SHA apr…
- • - Antes do ajuste: rótulos entre 9–11px, valor do Patrimônio em 22px, valores dos cards em 18–32px conforme viewport.
- • Na Início, o Patrimônio Total passou a reproduzir o mesmo tratamento do card total, sem tocar em `.balance-card.total` global. Os cards de …
- • - Resultado: 40/40 PASS para overflow, ordem, ausência do Resumo do Fluxo, detalhamento recolhido, score visível e hierarquia preservada.
- • | `git diff --check` | PASS |

### `c6-3/refinamento-visual/skills/avoid-ai-design.json`
- Tipo: json · 8.1 KB
- Estrutura: tool: string; version: string; scanned: number; summary: {P0, P1, P2, total}; stacks: {index.html, style/features.css, style/themes.css, style/base.css, style/layout.css}; findings: array(20)
- • summary: {"P0":1,"P1":14,"P2":5,"total":20}

### `c6-3/refinamento-visual/skills/ui-craft-audit.json`
- Tipo: json · 259.6 KB
- Estrutura: summary: {files, blocking, warn, slop, info, slopIndex, slopBand, uniqueColors, …}; findings: array(1029)
- • summary: {"files":121,"blocking":16,"warn":792,"slop":212,"info":9,"slopIndex":51,"slopBand":"is the default","uniqueColors":889,"uniqueSpacings":140,"fonts":["ibm plex…

### `c6-3/refinamento-visual/skills/ui-craft-inicio-audit.json`
- Tipo: json · 161.0 KB
- Estrutura: summary: {files, blocking, warn, slop, info, slopIndex, slopBand, uniqueColors, …}; findings: array(579)
- • summary: {"files":6,"blocking":10,"warn":529,"slop":31,"info":9,"slopIndex":79,"slopBand":"is the default","uniqueColors":174,"uniqueSpacings":124,"fonts":["plus jakart…

### `c6-3/refinamento-visual/skills/ui-craft-inicio-score.json`
- Tipo: json · 1.1 KB
- Estrutura: total: number; cappedTotal: number; slopIndex: number; slopBand: string; band: string; dimensions: {Floor, System, Craft, Originality, Content}; summary: {files, blocking, warn, slop, info, slopIndex, slopBand, uniqueColors, …}
- • summary: {"files":6,"blocking":10,"warn":529,"slop":31,"info":9,"slopIndex":79,"slopBand":"is the default","uniqueColors":174,"uniqueSpacings":124,"fonts":["plus jakart…
- • total: 10

### `c6-3/refinamento-visual/skills/ui-craft-score.json`
- Tipo: json · 0.6 KB
- Estrutura: status: string; reason: string; validAlternative: string; fullRepositoryAudit: {files, blocking, warn, slop, info, slopIndex, slopBand}; targetedInicioAudit: {files, blocking, warn, slop, info, slopIndex, slopBand}; interpretation: string
- • status: "REPLACED"

### `c6-3/refinamento-visual/testes-correcao/list.txt`
- Tipo: txt · 0.2 KB
- • npm notice run livro-caixa-code-qa@0.1.0 code:list
- • npm notice run node e2e/scripts/list-tests.cjs
- • npm notice run livro-caixa-code-qa@0.1.0 npx
- • npm notice run 'playwright' test --list --reporter=list

### `c6-3/refinamento-visual/testes/list.txt`
- Tipo: txt · 0.2 KB
- • npm notice run livro-caixa-code-qa@0.1.0 code:list
- • npm notice run node e2e/scripts/list-tests.cjs
- • npm notice run livro-caixa-code-qa@0.1.0 npx
- • npm notice run 'playwright' test --list --reporter=list

### `c6-3/RELATORIO-AUDITORIA-C6-INICIO-03.md`
- Tipo: md · 4.4 KB
- # Relatório técnico de auditoria — C6-INICIO-03
- Seções: ## 1. Objetivo · ## 2. Fatos observados · ## 3. Classificação · ## 4. Hipóteses não confirmadas · ## 5. Limitações · ## 6. Veredito
- • - `renderBalances()` (`js/18-render-core.js:760`) reescreve o `#balanceStrip` compartilhado e altera sua forma conforme a aba (`:790`).
- • - Auditoria é interna; não houve auditoria independente.

### `c6-3/RELATORIO-IMPLEMENTACAO-C6-03-ORCAMENTOS.md`
- Tipo: md · 7.4 KB
- # Relatório de implementação — C6-INICIO-03 / Orçamentos na Início
- Seções: ## 1. Objetivo e escopo · ## 2. Diagnóstico pré-implementação · ## 3. Implementação · ## 4. Arquivos alterados/criados · ## 5. Validações · ## 6. Revisão do diff · ## 7. Limitações e riscos · ## 8. Resultado
- • **Destino da ação aprovado:** abrir modal existente `#panelOrcamento` via `openBudgetModal()`.
- • - Ajuste posterior na BNI: botão ativo deixou de crescer (`flex:0 1 auto`) e a barra passou a distribuir o espaço com `justify-content:spac…
- • | `node --check` nos JS alterados | PASS | Sem erro de sintaxe. |
- • | `npm run code:syntax` | PASS | `SINTAXE: OK (0 bloco(s) inline de index.html + 31 arquivo(s) .js)`. |
- • | `npm run code:oracles` | PASS | 149 testes, 149 pass, 0 fail. |

### `c6-3/RELATORIO-RESOLUCAO-C6-INICIO-03.md`
- Tipo: md · 11.7 KB
- # Relatório de resolução — C6-INICIO-03
- Seções: ## 1. Metodologia · ## 2. Diagnóstico A-05 a A-08 · ### A-05 — `dashFilters.period` · ### A-06 — `patrimonySparkVisible` · ### A-07 — `markBudgetAlertShown()` · ### A-08 — `render()` / `switchTabOriginal()` · ## 3. Diagnóstico P-01 — status geral · ## 4. Diagnóstico P-02 — contrato temporal dos orçamentos · ## 5. Arquivos alterados · ## 6. Testes e resultados
- • 3. Rastreamento estático de A-05 a A-08 e P-01/P-02 por três agentes de exploração independentes.
- • > O skill `auditoria` não carregou neste ambiente (`ripgrep execution failed`); a auditoria foi conduzida manualmente com exploração estáti…
- • - **Evidência pré-correção:** render 1 exibia “Limite ultrapassado” e gravava a chave; render 2 e após alternância mostravam apenas “Fluxo …
- • - **Problema confirmado:** `tier` era calculado somente por `spent / planned` agregado (`js/18-render-core.js:3331`), enquanto categorias e…
- • - **Correção aplicada:** o status geral passa a adotar a categoria mais grave entre todas as rows de `dashBudgetRows()`, usando os mesmos l…

### `c6-3/validacao-acessibilidade-grafico.json`
- Tipo: json · 3.0 KB
- Estrutura: 3m: {label, describedBy, entries, text, hiddenStyle, emptyAttr}; 6m: {label, describedBy, entries, text, hiddenStyle, emptyAttr}; 1y: {label, describedBy, entries, text, hiddenStyle, emptyAttr}; emptyAX: {status, text}; emptyAfterShow: {label, describedBy, entries, text, hiddenStyle, emptyAttr}

### `c6-3/validacao-c6-03.json`
- Tipo: json · 4.1 KB
- Estrutura: injected: {cycle, start}; initial: {tab, hostCount, summaryCount, actionCount, progressbars, empty, cycle, percent, …}; modalOpen: boolean; overviewBefore: {health, inicioBlocks}; afterSwitch: {tab, hostCount, summaryCount, actionCount, progressbars, empty, cycle, percent, …}; overviewAfter: {healt…

### `c6-3/validacao-estado-vazio-ciclo.json`
- Tipo: json · 0.6 KB
- Estrutura: cycle: string; previous: string; semOrcamento: {empty, message, percent, bars}; soAntigo: {empty, message, percent, bars}; zeroCicloAtual: {empty, message, percent, bars}; valorPositivo: {empty, message, percent, bars}

## c6-4 (9 arquivos, 50 KB)

### `c6-4/auditoria/auditoria-c6-04.json`
- Tipo: json · 18.3 KB
- Estrutura: 320: {viewport, cards, cardsSameRow, patrimonio, evolution, fixed, navButtons, navWhiteSpace, …}; 360: {viewport, cards, cardsSameRow, patrimonio, evolution, fixed, navButtons, navWhiteSpace, …}; 390: {viewport, cards, cardsSameRow, patrimonio, evolution, fixed, navButtons, navWhiteSpace, …}; 1280:…

### `c6-4/auditoria/fixed-bottom-390.json`
- Tipo: json · 0.3 KB
- Estrutura: viewport: string; scrollY: number; maxScroll: number; overlap: {main > .inicio-patrimonio, main > .inicio-patrimony-evolution, #viewInicio .advanced-dashboard-card, #viewInicio .dashboard-next-payment-card}

### `c6-4/finalizacao/bottom-spacing-map.json`
- Tipo: json · 1.9 KB
- Estrutura: finalidade: string; metodo: string; mobile-390: {todas-as-abas, conteudo_no_tail, regras}; desktop-1280: {inicio, outras-abas, regras}

### `c6-4/finalizacao/dom-ciclo-vida.json`
- Tipo: json · 3.8 KB
- Estrutura: initial: {tab, inicioSectionCount, inicioSectionVisible, inicioAmount, stripTotalCount, stripTotalVisible, stripTotalAmount, stripLabels, …}; cycles: array(6); breakdownAfterClick: {hidden, tab}

### `c6-4/finalizacao/fab-alignment.json`
- Tipo: json · 1.7 KB
- Estrutura: finalidade: string; metodo: string; resultado: {sobreposicao, topo, fimDoScroll, profile, dashboard}; ponto_de_atencao: string; alinhamento_interno: {metodo, inicio, caixa, dashboard, conclusao}
- • resultado: {"sobreposicao":"Nenhuma em nenhum viewport/estado (FAB x nav = 0; FAB x busca = 0).","topo":{"bottomCss":"96px","gapFAB_Nav":"14px","gapFAB_Busca":"21px","ini…

### `c6-4/finalizacao/finalizacao-c6-02.json`
- Tipo: json · 20.2 KB
- Estrutura: 320: {viewport, cards, cardsSameRow, patrimonio, evolution, fixed, navButtons, navWhiteSpace, …}; 360: {viewport, cards, cardsSameRow, patrimonio, evolution, fixed, navButtons, navWhiteSpace, …}; 390: {viewport, cards, cardsSameRow, patrimonio, evolution, fixed, navButtons, navWhiteSpace, …}; 1280:…

### `c6-4/finalizacao/prints/manifest.json`
- Tipo: json · 1.4 KB
- Estrutura: array(10)

### `c6-4/finalizacao/reload-correcao.json`
- Tipo: json · 0.9 KB
- Estrutura: defeito: string; causa: string; correcao: string; antes: {preferencia, forced, visible, chart, boxEmpty, expanded}; depois: {preferencia, forced, visible, chart, boxEmpty, expanded}; validacao: {metodo, preferencias_testadas, resultado}

### `c6-4/prints/manifest.json`
- Tipo: json · 1.5 KB
- Estrutura: array(10)

## c6-5 (1 arquivos, 1 KB)

### `c6-5/INDICE-EVIDENCIAS.md`
- Tipo: md · 0.9 KB
- # Índice de evidências — C6-INICIO-05
- Seções: ## Relatório · ## Evidência CDP · ## Testes escritos · ## Limitações
- • - Playwright local: BLOCKED (`Unsupported platform: android`, `playwright: not found`).
- • - C.O.D.E., Firebase real e auditoria independente: NOT RUN.

## c6-6 (5 arquivos, 22 KB)

### `c6-6/cascata-css.json`
- Tipo: json · 7.1 KB
- Estrutura: light: {359, 360, 600, 601, 680, 681, 1024}; dark: {390, 600}

### `c6-6/cascata-share.json`
- Tipo: json · 3.7 KB
- Estrutura: light: {390, 600, 681}; dark: {390, 600, 681}

### `c6-6/INDICE-EVIDENCIAS.md`
- Tipo: md · 0.8 KB
- # Índice de evidências — C6-INICIO-06
- Seções: ## Evidências · ## Validações
- • - `git diff --check`: PASS.
- • - `npm run code:syntax`: PASS.
- • - Playwright local: BLOCKED (`Unsupported platform: android`).
- • - C.O.D.E./auditoria independente: NOT RUN.

### `c6-6/MD-RENOMEAR-MESCLAR.md`
- Tipo: md · 3.9 KB
- # Candidatos a renomeação/consolidação de `.md`
- Seções: ## Baixo risco — bons candidatos · ## Médio risco — exigem atualizar índices/referências · ## Alto risco — não recomendar por conveniência · ## Observação sobre `.md` órfãos

### `c6-6/RELATORIO-AUDITORIA-C6-INICIO-06.md`
- Tipo: md · 6.6 KB
- # RELATÓRIO TÉCNICO DE AUDITORIA — C6-INICIO-06
- Seções: ## 1. Identificação · ## 2. Metodologia · ## 3. Achados e correções · ### C06-R01 — conflito de breakpoint em `#balanceStrip` · ### C06-R02 — padding redundante nos cards da Início · ### C06-R03 — regras repetidas · ## 4. Evidências CDP após correção · ### 4.1 Colunas e espaçamento · ### 4.2 Cards e canvas · ### 4.3 `.balance-share` (sonda temporária via CDP)
- • > Auditoria e correção pontual da cascata CSS da Início. Não é auditoria independente.
- • ## 3. Achados e correções
- • | `git diff --check` | PASS | Sem erros. |
- • | `npm run code:syntax` | PASS | `SINTAXE: OK (0 bloco(s) inline de index.html + 31 arquivo(s) .js)`. |
- • | `npm run code:oracles` | PASS | 149/149. |

## c6-9 (4 arquivos, 80 KB)

### `c6-9/c9-resultados-v1.json`
- Tipo: json · 28.0 KB
- Estrutura: initial: {active, focus, ctrl, box, canvas, dataText, dataEntries, empty, …}; focus: array(19); C09_01: {control, select, notTrapped, refocusedControl}; C09_02: {before, afterEnter1, afterEnter2}; C09_03: {before, afterSpace1, afterSpace2}; C09_04: {caixa, inicio}; C09_05: array(3); C09_06: {noHist…

### `c6-9/c9-resultados.json`
- Tipo: json · 42.4 KB
- Estrutura: initial: {active, focus, ctrl, box, canvas, dataText, dataEntries, empty, …}; focus: array(19); C09_01: {control, select, notTrapped, refocusedControl}; C09_02: {before, afterEnter1, afterEnter2}; C09_03: {before, afterSpace1, afterSpace2}; C09_04: {caixa, inicio}; C09_05: array(3); C09_06: {noHist…

### `c6-9/cdp-c9.mjs`
- Tipo: mjs · 8.6 KB
- (script sem comentário de cabeçalho)

### `c6-9/INDICE-EVIDENCIAS.md`
- Tipo: md · 1.1 KB
- # Índice de evidências — C6-INICIO-09
- Seções: ## Relatório · ## Script e resultados · ## Screenshots · ## Status dos cenários · ## Limitações
- • - C09-01: PASS com evidência corrigida (`solid 2px`, offset 3px, `:focus-visible=true`).
- • - C09-02 a C09-05: PASS.
- • - C09-06: PASS automático; leitor de tela real BLOCKED.
- • - C09-07: PASS com evidência corrigida (6 transições reais, contagens 1–6).

## c6-final (6 arquivos, 38 KB)

### `c6-final/CODE-relatorio-2026-11-28.md`
- Tipo: md · 19.6 KB
- # C.O.D.E. — RELATÓRIO
- Seções: ## QA ENVIRONMENT · ## Resumo por suíte · ## Testes mais lentos (top 10) · ## Histórico de runs · ## Escopo da execução
- • | PASS | FAIL | BLOCKED | SKIPPED | FLAKY |
- • - Limpeza Firestore: PASS (17 doc(s))
- • - Exclusão da conta Auth: PASS
- • - Concluído em: 2026-11-28T21:30:01.211Z
- • | **PASS** | auth/qa.setup.js | provisiona sessão QA (login/criação autônoma) | 16s | |

### `c6-final/INDICE-EVIDENCIAS.md`
- Tipo: md · 2.0 KB
- # Índice de evidências — fechamento C6-INÍCIO
- Seções: ## Documentos do dossiê · ## Fontes consolidadas · ## Documentação correlata · ## Rodada consolidada executada
- • - C.O.D.E. único: **PASS** — 83/83, 0 falhas, 0 bloqueios, 0 flaky.
- • - Playwright local: **PASS** com `CODE_CHROMIUM_PATH` + `PLAYWRIGHT_BROWSERS_PATH`.
- • - Firebase QA efêmera: **PASS** (conta criada e excluída).
- • - Firebase dados reais: **NOT RUN**.
- • - Leitor de tela real: **BLOCKED**.

### `c6-final/last-run-meta.json`
- Tipo: json · 0.2 KB
- Estrutura: schemaVersion: string; mode: string; branch: string; sha: string; runId: string; date: string; pass: number; fail: number; blocked: number; skipped: number; flaky: number

### `c6-final/MATRIZ-INDICADORES-C6-INICIO.md`
- Tipo: md · 3.3 KB
- # Matriz de aceite — C6-INÍCIO
- Seções: ## Estados de validação
- • **Status geral dos indicadores:** individualmente tratados; C.O.D.E. único executado com 83/83 PASS; falta parecer independente final.
- • | C6-01 | Auditoria dinâmica inicial da Início | `82b9e1b` (histórico) | CONCLUÍDO COMO HISTÓRICO | `c6-1/RELATORIO-C6-1-INICIO.md`, `c6-1/…
- • | C6-02 | Composição visual da Início | `db5bdb9` | CONCLUÍDO NO ESCOPO | `c6-4/finalizacao/RELATORIO-FINALIZACAO-C6-INICIO-02.md`, `c6-4/f…
- • | C6-03 | Isolamento Início ↔ Visão Geral e Orçamentos | `de4ee7f`, `bdfb965`, `651c081` | CORRIGIDO NO ESCOPO | `c6-3/RELATORIO-RESOLUCAO-…
- • | C6-04 | Auditoria visual e hierarquia da Início | `db5bdb9` | CONCLUÍDA | `c6-4/auditoria/RELATORIO-AUDITORIA-C6-INICIO-04.md`, `c6-4/fin…

### `c6-final/NOTA-METADADOS-EXECUCAO.md`
- Tipo: md · 2.1 KB
- # Nota sobre metadados da run consolidada do C.O.D.E.
- Seções: ## Metadados gerados (não alterados) · ## Contexto reconstruído do Git · ## Conclusão sobre o SHA executado
- • "pass": 83,
- • "fail": 0,
- • "blocked": 0,
- • - `PASS=83 FAIL=0 BLOCKED=0 SKIPPED=0 FLAKY=0`.
- • Portanto, o resultado `83/83 PASS` é válido para o conteúdo publicado em `84ede85`, mas o SHA exato da árvore executada permanece **não reg…

### `c6-final/RELATORIO-FECHAMENTO-C6-INICIO.md`
- Tipo: md · 10.5 KB
- # DOSSIÊ DE FECHAMENTO CONSOLIDADO — C6-INÍCIO
- Seções: ## 1. Identificação · ## 2. Sequência acumulada · ## 3. Auditoria final do código acumulado · ### 3.1 Arquivos de produção alterados (`db5bdb9..HEAD`) · ### 3.2 Riscos arquiteturais avaliados · ## 4. Matriz consolidada dos indicadores · ## 5. Revisão de evidências e documentação · ## 6. Validações · ## 7. Regressões e pendências · ### Pendências herdadas
- • > Dossiê de fechamento com run consolidada do C.O.D.E. executada. Não é auditoria independente final.
- • | Acessibilidade | Estrutura aprovada em C6-05; dinâmica aprovada em C6-09 com ressalva de leitor de tela real. |
- • | C6-01 | Concluído como auditoria histórica. | Baseline `82b9e1b`; vários achados foram superados por C6-02..09. |
- • | C6-02 | Concluído no escopo de composição. | P-01 (topo) e P-03 (dados reais) permanecem; P-04 (Playwright) resolvido na run consolidada.…
- • | C6-04 | Concluída no escopo de composição. | Veredito INCONCLUSIVA aplicava-se ao SHA `9cc8e7c`; estado final registrado em `db5bdb9` e r…

## c6-vg03 (7 arquivos, 125 KB)

### `c6-vg03/INDICE-CAPTURAS-ROLAGEM.md`
- Tipo: md · 7.2 KB
- # C6-VISAOGERAL-03 — Índice das capturas de rolagem
- Seções: ## 1. Matriz capturada · ## 2. Condições e verificações · ## 3. Observações por tela · ### Visão Geral · ### Dashboard · ## 4. Classificação das observações · ### Defeitos ou condições reproduzíveis · ### Limitações do ambiente · ### Preferências estéticas ainda não decididas · ## 5. Estado

### `c6-vg03/INDICE-CAPTURAS.md`
- Tipo: md · 3.9 KB
- # C6-VISAOGERAL-03 — Índice de capturas reais
- Seções: ## 1. Conjunto capturado · ## 2. Condições da captura · ## 3. Observações iniciais nas capturas mobile claras · ## 4. Limitações · ## 5. Estado
- • - Todas as capturas passaram nas verificações de view ativa, dataset, modo e paleta.
- • Nenhuma alteração funcional foi feita. Nenhum bug foi corrigido. As capturas servem apenas para separar problemas comprovados de preferênci…

### `c6-vg03/INDICE-VG03-A-DEPOIS.md`
- Tipo: md · 4.1 KB
- # VG03-A — Índice das capturas pós-implementação
- Seções: ## 1. Matriz · ## 2. Verificações · ## 3. Comparação com o baseline · ## 4. Observações por posição · ## 5. Estado
- • - **Fundo mobile:** compromissos e avisos permanecem distintos; próximo pagamento alinhado ao acompanhamento sem deixar de ser um host inde…
- • - VG03-A não foi marcado como aprovado; aguarda auditoria independente.

### `c6-vg03/manifest-rolagem.json`
- Tipo: json · 40.1 KB
- Estrutura: meta: {geradoEm, headSha, branch, base, finalidade, metodologia, posicoes, capturasAnterioresPreservadas, …}; capturas: array(24)

### `c6-vg03/manifest-vg03-a-correcao.json`
- Tipo: json · 46.0 KB
- Estrutura: meta: {geradoEm, branch, base, shaBaseAnterior, commitImplementacao, commitEvidencias, headWorkingTree, cssSha256WorkingTree, …}; capturas: array(44)

### `c6-vg03/manifest-vg03-a-depois.json`
- Tipo: json · 16.6 KB
- Estrutura: meta: {geradoEm, headSha, branch, base, finalidade, metodologia, telas, viewId, …}; capturas: array(12)

### `c6-vg03/manifest.json`
- Tipo: json · 7.4 KB
- Estrutura: meta: {geradoEm, headSha, branch, base, finalidade, metodologia, ultimaAtualizacao}; capturas: array(8)
