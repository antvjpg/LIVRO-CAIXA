'use strict';

/* Matriz B7: separa cobertura declarada, observação efetiva e limitações.
 * Ausência de coleta nunca é convertida em PASS nem em cobertura presumida. */
function buildCoverageMatrix({
  tabs,
  viewports,
  coverage,
  axeSummaries,
  screenReaderScope,
  screenReaderTabs,
  keyboard,
  reducedMotion,
  manualChecks,
}) {
  if (!Array.isArray(tabs) || !tabs.length || !tabs.every((x) => typeof x === 'string' && x)) {
    throw new TypeError('tabs deve ser uma lista não vazia de identificadores');
  }
  if (!Array.isArray(viewports) || !viewports.length || !viewports.every((x) => Number.isInteger(x) && x > 0)) {
    throw new TypeError('viewports deve conter larguras inteiras positivas');
  }
  if (!coverage || typeof coverage !== 'object' || Array.isArray(coverage)) {
    throw new TypeError('coverage deve ser um objeto');
  }
  if (!axeSummaries || typeof axeSummaries !== 'object' || Array.isArray(axeSummaries)) {
    throw new TypeError('axeSummaries deve ser um objeto');
  }

  const responsiveRows = tabs.flatMap((tab) => viewports.map((width) => {
    const key = `${tab}@${width}`;
    const observed = coverage[key] || null;
    return {
      tab,
      viewportWidth: width,
      status: observed?.status || 'NOT_COLLECTED',
      controlCount: Array.isArray(observed?.controls) ? observed.controls.length : null,
      states: observed?.states || null,
      syncOverlayVisible: typeof observed?.syncOverlayVisible === 'boolean'
        ? observed.syncOverlayVisible
        : null,
      reason: observed?.reason || null,
    };
  }));

  const axeScans = Object.entries(axeSummaries).map(([scenario, summary]) => ({
    scenario,
    executionStatus: summary?.executionStatus || 'UNKNOWN',
    accessibilityState: summary?.state || 'unknown',
    violations: Number(summary?.counts?.violations) || 0,
    incomplete: Number(summary?.counts?.incomplete) || 0,
  }));

  const observedSemanticTabs = screenReaderTabs && typeof screenReaderTabs === 'object'
    && !Array.isArray(screenReaderTabs)
    ? Object.entries(screenReaderTabs).map(([tab, audit]) => ({
      tab,
      collectionStatus: audit?.status || 'UNKNOWN',
      axStatus: audit?.ax?.status || 'UNKNOWN',
      domStatus: audit?.dom?.status || 'UNKNOWN',
      totals: audit?.totals || null,
    }))
    : [];

  return {
    schema: 'a11y-coverage-matrix/1.0',
    declared: {
      responsiveUi: { tabs, viewportWidths: viewports },
      axe: { tabs, viewportWidths: viewports },
      semanticDomAx: {
        viewportWidths: screenReaderScope?.viewports || [1280],
        states: screenReaderScope?.states || [],
        excluded: screenReaderScope?.excluded || [],
      },
      physicalScreenReaders: 'NOT_REQUIRED_BY_OWNER_DECISION',
    },
    responsiveUi: {
      expected: tabs.length * viewports.length,
      observed: responsiveRows.filter((row) => row.status === 'OBSERVED').length,
      rows: responsiveRows,
    },
    axe: { observedScans: axeScans.length, scans: axeScans },
    semanticDomAx: {
      observedTabs: observedSemanticTabs.length,
      tabs: observedSemanticTabs,
    },
    keyboard: keyboard || {},
    reducedMotion: reducedMotion || null,
    manualChecks: Array.isArray(manualChecks) ? manualChecks : [],
  };
}

module.exports = { buildCoverageMatrix };
