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
 *   expõe. Eventos sem interactionId confiável NÃO são fundidos em uma única
 *   interação artificial: são agrupados por nome + janela temporal de 500 ms
 *   (aproximação declarada em `inpApproximate`).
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

function computeInp(events) {
  const byInteraction = new Map();
  for (const event of events || []) {
    if (!event || !isFiniteNumber(event.duration)) continue;
    const key = interactionKey(event);
    const previous = byInteraction.get(key);
    if (previous === undefined || event.duration > previous) byInteraction.set(key, event.duration);
  }
  if (byInteraction.size === 0) return null;
  const values = [...byInteraction.values()].sort((a, b) => a - b);
  const index = Math.min(values.length - 1, Math.max(0, Math.ceil(values.length * 0.98) - 1));
  return values[index];
}

function summarizeVitals(input = {}) {
  const lcp = computeLcp(input.lcpCandidates);
  const events = Array.isArray(input.events) ? input.events : [];
  const inp = computeInp(events);
  return {
    ttfbMs: round(computeTtfb(input.navigation)),
    fcpMs: round(computeFcp(input.paint)),
    lcpMs: lcp ? round(lcp.startTime) : null,
    lcp,
    cls: computeCls(input.layoutShifts),
    fidMs: round(computeFid(input.firstInput)),
    inpMs: round(inp),
    /* INP aproximado quando algum evento não tinha interactionId confiável;
       sem eventos, não há INP (nunca zero inventado). */
    inpQuality: inp === null ? 'unavailable' : (events.every(hasReliableInteractionId) ? 'exact' : 'approximate'),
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
  interactionKey,
  summarizeVitals,
};
