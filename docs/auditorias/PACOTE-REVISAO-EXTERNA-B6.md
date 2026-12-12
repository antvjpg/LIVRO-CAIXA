# Pacote de revisão externa independente — B6/B7 do A11Y

> Documento de 11/12/2026. Prepara a revisão externa exigida pelo contrato. **Não** é parecer independente, não é `PASS` contratual e não substitui o aceite do proprietário.
>
> Notion: índice `https://app.notion.com/p/42ccf6c0c0bd81a1beb0e8eb000eec2e`; B6 `https://app.notion.com/p/42fcf6c0c0bd81ce8a2cfae8c61715b9`; B7 `https://app.notion.com/p/433cf6c0c0bd817a802fe58e37bda2a3`.
> Repositório: `antvjpg/LIVRO-CAIXA`, branch `feat/code-accessibility`, HEAD de referência deste pacote `31853de4`.

## 1. Escopo para o revisor

- Módulo A11Y em `e2e/a11y/` (Core, Caller, adaptador axe, runner, store de evidências, testes e documentos B1–B7).
- Controles compartilhados em `e2e/helpers/` consumidos pelo A11Y: `sanitize.cjs`, `policy-vocabulary.cjs`, `artifact-policy.cjs`, `session-state.cjs`, `retention.cjs`, `retention-async.cjs`, `global-teardown.cjs`.
- Pipeline de relatório `e2e/reports/generate-report.cjs` e publicação restrita em `.github/workflows/{a11y,code-e2e}.yml`.
- Decisões registradas na B6: Q1–Q12 e decisões do proprietário de 10–11/12/2026.

**Fora do escopo:** código de produto (`js/`, `index.html` além dos ajustes A11Y já registrados), Worker, Firebase/Firestore remoto, C4/CDP, runtime B7 em estados autenticados profundos.

## 2. Critérios contratuais (C01–C16)

| Critério | Situação | Limite principal |
|---|---|---|
| C01 | PARCIAL | prova universal de caminhos; adaptador real |
| C02 | PARCIAL | cobertura de todos os identificadores |
| C03 | PARCIAL | schema do manifesto implementado; persistência no registro B5 segue decisão anterior |
| C04 | PARCIAL | prova universal de formatos/encodings |
| C05 | PARCIAL | sem produtores dos demais outputTypes |
| C06 | PARCIAL | headers/corpos; integração de runtime |
| C07 | PARCIAL | revisão independente das fronteiras |
| C08 | PARCIAL | sem consumidor de produção |
| C09 | PARCIAL | teardown real exercitado, cobertura de falhas pendente |
| C10 | PARCIAL | política completa de tipos/publicação |
| C11 | PARCIAL | falsos negativos não prováveis |
| C12 | PARCIAL | execução real do teardown |
| C13 | COMPROVADO no SHA | cada novo HEAD exige nova execução |
| C14 | PARCIAL | matriz Q12 aguarda aprovações humanas |
| C15 | BLOQUEADO | storage/agendador externos reais |
| C16 | PARCIAL | ledger sem consumidor de produção |

Detalhe por critério: `e2e/a11y/docs/b6/RASTREABILIDADE.md`.

## 3. Decisões do proprietário (não reabrir sem contradição técnica)

- Q1–Q12 registradas na B6; Q8 (retenção) e Q9 (publicação) com limites definidos.
- 11/12/2026: manifesto C03 como JSON separado no diretório da execução, retenção de 180 dias para a classe de proveniência (alterada para 30 em 12/12/2026); destino físico do artifact A11Y autorizado; P07 mantido sem `@axe-core/playwright`; revisão externa exigida; aceite humano concedido.

## 4. Evidência de CI (por SHA, não transferível)

| Run | SHA | Workflow | Resultado |
|---|---|---|---|
| `48837186260` | `19a7e53c` | C.O.D.E. A11Y | success |
| `48837403939` | `19a7e53c` | C.O.D.E. E2E | success |
| `48914309697` | `31853de4` | C.O.D.E. A11Y | success |
| `48885289513` | `879d4e80` | C.O.D.E. E2E | success (9 abas) |

Runs anteriores citados no registro permanecem válidos apenas para seus SHAs.

## 5. Evidência local (terminais)

- A11Y: `node --test "e2e/a11y/tests/*.test.cjs"`.
- Helpers/relatórios: `node --test e2e/helpers/*.test.cjs e2e/reports/*.test.cjs`.
- Segurança serial: `node --test --test-concurrency=1 "e2e/livro-caixa/security/*.test.mjs"`.
- Sintaxe: `npm run code:syntax`.
- Runtime axe: indisponível no Termux; executado no CI.

## 6. Limitações conhecidas

- Runtime Playwright impossível no Termux; evidência de navegador vem do CI.
- C15 depende de infraestrutura externa real; executor assíncrono e contrato de storage existem, sem ativação.
- C16 não tem consumidor de produto; não se cria consumidor artificial.
- Contraste nos demais temas claros e cancelamento físico seguem sem verificação.
- Revisões por subagentes foram feitas e aceitas pelo proprietário, mas não são terceiro externo.

## 7. Instruções ao revisor

1. Trabalhar em modo somente leitura (sem alterar branch, código, workflows ou dados).
2. Reproduzir os testes no ambiente disponível e registrar comandos/resultados.
3. Contestar as evidências: cada alegação deve apontar para código, teste, execução e limite de cobertura.
4. Verificar se algum estado não-PASS foi convertido em PASS ou se alguma aprovação foi atribuída indevidamente.
5. Não aceitar a conclusão do OpenCode como prova; reproduzir ou marcar como não verificado.

## 8. Relatório esperado do revisor

Escopo efetivamente revisado; critérios atendidos; critérios não atendidos; falhas identificadas; riscos não cobertos; divergências entre contrato e código; recomendações; conclusão independente.

## 9. Conflito de interesse

O revisor não deve validar conclusões do OpenCode nem do proprietário. Deve poder contradizer as evidências e reproduzir os testes. Revisores internos (agentes do OpenCode) não contam como externos.
