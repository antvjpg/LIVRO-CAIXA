# C.O.D.E. — FASE 0: AUDITORIA (somente leitura)

Data: 2026-09-27 · Repositório: `antvjpg/LIVRO-CAIXA` · Branch: `feature/code-qa` · HEAD `1152fbc`
Método: inspeção direta de código (nenhuma alteração no aplicativo foi feita nesta fase).

> **Atualizado em 07/11/2026 (main `a44c74b`).** A auditoria original foi feita em `1152fbc`, quando todo o JS era inline em `index.html`. Em `208c0eb` o JS passou para `app.js` + `patches.js`; na refatoração atual `app.js` foi dividido em `js/` (`js/00-bootstrap.js`…`js/32-auth-wiring.js`, `js/99-init.js`), com `js/legacy/patches.js`, `js/domain/*` e `js/data/emoji-catalog.js`. Em novembro de 2026 a LIA/IA, o OCR assistido e a integração MCP foram removidos do projeto (o módulo `js/33-mcp-bridge.js` e a pasta `ocr/` não existem mais). As referências `app.js:<linha>` abaixo são **históricas** (o conteúdo foi preservado nos módulos `js/`); as referências `index.html:<linha>` são HTML.

**Relação com a implementação posterior (reconciliação F1.4, 20/11/2026):** esta é uma auditoria **diagnóstica** de 27/09/2026 (`feature/code-qa`, HEAD `1152fbc`). Um dos achados — concentração de `onAuthStateChanged` em `99-init.js` e listener redundante de `syncProfileEmail` — foi tratado pelo relatório de implementação `docs/implementacoes/autenticacao/REFATORACAO-AUTENTICACAO-RELATORIO.md` (commit `7f806e5`, 02/11/2026), que moveu o handler para `js/32-auth-wiring.js`. Achados históricos, correções implementadas, riscos residuais e itens não validados são mantidos distintamente: o resultado de CI citado na seção 6 é de 07/11/2026 e **não** é uma validação executada nesta reconciliação. Teste estático, stub ou inspeção não equivalem a autenticação real nem a sincronização Firebase/Firestore ponta a ponta.

---

## 1. Arquitetura encontrada

| Camada | Achado | Onde |
|---|---|---|
| Frontend | SPA única: `index.html` (HTML puro) + módulos `js/` (`js/00`…`js/32`, `js/99-init.js`, `js/legacy/patches.js`, `js/domain/*`, `js/data/emoji-catalog.js`), CSS em `style/*.css` | raiz + `js/` |
| PWA | Service Worker network-first HTML/JS/CSS, shell precacheado (módulos `js/`, patches, emoji e CSS — a pasta `ocr/` foi removida do projeto em nov/2026) | `sw.js:2` (`CACHE_NAME=livro-caixa-shell-v20-56`) |
| Backend | Cloudflare Worker `livro-caixa-ai` (apenas `/financial` e push; IA/MCP removidos) | `worker/wrangler.toml`, `worker/src/index.js` |
| Indicadores | `js/domain/financial-client.js` (BCB SGS + Tesouro) — única porta de entrada do FE para `/financial` | `js/domain/financial-client.js:1-35` |
| Cartões | Motor próprio: `js/domain/card-engine-v3-combined.js` (engine + adapter no mesmo arquivo) | `js/domain/` |
| Build | **Não existe** — app estático servido direto (dev em `http://127.0.0.1:8000`) | `worker/wrangler.toml:10` (`ALLOW_ORIGINS` inclui `localhost:8000`) |
| Publicação | (estado em 27/09/2026) GitHub Pages `https://antvjpg.github.io` + Worker (deploy automático) | `.github/workflows/worker.yml` — **atualização factual (27/12/2026):** `pages.yml` foi removido; confirmar estado atual de publicação/deploy antes de assumir GitHub Pages ativo. |

## 2. Autenticação

- Firebase Auth (compat SDK), projeto `livro-caixa-54357` — config é pública em `app.js:6-13`.
- **E-mail/senha**: `auth.signInWithEmailAndPassword` / `createUserWithEmailAndPassword` (`app.js:13504-13505`), ligados ao `#authSubmit`.
- **Google**: `signInWithPopup` (`app.js:13551`) — **não usado pelo C.O.D.E.** (popup + conta real).
- Modo inicial é **login**: `isSignupMode = false` (`app.js:423`); troca via `#authToggleLink`.
- Erros traduzidos em PT-BR em `translateAuthError()` (`app.js:13444`) → mensagens úteis para detectar estado: `Conta não encontrada. Crie uma conta.`, `Já existe uma conta com esse e-mail.`, `Este domínio não está autorizado no Firebase.`
- Sessão: `auth.onAuthStateChanged` (`app.js:13647`) → esconde `#authOverlay` (classe `hidden`), chama `loadState()`.
- Aparece `#userBar` com e-mail do usuário (`renderUserBar`, `app.js:13407`) e `#profileEmail` (`index.html:403`).
- Logout: `auth.signOut()` em `#btnLogout` / `#btnProfileLogout` / `#btnPinLogout`.

## 3. Persistência e isolamento de dados

- Firestore: **todo dado fica em `livrocaixa/{uid}/*`** (`app.js:1058`, `docRef()`).
- 13 subcoleções (`COLLECTIONS`, `app.js:1065`): `banks, categories, entries, investments, pockets, yieldsLog, recurringBills, receivables, budgets, goals, cards, purchases, invoiceLaunches` + `diagnostics` (`app.js:1911`).
- Escrita: `persistNow() → commitDiff()` com batch diff set/delete (`app.js:1939-1953`).
- Leitura: `onSnapshot` por coleção com cache offline (`loadState`, `app.js:1581`); gate de prontidão `body.is-data-loading` adicionado/removido em `app.js:1589`/`app.js:1732` e `#syncOverlay.hidden`.
- localStorage usado só para estado não financeiro (`theme`, `livrocaixa_sync_errors`, `lc_last_quotes`, período da view).
- **Conclusão de isolamento**: dados são particionados por `uid`. Uma conta QA dedicada isola tudo em `livrocaixa/{uid-qa}`; não há caminho de leitura/escrita cruzada entre usuários no código do cliente.
- Migração legada: documento único `livrocaixa/{uid}` com arrays (`app.js:1645`, dentro de `loadState`) — existe para contas antigas; contas novas ficam só nas subcoleções.

## 4. Módulos e cálculos relevantes

| Conceito | Cálculo | Onde |
|---|---|---|
| Saldo de conta | `initial + Σ in − Σ out` | `bankBalance()` `app.js:2033` |
| Patrimônio | bancos + caixinhas + investimentos (**não** usa lançamentos direto) | `renderBalances()` `app.js:2294` |
| Investimentos | valor por tipo (renda fixa/crypto/mercado) | `totalInvestBalance()` `app.js:2043` |
| Cartões/faturas | motor dedicado | `js/domain/card-engine-v3-combined.js` |
| Estados | `currentStateSnapshot()` `app.js:1551` | **não exposto em `window`** |

Selectors estáveis encontrados (usados pelo C.O.D.E., todos existentes — nenhum atributo novo foi adicionado ao app):

- Auth: `#authOverlay`, `#authTitle`, `#authEmail`, `#authPass`, `#authSubmit`, `#authError`, `#authToggleLink`, `#authGoogle`.
- Navegação: `#tabBtnDashboard` → `#viewDashboard`, `#tabBtnCaixa` → `#viewCaixa`, etc. (`index.html:174-181`).
- Carregamento: `body.is-data-loading`, `#syncOverlay`, `#userBar`, `#profileEmail`.
- Saldos: `#balanceStrip` (card `total` = Patrimônio; `.bank-summary-card` = Bancos), `#ledgerBody`, `#ledgerCount`.
- Lançamentos: `#fabAdd` (abre `#panelNovo` na aba Livro-Caixa), `#tglIn`/`#tglOut`, `#fData`, `#fDesc`, `#fBanco`, `#fCategoria`, `#fValor`, `#fSalvar` (`index.html:566-622`).
- Bancos: `.bank-summary-card` → `openBankManagementPanel()` (`app.js:10350`), `#bNome`, `#bSaldo`, `#bSalvar`.
- Modais: `#modalOverlay` + `.panel.open` (aberto por `openModal()`, `app.js:7521`).
- **Atenção**: `openNewEntryModal()` exige ≥1 banco senão abre `alert` + painel de bancos (`app.js:9129-9131`).
- **Atenção**: app usa `alert()`/`confirm()` (`app.js:1719`, `4057`, `5872` entre outros) — Playwright descarta diálogos por padrão; o C.O.D.E. precisa **aceitá-los**.

## 5. Worker e testes existentes

- Testes do Worker: `worker/test/*.test.mjs` (5 arquivos: `audit-trail`, `financial`, `financial-client`, `simple-log`, `style-layout`; `node:test`, **sem rede**, executados por CI).
- CI: `.github/workflows/worker.yml` — roda `node --test worker/test/*.test.mjs` + dry-run do deploy; deploy real só em `main` com `environment: production`. Desde então também `code-e2e.yml` (C.O.D.E.), `pages.yml` (GitHub Pages, **removido posteriormente; estado atual em 27/12/2026 sem `pages.yml` na branch de trabalho**), `eol-check.yml`, `firestore.yml` (regras do Firestore) e `model-failed-alert.yml`.
- **Não existia** `package.json` nem testes frontend/Playwright na época. Hoje: `package.json` na raiz (scripts `code:*` + `@playwright/test` só como devDependency) e `worker/package.json` — ver `e2e/README.md` §2.

## 6. Ambiente (limitações verificadas)

| Verificação | Resultado |
|---|---|
| Node/npm | `v24.18.0` / `11.20.0` ✓ |
| Browser no Termux | Chromium do sistema instalado (`chromium-browser`) ✓ — na época da auditoria original não existia |
| `npx playwright install chromium` | **`Unsupported platform: android`** (falha — mas não é necessário: o Chromium do sistema basta) |
| Playwright no Termux (25/10) | funciona com spoof de plataforma (`process.platform='linux'` antes do require) + `PW_CHROMIUM_EXECUTABLE` — é o caminho usado por `e2e/visual/audit-modais.cjs` e sondas locais |
| `npx playwright test --list` | falha sem o shim (playwright-core rejeita `platform=android` no load) |
| Workaround local de listagem | `Object.defineProperty(process,'platform',{value:'linux'})` via `--require` faz `--list` funcionar |
| `gh` CLI | instalado e autenticado ✓ (ausente na época original) |
| Espaço em disco | 75 GB livres ✓ |

**Conclusão (atualizada em 07/11/2026)**: a validação real da suíte E2E
completa é o **CI do GitHub** — run `42397573276` em 07/11/2026 (commit `a44c74b`) terminou
success com `PASS=34 FAIL=0 BLOCKED=0 SKIPPED=0 FLAKY=0`, gate `--strict`,
`QA CREATED=SIM | FIRESTORE=PASS | AUTH=PASS` e cleanup `PASS`.
No Termux, a inspeção local em navegador real agora é possível (Chromium do
sistema + spoof de plataforma) e é usada pelo harness de auditoria visual; o
caminho validado para a suíte completa (`npm run code:test`) continua sendo
CI/PC.

## 7. Riscos e pontos de atenção

1. **Provedor e-mail/senha** — *hipótese registrada na auditoria, não é estado confirmado*: se estiver desabilitado no console Firebase, o signup falharia (`auth/operation-not-allowed`) com mensagem genérica ("Não foi possível concluir"). Estado informado no Console em 27/09/2026: **ATIVADO** (ver `e2e/README.md` §3). É passo manual documentado.
2. **Domínio autorizado**: `localhost`/`127.0.0.1` precisa estar em "Authorized domains" (padrão do Firebase já inclui localhost; se não, erro `auth/unauthorized-domain` aparece traduzido).
3. **PWA/Service Worker**: pode servir HTML antigo em execução local sobre porta já usada — mitigar com contexto novo/`storageState` limpo e porta dedicada.
4. **Estado exposto**: `banks/entries/...` **não** estão em `window` → a comparação "UI vs estado JS" exigiria injetar observabilidade no app (não feito; documentado como lacuna). Alternativa usada: UI ↔ Firestore REST ↔ oracle.
5. **Contas repetidas**: como `workers_dev` e Pages são públicos, o C.O.D.E. só grava na conta QA; reset via REST limitado ao uid autenticado.
6. Valores externos (BCB/Tesouro) são dinâmicos → asserts devem checar schema/faixa, nunca valor fixo.

## 8. Propostas desta fase

- **Ambiente**: conta QA dedicada no mesmo projeto Firebase (únicos caminhos possíveis sem trocar `firebaseConfig` = alterar o app); isolamento garantido por `livrocaixa/{uid-qa}`. Autoprovisionamento via signup/login do próprio app; identidade QA efêmera por run gerada em memória (senha nunca em arquivo/Git/Secret); fallback manual em `.env.local` gitignored.
- **Fixtures**: prefixo `CODE_TEST_*`, valores redondos (1000/250/200), determinísticas.
- **Oracles**: implementação independente (`e2e/oracles/*.js`) — aritmética própria (ex.: `initial + Σin − Σout`) sem importar código do app; validados por `node --test` localmente.
- **Selectors**: apenas IDs/seletores já existentes (lista da seção 4). Nenhum `data-testid` novo criado — nenhum foi necessário até aqui.
