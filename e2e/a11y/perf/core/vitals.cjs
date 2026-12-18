'use strict';

/* C.O.D.E. PERF — vitals no estilo Vercel Speed Insights.
 *
 * Reimplementação local da medição que o script do Speed Insights faz com
 * web-vitals (getTTFB, getFCP, getLCP, getCLS, getINP), calculada a partir de
 * entradas cruas de PerformanceObserver. Nenhum dado é enviado a serviço
 * externo: é diagnóstico local do C.O.D.E.
 *
 * Aproximações declaradas (nunca convertidas em PASS):
 * - CLS usa janelas de sessão (1 s entre entradas, 5 s de janela) como a
 *   especificação do web-vitals;
 * - INP usa o p98 das durações máximas por interactionId quando o navegador o
 *   expõe (`inpMs`, exato). Eventos sem interactionId confiável NÃO são
 *   fundidos com os exatos nem em uma única interação artificial: são
 *   agrupados separadamente por nome + janela temporal de 500 ms e publicados
 *   como estimativa com nome próprio (`inpEstimatedMs`, nunca o INP).
 *   `inpQuality` é exact | approximate | mixed | unavailable.
 */

const INP_INTERACTION_WINDOW_MS = 500;

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function round(value, digits = 3) {
  if (!isFiniteNumber(value)) return null;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function computeTtfb(navigation) {
  if (!navigation || !isFiniteNumber(navigation.responseStart)) return null;
  return navigation.responseStart;
}

function computeFcp(paintEntries) {
  const entry = (paintEntries || []).find((item) => item && item.name === 'first-contentful-paint');
  return entry && isFiniteNumber(entry.startTime) ? entry.startTime : null;
}

function computeLcp(candidates) {
  let best = null;
  for (const candidate of candidates || []) {
    if (!candidate || !isFiniteNumber(candidate.startTime)) continue;
    if (
      !best
      || candidate.startTime > best.startTime
      || (candidate.startTime === best.startTime && (candidate.size || 0) > (best.size || 0))
    ) {
      best = candidate;
    }
  }
  if (!best) return null;
  return {
    startTime: best.startTime,
    size: isFiniteNumber(best.size) ? best.size : null,
    id: best.id ?? null,
    url: best.url ?? null,
  };
}

function computeCls(shifts) {
  const entries = (shifts || [])
    .filter((shift) => shift && !shift.hadRecentInput && isFiniteNumber(shift.value))
    .sort((a, b) => a.startTime - b.startTime);
  let max = 0;
  let windowValue = 0;
  let windowStart = 0;
  let lastEntry = 0;
  for (const entry of entries) {
    if (windowValue === 0) {
      windowStart = entry.startTime;
      windowValue = entry.value;
    } else if (entry.startTime - windowStart < 5000 && entry.startTime - lastEntry < 1000) {
      windowValue += entry.value;
    } else {
      max = Math.max(max, windowValue);
      windowStart = entry.startTime;
      windowValue = entry.value;
    }
    lastEntry = entry.startTime;
  }
  return Math.round(Math.max(max, windowValue) * 10000) / 10000;
}

/* FID: atraso entre o primeiro input e o processamento do handler.
 * É a entrada 'first-input'; INP é a métrica vigente, FID fica como legado. */
function computeFid(firstInput) {
  if (!firstInput || !isFiniteNumber(firstInput.startTime)) return null;
  const processingStart = isFiniteNumber(firstInput.processingStart)
    ? firstInput.processingStart
    : firstInput.startTime;
  return Math.max(0, processingStart - firstInput.startTime);
}

/* Chave de interação: id do navegador quando confiável (positivo); senão,
 * nome + janela temporal. O 0 do navegador significa "sem identidade" e
 * nunca é usado como identidade. */
function interactionKey(event) {
  if (Number.isFinite(event.interactionId) && event.interactionId > 0) return `id:${event.interactionId}`;
  const name = typeof event.name === 'string' && event.name ? event.name : 'unknown';
  const start = Number.isFinite(event.startTime) ? event.startTime : 0;
  return `${name}@${Math.floor(start / INP_INTERACTION_WINDOW_MS)}`;
}

function hasReliableInteractionId(event) {
  return Number.isFinite(event.interactionId) && event.interactionId > 0;
}

function p98(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * 0.98) - 1));
  return sorted[index];
}

/* INP exato e estimado NUNCA são fundidos na mesma chave:
 * - exato: agrupa somente eventos com interactionId confiável;
 * - estimado: agrupa eventos sem id por nome + janela de 500 ms, que é uma
 *   aproximação declarada (dois eventos distintos podem cair na mesma janela).
 * O valor exato é o INP; o estimado é publicado ao lado, com nome próprio. */
function computeInpDetails(events) {
  const exact = new Map();
  const approximate = new Map();
  for (const event of events || []) {
    if (!event || !isFiniteNumber(event.duration)) continue;
    const bucket = hasReliableInteractionId(event) ? exact : approximate;
    const key = interactionKey(event);
    const previous = bucket.get(key);
    if (previous === undefined || event.duration > previous) bucket.set(key, event.duration);
  }
  const exactMs = p98([...exact.values()]);
  const approximateMs = p98([...approximate.values()]);
  const quality = exactMs === null && approximateMs === null
    ? 'unavailable'
    : exactMs !== null && approximateMs === null
      ? 'exact'
      : exactMs === null ? 'approximate' : 'mixed';
  return { exactMs, approximateMs, quality };
}

/* INP oficial: SOMENTE o valor calculado com interactionId confiável.
 * Sem eventos identificáveis devolve null (indisponível) — nunca uma
 * estimativa apresentada como INP. */
function computeInp(events) {
  return computeInpDetails(events).exactMs;
}

/* Estimativa de INP por nome + janela de 500 ms para eventos sem
 * interactionId. Tem nome próprio e nunca substitui o INP oficial. */
function computeInpEstimate(events) {
  return computeInpDetails(events).approximateMs;
}

function summarizeVitals(input = {}) {
  const lcp = computeLcp(input.lcpCandidates);
  const events = Array.isArray(input.events) ? input.events : [];
  const inp = computeInpDetails(events);
  return {
    ttfbMs: round(computeTtfb(input.navigation)),
    fcpMs: round(computeFcp(input.paint)),
    lcpMs: lcp ? round(lcp.startTime) : null,
    lcp,
    cls: computeCls(input.layoutShifts),
    fidMs: round(computeFid(input.firstInput)),
    /* inpMs é o INP exato; inpEstimatedMs é a estimativa separada por
       nome+janela e nunca substitui o exato. */
    inpMs: round(inp.exactMs),
    inpEstimatedMs: round(inp.approximateMs),
    inpQuality: inp.quality,
    interactionCount: events.length,
  };
}

module.exports = {
  computeTtfb,
  computeFcp,
  computeLcp,
  computeCls,
  computeFid,
  computeInp,
  computeInpEstimate,
  computeInpDetails,
  interactionKey,
  hasReliableInteractionId,
  summarizeVitals,
};
