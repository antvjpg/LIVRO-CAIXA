'use strict';

/* C.O.D.E. PERF — agregações puras de métricas.
 *
 * Funções sem I/O e sem estado: recebem números observados e devolvem
 * estatísticas. Nenhuma delas classifica rápido/lento, deriva PASS ou aplica
 * threshold: o resultado é sempre descritivo (contagem, soma, máximo, p95).
 */

function roundMs(value, digits = 3) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function finiteValues(values) {
  if (!Array.isArray(values)) return [];
  return values.filter((value) => typeof value === 'number' && Number.isFinite(value));
}

function mean(values) {
  const finite = finiteValues(values);
  if (finite.length === 0) return null;
  return finite.reduce((total, value) => total + value, 0) / finite.length;
}

/* Percentil por posto mais próximo (nearest-rank) sobre cópia ordenada. */
function percentile(values, p) {
  const finite = finiteValues(values);
  if (finite.length === 0) return null;
  if (!Number.isFinite(p) || p < 0 || p > 100) throw new RangeError('percentile: p deve estar entre 0 e 100');
  const sorted = [...finite].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[index];
}

function median(values) {
  return percentile(values, 50);
}

function summarizeDurations(values) {
  const finite = finiteValues(values);
  if (finite.length === 0) return null;
  const total = finite.reduce((sum, value) => sum + value, 0);
  return {
    count: finite.length,
    totalMs: roundMs(total),
    maxMs: roundMs(Math.max(...finite)),
    avgMs: roundMs(total / finite.length),
    medianMs: roundMs(median(finite)),
    p95Ms: roundMs(percentile(finite, 95)),
  };
}

/* Frames rAF: o intervalo mediano é a cadência observada (não presumimos 60 Hz).
 * Um intervalo de N cadências conta N-1 frames perdidos. */
function summarizeFrames(timestamps) {
  const finite = finiteValues(timestamps);
  if (finite.length < 2) {
    return {
      frameCount: finite.length,
      droppedFrames: 0,
      maxDroppedFrames: 0,
      maxFrameMs: null,
      p95FrameMs: null,
      avgFrameMs: null,
      durationMs: 0,
      fps: null,
    };
  }
  const deltas = [];
  for (let i = 1; i < finite.length; i += 1) {
    const delta = finite[i] - finite[i - 1];
    if (delta > 0) deltas.push(delta);
  }
  if (deltas.length === 0) {
    return {
      frameCount: finite.length,
      droppedFrames: 0,
      maxDroppedFrames: 0,
      maxFrameMs: null,
      p95FrameMs: null,
      avgFrameMs: null,
      durationMs: 0,
      fps: null,
    };
  }
  const baseline = median(deltas) || (1000 / 60);
  let droppedFrames = 0;
  let maxDroppedFrames = 0;
  for (const delta of deltas) {
    const dropped = Math.max(0, Math.round(delta / baseline) - 1);
    droppedFrames += dropped;
    if (dropped > maxDroppedFrames) maxDroppedFrames = dropped;
  }
  const durationMs = finite[finite.length - 1] - finite[0];
  return {
    frameCount: finite.length,
    droppedFrames,
    maxDroppedFrames,
    maxFrameMs: roundMs(Math.max(...deltas)),
    p95FrameMs: roundMs(percentile(deltas, 95)),
    avgFrameMs: roundMs(mean(deltas)),
    durationMs: roundMs(durationMs),
    fps: durationMs > 0 ? roundMs(((finite.length - 1) / durationMs) * 1000, 2) : null,
  };
}

function summarizeHeapSamples(samples) {
  if (!Array.isArray(samples) || samples.length === 0) return null;
  const deltas = finiteValues(samples.map((sample) => sample && sample.deltaBytes));
  if (deltas.length === 0) return null;
  return {
    count: deltas.length,
    totalDeltaBytes: deltas.reduce((sum, value) => sum + value, 0),
    maxDeltaBytes: Math.max(...deltas),
    minDeltaBytes: Math.min(...deltas),
  };
}

/* Total Blocking Time: soma do excedente de 50 ms de cada long task iniciada
 * após o FCP (ou de todas, quando o FCP não é observado). Descritivo, sem
 * threshold: não é veredito. */
function computeTbt(longTasks, fcpMs) {
  const tasks = (longTasks || []).filter((task) => task && Number.isFinite(task.duration));
  const after = Number.isFinite(fcpMs) ? tasks.filter((task) => task.startTime >= fcpMs) : tasks;
  let blockingMs = 0;
  for (const task of after) blockingMs += Math.max(0, task.duration - 50);
  return {
    tbtMs: roundMs(blockingMs),
    taskCount: after.length,
    fcpMs: Number.isFinite(fcpMs) ? roundMs(fcpMs) : null,
  };
}

/* Filmstrip do screencast: só os timestamps (segundos) dos quadros exibidos.
 * Gaps em ms; NÃO é Speed Index (que exigiria decodificar a imagem). */
function summarizeFilmstrip(timestamps) {
  const finite = finiteValues(timestamps).sort((a, b) => a - b);
  if (finite.length < 2) {
    return { frameCount: finite.length, durationMs: 0, maxGapMs: null, p95GapMs: null, avgGapMs: null };
  }
  const deltas = [];
  for (let i = 1; i < finite.length; i += 1) deltas.push((finite[i] - finite[i - 1]) * 1000);
  return {
    frameCount: finite.length,
    durationMs: roundMs((finite[finite.length - 1] - finite[0]) * 1000),
    maxGapMs: roundMs(Math.max(...deltas)),
    p95GapMs: roundMs(percentile(deltas, 95)),
    avgGapMs: roundMs(mean(deltas)),
  };
}

/* Ranking descritivo de ofensores por duração; não é veredito. */
function rankMeasures(measures) {
  if (!Array.isArray(measures)) return [];
  return [...measures].sort((a, b) => (b.duration || 0) - (a.duration || 0));
}

module.exports = {
  roundMs,
  mean,
  percentile,
  median,
  summarizeDurations,
  summarizeFrames,
  summarizeHeapSamples,
  computeTbt,
  summarizeFilmstrip,
  rankMeasures,
};
