# Tutorial — Como executar o C.O.D.E. localmente no Termux/Android

**Finalidade:** explicar, passo a passo, como rodar os testes do LIVRO-CAIXA no ambiente local Termux/Android.
**Classificação:** procedimento reutilizável.
**Estado:** válido para a branch `feat/app-layout-redesign` e para a infraestrutura atual de `e2e/`.

## 1. O que você vai fazer

O C.O.D.E. é a infraestrutura de testes do projeto. Localmente, ele:

1. abre um servidor HTTP com a aplicação;
2. cria uma conta QA temporária;
3. abre o Chromium em modo headless;
4. executa os testes com Playwright;
5. grava relatórios e artefatos;
6. apaga a conta e os dados temporários no final.

Você não precisa de interface gráfica, X11 nem navegador visível.

## 2. Limitação importante do Termux

No Termux/Android, o comando normal do Playwright falha com:

```text
Unsupported platform: android
```

Por isso, não use `npx playwright test` diretamente. Use sempre os scripts `npm run code:*`, que passam pelo wrapper `e2e/scripts/run-code.cjs`.

O wrapper:

- cria um `runId`;
- cria o lock exclusivo;
- injeta variáveis de identidade;
- chama o Playwright;
- libera o lock;
- grava o resultado.

## 3. Pré-requisitos

No Termux, confirme que você tem:

```bash
node --version
npm --version
python3 --version
curl --version
chromium-browser --version
```

Caminhos usados neste tutorial:

| Item | Caminho |
|---|---|
| Navegador | `/data/data/com.termux/files/usr/bin/chromium-browser` |
| Browsers do Playwright | `/data/data/com.termux/files/usr/tmp/opencode/ms-playwright` |
| Log do servidor | `/data/data/com.termux/files/usr/tmp/opencode/vg-http.log` |
| Página local | `http://127.0.0.1:8000/index.html` |

Variáveis obrigatórias para testes com navegador:

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser
```

Elas são usadas assim:

- `CODE_CHROMIUM_PATH`: diz ao Playwright para usar o Chromium instalado no Termux.
- `PLAYWRIGHT_BROWSERS_PATH`: aponta para um diretório gravável onde o Playwright pode encontrar/guardar browsers.

No arquivo `playwright.config.cjs`, o valor de `CODE_CHROMIUM_PATH` vira `launchOptions.executablePath`, com `--no-sandbox`.

O `e2e/scripts/run-code.cjs` chama o CLI do Playwright por:

```js
node node_modules/@playwright/test/cli.js test ...
```

Isso evita depender de `npx playwright`, que não funciona bem no ambiente local.

## 4. Passo 0 — Verifique a branch e o Git

Sempre comece assim:

```bash
git status --short
git branch --show-current
git rev-parse HEAD
git status -sb | head -1
```

Você deve estar em:

```text
feat/app-layout-redesign
```

Se houver alterações de outras pessoas ou arquivos fora do escopo, pare e esclareça antes de continuar.

## 5. Passo 1 — Suba o servidor local

O Playwright precisa de uma URL. No Termux, use o servidor HTTP do Python:

```bash
nohup python3 -m http.server 8000 --bind 127.0.0.1 \
  > /data/data/com.termux/files/usr/tmp/opencode/vg-http.log 2>&1 &
```

Confira se a aplicação responde:

```bash
curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8000/index.html
```

Resultado esperado:

```text
200
```

Se retornar `000`, o servidor não está rodando. Inicie novamente.

## 6. Passo 2 — Entenda o lock da run

O wrapper cria:

```text
e2e/.state/checkout.lock
```

Esse arquivo impede duas execuções ao mesmo tempo.

Se uma run anterior foi interrompida com `Ctrl+C`, timeout ou kill, pode aparecer:

```text
[C.O.D.E.] lock: lock órfão (pid ... sem processo) — não removido; recuperação manual necessária
```

Remova o lock **somente se não houver outra execução ativa**:

```bash
rm e2e/.state/checkout.lock
```

Nunca remova lock de uma run que ainda está rodando.

## 7. Passo 3 — Entenda a identidade QA

Cada run cria uma conta temporária:

```text
code-qa-***@livrocaixa.test
```

A senha existe apenas na memória do processo. Ela não é gravada em arquivo, log, relatório ou repositório.

Na saída da run você verá algo como:

```text
[C.O.D.E.] identidade QA efêmera: code-qa-***@livrocaixa.test (run local-...)
```

No final:

```text
[C.O.D.E.] cleanup Firestore: 11 documento(s)
[C.O.D.E.] conta Auth efêmera excluída
QA CREATED=SIM | FIRESTORE=PASS | AUTH=PASS
```

Isso significa que a conta temporária foi criada e removida.

Se a run for interrompida antes do `globalTeardown`, a conta pode sobrar. Registre isso como limitação; não tente recriar a senha, porque ela não está disponível.

## 8. Passo 4 — Comandos mais usados

### 8.1 Listar testes

```bash
npm run code:list
```

Não abre navegador. Útil no Termux.

### 8.2 Validar sintaxe

```bash
npm run code:syntax
node --check js/20-dashboard.js
node --check e2e/smoke/visao-geral-contexto.spec.js
git diff --check
```

### 8.3 Rodar um teste ou grupo pequeno

Use `--grep`:

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright \
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser \
npm run code:smoke -- e2e/smoke/visao-geral-contexto.spec.js \
  --grep "score indisponível"
```

O `--grep` filtra pelo nome do teste.

Exemplo com vários termos:

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright \
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser \
npm run code:smoke -- e2e/smoke/visao-geral-contexto.spec.js \
  --grep "score indisponível|score disponível|fluxo negativo|indicador contextual"
```

### 8.4 Rodar um arquivo específico

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright \
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser \
npm run code:smoke -- e2e/smoke/visao-geral-contexto.spec.js
```

### 8.5 Rodar toda a fatia smoke

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright \
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser \
npm run code:smoke
```

Essa fatia inclui setup, Início, smoke geral e o spec de Visão Geral.

### 8.6 Não faça isso em etapas restritas

```bash
npm run code:test
```

Esse comando executa o C.O.D.E. consolidado. Em várias tarefas da C6 ele é explicitamente proibido. Use somente `code:smoke` ou `--grep`.

## 9. Passo 5 — Como ler a saída

A saída começa com:

```text
[C.O.D.E.] execução runId=local-... tentativa=1 workflow=local
[C.O.D.E.] identidade QA efêmera: code-qa-***@livrocaixa.test (run local-...)
```

Guarde o `runId`. Ele é a evidência da execução.

Cada teste aparece com:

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
16 passed (2.5m)
```

Ou:

```text
1 failed
15 passed
```

Se algum teste for `BLOCKED`, ele não é aprovado. Registre o motivo.

## 10. Passo 6 — Onde ficam os artefatos

| Caminho | Conteúdo |
|---|---|
| `e2e/reports/results.json` | Resultado estruturado do Playwright. |
| `e2e/reports/html/` | Relatório HTML navegável. |
| `e2e/.artifacts/test-results/` | Traces, screenshots e contextos de falha. |
| `e2e/.state/qa-session.json` | Sessão usada pelos projetos Playwright. |

Quando a run passa, normalmente não há screenshot nem trace, porque o Playwright está configurado para gerar artefatos apenas em falha.

Não apague esses artefatos sem necessidade: eles são evidência.

## 11. Passo 7 — CDP e navegador headless

CDP significa Chrome DevTools Protocol. É o protocolo usado para controlar o navegador por código.

Neste fluxo:

- o Playwright usa o CDP internamente;
- não executamos um script CDP separado;
- o navegador é o Chromium do sistema, definido por `CODE_CHROMIUM_PATH`;
- não há janela gráfica, X11 ou display.

Se você usar CDP direto em outra auditoria, isso é uma ferramenta diferente; não confunda com esta suíte.

## 12. Passo 8 — Problemas comuns

| Sintoma | Causa provável | Ação |
|---|---|---|
| `Unsupported platform: android` | Tentou `npx playwright test` ou ignorou o wrapper. | Use `npm run code:smoke`. |
| `curl` retorna `000` | Servidor local não está rodando. | Reinicie `python3 -m http.server`. |
| `Executable doesn't exist` | `CODE_CHROMIUM_PATH` ausente ou errado. | Defina o caminho do Chromium. |
| `lock órfão` | Run anterior foi interrompida. | Confirme que não há run ativa e remova `e2e/.state/checkout.lock`. |
| `lock ativo` | Outra execução está rodando. | Espere; não remova o lock. |
| `sem sessão QA` | Credenciais não foram criadas ou falharam. | Rode pelo wrapper; não use `.env.local`. |
| `currentUser is not defined` | Corrida na inicialização do app. | Em testes, espere `typeof currentUser !== 'undefined'` antes de trocar de aba. |
| Timeout em `page.goto` | Servidor travado ou navegador sobrecarregado. | Reinicie o servidor e repita a execução. |
| Falha só em um teste novo | Asserção pode estar diferente do formato real do app. | Leia o erro, corrija o teste e registre a falha intermediária. |

## 13. Passo 9 — Regras de evidência

Ao registrar resultados:

1. Anote o comando completo.
2. Anote o `runId`.
3. Anote a contagem final.
4. Distinga:
   - `PASS`: executado e aprovado;
   - `FAIL`: executado e falhou;
   - `BLOCKED`: não pôde ser concluído;
   - `NOT RUN`: não foi executado.
5. Não transforme “eu li o código” em “eu executei o teste”.
6. Não chame auditoria independente do que é apenas validação interna.

## 14. Exemplo real desta sessão

### 14.1 Testes focados de AUD-07/AUD-08

Comando:

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright \
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser \
npm run code:smoke -- e2e/smoke/visao-geral-contexto.spec.js \
  --grep "score indisponível|score disponível é exibido|fluxo negativo|indicador contextual"
```

Run: `local-58153a92-6c6f-4b7e-8b08-6e280dc493c2`.
Resultado: **6 passed**, incluindo setup QA.

### 14.2 Arquivo específico

Comando:

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright \
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser \
npm run code:smoke -- e2e/smoke/visao-geral-contexto.spec.js
```

Run: `local-ffc2f430-3bba-4052-9404-9a77ddc47750`.
Resultado: **26 passed**.

### 14.3 Smoke completa

Comando:

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright \
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser \
npm run code:smoke
```

Run: `local-234f4808-bbe6-42d1-8d77-d4ccc98575de`.
Resultado: **39 passed, 0 failed, 0 blocked**.
Limpeza: 11 documentos Firestore removidos; conta Auth excluída.

## 15. Limitações deste procedimento

- C.O.D.E. consolidado não foi executado nesta etapa.
- Firebase com dados reais não foi usado.
- Leitor de tela real não foi testado.
- O Playwright em Termux depende do Chromium do sistema; em CI/PC o fluxo padrão é diferente.
- Resultados reportados por outra pessoa devem ser tratados como relatados, até que você reproduza a execução.
