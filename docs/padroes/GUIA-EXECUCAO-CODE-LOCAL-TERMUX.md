# Guia de execução local do C.O.D.E. no Termux/Android

**Classificação:** guia operacional descritivo, reutilizável.
**Data:** 2026-11-29.
**Escopo:** como executar, interpretar e documentar a fatia local do C.O.D.E. no Termux/Android.
**Branch usada nos exemplos:** `feat/app-layout-redesign`.
**Conferência factual:** 2026-12-27 (caminhos/comandos principais conferidos contra o repositório; procedimento preservado).

## 1. O que este guia descreve

O C.O.D.E. é a infraestrutura de testes do LIVRO-CAIXA. No ambiente local Termux/Android, a execução válida não usa o fluxo padrão do Playwright com browsers bundled. Ela usa:

- o wrapper `e2e/scripts/run-code.cjs`;
- o Playwright chamado pelo próprio Node;
- o Chromium do sistema, apontado por `CODE_CHROMIUM_PATH`;
- o servidor HTTP local configurado no próprio Playwright;
- uma conta QA efêmera criada e excluída pela run;
- relatórios em `e2e/reports/` e artefatos em `e2e/.artifacts/`.

Este guia descreve esse caminho, incluindo o que é necessário, o que é opcional e o que não deve ser confundido.

## 2. Como a execução acontece, na ordem real

### 2.1 Você chama um script `npm run code:*`

Os scripts estão na seção `scripts` do `package.json`. Para a fatia local usada neste trabalho:

```bash
npm run code:smoke
```

O script manda para `e2e/scripts/run-code.cjs`.

### 2.2 O wrapper resolve a identidade da run

Em `e2e/scripts/run-code.cjs:93-103`, o wrapper:

1. interpreta os argumentos;
2. Resolve `runId`, `runAttempt` e `workflowId`;
3. injeta `CODE_EXECUTION_RUN_ID`, `CODE_EXECUTION_RUN_ATTEMPT` e `CODE_EXECUTION_WORKFLOW_ID` no ambiente filho.

Fora do CI, o `runId` aparece assim:

```text
[C.O.D.E.] execução runId=local-... tentativa=1 workflow=local
```

Esse `runId` é a evidência da execução.

### 2.3 O wrapper cria o lock

`e2e/.state/checkout.lock` impede duas execuções concorrentes no mesmo checkout.

O lock é liberado no `finally` do wrapper (`run-code.cjs:132-145`). Se o processo for morto antes disso, o lock fica órfão e a recuperação é manual.

### 2.4 O wrapper chama o Playwright

Em `run-code.cjs:84-90`, o wrapper chama:

```bash
node node_modules/@playwright/test/cli.js test <args>
```

Ele não depende de `npx playwright`, porque no Termux o fluxo padrão aborta com `Unsupported platform: android`.

### 2.5 O Playwright prepara o ambiente

Em `playwright.config.cjs`:

- `testDir` é `./e2e`;
- execução serial (`workers: 1`), porque a conta QA é compartilhada pela run;
- `globalSetup` cria/resolve a identidade QA;
- `globalTeardown` limpa dados e conta;
- projetos têm dependência do projeto `setup`;
- `storageState` fica em `e2e/.state/qa-session.json`;
- `webServer` inicia `python3 -m http.server 8000 --bind 127.0.0.1` se ainda não houver servidor.

Na prática, o servidor pode ser iniciado automaticamente pelo Playwright. Também é válido iniciá-lo manualmente para guardar log próprio; nesse caso, `reuseExistingServer: !isCI` faz o Playwright reaproveitar a porta 8000.

### 2.6 O navegador é o Chromium do sistema

Em `playwright.config.cjs:37-49`, quando `CODE_CHROMIUM_PATH` existe:

```js
launchOptions: {
  executablePath: process.env.CODE_CHROMIUM_PATH,
  args: ['--no-sandbox']
}
```

Isso é diferente de abrir uma sessão CDP própria. Aqui o Playwright lança o Chromium. Não há `connectOverCDP` neste fluxo.

### 2.7 A conta QA é efêmera

`global-setup.cjs` gera e-mail e senha em memória. O projeto `setup` (`e2e/livro-caixa/auth/qa.setup.js`) cria ou reaproveita a sessão pela interface do aplicativo.

`e2e/helpers/qa-account.cjs:66-85` registra `createdByCode = true` somente quando a run criou a conta. Isso autoriza a exclusão no final.

`global-teardown.cjs:9-26` chama a limpeza sempre: testes passaram, falharam ou ficaram `BLOCKED`. Falha na limpeza vira `CLEANUP_WARNING`.

### 2.8 Relatórios e artefatos

O Playwright grava:

- `e2e/reports/results.json`;
- `e2e/reports/html/`;
- `e2e/.artifacts/test-results/`.

Trace e screenshot ficam configurados para falha (`trace: 'retain-on-failure'`, `screenshot: 'only-on-failure'`).

## 3. Variáveis de ambiente — papéis corretos

| Variável | Papel | É obrigatória? |
|---|---|---|
| `CODE_CHROMIUM_PATH` | Define o executável do Chromium usado pelo Playwright via `launchOptions.executablePath`. | Sim, no caminho validado no Termux. |
| `PLAYWRIGHT_BROWSERS_PATH` | Diretório auxiliar/cache para Playwright. Não escolhe o executável quando `executablePath` já está definido. | Não é o seletor do navegador. Pode ser passada por compatibilidade. |

Comando usado neste trabalho:

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright \
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser \
npm run code:smoke
```

Se `CODE_CHROMIUM_PATH` estiver ausente, apenas definir `PLAYWRIGHT_BROWSERS_PATH` não faz o Playwright usar o Chromium do Termux.

## 4. CDP e Playwright — não confundir

CDP significa Chrome DevTools Protocol.

Neste guia:

- o Playwright lança o Chromium normalmente com `executablePath`;
- não é aberta uma sessão CDP separada;
- não é usado `connectOverCDP`;
- o Chromium não precisa estar com `--remote-debugging-port` para a suíte smoke.

O comentário no topo de `playwright.config.cjs` diz que o Playwright não roda no Termux. Isso descreve o fluxo padrão com browsers instalados pelo Playwright. O caminho validado aqui é diferente: Chromium do sistema + `executablePath` + `--no-sandbox`.

Auditorias visuais antigas em `e2e/livro-caixa/visual/` usam CDP direto com `--remote-debugging-port`. Isso é outra ferramenta e outro fluxo.

## 5. Pré-requisitos no Termux

```bash
node --version
npm --version
python3 --version
curl --version
chromium-browser --version
```

Caminhos usados nos exemplos:

| Item | Caminho |
|---|---|
| Chromium | `/data/data/com.termux/files/usr/bin/chromium-browser` |
| Cache auxiliar do Playwright | `/data/data/com.termux/files/usr/tmp/opencode/ms-playwright` |
| Log do servidor manual | `/data/data/com.termux/files/usr/tmp/opencode/vg-http.log` |
| Página local | `http://127.0.0.1:8000/index.html` |

## 6. Antes de executar

```bash
git status --short
git branch --show-current
git rev-parse HEAD
git status -sb | head -1
```

Confirme que você está na branch correta e que não há alterações de outras pessoas no checkout.

## 7. Servidor local

O Playwright pode iniciar o servidor sozinho. Para iniciar manualmente e guardar log:

```bash
nohup python3 -m http.server 8000 --bind 127.0.0.1 \
  > /data/data/com.termux/files/usr/tmp/opencode/vg-http.log 2>&1 &
```

Confira:

```bash
curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8000/index.html
```

Resultado esperado: `200`.

Se o servidor já estiver rodando, o Playwright o reaproveita.

## 8. Comandos

### 8.1 Listar testes

```bash
npm run code:list
```

Não abre navegador.

### 8.2 Validar sintaxe

```bash
npm run code:syntax
node --check js/20-dashboard.js
node --check e2e/livro-caixa/smoke/visao-geral-contexto.spec.js
git diff --check
```

### 8.3 Rodar testes focados

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright \
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser \
npm run code:smoke -- e2e/livro-caixa/smoke/visao-geral-contexto.spec.js \
  --grep "score indisponível|score disponível|fluxo negativo|indicador contextual"
```

### 8.4 Rodar um arquivo específico

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright \
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser \
npm run code:smoke -- e2e/livro-caixa/smoke/visao-geral-contexto.spec.js
```

### 8.5 Rodar a fatia smoke completa

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright \
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser \
npm run code:smoke
```

Essa fatia inclui `setup`, Início, smoke geral e o spec da Visão Geral.

### 8.6 O que não executar em etapas restritas

```bash
npm run code:test
```

Esse comando executa o C.O.D.E. consolidado. Em tarefas que proíbem a execução consolidada, use apenas `code:smoke` ou `--grep`.

## 9. Como ler a saída

A run começa com:

```text
[C.O.D.E.] execução runId=local-... tentativa=1 workflow=local
[C.O.D.E.] identidade QA efêmera: code-qa-***@livrocaixa.test (run local-...)
```

Cada teste aparece como:

```text
✓   1 [setup] ...
✓   2 [smoke] ...
```

Ou, em falha:

```text
✘  16 [smoke] ...
```

No final:

```text
QA CREATED=SIM | FIRESTORE=PASS | AUTH=PASS
39 passed (8.9m)
```

`BLOCKED` não é aprovação. Registre o motivo.

## 10. Artefatos

| Caminho | Conteúdo |
|---|---|
| `e2e/reports/results.json` | Resultado estruturado. |
| `e2e/reports/html/` | Relatório HTML navegável. |
| `e2e/.artifacts/test-results/` | Traços e capturas de falha. |
| `e2e/.state/qa-session.json` | Sessão usada pelos projetos. |

Não apague artefatos sem necessidade.

## 11. Lock

Se uma run anterior foi interrompida:

```text
[C.O.D.E.] lock: lock órfão (pid ... sem processo) — não removido; recuperação manual necessária
```

Remova somente se não houver execução ativa:

```bash
rm e2e/.state/checkout.lock
```

## 12. Problemas comuns

| Sintoma | Causa | Ação |
|---|---|---|
| `Unsupported platform: android` | Fluxo padrão do Playwright. | Use `npm run code:smoke` com wrapper. |
| `curl` retorna `000` | Servidor não responde. | Inicie o servidor ou deixe o Playwright iniciá-lo. |
| `Executable doesn't exist` | `CODE_CHROMIUM_PATH` ausente/errado. | Ajuste o caminho do Chromium. |
| `lock ativo` | Outra execução está rodando. | Espere. |
| `lock órfão` | Run anterior interrompida. | Confirme e remova manualmente. |
| `sem sessão QA` | Falha na identidade efêmera. | Rode via wrapper; não use `.env.local`. |
| `currentUser is not defined` | Corrida de boot do app. | Espere `typeof currentUser !== 'undefined'` no teste. |
| Timeout em `page.goto` | Servidor travado ou browser sobrecarregado. | Reinicie servidor e repita. |

## 13. Regras de evidência

1. Registre o comando.
2. Registre o `runId`.
3. Registre a contagem final.
4. Use `PASS`, `FAIL`, `BLOCKED` ou `NOT RUN`.
5. Não transformar leitura de código em execução de teste.
6. Não chamar validação interna de auditoria independente.

## 14. Execuções reais registradas neste trabalho

| Finalidade | Run | Resultado |
|---|---|---|
| Foco AUD-07/AUD-08 | `local-58153a92-6c6f-4b7e-8b08-6e280dc493c2` | 6 passed |
| Spec da Visão Geral | `local-ffc2f430-3bba-4052-9404-9a77ddc47750` | 26 passed |
| Smoke completa | `local-234f4808-bbe6-42d1-8d77-d4ccc98575de` | 39 passed, 0 failed, 0 blocked |

## 15. Limitações

- C.O.D.E. consolidado não foi executado nesta etapa.
- Firebase com dados reais não foi usado.
- Leitor de tela real não foi testado.
- O caminho local depende do Chromium do sistema; CI/PC usa o fluxo padrão.
- Resultados de outras pessoas são “reportados” até você reproduzir a execução.
