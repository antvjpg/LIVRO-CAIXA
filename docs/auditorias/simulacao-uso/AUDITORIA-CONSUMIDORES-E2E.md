# Auditoria dos consumidores E2E do SIM

> **Nota histórica (snapshot 17/12/2026):** nomes de arquivos/specs/views refletem o snapshot auditado; confirmar existência/nomes atuais no código antes de reutilizar.

**Data:** 17/12/2026  
**Branch:** `feat/code-accessibility`  
**Commit-base:** `8ad64df7`  
**Escopo:** apenas o workflow CODE E2E (`e2e/livro-caixa/**/*.spec.js` e `auth/qa.setup.js`)

Fora do escopo por decisão atual: `helpers`, `fixtures`, `reports`, `scripts` e ferramentas visuais.

## 1. Método

Varredura estática das linhas que contêm `page.*`, `locator()`, `expect()`, `app.*`, `sim.*` ou adaptador. Cada ocorrência recebeu uma classificação:

| Classificação | Significado |
|---|---|
| `JA_USA_SIM` | já consome SIM ou adaptador |
| `JA_USA_API_CENTRAL` | já consome a API central do C.O.D.E. |
| `PODE_MIGRAR` | há equivalente direto no SIM |
| `PODE_MIGRAR_COM_GATE` | há equivalente, mas o SIM não tem auto-retry; exige espera antes |
| `EXIGE_CAPACIDADE` | não há equivalente atual; só implementar após a política do SIM |
| `HELPER_APP` | depende do helper do app; fora da migração por enquanto |
| `DEVE_PERMANECER` | sessão, evidência, asserção de domínio ou controle incompatível |
| `CONTINUACAO` / `IGNORAR` | linha de continuação ou comentário |

## 2. Totais

| Classificação | Ocorrências |
|---|---:|
| `DEVE_PERMANECER` | 684 |
| `PODE_MIGRAR` | 211 |
| `EXIGE_CAPACIDADE` | 202 |
| `HELPER_APP` | 193 |
| `PODE_MIGRAR_COM_GATE` | 183 |
| `JA_USA_SIM` | 20 |
| `CONTINUACAO` | 10 |
| `OUTRO` | 2 |
| `IGNORAR` | 1 |
| `JA_USA_API_CENTRAL` | 1 |
| **Total** | **1507** |

## 3. Por arquivo

| Arquivo | Classificações |
|---|---|
| `auth/qa.setup.js` | HELPER_APP=4, PODE_MIGRAR_COM_GATE=2, DEVE_PERMANECER=3 |
| `caixinhas/caixinhas.spec.js` | JA_USA_SIM=1, EXIGE_CAPACIDADE=14, HELPER_APP=20, PODE_MIGRAR=22, PODE_MIGRAR_COM_GATE=17, DEVE_PERMANECER=66, CONTINUACAO=1 |
| `cartoes/cartoes.spec.js` | DEVE_PERMANECER=5, JA_USA_SIM=1, PODE_MIGRAR=10, PODE_MIGRAR_COM_GATE=3, HELPER_APP=2 |
| `categorias/categorias.spec.js` | JA_USA_SIM=1, EXIGE_CAPACIDADE=20, HELPER_APP=5, PODE_MIGRAR=28, PODE_MIGRAR_COM_GATE=20, DEVE_PERMANECER=13 |
| `integracao/cartao-fatura.spec.js` | DEVE_PERMANECER=9 |
| `integracao/mov-dashboard.spec.js` | DEVE_PERMANECER=7, OUTRO=1 |
| `investimentos/agrupamento.spec.js` | JA_USA_SIM=1, HELPER_APP=4, DEVE_PERMANECER=7, EXIGE_CAPACIDADE=13, PODE_MIGRAR=5, PODE_MIGRAR_COM_GATE=8 |
| `investimentos/crud.spec.js` | JA_USA_SIM=1, EXIGE_CAPACIDADE=26, PODE_MIGRAR=28, HELPER_APP=10, DEVE_PERMANECER=26, PODE_MIGRAR_COM_GATE=23 |
| `investimentos/investimentos.spec.js` | JA_USA_SIM=1, EXIGE_CAPACIDADE=20, PODE_MIGRAR=14, HELPER_APP=7, DEVE_PERMANECER=28, PODE_MIGRAR_COM_GATE=20, CONTINUACAO=8 |
| `metas/metas.spec.js` | JA_USA_SIM=1, EXIGE_CAPACIDADE=39, HELPER_APP=33, PODE_MIGRAR=30, DEVE_PERMANECER=106, PODE_MIGRAR_COM_GATE=23, OUTRO=1 |
| `movimentacoes/movimentacao.spec.js` | HELPER_APP=19, DEVE_PERMANECER=19 |
| `orcamento/orcamento.spec.js` | HELPER_APP=30, PODE_MIGRAR_COM_GATE=10, PODE_MIGRAR=1, EXIGE_CAPACIDADE=17, DEVE_PERMANECER=19, CONTINUACAO=1 |
| `receivables/receivables.spec.js` | HELPER_APP=3, DEVE_PERMANECER=6, PODE_MIGRAR=9, PODE_MIGRAR_COM_GATE=6, EXIGE_CAPACIDADE=3 |
| `seguranca/regras-firestore.spec.js` | DEVE_PERMANECER=5 |
| `smoke/a11y-runtime.spec.js` | IGNORAR=1, JA_USA_SIM=13, JA_USA_API_CENTRAL=1, HELPER_APP=6, DEVE_PERMANECER=15, EXIGE_CAPACIDADE=2, PODE_MIGRAR_COM_GATE=5, PODE_MIGRAR=1 |
| `smoke/auth-diagnostic.spec.js` | DEVE_PERMANECER=1, PODE_MIGRAR_COM_GATE=9, EXIGE_CAPACIDADE=6, PODE_MIGRAR=1 |
| `smoke/cancelamento-fisico.spec.js` | DEVE_PERMANECER=28 |
| `smoke/inicio-orcamentos.spec.js` | HELPER_APP=10, PODE_MIGRAR_COM_GATE=7, DEVE_PERMANECER=88, EXIGE_CAPACIDADE=1, PODE_MIGRAR=2 |
| `smoke/inicio.spec.js` | HELPER_APP=19, PODE_MIGRAR_COM_GATE=20, EXIGE_CAPACIDADE=36, DEVE_PERMANECER=102, PODE_MIGRAR=17 |
| `smoke/smoke.spec.js` | HELPER_APP=3, PODE_MIGRAR_COM_GATE=7, PODE_MIGRAR=2, EXIGE_CAPACIDADE=1, DEVE_PERMANECER=3 |
| `smoke/teclado-foco.spec.js` | DEVE_PERMANECER=10, HELPER_APP=5, PODE_MIGRAR_COM_GATE=2, PODE_MIGRAR=8, EXIGE_CAPACIDADE=3 |
| `smoke/visao-geral-contexto.spec.js` | HELPER_APP=13, DEVE_PERMANECER=118, PODE_MIGRAR_COM_GATE=1, PODE_MIGRAR=33, EXIGE_CAPACIDADE=1 |

## 4. O que já usa SIM

20 ocorrências: B7 (`a11y-runtime.spec.js`), `caixinhas`, `cartoes`, `categorias`, `investimentos/agrupamento`, `investimentos/crud`, `investimentos/investimentos` e `metas`. São imports do adaptador e uso de `simCtx`/ações.

## 5. Candidatos diretos a migração

`PODE_MIGRAR` = 211:

- 106 preenchimento/seleção de campos;
- 87 clique simples;
- 12 teclado;
- 5 esperas de visibilidade;
- 1 asserção de visibilidade.

`PODE_MIGRAR_COM_GATE` = 183:

- 104 asserções com auto-retry;
- 52 asserções de texto;
- 19 asserções de classe;
- 8 asserções de classe negativa.

O gate é obrigatório porque `expect()` do Playwright tenta novamente e as asserções do SIM são imediatas.

## 6. Exige capacidade nova

202 ocorrências:

- 124 locators compostos não mapeados automaticamente;
- 62 sem equivalente direto na API atual;
- 12 asserções de valor;
- 2 leituras por `evaluate`;
- 1 propriedade JS;
- 1 checkbox.

Nenhuma dessas capacidades deve ser implementada automaticamente: elas precisam passar pela política do SIM.

## 7. Conclusão

A migração segura do CODE E2E pode começar pelos 211 casos diretos, com gate nos 183 casos de asserção. Os 202 casos de capacidade nova ficam suspensos até aprovação pela política.

A relação completa por ocorrência está em `docs/auditorias/simulacao-uso/AUDITORIA-CONSUMIDORES-E2E.json`.
