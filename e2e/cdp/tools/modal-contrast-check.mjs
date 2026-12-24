/* C.O.D.E. CDP — medição de contraste em modais/painéis.
 *
 * Coleta cores de elementos .panel, .modal, [role="dialog"] visíveis
 * e calcula razão de contraste WCAG (4.5:1 texto, 3:1 UI).
 * Também simula deficiências visuais (protanopia/deuteranopia/
 * tritanopia/achromatopsia) e aponta regressões.
 *
 * Uso:
 *   node e2e/cdp/tools/modal-contrast-check.mjs [--port 9222]
 *     [--url http://127.0.0.1:8000] [--width 390] [--out dir]
 *
 * Pré-requisitos: app servido e Chromium com --remote-debugging-port.
 * Escopo: SOMENTE QA (não altera arquivos de produção).
 */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import {
  connectCdp, cdpPort, appBaseUrl, artifactDir,
  setViewport, navigateAndWait, evalJs,
} from '../core/cdp-client.mjs';

const require = createRequire(import.meta.url);
const { TIPOS, auditPairs, summarizeAudit } = require('../core/vision-deficiency.cjs');

const TAB_FALLBACK = ['inicio', 'contas', 'invest', 'pockets', 'cards', 'receivables', 'bills', 'goals', 'menu', 'dashboard', 'dash'];
const HEIGHT = 844;
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

function arg(nome, argv) {
  const i = argv.indexOf(`--${nome}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : null;
}

async function esperarPronto(client, timeoutMs = 20000) {
  const inicio = Date.now();
  while (Date.now() - inicio < timeoutMs) {
    const r = await evalJs(client, "typeof switchTab === 'function' && !!document.querySelector('.tab-content')");
    if (r && r.value === true) return true;
    await dormir(250);
  }
  throw new Error('app não ficou pronto (switchTab ausente)');
}

const COLETA = (tab) => `(async () => {
  switchTab(${JSON.stringify(tab)});
  await new Promise((r) => setTimeout(r, 180));
  const view = document.querySelector('.tab-content.active');
  if (!view) return { target: ${JSON.stringify(tab)}, error: 'sem view ativa' };

  const parse = (str) => {
    if (!str) return null;
    let m = /^rgba?\\(([^)]+)\\)$/.exec(str.trim());
    if (m) { const p = m[1].split(/[,\\s\\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] == null ? 1 : p[3]]; }
    m = /^color\\(srgb\\s+([^)]+)\\)$/.exec(str.trim());
    if (m) { const p = m[1].split(/[\\s\\/]+/).filter(Boolean).map(Number); return [p[0] * 255, p[1] * 255, p[2] * 255, p[3] == null ? 1 : p[3]]; }
    return null;
  };
  const compor = (fg, bg) => {
    const a = fg[3];
    if (a >= 0.999) return [fg[0], fg[1], fg[2]];
    return [0, 1, 2].map((i) => Math.round(fg[i] * a + bg[i] * (1 - a)));
  };
  const visivel = (el) => {
    if (el.checkVisibility) return el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    const s = getComputedStyle(el);
    return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0;
  };
  const fundoEfetivo = (el) => {
    let cur = el;
    while (cur && cur !== document.documentElement) {
      const bg = parse(getComputedStyle(cur).backgroundColor);
      if (bg && bg[3] > 0.01) return [bg[0], bg[1], bg[2], bg[3]];
      cur = cur.parentElement;
    }
    const bodyBg = parse(getComputedStyle(document.body).backgroundColor);
    return bodyBg ? [bodyBg[0], bodyBg[1], bodyBg[2], bodyBg[3]] : [255, 255, 255, 1];
  };
  const isLargeText = (style) => {
    const size = parseFloat(style.fontSize) || 0;
    const weight = Number(style.fontWeight) || 400;
    return size >= 24 || (size >= 18.66 && weight >= 700);
  };

  const seletores = '.panel, .modal, [role="dialog"], .modal-content, .card, .box';
  const candidatos = Array.from(view.querySelectorAll(seletores)).filter(visivel);
  const pairs = [];
  const vistos = new Set();

  for (const el of candidatos) {
    const style = getComputedStyle(el);
    const fg = parse(style.color);
    const bg = fundoEfetivo(el);
    if (!fg) continue;
    const fgRgb = compor(fg, bg);
    const bgRgb = [bg[0], bg[1], bg[2]];
    const texto = (el.textContent || '').trim().slice(0, 40);
    const label = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className ? '.' + String(el.className).trim().split(/\s+/).slice(0, 2).join('.') : '');
    const key = label + '|' + fgRgb.join(',') + '|' + bgRgb.join(',');
    if (vistos.has(key)) continue;
    vistos.add(key);
    const kind = isLargeText(style) ? 'text-large' : 'text';
    pairs.push({
      label: label + (texto ? ' "' + texto + '"' : ''),
      kind,
      fg: fgRgb,
      bg: bgRgb,
    });
  }

  return { target: ${JSON.stringify(tab)}, pairsCount: pairs.length, pairs };
})()`;

async function main(argv = process.argv.slice(2)) {
  const port = cdpPort(argv);
  const baseUrl = appBaseUrl(argv);
  const outDir = artifactDir('modal-contrast', argv);
  const width = Number(arg('width', argv)) || 390;
  fs.mkdirSync(outDir, { recursive: true });

  const client = await connectCdp(port);
  try {
    await client.send('Page.enable');
    await setViewport(client, { width, height: HEIGHT });
    await navigateAndWait(client, `${baseUrl}/index.html`);
    await esperarPronto(client);

    // Esconder auth overlay se presente
    await evalJs(client, `(() => { const o = document.getElementById('authOverlay'); if (o) o.classList.add('hidden'); return true; })()`);

    const tabsRaw = await evalJs(client, `(() => {
      const btns = Array.from(document.querySelectorAll('[data-tab]'));
      return btns.map((b) => b.getAttribute('data-tab')).filter(Boolean);
    })()`);
    const tabs = Array.isArray(tabsRaw && tabsRaw.value) ? tabsRaw.value : TAB_FALLBACK;
    const alvos = tabs.length ? tabs : TAB_FALLBACK;

    const porAba = [];
    const todosPares = [];
    for (const tab of alvos) {
      const coletado = await evalJs(client, COLETA(tab));
      const value = coletado && coletado.value ? coletado.value : { target: tab, error: 'sem valor', pairs: [] };
      const pairs = Array.isArray(value.pairs) ? value.pairs : [];
      const audit = auditPairs(pairs);
      const resumo = summarizeAudit(audit);
      porAba.push({
        tab: value.target || tab,
        pairsCount: pairs.length,
        summary: resumo,
        findings: audit.filter((r) => r.status === 'ATENCAO'),
      });
      todosPares.push(...pairs);
    }

    const auditGlobal = auditPairs(todosPares);
    const summary = summarizeAudit(auditGlobal);

    const report = {
      generatedAt: new Date().toISOString(),
      url: `${baseUrl}/index.html`,
      viewport: { width, height: HEIGHT },
      tipos: TIPOS,
      tabs: porAba,
      global: {
        pairsCount: todosPares.length,
        summary,
        findings: auditGlobal.filter((r) => r.status === 'ATENCAO').slice(0, 50),
      },
    };

    const jsonPath = path.join(outDir, 'modal-contrast.json');
    fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2));

    console.log(`Modal contrast check: ${todosPares.length} pares em ${porAba.length} abas`);
    console.log(`  PASS: ${summary.pass} | ATENCAO: ${summary.atencao}`);
    console.log(`  JSON: ${jsonPath}`);
    if (summary.atencao > 0) {
      console.log('  Achados (primeiros 10):');
      for (const f of report.global.findings.slice(0, 10)) {
        console.log(`    - [${f.kind}] ${f.label}: base=${f.base} limite=${f.limite} regressoes=${f.regressoes.join(',')}`);
      }
    }

    // Não falha por padrão (medição/QA). Exit 0.
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error('modal-contrast-check falhou:', err.message);
  process.exit(1);
});
