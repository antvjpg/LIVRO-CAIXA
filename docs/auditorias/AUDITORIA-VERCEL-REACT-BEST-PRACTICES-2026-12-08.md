# Auditoria de performance do LIVRO-CAIXA com Vercel React Best Practices

**Data:** 2026-12-08
**Branch:** `feat/code-accessibility`
**HEAD auditado:** `e93acd4235265743613accccd128dd10797ab053`
**Skill aplicada:** `vercel-react-best-practices`
**Origem oficial da Skill:** `https://github.com/vercel-labs/agent-skills`, em `skills/react-best-practices`
**Cópia local:** `.opencode/skills/vercel-react-best-practices/`

## 1. Escopo e método

O LIVRO-CAIXA é uma SPA/PWA em HTML, CSS e JavaScript vanilla, com um Worker Cloudflare e Firebase/Firestore. Ele **não é** uma aplicação React nem Next.js. Por isso, a Skill foi aplicada por equivalência conceitual, não por transposição literal.

Execução:
- três subagentes somente leitura: regras JavaScript, async/listeners e rendering/Worker;
- consolidação pelo agente principal;
- verificação direta dos achados de maior severidade em `sw.js`, `worker/src/index.js`, `index.html` e `js/`;
- nenhum arquivo do aplicativo foi alterado;
- nenhum teste de runtime, Lighthouse, profiling, medição de memória ou benchmark foi executado.

**Limitação central:** as severidades são estimativas estáticas. Onde há impacto de tempo, FOUC, acúmulo de listeners ou concorrência, o item é marcado como **hipótese**, não como comportamento medido.

## 2. Aplicabilidade por categoria

| Categoria da Skill | Aplicabilidade ao LIVRO-CAIXA | Justificativa |
|---|---|---|
| 1. Eliminating Waterfalls | **PARCIAL** | Aplica-se a `async` em JavaScript vanilla e ao Worker; as regras de Suspense/RSC não têm equivalente direto. |
| 2. Bundle Size Optimization | **PARCIAL** | Não há bundler no cliente, mas há scripts externos, carregamento condicional e imports dinâmicos do Worker. |
| 3. Server-Side Performance | **PARCIAL** | O Worker é servidor; as regras de RSC/props são inaplicáveis. Cache, paralelismo de I/O, estado de módulo e `waitUntil` são avaliáveis. |
| 4. Client-Side Data Fetching | **APLICÁVEL** | Deduplicação de requisições, listeners, passive listeners e schema de localStorage têm equivalentes diretos. |
| 5. Re-render Optimization | **NÃO APLICÁVEL** | Não existe React, componentes, hooks ou re-render de componentes React. |
| 6. Rendering Performance | **PARCIAL** | `content-visibility`, resource hints, defer/async, tema antes do paint e precisão de SVG são avaliáveis; Activity/hydration/JSX não. |
| 7. JavaScript Performance | **APLICÁVEL** | Loops, Map/Set, DOM, regex, storage e iterações são padrões reais em `js/`. |
| 8. Advanced Patterns | **NÃO APLICÁVEL** | `useEffectEvent`, refs de handlers e `useLatest` são APIs React. |

## 3. Veredito executivo

A base do LIVRO-CAIXA já tem bons padrões em alguns pontos: uso de `Map`/`Set` em módulos de domínio, `passive: true` nos eventos de scroll/touch, deduplicação de requisições no cliente financeiro e documentação de limites de storage em partes do código.

Os principais riscos estão em:
1. carregamento bloqueante de bibliotecas no `<head>`;
2. precache do Service Worker com arquivo inexistente e cache-buster defasado;
3. robustez do rate limit do Worker quando o KV falha ou não está disponível;
4. ausência de lazy loading das bibliotecas pesadas de importação/exportação;
5. custos quadráticos e trabalho repetido em renderizações de cartões, dashboard, perfil e listas.

## 4. Achados priorizados

### A-01 — Scripts bloqueantes no `<head>` e bibliotecas pesadas sempre carregadas

**Severidade:** Alto
**Regras relacionadas:** `bundle-dynamic-imports`, `bundle-defer-third-party`, `bundle-conditional`, `rendering-script-defer-async`
**Evidência:** `index.html:19-32`

**Fato observado:** há scripts de terceiros para jsPDF, pdf.js, xlsx, docx, mammoth, Chart.js e quatro módulos Firebase, além de dois scripts locais, sem `defer`/`async`. `js/31-import-export.js:130,305` mostra que xlsx/jsPDF são usados em fluxos específicos de exportação, não na inicialização.

**Impacto esperado, não medido:** parse e execução bloqueiam o primeiro carregamento; bytes de bibliotecas de exportação são baixados mesmo sem uso.

**Recomendação:** preservar ordem onde Firebase compat exigir; usar `defer` nos clássicos e carregar xlsx/jsPDF/docx/mammoth/pdf.js sob demanda no fluxo que os usa. Validar em CI/PC antes de remover qualquer biblioteca.

---

### A-02 — Precache do Service Worker contém asset inexistente e a versão registrada está defasada

**Severidade:** Alto
**Regras relacionadas:** `rendering-hydration-no-flicker`, `bundle-analyzable-paths`
**Evidência:** `sw.js:2`, `sw.js:38`, `sw.js:51-58`, `js/99-init.js:20`

**Fato observado:** `APP_SHELL` inclui `./js/domain/diagnostic-log.js`, mas o arquivo não existe no repositório. O install usa `Promise.allSettled` (`sw.js:56`), portanto a falha do precache é absorvida sem sinal claro. A registration usa `sw.js?v=20-02` (`js/99-init.js:20`) enquanto `CACHE_NAME` é `livro-caixa-shell-v20-58` (`sw.js:2`).

**Impacto esperado, não medido:** precache incompleto ou silencioso; diagnóstico de atualização confuso pelo cache-buster defasado.

**Recomendação:** remover a entrada inexistente ou criar o arquivo; trocar `allSettled` por coleta explícita de falhas que invalide o install; alinhar o cache-buster da registration à versão real.

---

### A-03 — Rate limit do Worker falha aberto e o fallback em memória limpa todos os buckets

**Severidade:** Alto condicional; o binding KV atual reduz a exposição
**Regras relacionadas:** `server-no-shared-module-state`, `server-cache-lru` (equivalente)
**Evidência:** `worker/src/index.js:22,35-42`; `worker/src/shared/ratelimit-kv.js:31-47`; `wrangler.jsonc:8`

**Fato observado:** `RATE_LIMIT_KV` está configurado em `wrangler.jsonc:8`, então o caminho normal é KV. Se o KV não estiver presente, o fallback em memória faz `rateBuckets.clear()` ao atingir 500 chaves (`worker/src/index.js:36`), liberando todos os contadores. Se o KV existe mas lança erro, `isRateLimitedKV` captura a exceção e retorna `false` (`ratelimit-kv.js:41-47`), ou seja, falha aberto.

**Impacto esperado, não medido:** janela de bypass do limite sob ausência/falha do KV ou abuso concorrente.

**Recomendação:** não limpar o Map inteiro; remover apenas buckets vencidos ou aplicar eviction limitada. Para KV, registrar a falha e aplicar fail-closed ou limite local de emergência conforme a política de disponibilidade. A leitura-modificação-escrita do KV também não é atômica; documentar essa limitação ou usar Durable Object para limites estritos.

---

### A-04 — Índices de arrays reconstruídos em loops de renderização

**Severidade:** Médio
**Regras relacionadas:** `js-index-maps`, `js-set-map-lookups`, `js-combine-iterations`
**Evidência:** `js/27-cards.js:783`; `js/20-dashboard.js:119-122`; `js/22-profile.js:64-107`; `js/21-ai-features.js:3-5`

**Fato observado:**
- `purchases.filter(p => p.cardId === card.id)` roda dentro de `cards.map` (`js/27-cards.js:783`): O(cartões × compras).
- `recurringBills` passa por filtros encadeados e o comparador de `sort` chama `billDueDateForMonth` duas vezes por comparação (`js/20-dashboard.js:119-122`).
- `entries` é filtrado várias vezes e novamente por mês dentro do loop de meses (`js/22-profile.js:64-107`).
- `categories.find` por lançamento e tokens de texto recalculados por lançamento (`js/21-ai-features.js:3-5`).

**Impacto esperado, não medido:** custo cresce com volume de dados; mais perceptível no dashboard e em cartões com muitas compras.

**Recomendação:** construir `Map` por id uma vez por render; reduzir filtros encadeados em uma passada; pré-computar datas e tokens invariantes fora de `sort`/loops.

---

### A-10 — Trabalho síncrono de log e renderização a cada evento

**Severidade:** Médio
**Regras relacionadas:** `js-request-idle-callback`, `js-cache-storage`, `js-batch-dom-css`
**Evidência:** `js/domain/simple-log.js:60-68`; `js/domain/simple-log.js:121-122`

**Fato observado:** cada evento de LOG grava no `localStorage` e chama `renderizar()` de forma síncrona; a área de log pode ter até 200 linhas e é reconstruída com `innerHTML`.

**Impacto esperado, não medido:** jank quando muitos eventos são emitidos em sequência.

**Recomendação:** fazer batch/debounce da persistência e da renderização; usar `requestIdleCallback` quando disponível e um fallback `setTimeout(0)`; limitar o trabalho ao log visível.

---

### A-11 — Leituras duplicadas do documento raiz e cargas independentes em série

**Severidade:** Médio
**Regras relacionadas:** `client-swr-dedup` (equivalente), `async-parallel`
**Evidência:** `js/18-render-core.js:2617,2809`; `js/17-sync-persistence.js:148,154`

**Fato observado:** `loadProfileSettingsFromCloud` e `loadFinancialIndicatorsFromCloud` buscam o mesmo `docRef().get()` em pontos separados e são aguardadas sequencialmente no `loadState`.

**Impacto esperado, não medido:** uma leitura remota redundante e aumento de latência de inicialização.

**Recomendação:** compartilhar uma única leitura em voo por documento/request e executar as duas cargas independentes com `Promise.all`, preservando os checks de geração.

---

### A-12 — Listeners reanexados em renderizações repetidas

**Severidade:** Médio como hipótese
**Regras relacionadas:** `client-event-listeners`
**Evidência:** `js/18-render-core.js:544-554,594-604`; chamadas citadas em `js/17-sync-persistence.js:514` e `js/99-init.js:439`

**Fato observado:** o HTML só é substituído quando muda, mas os listeners das linhas/botões são anexados novamente a cada chamada de renderização.

**Hipótese não reproduzida:** renders repetidos podem acumular handlers, fazendo um clique alternar o estado N vezes ou parecer inerte.

**Recomendação:** anexar somente após substituição real do HTML ou usar delegação de eventos no container. Criar um teste de repetição de render antes da correção.

---

### A-13 — Atualização de cotações sem deduplicação de execução em voo

**Severidade:** Médio como hipótese
**Regras relacionadas:** `client-swr-dedup` (in-flight)
**Evidência:** `js/29-invest-movements.js:159-171`; entradas em `js/99-init.js:439,1489`, `js/24-automation-render.js:83`

**Fato observado:** há desabilitação de botão, mas não uma promise compartilhada ou flag de módulo que bloqueie chamadas concorrentes de `updateAllInvestmentPrices`.

**Hipótese não reproduzida:** duas chamadas próximas podem duplicar requisições de cotação e persistência.

**Recomendação:** guardar a promise em voo por atualização e retorná-la para chamadas concorrentes.

---

### Demais achados verificados

| ID | Severidade | Regra | Evidência | Achado | Recomendação |
|---|---|---|---|---|---|
| A-05 | Baixo | `js-hoist-regexp` | `js/18-render-core.js:1789` | `new RegExp` por linha dentro de `map`, dependente de `label`. | Cachear por `label` em `Map` ou pré-compilar. |
| A-06 | Baixo | `js-min-max-loop` | `js/18-render-core.js:1822`; `js/21-ai-features.js:3,126`; `js/30-transfer-receipts.js:250`; `js/31-import-export.js:29,545` | `map`/`sort` completos apenas para obter o primeiro item em alguns fluxos. | Uma passada para min/max quando o sort não é reutilizado. |
| A-07 | Baixo | `js-cache-property-access` | `js/27-cards.js:710-733`; `js/16-events-modals.js:283-286` | Índices e `.length` reavaliados em loops. | Cachear item e comprimento. |
| A-08 | Baixo | `js-cache-function-results` | `js/20-dashboard.js:122,221`; `js/31-import-export.js:543-545` | Cálculos invariantes repetidos em comparação/loop. | Pré-computar em `Map`. |
| A-09 | Baixo | `js-batch-dom-css` | `js/00-bootstrap.js:65-68`; `js/domain/simple-log.js:121-122` | Escrita de estilo/DOM seguida de leitura de layout. | Agrupar leituras antes das escritas. |
| A-14 | Baixo | `client-localstorage-schema` | `js/29-invest-movements.js:136,198`; `js/99-init.js:114-150` | `lc_last_quotes` e `livrocaixa_fx_brl` sem versão/limite/validação de idade. | Versionar, limitar e validar expiração. |
| A-15 | Baixo | `async-defer-await` | `js/99-init.js:135-150` | Taxa em cache é aplicada, mas o fetch ocorre mesmo assim. | Buscar só quando o cache estiver vencido. |
| A-16 | Baixo | `async-parallel` | `js/99-init.js:3607-3611` | Extração de páginas de PDF aguardada página a página. | `Promise.all` com concorrência limitada, se a memória permitir. |
| A-17 | Baixo | `js-tosorted-immutable` | `js/29-invest-movements.js:87`; `js/99-init.js:3144`; `js/16-events-modals.js:130,146` | `sort` in-place em arrays compartilhados. | `toSorted()` com fallback ou documentar a mutação intencional. |
| A-18 | Informativo | `js-flatmap-filter` | `js/18-render-core.js:751,2065`; `js/domain/audit-trail.js:216`; `js/31-import-export.js:568` | Cadeias `map().filter(Boolean)`. | `flatMap` apenas quando melhorar clareza. |

## 5. Cobertura das 70 regras

### Eliminating Waterfalls

- **Aplicáveis/verificadas:** `async-cheap-condition-before-await`, `async-defer-await`, `async-parallel`, `async-dependencies`.
- **Sem equivalente React direto:** `async-suspense-boundaries`.
- **Não verificada:** `async-api-routes` — não há React/Next API routes; o Worker foi avaliado apenas nas regras genéricas.

### Bundle Size Optimization

- **Aplicáveis:** `bundle-dynamic-imports`, `bundle-defer-third-party`, `bundle-conditional`.
- **Parciais:** `bundle-barrel-imports`, `bundle-preload`.
- **Não aplicável:** `bundle-analyzable-paths` no cliente; no Worker o único `import()` é literal.

### Server-Side Performance

- **Aplicáveis/parciais:** `server-cache-react` (equivalente a dedup por request), `server-cache-lru`, `server-hoist-static-io`, `server-no-shared-module-state`, `server-serialization`, `server-parallel-fetching`, `server-parallel-nested-fetching`.
- **Não aplicáveis:** `server-auth-actions` como regra React, `server-dedup-props`, `server-after-nonblocking` (não há trabalho pós-resposta; `scheduled` aguarda corretamente).

### Client-Side Data Fetching

- **Aplicáveis:** `client-swr-dedup`, `client-event-listeners`, `client-passive-event-listeners`, `client-localstorage-schema`.
- **Resultado:** nenhuma violação de `passive` material; há oportunidades de dedup, schema e listeners.

### Re-render Optimization

- **Não aplicável:** as 15 regras `rerender-*`, pois não há React, componentes ou hooks.

### Rendering Performance

- **Aplicáveis/parciais:** `rendering-content-visibility`, `rendering-svg-precision`, `rendering-hydration-no-flicker` (equivalente FOUC), `rendering-resource-hints`, `rendering-script-defer-async`, `rendering-conditional-render`.
- **Não aplicáveis:** `rendering-hoist-jsx`, `rendering-hydration-suppress-warning`, `rendering-activity`, `rendering-usetransition-loading`.
- **Não verificada:** `rendering-animate-svg-wrapper` — não há evidência suficiente para afirmar problema.

### JavaScript Performance

- **Aplicáveis/parciais:** `js-batch-dom-css`, `js-index-maps`, `js-cache-property-access`, `js-cache-function-results`, `js-cache-storage`, `js-combine-iterations`, `js-length-check-first`, `js-early-exit`, `js-hoist-regexp`, `js-min-max-loop`, `js-set-map-lookups`, `js-tosorted-immutable`, `js-flatmap-filter`, `js-request-idle-callback`.
- **Resultado:** todas foram classificadas; as de maior impacto estão em A-04, A-10 e A-13.

### Advanced Patterns

- **Não aplicável:** `advanced-effect-event-deps`, `advanced-event-handler-refs`, `advanced-init-once`, `advanced-use-latest` são APIs React.

## 6. Prioridade recomendada

1. **P0:** corrigir A-02 (Service Worker) e A-03 (rate limit), pois afetam funcionamento/segurança observáveis.
2. **P1:** corrigir A-01 (scripts bloqueantes e lazy loading), com validação em CI/PC.
3. **P2:** corrigir A-04, A-10, A-11 e investigar A-12/A-13 com testes reproduzíveis.
4. **P3:** micro-otimizações A-05 a A-18, somente com medição antes/depois.

## 7. O que não foi verificado

- Tempo real de carregamento, LCP, TTI, memória e FPS;
- comportamento em dispositivos móveis reais;
- ganho real de `content-visibility`, `defer` ou lazy loading;
- acúmulo efetivo de listeners em A-12;
- concorrência real de cotações em A-13;
- limite do Worker sob carga;
- execução Firefox/Safari;
- qualquer teste de runtime no Termux, onde Playwright não roda.

Nenhuma regra foi convertida em aprovação sem evidência. Não houve `PASS` contratual e nenhum arquivo do aplicativo foi modificado nesta auditoria.

---

## Retificação da reverificação (09/12/2026)

> Seção aditiva. O relatório original acima foi preservado. Reverificação estática no commit `18b5fe32`.

### Manifesto

| Campo | Valor |
|---|---|
| Auditoria | Reverificação de `AUDITORIA-VERCEL-REACT-BEST-PRACTICES-2026-12-08` |
| Data | 09/12/2026 (`America/Sao_Paulo`); horário exato não cronometrado |
| Repositório / branch | LIVRO-CAIXA / `feat/code-accessibility` |
| Commit-base original | `e93acd42` |
| Commit examinado | `18b5fe32` |
| Working tree | limpo |
| Ambiente / método | Termux/Android; inspeção estática (`git`, `grep`, leitura de arquivos); sem navegador, Playwright ou runtime |
| Natureza | somente leitura |

### Comparabilidade

- Entre `e93acd42` e `18b5fe32` houve 4 commits de distância. O diff não é apenas documental: fora de `e2e/` e `docs/`, há 9 arquivos alterados — `sw.js` (+1), `js/13-backup.js` (+22/−2), `js/17-sync-persistence.js` (+4/−1), `js/24-automation-render.js` (+1), `js/25-bills-receivables.js` (+21/−9), `js/99-init.js` (+11), `js/domain/security-utils.js` (+6), `functions/src/notification-plan.js` (+11/−3) e `worker/test/notification-plan.test.mjs` (+47).
- Esses deslocamentos explicam as diferenças de linha em A-02, A-11, A-16 e A-17. Nenhuma das alterações resolveu qualquer achado.
- Método, amostra e classificação permanecem os mesmos.

### Achados reverificados

| Grupo | Estado em 09/12/2026 | Observação |
|---|---|---|
| A-01 | CONFIRMADO | Ressalva: há 3 scripts locais no `<head>` (`index.html:29,30,32`), não 2. |
| A-02 | CONFIRMADO | `js/domain/diagnostic-log.js` continua ausente, mas segue no precache (`sw.js:39`). |
| A-03 | CONFIRMADO | `rateBuckets.clear()` em `worker/src/index.js:36`; fallback do KV falha aberto. |
| A-04 | CONFIRMADO | `purchases.filter` dentro de `cards.map` em `js/27-cards.js:783`, entre outros. |
| A-05, A-07, A-08, A-09, A-14, A-15, A-18 | CONFIRMADO | Padrões permanecem nos locais indicados. |
| A-06 | CONFIRMADO com ressalva | Em `js/31-import-export.js:29` o `sort` é reutilizado para primeiro e último item — PARCIAL nessa linha. |
| A-10 | CONFIRMADO | Log e renderização síncronos em `js/domain/simple-log.js:65-68,121-122`. |
| A-11 | CONFIRMADO com ressalva | Duas operações assíncronas em série (`js/17-sync-persistence.js:149,155`): `loadProfileSettingsFromCloud()` faz `docRef().get()` em `js/18-render-core.js:2622`; `loadFinancialIndicatorsFromCloud()` é outra operação, não a mesma leitura. |
| A-12, A-13 | CONFIRMADO no código; efeito HIPÓTESE | Acúmulo de listeners e concorrência real de cotações não reproduzidos. |
| A-16, A-17 | CONFIRMADO | Linhas deslocadas (+11 em `js/99-init.js`), comportamento igual. |

### Verificação do relatório

- Os 18 IDs (`A-01`…`A-18`) não têm lacunas nem duplicatas.
- A contagem de 70 regras confere (72 arquivos em `rules/`, menos `_sections.md` e `_template.md`).
- Todos os caminhos citados existem, exceto `js/domain/diagnostic-log.js` — que é o próprio achado A-02.
- A conclusão e as prioridades continuam compatíveis com o código atual; nada foi resolvido desde a rodada original.

### Cobertura e veredito

- CONCLUÍDA: verificação estática dos achados.
- NÃO INVESTIGADA: reprodução de impacto em runtime (tempo de carregamento, LCP, TTI, memória, FPS, A-12/A-13, carga do Worker).
- **Veredito:** APROVADA COM RESSALVAS. As ressalvas são a contagem de scripts locais em A-01, a imprecisão parcial em A-06 e os deslocamentos de linha explicados por commits posteriores.

### Preservação

Nenhum arquivo do aplicativo foi alterado por esta reverificação; o relatório original permanece intacto. Observação posterior: durante a tarefa surgiram alterações concorrentes no working tree em `js/18-render-core.js`, `js/20-dashboard.js` e `js/24-automation-render.js`; elas não pertencem a esta reverificação e não foram avaliadas aqui.
