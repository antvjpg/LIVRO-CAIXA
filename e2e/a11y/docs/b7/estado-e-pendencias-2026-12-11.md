# A11Y / B7 — Alterações executadas e pendências

> Registro de 11/12/2026. Não concede `PASS` contratual, aprovação independente ou aceite humano.
> Branch `feat/code-accessibility`. As alterações abaixo foram executadas e mantidas.

## 1. Alterações executadas e mantidas

| Commit | Alteração | Evidência |
|---|---|---|
| `812787bd` | CFG-01: teste de evidências do workflow deixa de passar vazio; mutações internas | segurança 95/95 |
| `f2752401` | C01/C07: teste de integração no consumidor real do relatório | relatórios 3/3 |
| `6e7f0427` | C05/C10: schema por `outputType` vinculado à política central | A11Y (à época) |
| `f66dd36a` | B7: adaptador real axe-core + Playwright e job de runtime no CI | run `48823477928` |
| `b03001c8` | CI: `npm ci` no job de contrato (axe-core declarado) | run `48823477928` |
| `0e94661f` | Relatório A11Y minimizado (`render-report.cjs`) | A11Y 246/246 |
| `5cff20fd` | Publicação do relatório E2E sanitizado (`upload-artifact` v6 restrito) | run `48827734200`; artefato inspecionado |
| `313730b5` | Correção das 3 violações axe da Início | 0 violações em runtime local |
| `fe56d9b5` | Gate `--fail-on-violations` no runtime | run `48832692835` |
| `0a043dca` | Registro da evidência B7 | documental |
| `68da8e23` | C16/C14: ledger vinculado ao contexto do gate; incidente; exceção expirada | ledger 10/10 |
| `0dafad17` | Nomenclatura: `PASS` operacional → `REMOVIDO`/`OK` | helpers 45/45; segurança 95/95 |
| `84a9af9b` | C11: teste direto do contrato central de chave sensível | A11Y 250/250 |
| `19a7e53c` | Atualização do snapshot de testes para 250 | documental |
| `53dd70cb` | B7 autenticado com credenciais efêmeras já existentes | run `48840355049` |
| `772cbb73` | Registro da evidência autenticada | documental |
| `ecb5042e` | Contraste do label do card total em qualquer largura | amostragem de pixels: 8,24 (antes 1) |

## 2. Evidências verificadas

- **Local (última validação completa antes da correção de CSS):** A11Y 250/250; helpers/relatórios 45/45; segurança serial 95/95; `code:syntax` OK.
- **Contraste (CDP + amostragem de pixels):** h1 10,55; saudação 6,87; data 7,82; label do card total 8,24; chevron 15,90. Limite WCAG: 3 (texto grande) e 4,5 (demais).
- **CI nos respectivos SHAs:** `48823477928`, `48827679695`, `48827734200`, `48832692835`, `48832743291`, `48837186260`, `48837403939`, `48840355049` — aprovados.
- **Falha observada:** run `48845498958` (commit `ecb5042e`): `failure` no teste `[investimentos] › crud.spec.js:444 › 2. movimentações (crypto e RF), validações, rentabilidade e histórico auditário`, por timeout de 25 s esperando `#panelInvestMovement` fechar. A regra de CSS alterada não tem relação plausível; a causa ainda não foi determinada. **Não é contada como aprovada.**

## 3. Pendências posteriores

| Pendência | Motivo / dependência |
|---|---|
| Reexecutar o E2E no HEAD atual e classificar a falha de Investimentos | Pode ser flaky ou regressão; sem conclusão até nova execução |
| B7: varrer estados internos de cada aba | As 9 abas principais são percorridas pelo spec versionado (run 48885289513 aprovada); interações/estados internos e demais páginas seguem não cobertos |
| B7: manter runtime e gate de violações | Infra pronta no workflow A11Y |
| C03: persistência do manifesto | Exige decisão do proprietário sobre schema persistido |
| C15: retenção operacional | Agendador e storage externos reais não existem no ambiente |
| C01–C12, C14, C16: revisão independente | Parciais por cobertura universal/runtime; exigem terceiro |
| Aceite humano | Decisão do proprietário |

## 4. Limitações

- Runtime no Termux é indisponível para Playwright; a execução real ocorre no CI ubuntu.
- Medições de contraste no estado público com o overlay de login oculto apenas no diagnóstico.
- Nenhum estado `BLOCKED`, `NOT RUN` ou parcial foi convertido em `PASS`.

## 5. Atualização após reexecução (11/12/2026)

- **E2E reexecutado:** run `48848782403` no commit `7f93aae4`: **success**.
  - A falha de Investimentos da run `48845498958` **não se reproduziu**. Classificação: provável `FLAKY`; a causa não foi determinada e a falha não é declarada resolvida.
  - **Correção de 11/12/2026:** esta run executou o spec versionado de UMA aba (`inicio`). A versão multiaba existia apenas no working tree e não foi commitada até `aaf3c726`. A alegação anterior de "9 abas aprovadas" é retirada; a validação multiaba depende de nova run.
- **CI A11Y:** run `48848738978` no commit `7f93aae4`: aprovada.
- **Pendente ainda:** causa raiz do teste de Investimentos; validação CI do spec multiaba commitado em `aaf3c726`; demais interações/estados dentro de cada aba; C03/C15; revisão independente; aceite humano.

## Regressão de timing na varredura axe (12/12/2026)

- A remoção da espera fixa de 400 ms fez a run 48915114587 (`83eba0b4`) acusar 1 violação transitória de contraste no dashboard. A espera foi restaurada como mitigação; a substituição por condição observável segue pendente (REV-21).
- A mesma run voltou a falhar no CRUD de Investimentos, já intermitente; causa não determinada.

## Atualização 13/12/2026 (HEAD 08eae152)

**Cobertura multiaba (fato observado):** a especificação versionada `e2e/livro-caixa/smoke/a11y-runtime.spec.js` (commit `aaf3c726`, espera de estabilização `ce65e699`) percorre 9 abas (`inicio, caixa, dashboard, pockets, cards, invest, goals, receivables, profile`) com a conta QA efêmera autenticada (sessão criada pela UI, excluída no teardown), executa axe após cada navegação e anexa o resumo por aba; violações críticas/sérias em qualquer aba falham o teste. Última execução real: workflow C.O.D.E. E2E run `48972742672` (success) no SHA `2e3a1c4b`, com a linha `[smoke] › a11y-runtime.spec.js:20:1 › B7: abas autenticadas...` aprovada. Limitações: espera de 400 ms fixa após a troca de aba (não é estabilização baseada em conteúdo), sem `executionStatus` por aba no relatório (só o resumo axe), e a run evidenciada é anterior ao HEAD atual. O workflow `a11y.yml` (runtime) roda apenas `run-axe.cjs` na página inicial sem autenticação; a multiaba roda pelo `code-e2e.yml` (projeto smoke).

**Investimentos (crud.spec.js):** a falha da run `48845498958` (commit `ecb5042e`, teste 2, l. 473 → `saveCryptoMovement` resgate → `waitMovementPanelClosed` timeout 25 s) teve como último alerta "Informe uma cotação válida ou use o botão de cotação para buscá-la.", ou seja, o clique de salvamento atingiu o caminho de validação (`js/99-init.js:2666-2667`) e o painel permaneceu aberto por projeto (return antecipado), não por lentidão de persistência. Causa raiz do campo de cotação inválido NÃO confirmada: não há caminho de código que comprovadamente limpe `#imCotacao` entre o fill e o clique; a máscara (`js/10-state-utils.js:123-133`) reformata `530` → `R$ 5,30` e `readMoneyInput` lê `5,30` corretamente. Janela de corrida verificada: o handler de diálogo registra a mensagem antes de `dialog.accept()` (`e2e/helpers/app.cjs:8-13`), então o teste podia prosseguir com o alert ainda aberto (hipótese H1). Correção aplicada no spec: barreira `await page.evaluate(() => 0)` após cada `waitDialog` (sem `waitForTimeout`, sem aumentar timeout, sem alterar produção). Falta comprovar: valor de `#imCotacao` no instante do clique em execução completa de CI. Nenhum PASS.


## Matriz de cobertura — implementação técnica (16/12/2026)

As alterações abaixo ampliam a coleta B7 sem alterar componentes, estilos ou dados de produção. Achados de acessibilidade e responsividade são evidências; somente falhas operacionais/de integridade interrompem o cenário.

| Eixo | Implementação | Evidência esperada | Limite conhecido |
|---|---|---|---|
| 1. Estados internos e interações | Inventário não destrutivo de controles visíveis nas nove abas e três larguras, incluindo papel, tipo, nome acessível, expansão e estado inválido; até três disclosures semânticos por aba são acionados e restaurados em 1280 px | `matriz-cobertura-a11y.json` e seção de cobertura do HTML | O inventário não aciona ações destrutivas nem percorre todos os fluxos de cada controle; interações limitam-se a disclosures com aria-controls; estados internos não presentes permanecem não testados |
| 2. Loading/vazio/erro/sync/validação | Contagem de indicadores visíveis no DOM por aba/viewport e observação do overlay de sincronização | Campo `states` por aba/viewport | Estados transitórios não são forçados; zero observado não significa que o fluxo foi testado |
| 3. Drawer/modal responsivos | Varreduras axe autenticadas com drawer e modal abertos em 320, 768 e 1280 px | Seis cenários adicionais no resumo/HTML | Abertura/fechamento é verificada operacionalmente; a análise de foco do modal é registrada pela suíte de teclado |
| 4. Teclado/foco | Tab e Shift+Tab em cada uma das nove abas; contenção, Escape e retorno de foco no modal | `a11y-keyboard.json`, `a11y-modal-keyboard.json` e consolidação no HTML final | O probe de cada aba verifica amostra de foco, não uma sequência exaustiva de todos os controles |
| 5. Leitor de tela | Protocolo manual NVDA, TalkBack e VoiceOver incluído no relatório | Itens `MANUAL_REQUIRED` no HTML e JSON | Não há execução automatizada real de leitor de tela; nenhum desses itens recebe PASS |
| 6. Reduced motion e estabilização | Captura de animações/transições computadas sob `prefers-reduced-motion: reduce`; espera de navegação por condição e estabilidade do DOM em vez de sleep fixo | `matriz-responsiva.json` e seção Reduced Motion do HTML | A captura não decide sozinha se cada animação é inadequada; candidatos precisam de revisão. Não houve alteração CSS do produto |

### Arquivos alterados

- `e2e/livro-caixa/smoke/a11y-runtime.spec.js`: inventário por aba/viewport, seis varreduras adicionais de drawer/modal, reduced motion e estabilização observável.
- `e2e/livro-caixa/smoke/teclado-foco.spec.js`: probes nas nove abas, evidências do modal e reduced motion; achados não reprovam a execução.
- `e2e/a11y/core/render-html-report.cjs`: seções de cobertura, teclado, reduced motion, overflow e validação manual de leitor de tela.
- `e2e/a11y/tests/render-html-report.test.cjs`: cobertura dos novos blocos do HTML.
- `.github/workflows/a11y.yml`: execução serial dos cenários B7 e publicação dos artefatos.

### Critérios de interpretação

- `VIOLATION`/achado, overflow, ausência de foco visível, falha de contenção e candidato de movimento são resultados da auditoria; não devem reprovar a run.
- Falha de sessão QA, navegação, coleta axe, criação/leitura de artefatos ou integridade do cenário pode reprovar a execução.
- `OBSERVED` significa que o DOM foi inspecionado naquele instante; não equivale a validação funcional do estado.
- Leitor de tela permanece `MANUAL_REQUIRED`.
- **Validação realizada nesta etapa:** sintaxe JavaScript dos quatro arquivos alterados foi verificada por compilação (`new Function`) sem execução; o renderer HTML foi exercitado com dados sintéticos e os oito blocos esperados foram encontrados. **Ainda pendente:** suíte Node `code:a11y`, testes Playwright B7 e pipeline. Nenhuma pipeline foi disparada manualmente; a consulta de status no GitLab retornou 403. A implementação não é declarada aprovada até a execução dos testes e revisão dos artefatos reais.
