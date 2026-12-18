'use strict';

/* API pública CDP. Importar não abre navegador nem cria sessão. */
const protocol = require('./core/cdp-protocol.cjs');
const adapter = require('./adapters/cdp-domain-adapter.cjs');
const lifecycle = require('./core/cdp-session-lifecycle.cjs');
const readiness = require('./core/app-readiness.cjs');
const browser = require('./core/browser-launch.cjs');
const panels = require('./core/panel-catalog.cjs');
const panelOpener = require('./core/panel-opener.cjs');
const qaSession = require('./core/qa-session.cjs');
const repoRoot = require('./core/repo-root.cjs');
const staticServer = require('./core/static-server.cjs');
const visualMeasure = require('./core/visual-measure.cjs');

let standaloneClientPromise;
function loadStandaloneClient() {
  if (!standaloneClientPromise) {
    standaloneClientPromise = import('./core/cdp-client.mjs')
      .catch((error) => { standaloneClientPromise = null; throw error; });
  }
  return standaloneClientPromise;
}

module.exports = Object.freeze({
  protocol, adapter, lifecycle, readiness, browser,
  panels: Object.freeze({ ...panels, ...panelOpener }),
  qaSession, repoRoot, staticServer, visualMeasure,
  loadStandaloneClient,
});
