# C.O.D.E. — RELATÓRIO
Modo de execução: UNKNOWN

Gerado: 2026-11-28 21:30 · Specs: 83

Duração da execução (E2E): **25m 00s**
Início: 2026-11-28 21:05:26 UTC → Fim: 2026-11-28 21:30:26 UTC

| PASS | FAIL | BLOCKED | SKIPPED | FLAKY |
|---:|---:|---:|---:|---:|
| 83 | 0 | 0 | 0 | 0 |

## QA ENVIRONMENT

- Modo da identidade: ephemeral
- Conta QA (mascarada): code-***@livrocaixa.test
- UID (mascarado): 98da…Pu03
- Criada pelo C.O.D.E.: SIM
- Limpeza Firestore: PASS (17 doc(s))
- Exclusão da conta Auth: PASS
- Run: local-…e86c
- Concluído em: 2026-11-28T21:30:01.211Z
- Arquivo de identidade remanescente: NÃO

---

| Classe | Suíte | Teste | Tempo | Detalhe |
|---|---|---|---:|---|
| **PASS** | auth/qa.setup.js | provisiona sessão QA (login/criação autônoma) | 16s |  |
| **PASS** | smoke/auth-diagnostic.spec.js › Login — console técnico de diagnóstico | abre e fecha o diagnóstico pela tela de login | 7s |  |
| **PASS** | smoke/inicio-orcamentos.spec.js › Início — bloco de Orçamentos | calcula totais, prioriza categorias e mantém percentual real acima de 100% | 8s |  |
| **PASS** | smoke/inicio-orcamentos.spec.js › Início — bloco de Orçamentos | atualiza após alteração de dados sem duplicar renderização | 8s |  |
| **PASS** | smoke/inicio-orcamentos.spec.js › Início — bloco de Orçamentos | status geral reflete a categoria mais grave | 9s |  |
| **PASS** | smoke/inicio-orcamentos.spec.js › Início — bloco de Orçamentos | alertas da Visão Geral não são consumidos por renderizações repetidas | 11s |  |
| **PASS** | smoke/inicio-orcamentos.spec.js › Início — bloco de Orçamentos | orçamento selecionado respeita o ciclo financeiro atual | 9s |  |
| **PASS** | smoke/inicio-orcamentos.spec.js › Início — bloco de Orçamentos | exibe estado vazio e estado de limite zero sem percentuais fictícios | 9s |  |
| **PASS** | smoke/inicio-orcamentos.spec.js › Início — bloco de Orçamentos | ação existente abre o modal de orçamentos por clique e teclado | 10s |  |
| **PASS** | smoke/inicio-orcamentos.spec.js › Início — bloco de Orçamentos | alternância com Visão Geral preserva o bloco e não duplica listeners | 15s |  |
| **PASS** | smoke/inicio-orcamentos.spec.js › Início — bloco de Orçamentos | responsividade sem overflow nem sobreposição em quatro viewports | 10s |  |
| **PASS** | smoke/inicio.spec.js › Início — navegação e renderização | abre a sessão QA e renderiza a aba Início | 33s |  |
| **PASS** | smoke/inicio.spec.js › Início — navegação e renderização | FAB global abre novo lançamento na aba Início | 11s |  |
| **PASS** | smoke/smoke.spec.js › Smoke — aplicação operacional | abre, valida sessão QA e acessa a Visão Geral | 11s |  |
| **PASS** | movimentacoes/movimentacao.spec.js › Movimentações — criação, saldo e persistência | entrada de 1.000 e saída de 250: UI × oracle × Firestore | 35s |  |
| **PASS** | orcamento/orcamento.spec.js › Orçamento — UX finalizada | criar orçamento → persistir → reload → manter valor | 19s |  |
| **PASS** | orcamento/orcamento.spec.js › Orçamento — UX finalizada | editar orçamento → alterar limite → persistir | 18s |  |
| **PASS** | orcamento/orcamento.spec.js › Orçamento — UX finalizada | excluir orçamento (limpar campo) → persistir → reload → campo vazio | 23s |  |
| **PASS** | orcamento/orcamento.spec.js › Orçamento — UX finalizada | status textual sem emoji no label da categoria (Normal/Atenção/Excedido) | 11s |  |
| **PASS** | orcamento/orcamento.spec.js › Orçamento — UX finalizada | Dashboard: orçamento exibe badge textual + barra de progresso | 8s |  |
| **PASS** | orcamento/orcamento.spec.js › Orçamento — UX finalizada | tema claro e escuro: cores de status legíveis | 11s |  |
| **PASS** | orcamento/orcamento.spec.js › Orçamento — UX finalizada | viewport mobile ≤600px: grid 1 coluna + status visível | 10s |  |
| **PASS** | orcamento/orcamento.spec.js › Orçamento — UX finalizada | troca de conta: orçamentos isolados por conta | 29s |  |
| **PASS** | c4/cdp-session.spec.js › R2 — quinta retificação técnica | R2: Cenário A — sucesso, limpeza verificada e rejeição pós-detach comprovada | 8s |  |
| **PASS** | c4/cdp-session.spec.js › R2 — quinta retificação técnica | R2: Cenário B — exceção sentinela preservada, cleanup e rejeição pós-detach | 9s |  |
| **PASS** | c4/cdp-session.spec.js › R2 — quinta retificação técnica | R2: Cenário C — timeout controlado via AbortController, cleanup e rejeição pós-detach | 23s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — prova vertical: probeState via CDPSession do Playwright | executa probeState() do núcleo R2.5.6 com sessão CDP criada exclusivamente pelo Playwright | 9s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-B: eventos CDP no adaptador Playwright | inscreve consoleAPICalled e exceptionThrown em session.on com payload íntegro e remoção idempotente | 0s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-B: eventos CDP no adaptador Playwright | rejeita sessão sem API de eventos e usa removeListener() quando off() estiver ausente | 0s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-C: contrato do harness R2.5.7 ↔ adaptador Playwright | expõe os cinco domínios com os métodos exigidos pelo harness R2.5.7 e pelo núcleo R2.5.6 | 0s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-C: contrato do harness R2.5.7 ↔ adaptador Playwright | encaminha comandos e parâmetros e preserva retornos e erros | 0s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-C: contrato do harness R2.5.7 ↔ adaptador Playwright | assinaturas de listeners no formato R2.5.7: ({ type, args }) e ({ exceptionDetails }) | 0s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-C: contrato do harness R2.5.7 ↔ adaptador Playwright | contrato Playwright: sem transporte CRI, sem conexão própria e sem encerramento implícito | 0s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-C: contrato do harness R2.5.7 ↔ adaptador Playwright | bootstrap Playwright injeta domínios explicitamente no núcleo e mantém a sessão com o Playwright | 0s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-C: contrato do harness R2.5.7 ↔ adaptador Playwright | reusa resolveNodeIds() do harness R2.5.7 real contra o adaptador (sem copiar o harness) | 0s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-D: ciclo de vida centralizado da CDPSession (runWithCdpSession) | 1. sucesso: uma criação, operação concluída e um detach | 0s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-D: ciclo de vida centralizado da CDPSession (runWithCdpSession) | 2. erro na operação: preserva a referência do operationError e executa detach uma vez | 0s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-D: ciclo de vida centralizado da CDPSession (runWithCdpSession) | 3. erro no cleanup: preserva cleanupError sem apagar operationError | 0s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-D: ciclo de vida centralizado da CDPSession (runWithCdpSession) | 4. context ausente: rejeita antes da criação | 0s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-D: ciclo de vida centralizado da CDPSession (runWithCdpSession) | 5. page ausente: rejeita antes da criação | 0s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-D: ciclo de vida centralizado da CDPSession (runWithCdpSession) | 6. operation inválida: rejeita com TypeError antes da criação | 0s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-D: ciclo de vida centralizado da CDPSession (runWithCdpSession) | 7. ownership: o adaptador não encerra a sessão | 0s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-D: ciclo de vida centralizado da CDPSession (runWithCdpSession) | 8. sem duplicidade: nenhuma segunda tentativa de detach pelo chamador | 0s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-E: integração real CDP ↔ adaptador ↔ bootstrap ↔ núcleo | integra sessão CDP real, bootstrap, núcleo R2.5.6 e eventos com detach único | 13s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-E: integração real CDP ↔ adaptador ↔ bootstrap ↔ núcleo | falha integrada com sessão real preserva erro sentinela e executa detach único | 8s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G4.1: paridade representativa do fluxo R2.5.7 via Playwright | reexecuta collectScript, resolveNodeIds e buildAuditRow em CDPSession real com isolamento Y/Z | 7s |  |
| **PASS** | c4/playwright-cdp-bridge.spec.js › C.4 — G4.1-R1: rastreabilidade individual das 393 asserções R2.5.7 | deriva 393 asserções, 134 IDs e classifica cada asserção individualmente | 0s |  |
| **PASS** | seguranca/regras-firestore.spec.js › Segurança — regras do Firestore em produção | dono acessa os próprios dados; conta alheia e anônimo são negados na leitura e na escrita | 2s |  |
| **PASS** | caixinhas/caixinhas.spec.js › Caixinhas — criação, saldo, progresso, persistência e exclusão | criação com validações, movimentações, saldo × oracle × Firestore e reload | 40s |  |
| **PASS** | caixinhas/caixinhas.spec.js › Caixinhas — criação, saldo, progresso, persistência e exclusão | editar caixinha: dados, progresso limitado a 100% e valor muito grande persistem | 24s |  |
| **PASS** | caixinhas/caixinhas.spec.js › Caixinhas — criação, saldo, progresso, persistência e exclusão | fechar modal sem salvar e reload durante operação não alteram o estado | 31s |  |
| **PASS** | caixinhas/caixinhas.spec.js › Caixinhas — criação, saldo, progresso, persistência e exclusão | exclusão remove interface, Firestore e histórico sem tocar em outros módulos | 27s |  |
| **PASS** | caixinhas/caixinhas.spec.js › Caixinhas — criação, saldo, progresso, persistência e exclusão | isolamento entre contas: caixinhas da conta A não aparecem na conta B | 21s |  |
| **PASS** | metas/metas.spec.js › Metas — criação, fontes, progresso, persistência e exclusão | criação com validações, progresso 0%/parcial, prazo, reload e Firestore | 35s |  |
| **PASS** | metas/metas.spec.js › Metas — criação, fontes, progresso, persistência e exclusão | integração com Conta: saldo da fonte, campo legado oculto e conflito de vínculo | 28s |  |
| **PASS** | metas/metas.spec.js › Metas — criação, fontes, progresso, persistência e exclusão | integração com Caixinha (aporte) e Investimento | 35s |  |
| **PASS** | metas/metas.spec.js › Metas — criação, fontes, progresso, persistência e exclusão | atingir o alvo: conclusão automática, reabertura e meta pausada | 45s |  |
| **PASS** | metas/metas.spec.js › Metas — criação, fontes, progresso, persistência e exclusão | edição persiste dados/status e cancelar não grava | 38s |  |
| **PASS** | metas/metas.spec.js › Metas — criação, fontes, progresso, persistência e exclusão | exclusão remove a meta sem tocar em Caixinha, conta ou lançamentos | 30s |  |
| **PASS** | metas/metas.spec.js › Metas — criação, fontes, progresso, persistência e exclusão | isolamento entre contas: metas da conta A não aparecem na conta B | 32s |  |
| **PASS** | metas/metas.spec.js › Metas — criação, fontes, progresso, persistência e exclusão | goal icon selector: opens, searches, selects and confirms | 20s |  |
| **PASS** | metas/metas.spec.js › Metas — criação, fontes, progresso, persistência e exclusão | goal icon selector: cancel preserves previous value | 17s |  |
| **PASS** | metas/metas.spec.js › Metas — criação, fontes, progresso, persistência e exclusão | goal icon selector: mandatory save and persistence after reload | 21s |  |
| **PASS** | metas/metas.spec.js › Metas — criação, fontes, progresso, persistência e exclusão | legacy goal icon: emoji record resolves through the real render flow | 23s |  |
| **PASS** | metas/metas.spec.js › Metas — criação, fontes, progresso, persistência e exclusão | legacy goal icon via Firestore: histórico carrega, normaliza e renderiza Tabler | 21s |  |
| **PASS** | categorias/categorias.spec.js › Categorias — CRUD, subcategorias e persistência | cria categoria, aparece na lista e persiste após reabrir | 21s |  |
| **PASS** | categorias/categorias.spec.js › Categorias — CRUD, subcategorias e persistência | edita categoria existente (renomeia) | 15s |  |
| **PASS** | categorias/categorias.spec.js › Categorias — CRUD, subcategorias e persistência | exclui categoria com confirmação | 13s |  |
| **PASS** | categorias/categorias.spec.js › Categorias — CRUD, subcategorias e persistência | adiciona subcategoria via popover, edita e exclui | 14s |  |
| **PASS** | categorias/categorias.spec.js › Categorias — CRUD, subcategorias e persistência | não duplica subcomcategoria com mesmo nome (case-insensitive) | 12s |  |
| **PASS** | categorias/categorias.spec.js › Categorias — CRUD, subcategorias e persistência | seletor Tabler: abre, seleciona ícone e o preview atualiza | 19s |  |
| **PASS** | categorias/categorias.spec.js › Categorias — CRUD, subcategorias e persistência | sugestão automática: nome da categoria sugere ícone Tabler válido | 13s |  |
| **PASS** | categorias/categorias.spec.js › Categorias — CRUD, subcategorias e persistência | persistência: categoria salva com ID Tabler e edita convertendo legado | 26s |  |
| **PASS** | categorias/categorias.spec.js › Categorias — CRUD, subcategorias e persistência | legacy category icon via Firestore: histórico carrega e renderiza Tabler sem reescrever o valor | 20s |  |
| **PASS** | investimentos/investimentos-agrupamento.spec.js › Investimentos — agrupamento por instituição | agrupamento: institution-card agrupa investimentos e preserva resumo | 11s |  |
| **PASS** | investimentos/investimentos-agrupamento.spec.js › Investimentos — agrupamento por instituição | agrupamento: sem investimentos não renderiza institution-card vazio | 8s |  |
| **PASS** | investimentos/investimentos-crud.spec.js › Investimentos — CRUD completo (serial) | 1. criação (4 tipos), validações, tripla conferência e persistência | 40s |  |
| **PASS** | investimentos/investimentos-crud.spec.js › Investimentos — CRUD completo (serial) | 2. movimentações (crypto e RF), validações, rentabilidade e histórico auditário | 58s |  |
| **PASS** | investimentos/investimentos-crud.spec.js › Investimentos — CRUD completo (serial) | 3. edição de ativo e movimentação, rentabilidade negativa, exclusões e valores grandes | 1m 39s |  |
| **PASS** | investimentos/investimentos-crud.spec.js › Investimentos — CRUD completo (serial) | 4. isolamento: conta B não enxerga ativos da conta A | 32s |  |
| **PASS** | investimentos/investimentos.spec.js › Investimentos — movimentações sem quantidade e conciliação de cripto | aviso de movimentações sem quantidade, saldo auditável em unidades e registro legado preservado | 56s |  |
| **PASS** | investimentos/investimentos.spec.js › Investimentos — movimentações sem quantidade e conciliação de cripto | conciliação: saldo informado vira lançamento de ajuste sem tocar nos demais ativos | 21s |  |
| **PASS** | investimentos/investimentos.spec.js › Investimentos — movimentações sem quantidade e conciliação de cripto | precisão de 8 casas e unidades no bloco de exportação de investimentos | 14s |  |

## Resumo por suíte

| Suíte | PASS | FAIL | BLOCKED | SKIPPED | FLAKY | Tempo |
|---|---:|---:|---:|---:|---:|---:|
| metas/metas.spec.js › Metas — criação, fontes, progresso, persistência e exclusão | 12 | 0 | 0 | 0 | 0 | 5m 52s |
| investimentos/investimentos-crud.spec.js › Investimentos — CRUD completo (serial) | 4 | 0 | 0 | 0 | 0 | 3m 51s |
| categorias/categorias.spec.js › Categorias — CRUD, subcategorias e persistência | 9 | 0 | 0 | 0 | 0 | 2m 38s |
| caixinhas/caixinhas.spec.js › Caixinhas — criação, saldo, progresso, persistência e exclusão | 5 | 0 | 0 | 0 | 0 | 2m 25s |
| orcamento/orcamento.spec.js › Orçamento — UX finalizada | 8 | 0 | 0 | 0 | 0 | 2m 13s |
| smoke/inicio-orcamentos.spec.js › Início — bloco de Orçamentos | 9 | 0 | 0 | 0 | 0 | 1m 33s |
| investimentos/investimentos.spec.js › Investimentos — movimentações sem quantidade e conciliação de cripto | 3 | 0 | 0 | 0 | 0 | 1m 33s |
| smoke/inicio.spec.js › Início — navegação e renderização | 2 | 0 | 0 | 0 | 0 | 44s |
| c4/cdp-session.spec.js › R2 — quinta retificação técnica | 3 | 0 | 0 | 0 | 0 | 41s |
| movimentacoes/movimentacao.spec.js › Movimentações — criação, saldo e persistência | 1 | 0 | 0 | 0 | 0 | 35s |
| c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-E: integração real CDP ↔ adaptador ↔ bootstrap ↔ núcleo | 2 | 0 | 0 | 0 | 0 | 21s |
| investimentos/investimentos-agrupamento.spec.js › Investimentos — agrupamento por instituição | 2 | 0 | 0 | 0 | 0 | 20s |
| auth/qa.setup.js | 1 | 0 | 0 | 0 | 0 | 16s |
| smoke/smoke.spec.js › Smoke — aplicação operacional | 1 | 0 | 0 | 0 | 0 | 11s |
| c4/playwright-cdp-bridge.spec.js › C.4 — prova vertical: probeState via CDPSession do Playwright | 1 | 0 | 0 | 0 | 0 | 9s |
| smoke/auth-diagnostic.spec.js › Login — console técnico de diagnóstico | 1 | 0 | 0 | 0 | 0 | 7s |
| c4/playwright-cdp-bridge.spec.js › C.4 — G4.1: paridade representativa do fluxo R2.5.7 via Playwright | 1 | 0 | 0 | 0 | 0 | 7s |
| seguranca/regras-firestore.spec.js › Segurança — regras do Firestore em produção | 1 | 0 | 0 | 0 | 0 | 2s |
| c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-C: contrato do harness R2.5.7 ↔ adaptador Playwright | 6 | 0 | 0 | 0 | 0 | 0s |
| c4/playwright-cdp-bridge.spec.js › C.4 — G4.1-R1: rastreabilidade individual das 393 asserções R2.5.7 | 1 | 0 | 0 | 0 | 0 | 0s |
| c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-D: ciclo de vida centralizado da CDPSession (runWithCdpSession) | 8 | 0 | 0 | 0 | 0 | 0s |
| c4/playwright-cdp-bridge.spec.js › C.4 — G3.1-B: eventos CDP no adaptador Playwright | 2 | 0 | 0 | 0 | 0 | 0s |

## Testes mais lentos (top 10)

- **PASS** 3. edição de ativo e movimentação, rentabilidade negativa, exclusões e valores grandes — 1m 39s
- **PASS** 2. movimentações (crypto e RF), validações, rentabilidade e histórico auditário — 58s
- **PASS** aviso de movimentações sem quantidade, saldo auditável em unidades e registro legado preservado — 56s
- **PASS** atingir o alvo: conclusão automática, reabertura e meta pausada — 45s
- **PASS** 1. criação (4 tipos), validações, tripla conferência e persistência — 40s
- **PASS** criação com validações, movimentações, saldo × oracle × Firestore e reload — 40s
- **PASS** edição persiste dados/status e cancelar não grava — 38s
- **PASS** integração com Caixinha (aporte) e Investimento — 35s
- **PASS** entrada de 1.000 e saída de 250: UI × oracle × Firestore — 35s
- **PASS** criação com validações, progresso 0%/parcial, prazo, reload e Firestore — 35s

## Histórico de runs

- Run anterior (2026-11-23): PASS=18 FAIL=0 BLOCKED=55 SKIPPED=0 FLAKY=0
- Delta: PASS +65 · FAIL ±0 · BLOCKED -55 · SKIPPED ±0 · FLAKY ±0

---

Classificação: PASS (ok) · FAIL (divergência/erro) · BLOCKED (não executou por
condição de ambiente/credenciais) · SKIPPED (pulado intencionalmente) · FLAKY
(falhou e passou na repetição — investigar estabilidade).
## Escopo da execução

Modo: UNKNOWN
Escopo: não foi possível confirmar o modo efetivo de execução.

