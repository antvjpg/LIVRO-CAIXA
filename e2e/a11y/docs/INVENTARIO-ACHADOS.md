# Inventário de Achados — A11Y

## 1. Objetivo

Registrar problemas, inconsistências, riscos, lacunas, oportunidades de melhoria e observações técnicas identificadas durante as auditorias A11Y.

Este documento é um inventário de investigação. O registro de um achado não significa autorização para refatoração, aprovação de uma solução ou conclusão de uma fase.

## 2. Diretrizes de registro

- Registrar evidências reais, sem presumir comportamentos.
- Identificar arquivos, funções, componentes e testes envolvidos.
- Diferenciar defeitos comprovados de hipóteses e melhorias.
- Não alterar estruturas que dependam do merge do redesign.
- Preservar soluções existentes que estejam corretas.
- Não remover achados sem justificativa e histórico.
- Não declarar correção validada sem evidência de teste. Status `Validado` significa correção implementada com evidência; achado apenas confirmado permanece `Identificado`.
- Registrar dependências e decisões humanas necessárias.

## 3. Resumo dos achados

| ID | Achado | Categoria | Prioridade | Status |
|---|---|---|---|---|
| A11Y-001 | Adapter criava/fechava Browser/Context/Page contra a fronteira Caller-owned | Defeito | Alta | Validado |
| A11Y-002 | Cobertura multiaba alegada sem spec versionado | Defeito | Alta | Validado |
| A11Y-003 | Evidência axe descartada sem aviso; destino sem vínculo C07/C10 | Risco | Alta | Correção local |
| A11Y-004 | Lifecycle/ownership/cleanup não governavam a execução; cancelamento físico | Lacuna | Alta | Correção local |
| A11Y-005 | Severidade divergente entre gates público e autenticado | Defeito | Média | Validado |
| A11Y-006 | Executor reutilizável sem allowlist de origem e política de redirect | Risco | Média | Correção local |
| A11Y-007 | Aprovações delegadas e revisões "independentes" sem identidade | Risco | Alta | Aguardando decisão |
| A11Y-008 | C13 histórica apresentada como evidência do HEAD | Defeito | Média | Validado |
| A11Y-009 | P07/@axe-core/playwright não reconciliado | Lacuna | Média | Aguardando decisão |
| A11Y-010 | Credencial de sessão QA em repouso | Risco | Alta | Validado |
| A11Y-011 | Contagens e documentos contraditórios | Defeito | Média | Correção local |
| A11Y-012 | Vocabulário duplicado com risco de deriva | Melhoria | Baixa | Correção local |
| A11Y-013 | Asserções no-PASS tautológicas | Melhoria | Baixa | Identificado |
| A11Y-014 | accessibilityScope aceito e ignorado pelo adapter | Defeito | Média | Validado |
| A11Y-015 | Normalizações silenciosas e tags vazias no executor | Risco | Baixa | Validado |
| A11Y-016 | Core retorna completed com accessibility null sem erro | Risco | Média | Aguardando decisão |
| A11Y-017 | Contraste dos 5 itens incomplete e demais temas claros | Risco | Média | Depende do redesign |
| A11Y-018 | Foco não retorna ao gatilho após fechar o modal | Defeito | Média | Depende do redesign |
| A11Y-019 | Upload publicava o diretório inteiro em vez da allowlist | Defeito | Alta | Validado |
| A11Y-020 | Registros com alegações de evidência não sustentadas | Defeito | Alta | Validado |
| A11Y-021 | C15 sem infraestrutura operacional | Lacuna | Alta | Aguardando decisão |
| A11Y-022 | C16 sem consumidor de produto | Lacuna | Média | Aguardando decisão |
| A11Y-023 | Espera fixa de 400 ms no spec autenticado | Melhoria | Baixa | Validado |
| A11Y-024 | Referência resumo→manifesto sem hash | Melhoria | Baixa | Identificado |
| A11Y-025 | Documentos históricos sem rótulo de recorte | Defeito | Baixa | Validado |
| A11Y-026 | 2 artifacts com retenção de 90 dias acima do limite Q8 de 30 | Risco | Média | Validado |
| A11Y-027 | Workflow agendado novo não pode ser despachado antes da branch padrão | Lacuna | Baixa | Identificado |
| A11Y-028 | Artifact do GitHub limitado a 90 dias não atendia à classe de proveniência | Risco | Média | Validado |

## 4. Achados detalhados

### A11Y-001 — Adapter com ownership de Browser/Context/Page

**Classificação:** Defeito  **Prioridade:** Alta  **Status:** Validado

#### 4.1. Descrição
O adapter real lançava, criava e fechava Browser, BrowserContext e Page, contrariando a fronteira B3/B7 (Caller/fixture dono; adapter recebe Page).

#### 4.2. Evidência
- Resultado observado: `launch`/`newContext`/`newPage`/`close` dentro do adapter.
- Como foi identificado: revisão de código e auditoria B7.
- Teste/procedimento: `node --test e2e/a11y/tests/axe-*.test.cjs`.
- Data: 11/12/2026.

#### 4.3. Localização técnica
- Arquivo: `e2e/a11y/adapters/axe-adapter.cjs`, `e2e/a11y/runtime/axe-runner.cjs`.
- Função: `createAxeAdapter`, `runAxe`.
- Teste relacionado: `axe-adapter.test.cjs`, `axe-runner.test.cjs`.

#### 4.4. Comportamento esperado
Adapter só coleta na Page fornecida; o Caller/runner detém e libera os recursos, com registro de ownership.

#### 4.5. Avaliação técnica
**Correto:** coleta real com axe 4.14.1. **Incorreto:** ownership no adapter. **Melhorar:** integração formal de lifecycle. **Investigar:** cancelamento físico.

#### 4.6. Impacto e risco
Técnico: modelos de ownership não governavam recursos reais. Acessibilidade: neutro. Gravidade: alta (contratual).

#### 4.7. Correção recomendada
Adapter recebe Page; runner cria/fecha e registra ownership/cleanup. Preservar a coleta.

#### 4.8. Dependências
Redesign: não. Outro achado: A11Y-004. Infra: não. Decisão humana: não.

#### 4.9. Critérios de aceite
Adapter sem `launch`/`close`; runner libera com `confirmationRef`; testes de falha de navegação e de `close`.

#### 4.10. Validação
- Implementada: sim. Testes: axe-adapter 5/5, axe-runner 8/8. Resultado: aprovado.
- Commit: `c57884a0`. Revisão independente: por subagente, aceita pelo proprietário.

#### 4.11. Histórico
11/12/2026: identificado e corrigido.

### A11Y-002 — Cobertura multiaba não reproduzível

**Classificação:** Defeito  **Prioridade:** Alta  **Status:** Validado

#### 4.1. Descrição
Registro afirmava varredura de 9 abas aprovada, mas o spec versionado abria só `inicio`.

#### 4.2. Evidência
`git show --stat 7f93aae4` não altera o spec; spec multiaba estava no working tree. Run `48873843648` após commitar revelou violações reais.

#### 4.3. Localização técnica
`e2e/livro-caixa/smoke/a11y-runtime.spec.js`; `e2e/a11y/docs/b7/estado-e-pendencias-2026-12-11.md`.

#### 4.4. Comportamento esperado
Cobertura declarada deve ser reproduzível pelo código versionado.

#### 4.5. Avaliação técnica
**Incorreto:** alegação sem versionamento. **Correto:** commit posterior e execução real.

#### 4.6. Impacto e risco
Documental e de cobertura; risco de confiar em teste que não existe.

#### 4.7. Correção recomendada
Commitar o spec, executar e registrar por SHA.

#### 4.8. Dependências
Nenhuma externa.

#### 4.9. Critérios de aceite
Spec no HEAD com 9 abas; run identificada.

#### 4.10. Validação
Commit `aaf3c726`; runs `48873843648` (falhou, achados reais) e `48885289513` (success após correções). Revisão por subagente.

#### 4.11. Histórico
12/12/2026: alegação retirada e corrigida.

### A11Y-003 — Evidência axe descartada e destino não vinculado

**Classificação:** Risco  **Prioridade:** Alta  **Status:** Correção local

#### 4.1. Descrição
O resumo axe anexado era classificado C5 e removido em silêncio; o destino físico não estava mapeado em C07/C10.

#### 4.2. Evidência
`generate-report.cjs:69-77`; `artifact-policy.cjs`; run E2E.

#### 4.3. Localização técnica
`e2e/reports/generate-report.cjs`, `e2e/helpers/artifact-policy.cjs`, `.github/workflows/{a11y,code-e2e}.yml`.

#### 4.4. Comportamento esperado
Nenhum descarte silencioso; destino explícito e autorizado.

#### 4.5. Avaliação técnica
**Correto:** anexo recusado não é publicado. **Melhorar:** avisar o descarte. **Investigado:** destino físico.

#### 4.6. Impacto e risco
Perda de evidência e de rastreabilidade.

#### 4.7. Correção recomendada
Aviso de descarte; exceção delimitada no registry; store por execução.

#### 4.8. Dependências
Decisão do proprietário já registrada em 11/12.

#### 4.9. Critérios de aceite
Aviso no gerador; allowlist e retenção no registry; artifact inspecionado.

#### 4.10. Validação
Commit `c57884a0` (aviso), `f634b011` (exceção), `7786bf2c`/`908b6442` (store e fronteira). Run `48912247282` com artifact de 2 arquivos.

#### 4.11. Histórico
11–12/12/2026.

### A11Y-004 — Lifecycle e cancelamento físico

**Classificação:** Lacuna  **Prioridade:** Alta  **Status:** Correção local

#### 4.1. Descrição
Os modelos de lifecycle/ownership/cleanup não governavam a execução; interrupção física não demonstrada.

#### 4.2. Evidência
Ausência de consumidores; run `48916429014` aprovou `cancelamento-fisico.spec.js` (490 ms).

#### 4.3. Localização técnica
`core/{lifecycle,ownership,cleanup}.cjs`, `runtime/axe-runner.cjs`, `e2e/livro-caixa/smoke/cancelamento-fisico.spec.js`.

#### 4.4. Comportamento esperado
Recursos liberados com prova; interrupção confirmada.

#### 4.5. Avaliação técnica
**Correto:** `finally` fecha recursos. **Melhorar:** integração formal. **Investigado:** CAN-02 aprovado; CAN-01/03–07 pendentes.

#### 4.6. Impacto e risco
Técnico e de recuperação.

#### 4.7. Correção recomendada
Consumir os modelos no runner; campanha de cancelamento completa.

#### 4.8. Dependências
Runtime no CI.

#### 4.9. Critérios de aceite
Sete cenários com evidência física.

#### 4.10. Validação
Commits `c57884a0`, `83eba0b4`; CAN-02 verificado na run `48916429014`; demais NOT VERIFIED.

#### 4.11. Histórico
11–12/12/2026.

### A11Y-005 — Severidade divergente entre gates

**Classificação:** Defeito  **Prioridade:** Média  **Status:** Validado

#### 4.1. Descrição
Runtime público reprovava qualquer violação; teste autenticado só `serious`/`critical`.

#### 4.2. Evidência
`.github/workflows/a11y.yml` vs spec (antes de `c57884a0`).

#### 4.3. Localização técnica
`e2e/livro-caixa/smoke/a11y-runtime.spec.js`, `a11y.yml`.

#### 4.4. Comportamento esperado
Política única e declarada.

#### 4.5. Avaliação técnica
**Incorreto:** assimetria não justificada.

#### 4.6. Impacto e risco
Violações moderadas passavam no autenticado.

#### 4.7. Correção recomendada
Unificar em "qualquer violação".

#### 4.8. Dependências
Nenhuma.

#### 4.9. Critérios de aceite
Mesmo critério nos dois gates, testado.

#### 4.10. Validação
Commit `c57884a0`; run `48885289513` aprovada após as correções.

#### 4.11. Histórico
12/12/2026.

### A11Y-006 — Origem e redirect no executor reutilizável

**Classificação:** Risco  **Prioridade:** Média  **Status:** Correção local

#### 4.1. Descrição
O executor aceitava qualquer URL HTTP(S) e seguia redirect sem conferir a origem final.

#### 4.2. Evidência
`run-axe.cjs`/`axe-runner.cjs`; teste de redirect cross-origin.

#### 4.3. Localização técnica
`e2e/a11y/runtime/axe-runner.cjs`, `core/request-contract.cjs`.

#### 4.4. Comportamento esperado
Origem final igual à solicitada; allowlist explícita.

#### 4.5. Avaliação técnica
**Correto:** contrato valida origem×URL. **Corrigido:** origem final. **Investigar:** allowlist de ambiente.

#### 4.6. Impacto e risco
Navegação para origem não prevista.

#### 4.7. Correção recomendada
Allowlist de origens por ambiente, além da checagem final.

#### 4.8. Dependências
Contrato (decisão humana para allowlist).

#### 4.9. Critérios de aceite
Origem não autorizada falha antes/depois da navegação.

#### 4.10. Validação
Commit `c57884a0`; teste `B7 runner refuses a cross-origin redirect`. Allowlist não implementada.

#### 4.11. Histórico
12/12/2026.

### A11Y-007 — Aprovações delegadas e revisões sem identidade

**Classificação:** Risco  **Prioridade:** Alta  **Status:** Aguardando decisão

#### 4.1. Descrição
Aprovações de política registradas como delegação do proprietário sem registro literal; "revisões independentes" sem revisor, data ou assinatura.

#### 4.2. Evidência
Páginas B6/B5/B6-C07 do Notion; revisão documental de 11/12.

#### 4.3. Localização técnica
Registros documentais; nenhum arquivo de código específico.

#### 4.4. Comportamento esperado
Toda aprovação com origem verificável; revisão com identidade e base de independência.

#### 4.5. Avaliação técnica
**Incorreto:** autoridade não verificável. **Melhorar:** rotular como proposta técnica até registro.

#### 4.6. Impacto e risco
Governança; risco de tratar decisão de agente como decisão do proprietário.

#### 4.7. Correção recomendada
Registrar a delegação original ou reclassificar; nomear revisores.

#### 4.8. Dependências
Decisão humana.

#### 4.9. Critérios de aceite
Registro datado da delegação e identificação dos revisores.

#### 4.10. Validação
Ressalva registrada em `registro-correcoes.md` (11/12/2026). O proprietário aceitou subagentes como revisão.

#### 4.11. Histórico
11–12/12/2026.

### A11Y-017 — Contraste dos itens incomplete e demais temas

**Classificação:** Risco  **Prioridade:** Média  **Status:** Depende do redesign

#### 4.1. Descrição
Cinco itens marcados `incomplete` pelo axe; um defeito real de contraste no label do card total; hipótese de reprovação em outros temas claros.

#### 4.2. Evidência
Amostragem de pixels via CDP: h1 10,55; saudação 6,87; data 7,82; label 8,24 (antes 1); chevron 15,90. Cálculo estático sugere falhas nos temas 3–5.

#### 4.3. Localização técnica
`style/layout.css`, `style/features.css`, `style/themes.css`.

#### 4.4. Comportamento esperado
Texto normal ≥4,5:1; grande ≥3:1.

#### 4.5. Avaliação técnica
**Correto:** regras de tema claro. **Investigar:** temas 3–5 não medidos.

#### 4.6. Impacto e risco
Acessibilidade visual.

#### 4.7. Correção recomendada
Medir cada tema com axe; ajustar somente os valores reprovados. Preservar o tema escuro.

#### 4.8. Dependências
Redesign: sim (outra branch, por decisão do proprietário). Visual real necessário.

#### 4.9. Critérios de aceite
Cada tema com razão medida e evidência.

#### 4.10. Validação
Commit `ecb5042e`, `4144e01a`; hipótese dos temas registrada em `CORRECOES-LAYOUT-OUTRA-BRANCH.md`.

#### 4.11. Histórico
12/12/2026.

### A11Y-018 — Foco não retorna ao gatilho

**Classificação:** Defeito  **Prioridade:** Média  **Status:** Depende do redesign

#### 4.1. Descrição
Após fechar `#panelNovo` com `Esc`, o foco não volta ao `#fabAdd`.

#### 4.2. Evidência
Run `48971058731`: `expect(locator).toBeFocused() failed`; observação `focoRetornou:false`.

#### 4.3. Localização técnica
Fechamento central de painéis (`js/99-init.js`); abertura em `js/24-automation-render.js`.
#### 4.4. Comportamento esperado
Diálogo devolve o foco ao gatilho.

#### 4.5. Avaliação técnica
**Correto:** Tab/Shift+Tab e movimento reduzido aprovados. **Incorreto:** retorno de foco.

#### 4.6. Impacto e risco
Usuário de teclado perde a posição.

#### 4.7. Correção recomendada
Guardar o elemento que abriu o painel e restaurar no fechamento, com guarda para logout/limpeza.

#### 4.8. Dependências
Correção definitiva após finalização do A11Y (decisão do proprietário).

#### 4.9. Critérios de aceite
Após Esc, `document.activeElement` é o gatilho; teste verde.

#### 4.10. Validação
Documentado em `ACHADOS-TECLADO-FOCO.md`; não corrigido. Spec registra a observação.

#### 4.11. Histórico
12/12/2026.

### A11Y-019 — Upload do diretório inteiro

**Classificação:** Defeito  **Prioridade:** Alta  **Status:** Validado

#### 4.1. Descrição
O registry autorizava 2 arquivos, mas o upload publicava `e2e/.artifacts/a11y/` inteiro.

#### 4.2. Evidência
Run `48909983566` inspecionada; depois `48912247282` com artifact restrito.
#### 4.3. Localização técnica
`.github/workflows/a11y.yml`; `e2e/a11y/runtime/verify-run-artifacts.cjs`.
#### 4.4. Comportamento esperado
Somente a allowlist é publicada.

#### 4.5. Avaliação técnica
**Incorreto:** caminho amplo. **Correto:** allowlist única vinda do registry.

#### 4.6. Impacto e risco
Publicação de arquivo não autorizado.

#### 4.7. Correção recomendada
Caminhos explícitos + verificador antes do upload.

#### 4.8. Dependências
Nenhuma.

#### 4.9. Critérios de aceite
Nenhum arquivo fora da allowlist é publicado.

#### 4.10. Validação
Commit `908b6442`; run `48912247282`; artifact com exatamente 2 arquivos; testes 5/5.

#### 4.11. Histórico
12/12/2026.

### A11Y-020 — Alegações de evidência não sustentadas

**Classificação:** Defeito  **Prioridade:** Alta  **Status:** Validado

#### 4.1. Descrição
Dois registros afirmaram evidência que o código não sustentava: 9 abas aprovadas e upload restrito já validado.

#### 4.2. Evidência
Histórico Git e runs correspondentes.

#### 4.3. Localização técnica
`e2e/a11y/docs/b7/estado-e-pendencias-2026-12-11.md`, `registro-correcoes.md`.

#### 4.4. Comportamento esperado
Toda alegação aponta para código/execução verificável.

#### 4.5. Avaliação técnica
**Incorreto:** atribuição sem base. **Correto:** retratação explícita.

#### 4.6. Impacto e risco
Confiança nos registros.

#### 4.7. Correção recomendada
Retratar, registrar o fato real e manter o histórico.

#### 4.8. Dependências
Nenhuma.

#### 4.9. Critérios de aceite
Registro corrigido e evidência nova anexada.

#### 4.10. Validação
Commits `81a61c49`, `908b6442`; texto de retratação publicado.

#### 4.11. Histórico
12/12/2026.

### A11Y-021 — C15 sem infraestrutura operacional

**Classificação:** Lacuna  **Prioridade:** Alta  **Status:** Aguardando decisão

#### 4.1. Descrição
Não há storage externo real, agendador real nem acesso ao histórico de artifacts para comprovar a política Q8.

#### 4.2. Evidência
CLI `--daily` em dry-run: `incomplete` + `CLEANUP_WARNING`; `C15-OPERACAO-RETENCAO.md`.

#### 4.3. Localização técnica
`e2e/helpers/retention.cjs`, `retention-async.cjs`, `global-teardown.cjs`.

#### 4.4. Comportamento esperado
Exclusão real confirmada, agendada e idempotente.

#### 4.5. Avaliação técnica
**Correto:** fail-closed e verificação. **Melhorar:** executor assíncrono preparado. **Investigar:** infraestrutura.

#### 4.6. Impacto e risco
Dados retidos além do prazo; backups não expurgados.

#### 4.7. Correção recomendada
Adaptador real, agendador, alertas; preservar o executor.

#### 4.8. Dependências
Infraestrutura externa e decisão humana.

#### 4.9. Critérios de aceite
Checklist da seção 6 de `C15-OPERACAO-RETENCAO.md`.

#### 4.10. Validação
Não validada; bloqueada.

#### 4.11. Histórico
11–12/12/2026.

### A11Y-022 — C16 sem consumidor de produto

**Classificação:** Lacuna  **Prioridade:** Média  **Status:** Aguardando decisão

#### 4.1. Descrição
O ledger está implementado e testado, mas nenhuma funcionalidade real o consome.

#### 4.2. Evidência
Busca de consumidores: apenas testes.

#### 4.3. Localização técnica
`e2e/a11y/core/authorization-ledger.cjs`, `publication-gate.cjs`, `incident.cjs`.

#### 4.4. Comportamento esperado
Um uso real com autorização, revisão e aprovação.

#### 4.5. Avaliação técnica
**Correto:** contrato e conformidade Q12 (9/9). **Investigar:** primeiro consumidor real.

#### 4.6. Impacto e risco
Controle não exercido no produto.

#### 4.7. Correção recomendada
Integrar quando existir fluxo real; não criar consumidor fictício.

#### 4.8. Dependências
Funcionalidade do produto; decisão humana.

#### 4.9. Critérios de aceite
Consumidor real com teste ponta a ponta.

#### 4.10. Validação
Decisão do proprietário em `a048def3`: manter sem consumidor artificial.

#### 4.11. Histórico
11–12/12/2026.

### A11Y-026 — Artifacts acima do limite Q8

**Classificação:** Risco  **Prioridade:** Média  **Status:** Aguardando decisão

#### 4.1. Descrição
Dois artifacts `testes-evidencias` têm retenção configurada de 90 dias, acima do limite de 30 dias adotado para CI.

#### 4.2. Evidência
- Resultado observado: `total=38, acimaDoLimite=2` (ids 14923303998 e 14920318426, 90 dias), `expiradosPresentes=0`.
- Procedimento: `GITHUB_TOKEN=$(gh auth token) node e2e/helpers/retention-github.cjs`.
- Data: 12/12/2026.

#### 4.3. Localização técnica
- Arquivo: origem do artifact `testes-evidencias` (workflow não identificado).
- Módulo: `e2e/helpers/retention-github.cjs`.

#### 4.4. Comportamento esperado
Retenção de CI ≤ 30 dias (Q8), salvo classe superior justificada.

#### 4.5. Avaliação técnica
**Correto:** a auditoria detecta o desvio. **Incorreto:** retenção configurada acima do limite. **Investigar:** qual workflow define 90 dias.

#### 4.6. Impacto e risco
Dados mantidos além do prazo; exposição prolongada.

#### 4.7. Correção recomendada
Ajustar `retention-days` na origem para ≤30; se houver cópia histórica, excluir somente após autorização. Preservar o auditor.

#### 4.8. Dependências
Decisão humana; identificação do workflow de origem.

#### 4.9. Critérios de aceite
Nova auditoria com `acimaDoLimite=0` e `conforme=true`, sem exclusão não autorizada.

#### 4.10. Validação
- Correção implementada: sim, autorizada pelo proprietário.
- Ações: exclusão dos artifacts 14923303998 e 14920318426; retenção do repositório de 90 para 30 dias.
- Reauditoria: 37 artifacts, conforme=true, acimaDoLimite=0, expiradosPresentes=0.
- Data: 12/12/2026.

#### 4.11. Histórico
12/12/2026: identificado por execução real.

### A11Y-027 — Workflow agendado novo exige a branch padrão

**Classificação:** Lacuna  **Prioridade:** Baixa  **Status:** Identificado

#### 4.1. Descrição
`gh workflow run retention.yml` falhou com HTTP 404 porque o workflow não existe na branch padrão; o `schedule` também só roda nela.

#### 4.2. Evidência
- Resultado observado: `HTTP 404: workflow retention.yml not found on the default branch`.
- Data: 12/12/2026.

#### 4.3. Localização técnica
- Arquivo: `.github/workflows/retention.yml`.

#### 4.4. Comportamento esperado
Agendamento diário após a consolidação na branch padrão.

#### 4.5. Avaliação técnica
**Correto:** workflow criado e testado localmente. **Investigar:** operação após merge.

#### 4.6. Impacto e risco
Agendador não ativo antes do merge.

#### 4.7. Correção recomendada
Após merge em `main`, verificar execução agendada. Não criar workflow duplicado.

#### 4.8. Dependências
Merge na branch padrão.

#### 4.9. Critérios de aceite
Run agendada observada na branch padrão.

#### 4.10. Validação
Contorno: execução local contra a API real (ver A11Y-026).

#### 4.11. Histórico
12/12/2026.

### A11Y-028 — Retenção de proveniência x limite do GitHub

**Classificação:** Risco  **Prioridade:** Média  **Status:** Aguardando decisão

#### 4.1. Descrição
A classe de proveniência do Q8 exigia 180 dias, mas o GitHub limita a retenção do repositório a 90 dias (máximo do plano) e o CI adota 30. Em 12/12/2026 o proprietário alterou a classe para 30 dias.

#### 4.2. Evidência
- Resultado observado: endpoint de retenção retornou máximo de 90 dias; configuração atual 30.
- Data: 12/12/2026.

#### 4.3. Localização técnica
- `.github/workflows/retention.yml`, `e2e/helpers/retention-github.cjs`, `e2e/a11y/docs/b6/C15-OPERACAO-RETENCAO.md`.

#### 4.4. Comportamento esperado
Cada classe do Q8 guardada pelo prazo aprovado.

#### 4.5. Avaliação técnica
**Correto:** store local classificado como proveniência. **Incorreto (resolvido):** a classe foi reduzida para 30 dias, igual à cópia do GitHub. **Investigar:** armazenamento durável alternativo.

#### 4.6. Impacto e risco
Evidência de proveniência segue o prazo da classe (30 dias).

#### 4.7. Correção recomendada
Classe alterada para 30 dias em 12/12/2026 por instrução do proprietário; não elevar a retenção do GitHub acima do limite Q8 de CI.

#### 4.8. Dependências
Decisão do proprietário; infraestrutura futura.

#### 4.9. Critérios de aceite
Decisão registrada e, se exigido, storage durável definido.

#### 4.10. Validação
- Limite aceito formalmente em 12/12/2026: a classe passou a 30 dias (o máximo do plano é 90), alinhada ao store local e ao GitHub.
- Storage durável adicional permanece decisão futura.

#### 4.11. Histórico
12/12/2026: identificado.

## 5. Oportunidades de reutilização

- `planBackupExpiry` já compartilhado entre executor síncrono e assíncrono (sem regra duplicada).
- `contentClass`/`combine` reutilizados no relatório A11Y.
- `isSafeToken` centralizado em `core/shared.cjs` e reutilizado por record/errors/gate.
- `isSensitiveKey` centralizado em `helpers/sanitize.cjs` e reutilizado pelo request-contract.
- Pendente: `EXECUTION_STATUSES`, `EVIDENCE_STATES` e `REPRODUCIBILITY_STATES` ainda duplicados entre `record.cjs`/`artifact-contract.cjs`/`evidence.cjs`; regex de instante em `incident.cjs`.
- `evaluateDestination` não tem consumidor real; não integrar só para centralizar aparência.

## 6. Pendências dependentes do redesign

- A11Y-017: contraste nos demais temas claros (requer medição visual por tema).
- A11Y-018: retorno de foco após fechar modal (correção adiada para após a finalização do A11Y).
- A11Y-023: substituir a espera fixa por condição observável.

## 7. Decisões humanas pendentes

| Decisão | Alternativas | Consequência | Recomendação |
|---|---|---|---|
| Responsável por aprovar exceções | papel genérico × pessoa nomeada | rastreabilidade da aprovação | pessoa nomeada por contexto |
| Validade máxima de autorização | curta × média × longa | janela de risco × operação | definir por tipo de operação |
| Quem pode revogar | operador × proprietário | agilidade × controle | operador com registro |
| Escalonamento do approver | substituto × bloqueio | continuidade × rigor | substituto distinto, registrado |
| Aceite da regra de negação padrão | sim × não | fail-closed | sim |
| Manter P07 sem `@axe-core/playwright` | sim × não | risco de lacuna × dependência | manter até lacuna demonstrável |
| `completed` com accessibility null | manter × tornar failed | compatibilidade × clareza | definir no contrato B5 |

## 8. Histórico de consolidação pós-merge

Reservado. Nenhuma consolidação pós-merge registrada até aqui.

## 9. Resumo final

Total de achados: 28
- Identificados: A11Y-013, A11Y-024, A11Y-027
- Em investigação: nenhum
- Correções locais: A11Y-003, A11Y-004, A11Y-006, A11Y-011, A11Y-012, A11Y-023
- Dependentes do redesign: A11Y-017, A11Y-018
- Aguardando decisão: A11Y-007, A11Y-009, A11Y-016, A11Y-021, A11Y-022
- Validados: A11Y-001, A11Y-002, A11Y-005, A11Y-008, A11Y-010, A11Y-014, A11Y-015, A11Y-019, A11Y-020, A11Y-025, A11Y-026, A11Y-028
- Descartados com justificativa: nenhum


## Atualização A11Y-023 — estabilização por condição observável (16/12/2026)

- O spec `e2e/livro-caixa/smoke/a11y-runtime.spec.js` não usa mais espera fixa de 400 ms: aguarda a remoção de `body.tab-changing` e dois `requestAnimationFrame` antes da coleta axe.
- Evidência no HEAD `8655ad9f6137c1687e972b43693efeb1c32e2705`: GitLab pipeline #53 (`3205428742`) SUCCESS; job `a11y-authenticated-runtime` (`19021053167`) executou o spec B7 em 9 abas e terminou com `2 passed` (25,0 s). Job `a11y-runtime` (`19021053166`) também SUCCESS.
- Classificação: corrigido e validado no CI GitLab. A validação cobre o sincronismo da varredura; não amplia a cobertura de estados internos nem representa conformidade WCAG global.
