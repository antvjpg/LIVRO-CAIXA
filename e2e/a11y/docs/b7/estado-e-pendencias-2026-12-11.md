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
