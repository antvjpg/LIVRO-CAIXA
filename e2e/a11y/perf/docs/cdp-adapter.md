# C.O.D.E. PERF — adapter CDP real

> **Estado:** implementado em 12/12/2026, em `e2e/a11y/perf/adapters/cdp-perf-adapter.cjs`, com runner em `e2e/a11y/perf/tools/perf-run.cjs`.
> **Uso:** explicar o que o adapter mede no navegador, como, e o que ainda não mede.
> **Precedência:** o código atual de `e2e/a11y/perf/` e a página Notion C.O.D.E. PERF prevalecem sobre este texto quando divergirem.

## Posição

A capability `cdp` reutiliza a infraestrutura existente de `e2e/cdp/`:

- `core/cdp-protocol.cjs` — `validateSession`, `evaluate`, `navigateAndWait`, `setViewport`;
- `core/app-readiness.cjs` — `waitForApp` (prontidão canônica do app);
- `core/browser-launch.cjs` e `core/static-server.cjs` — usados pelo runner.

Nenhum arquivo de `js/`, `style/`, `index.html` ou do worker é alterado. A
instrumentação é injetada em memória via `Runtime.evaluate` e removida ao final
(wrappers de `render*` e observers de `PerformanceObserver`).

## Pesquisa de motores (referências)

| Projeto | O que oferece | Por que não foi adotado |
|---|---|---|
| [Lighthouse](https://github.com/GoogleChrome/lighthouse) | auditoria completa e score | produz *score* (o contrato PERF proíbe score/PASS), é pesado, exige Chrome próprio e Node 22+; não é biblioteca de medição granular por componente |
| [web-vitals](https://github.com/GoogleChrome/web-vitals) | definições canônicas de FCP/LCP/CLS/INP/TTFB | dependência nova; as mesmas APIs nativas (`PerformanceObserver`) já estão disponíveis no Chromium do Termux. As definições foram reimplementadas localmente em `core/vitals.cjs` |
| [Tracium](https://github.com/aslushnikov/tracium) / [trace-engine-cli](https://github.com/ChromeDevTools/trace-engine-cli) | parse de traces do Lighthouse/DevTools | exigem gravar trace (MBs) e parser extra; long tasks vêm nativamente de `PerformanceObserver('longtask')` |
| [cdp-utils](https://github.com/germanbisogno/cdp-utils) | wrappers de Performance/Tracing sobre `chrome-remote-interface` | já temos `cdp-protocol.cjs`; seria duplicação |

Decisão: medir com as **APIs nativas do CDP e do navegador**, sem nova
dependência, reutilizando o que o repositório já tem.

## O que cada dimensão mede

| Dimensão | Fonte | Saída no shape |
|---|---|---|
| `component` | `performance.getEntriesByType('navigation')` + `waitForApp` + wrappers em memória de `window.render*` + `Performance.getMetrics` | `measures[]` (`boot.*`, `render.<fn>` agregado por função, `cdp.ScriptDuration` etc.), `summary`, `blocking` (TBT), `loaf[]` e `interactions[]` (soft navigation por aba) |
| `longtask` | `PerformanceObserver('longtask')` + `PerformanceObserver('long-animation-frame')` | `component.longTasks[]`, `component.blocking` e `component.loaf[]` |
| `animation` | `document.getAnimations()` amostrado por `requestAnimationFrame` durante as interações + timestamps do screencast | `animation.records[]` e `summary` (frames perdidos contra a cadência observada, não contra 60 Hz presumido; `filmstrip` com gaps em ms, sem guardar JPEGs) |
| `paint` | entradas `paint`, candidatos de LCP, `layout-shift` (com fontes), `event`, `first-input` e navigation timing | `paint.firstPaint`, `firstContentfulPaint`, `largestContentfulPaint`, `entries[]`, `layoutShifts` e `vitals` (inclui FID) |
| `resource` | `performance.getEntriesByType('resource')` | `resource.entries[]` (top 10 por duração, só pathname) e `summary` por `initiatorType` |
| `trace` | `Tracing` com `traceConfig.includedCategories`, agregado na chegada | `trace.phases` (scripting/styling/layout/painting), `trace.byName`, `trace.longest[]`, `eventCount`, `capped` |
| `memory` (aditiva) | `performance.memory` antes/depois de cada interação + `JSHeapUsedSize` do CDP | `memory.samples[]`, `summary` e `heap` |

## Vitals no estilo Vercel Speed Insights

`core/vitals.cjs` recria localmente a medição que o script do Speed Insights faz
com `web-vitals` (`getTTFB`, `getFCP`, `getLCP`, `getCLS`, `getINP`), a partir de
entradas cruas:

- TTFB = `navigation.responseStart`;
- FCP = entrada `first-contentful-paint`;
- LCP = maior candidato `largest-contentful-paint`;
- CLS = janelas de sessão (1 s entre entradas, 5 s de janela), ignorando
  `hadRecentInput`;
- INP = p98 da maior duração por `interactionId` (`inpMs`, exato). Eventos sem
  `interactionId` confiável (valor 0/ausente) nunca se fundem com os exatos:
  são agrupados separadamente por nome + janela de 500 ms e publicados como
  `inpEstimatedMs` (estimativa declarada, nunca uma interação única
  artificial nem o INP).

Valores são exatos como o Chromium reporta (ponto flutuante arredondado a 3
casas). CLS é adimensional; TTFB/FCP/LCP/INP são milissegundos. Nada é
convertido em score.

## Interações e INP

Para gerar INP real, o adapter clica nos controles `[data-destination="<aba>"]`
via `Input.dispatchMouseEvent` (`mousePressed`/`mouseReleased`) quando o
elemento existe, tem área, está na viewport e é o elemento no ponto clicado.
Quando não há controle clicável (aba sem botão, elemento coberto, viewport
diferente), ele cai para `window.switchTab` e registra a diferença em
`meta.notes` (`N clique(s) real(is) via Input; M troca(s) programática(s)`).

O observer de eventos usa `durationThreshold: 16` para não perder interações
curtas. Uma execução sem nenhum evento acima do limiar deixa `inpMs` nulo: isso
é ausência de observação, nunca aprovação. `inpQuality` distingue `exact`
(só eventos com `interactionId` confiável), `approximate` (só agrupamento
temporal declarado em `inpEstimatedMs`), `mixed` (há os dois; `inpMs` continua
exato e a estimativa fica ao lado) e `unavailable` (sem interações).

As funções públicas seguem a mesma separação: `computeInp()` devolve somente
o INP exato (`null` sem identidade confiável) e `computeInpEstimate()` devolve
somente a estimativa temporal. Nenhuma das duas devolve o valor da outra.

## Níveis de medição

**Nível baixo — implementado em 12/12/2026** (APIs nativas, custo pequeno):

- **TBT** (`component.blocking`): soma do excedente de 50 ms das long tasks após o FCP;
- **FID** (`vitals.fidMs`): atraso do primeiro input até o handler, via entrada `first-input`;
- **LoAF** (`component.loaf[]`): Long Animation Frames com duração bloqueante e scripts atribuídos (invoker, URL, função, duração, forced style/layout);
- **CPU throttling** (`configuration.values.cpuThrottlingRate`, 1–20): `Emulation.setCPUThrottlingRate` para cenários comparáveis (`--cpu-throttle 4` no runner).

**Nível médio — implementado em 12/12/2026:**

- **Resource Timing** (`resource`): entradas de rede agregadas por `initiatorType`, top 10 por duração, pathname apenas (sem origem nem query);
- **Soft navigation por aba** (`component.interactions[]`): para cada troca, `settleMs`, `renders`, `longTasks`, `longTaskMs` e `layoutShift` medidos entre antes/depois (sem API experimental);
- **Layout shifts por elemento** (`paint.layoutShifts`): valor total e top 5 com `sources[]` (nó, rect anterior/atual).

**Nível médio — em backlog (avaliado e não implementado):**

- **Element Timing:** depende de atributo `elementtiming` no app (mudança de produção fora do escopo);
- **Server Timing:** depende de header `Server-Timing` do servidor (o app é servido estático; GitHub Pages não envia).

**Nível alto — implementado em 12/12/2026:**

- **Trace agregado** (dimensão `trace`): uma interação sob `Tracing`, com agregação incremental e teto de 300 mil eventos. O trace cru (dezenas a centenas de MB) nunca é acumulado em memória nem gravado; só fases, contagem por evento e os 10 eventos mais longos. `traceConfig.includedCategories` é o formato aceito pelo Chromium atual (o parâmetro legado `categories` é rejeitado).
- **Filmstrip** (`animation.summary.filmstrip`): timestamps dos quadros exibidos via screencast (os JPEGs são descartados), com duração, gap máximo, p95 e média em ms. Não é Speed Index.

**Nível alto — em backlog (motivo de segurança):**

- **Speed Index real:** exigiria decodificar cada quadro do screencast para estimar completude visual; não há decodificador de imagem disponível sem dependência nativa (arriscada no Termux).
- **Heap snapshots e allocation profiles:** `HeapProfiler.takeHeapSnapshot` transmite centenas de MB e pode estourar a memória do Termux; a dimensão `memory` já cobre heap usado/total via `performance.memory` e `JSHeapUsedSize`.

## Como executar

```bash
node e2e/a11y/perf/tools/perf-run.cjs                        # todas as dimensões padrão
node e2e/a11y/perf/tools/perf-run.cjs --dims paint,longtask  # subconjunto
node e2e/a11y/perf/tools/perf-run.cjs --reduced-motion reduce
node e2e/a11y/perf/tools/perf-run.cjs --cpu-throttle 4
```

Requisitos: Chromium do sistema no Termux (ou `PW_CHROMIUM_EXECUTABLE`). O
resultado JSON vai para `e2e/.artifacts/performance/` (fora do git). Exit code
(`tools/exit-codes.cjs`): `0` completed, `2` incomplete, `3` rejected, `1`
failed ou estado desconhecido — uma coleta incompleta nunca sai como `0`.

## Limitações

- Números são de uma execução local headless: não comparar com CI ou com
  dados de produção sem declarar a diferença.
- `inpMs` depende de interações reais; abas sem controle clicável não geram INP.
- CLS e INP seguem as aproximações declaradas em `core/vitals.cjs`.
- Sem execução real, o resultado permanece `NOT RUN`; `completed` não é
  aprovação de performance.

## Estado vigente (13/12/2026)

- **`performanceScope.targets`** restringe QUAIS abas são interagidas: cada alvo (`selector` ou `panelId`) precisa existir na página e mapear para um controle `[data-destination]`; alvo inexistente ou seletor inválido é recusado (nunca medição silenciosamente global). Métricas de página (frames, long tasks, paint) continuam globais ao documento, e isso é registrado em `meta.notes`/`targetsResolved`.
- **`target.kind: 'route'`** é recusado no contrato (`target_route_not_supported`) enquanto não existir resolução de `reference` para URL; o adapter CDP navega por `target.url`.
- **`performanceScope.thresholds`** são avaliados descritivamente pelo adapter em `performance.meta.thresholds` (`limit`, `observed`, `available`, `exceeded`). Nunca alteram a coleta nem o `executionStatus`; métrica não coletada fica `available: false` (não é inventada). `minFps` é piso; os demais são teto.
- **Buffers** têm teto (`BUFFER_LIMITS` em `adapters/cdp-perf-adapter.cjs`): render, frames, events 5.000; longTasks, layoutShifts, loafFrames 1.000; lcpCandidates, animations 500. O excedente é contado em `meta.truncated` + nota; nada é descartado em silêncio.
- **`core/lifecycle.cjs`** não está conectado ao Core atual (`core/core.cjs`): é uma máquina de estados disponível para consumidores futuros, não um mecanismo em uso. Cancelamento físico do Chromium não é declarado (`NOT VERIFIED`).
- **Reduced motion**: a emulação (`Emulation.setEmulatedMedia`) e a leitura de `matchMedia` são verificadas em teste; `suppressed` só é verdadeiro quando reduced motion está ativo E a animação declarada tem duração 0. Comprovação ponta a ponta executada em Chromium real local (13/12/2026, `perf-run.cjs --dims animation`, mesmo app e mesma aba): no-preference → `reducedMotionActive: false`, 56 animações observadas, soma de `declaredDurationMs` ≈ 14.413 ms; reduce → `reducedMotionForced: 'reduce'`, `reducedMotionActive: true`, 32 animações, soma ≈ 7.483 ms. A preferência é honrada (menos animações e menos duração declarada); `suppressedCount` ficou 0 em ambos porque nenhuma animação declarou duração 0, e 32 animações com duração ainda rodaram sob reduce: isso é achado para humano, nunca PASS. O comparativo é descritivo, não um limiar. A análise individual das animações remanescentes (classificação SUPRIMIDA / PRESERVADA_INTENCIONALMENTE / NÃO_AVALIADA, hashes dos artefatos, ambiente e limitações) está em `docs/evidencias/P11-REDUCED-MOTION.md`, com os registros brutos versionados em `docs/evidencias/reduced-motion-2026-12-13.json`.
- **CI**: `e2e/a11y/perf/tests/*.test.cjs` executa no workflow C.O.D.E. A11Y (job de contrato, sem browser) via `npm run code:perf`. O runtime CDP permanece separado.
