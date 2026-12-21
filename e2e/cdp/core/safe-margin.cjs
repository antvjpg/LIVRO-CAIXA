'use strict';

/* C.O.D.E. CDP — regra da margem horizontal de segurança (`--safe-inline`).
 *
 * Funções puras: não acessam o navegador. A regra do app é que o conteúdo de
 * cada aba (exceto elementos fixos) respeite 14px nas bordas esquerda e direita.
 */

const DEFAULT_SAFE_INLINE = 14;

function parseSafeInline(value, fallback = DEFAULT_SAFE_INLINE) {
  const n = parseFloat(String(value == null ? '' : value));
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

/* elements: [{ name, left, right }] em coordenadas de viewport.
 * Retorna a menor margem observada e as violações (tolerância para arredondamento). */
function marginViolations(elements, safeInline, viewportWidth, tolerance = 0.5) {
  const safe = parseSafeInline(safeInline);
  const width = Number(viewportWidth);
  if (!Number.isFinite(width) || width <= 0) throw new TypeError('marginViolations: viewportWidth inválido');
  const list = Array.isArray(elements) ? elements : [];
  const violations = [];
  let minLeft = Infinity;
  let minRight = Infinity;
  for (const el of list) {
    if (!el) continue;
    const left = Number(el.left);
    const right = Number(el.right);
    if (!Number.isFinite(left) || !Number.isFinite(right)) continue;
    minLeft = Math.min(minLeft, left);
    minRight = Math.min(minRight, width - right);
    if (left < safe - tolerance || right > width - safe + tolerance) {
      violations.push({
        name: String((el && el.name) || ''),
        left: Math.round(left),
        right: Math.round(right),
        distLeft: Math.round(left),
        distRight: Math.round(width - right),
      });
    }
  }
  return {
    safeInline: safe,
    viewportWidth: width,
    minLeft: Number.isFinite(minLeft) ? Math.round(minLeft) : null,
    minRight: Number.isFinite(minRight) ? Math.round(minRight) : null,
    violations,
    status: violations.length ? 'FAIL' : 'PASS',
  };
}

function summarizeTargets(targets) {
  const list = Array.isArray(targets) ? targets : [];
  const failed = list.filter((t) => t && t.status === 'FAIL');
  return {
    total: list.length,
    passed: list.length - failed.length,
    failed: failed.length,
    status: failed.length ? 'FAIL' : 'PASS',
    failedTargets: failed.map((t) => t.target),
  };
}

module.exports = { DEFAULT_SAFE_INLINE, parseSafeInline, marginViolations, summarizeTargets };
