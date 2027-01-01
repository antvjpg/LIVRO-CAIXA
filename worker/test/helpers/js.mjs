/* Fonte única do JS do app para os testes.
   app.js foi dividido em js/ por responsabilidade preservando a ordem
   de execução: bootstrap top-level → arquivos de responsabilidade →
   dispatcher DOMContentLoaded. readAppJs(ROOT) concatena os arquivos
   na mesma ordem de carga do index.html, então qualquer asserção de
   padrão no JS continua válida independentemente do arquivo que o
   contém. */
import fs from "node:fs";
import path from "node:path";

export const JS_FILES = [
  "00-bootstrap.js",
  "09-runtime.js",
  "10-state.js",
  "11-domain.js",
  "12-auth.js",
  "13-backup.js",
  "14-theme.js",
  "15-nav.js",
  "15-menu-views.js",
  "16-sync-ui.js",
  "17-sync.js",
  "34-pin.js",
  "35-search.js",
  "36-notify.js",
  "37-bank.js",
  "38-category.js",
  "39-pockets.js",
  "40-invest.js",
  "41-config.js",
  "42-balance.js",
  "43-ledger.js",
  "18-views.js",
  "19-goals.js",
  "20-filters.js",
  "20-chart.js",
  "20-dash-calc.js",
  "20-dash-tab.js",
  "20-dashboard.js",
  "21-insights.js",
  "22-profile.js",
  "23-labs-prefs.js",
  "24-render-ui.js",
  "25-bills.js",
  "26-receipts.js",
  "27-cards.js",
  "29-reconcile.js",
  "30-transfer.js",
  "31-import-export.js",
  "32-auth-ui.js",
  "33-base-forms.js",
  "99-init.js"
];

export function readAppJs(root) {
  return JS_FILES.map((file) =>
    fs.readFileSync(path.join(root, "js", file), "utf8")
  ).join("\n");
}
