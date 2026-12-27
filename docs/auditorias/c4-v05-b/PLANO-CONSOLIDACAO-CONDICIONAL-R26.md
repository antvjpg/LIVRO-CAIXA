# Consolidação do harness C.4/R2.6 — propostas condicionais (O-3, O-5, O-6)

> **Artefato histórico (imutável):** registro de rodada de auditoria/validação C4 v0.5.B; preservado para rastreabilidade. Não reescrever; correções posteriores devem constar em documentos novos.

> Documento de decisão. Nenhuma dessas propostas foi executada: todas dependem de uma decisão explícita sobre aposentar revisões, mesclar extensões ou compartilhar fixtures. Base: auditoria de 20/12/2026, HEAD `a2eae76d` e reorganização em `cores/`, `execucoes/` e `evidencias/`.

## O-3 — Unificar A02/A02B e A03/A03B

- **Arquivos envolvidos:** `execucoes/r2-6-6-a02/{validacao-a02.cjs,validacao-bilateral.cjs}`, `execucoes/r2-6-6-a02b/{validacao-a02b.cjs,validacao-bilateral.cjs}`, `execucoes/r2-6-6-a03/validacao-a03.cjs`, `execucoes/r2-6-6-a03b/validacao-a03b.cjs`.
- **Finalidade atual:** as revisões A-02/A-02B (11 casos) e A-03/A-03B (12 casos) executam a mesma matriz sobre o mesmo núcleo A-01B; a variante B é a leitura estrita.
- **Evidência de sobreposição:** `diff` de ~29 linhas (A02/A02B) e ~33 linhas (A03/A03B); `run-c4-r26.cjs` executa as quatro revisões; `validacao-bilateral.cjs` difere apenas na função `has()`.
- **Consumidores:** runner (`--core=${CORE_A01B}`), relatórios `RELATORIO-A02/A02B/A03/A03B` e seus artefatos em `evidencias/`.
- **Alterações necessárias:** validador parametrizado (`--variante=base|estrita`) e helper bilateral com modo; manter um artefato por revisão para preservar os relatórios.
- **Riscos:** apagar a revisão base reduz a rastreabilidade histórica; os relatórios exigem artefato por revisão.
- **Testes necessários:** reexecutar as quatro variantes e comparar resumos/gates; harness C.4 completo.
- **Economia estimada:** 4 → 2 arquivos (2 validadores + 2 helpers viram 1 + 1).
- **Classificação:** **CONDICIONAL**.
- **Decisão pendente:** aposentar formalmente as revisões base (com registro de preservação) ou mantê-las.

## O-5 — Mesclar as extensões de injeção

- **Arquivos envolvidos:** `execucoes/r2-6-6/extension/{manifest.json,sw.js,inject.html,inject.js}` e `execucoes/r2-6-6-d/extension/{...}`.
- **Finalidade atual:** duas extensões Chrome carregadas juntas pelo runner (`--load-extension`), cada uma com `ALVO`, `CSS_TEXT` e título próprios.
- **Evidência de duplicidade:** `manifest.json`, `sw.js` e `inject.html` são idênticos; `inject.js` difere apenas nesses três pontos.
- **Consumidores:** `run-c4-r26.cjs` (as duas extensões) e os validadores que abrem `chrome-extension://<id>/inject.html`.
- **Alterações necessárias:** uma extensão parametrizável em runtime (ex.: query string com alvo/título/CSS) e ajuste dos validadores.
- **Riscos:** descoberta por `chrome.tabs`, mudança do ID derivado do caminho e dos hashes de evidência; pode alterar o resultado.
- **Testes necessários:** harness R2.6.6 e R266-AUD-D completos.
- **Economia estimada:** 4 arquivos (3 idênticos + 1 variante) → 2.
- **Classificação:** **CONDICIONAL**.
- **Decisão pendente:** aceitar a reescrita da extensão e dos hashes correspondentes.

## O-6 — Compartilhar fixtures/casos idênticos

- **Arquivos envolvidos:**
  - `execucoes/r2-6-6-a01/casos.json` = `execucoes/r2-6-6-a01b/casos.json` (SHA `1cbfcf23…`);
  - `execucoes/r2-6-6-a03/fixture.html` = `execucoes/r2-6-6-a03b/fixture.html` (SHA `b7a07bde…`);
  - `execucoes/r2-6-6-r266-aud/fixture.html` = `execucoes/r2-6-6-r266-aud-b/fixture.html` (SHA `eb522a92…`).
- **Finalidade atual:** entradas de teste por revisão.
- **Evidência de duplicidade:** SHA-256 idêntico (confirmado pelo detector e pela auditoria).
- **Consumidores:** validadores e testes de cada revisão; os caminhos aparecem nos artefatos.
- **Alterações necessárias:** fixture compartilhada por família (ex.: `execucoes/fixtures/`) e atualização dos caminhos.
- **Riscos:** quebra o isolamento de evidências por revisão e altera caminhos registrados nos artefatos históricos.
- **Testes necessários:** harness completo após a mudança.
- **Economia estimada:** 3 arquivos.
- **Classificação:** **CONDICIONAL**.
- **Decisão pendente:** o isolamento por revisão vale mais que a economia de 3 arquivos?

## Executadas neste ciclo

| ID | Ação | Resultado |
|---|---|---|
| O-2 | `execucoes/lib/unit-harness.cjs` adotado por AUD/AUD-B/AUD-C/D | 25/24/33/21 PASS, hash verificado |
| O-1 | `execucoes/lib/cdp-harness.cjs` adotado por AUD-D (revisão mais recente) | AUD-D 10/10 navegador, 21/21 unitário |

O harness completo foi reexecutado após cada etapa: **PASS** com resumo idêntico.
