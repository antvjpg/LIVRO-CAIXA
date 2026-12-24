'use strict';

/* API pública A11Y/PERF.
 * Expõe somente fronteiras de consumo; módulos internos são carregados sob
 * demanda. Importar esta API não inicia browser, sessão CDP ou auditoria. */

function namespace(entries) {
  const cache = new Map();
  const output = {};
  for (const [name, relativePath] of Object.entries(entries)) {
    Object.defineProperty(output, name, {
      enumerable: true,
      get() {
        if (!cache.has(name)) cache.set(name, require(relativePath));
        return cache.get(name);
      },
    });
  }
  return Object.freeze(output);
}

const adapters = namespace({
  axe: './adapters/axe-adapter.cjs',
  fake: './adapters/fake-adapter.cjs',
});

const core = namespace({
  coverageMatrix: './core/coverage-matrix.cjs',
  renderHtmlReport: './core/render-html-report.cjs',
  renderReport: './core/render-report.cjs',
});

const runtime = namespace({
  axeRunner: './runtime/axe-runner.cjs',
  artifactStore: './runtime/artifact-store.cjs',
  themeMatrix: './runtime/theme-matrix.cjs',
  gradientTextContrast: './runtime/gradient-text-contrast.cjs',
  nameVisibleMatch: './runtime/name-visible-match.cjs',
  nonTextContrast: './runtime/non-text-contrast.cjs',
});

const perf = Object.freeze({
  caller: namespace({ entrypoint: './perf/caller.cjs' }),
  adapters: namespace({ cdp: './perf/adapters/cdp-perf-adapter.cjs' }),
  core: namespace({
    requestContract: './perf/core/request-contract.cjs',
    interactionPlan: './perf/core/interaction-plan.cjs',
  }),
  tools: namespace({ exitCodes: './perf/tools/exit-codes.cjs' }),
});

module.exports = Object.freeze({
  version: 1,
  caller: namespace({ entrypoint: './caller.cjs' }),
  adapters,
  core,
  runtime,
  screenReader: namespace({ audit: './screen-reader/audit.cjs' }),
  tools: namespace({ rmMatrixUtils: './tools/rm-matrix-utils.cjs' }),
  perf,
});
