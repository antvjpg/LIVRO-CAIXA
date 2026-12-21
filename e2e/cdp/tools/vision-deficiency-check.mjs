/* C.O.D.E. CDP — deficiência visual de cor: contraste simulado + evidências.
 *
 * Coleta pares de cor (texto sobre fundo efetivo e tokens semânticos), simula
 * protanopia/deuteranopia/tritanopia/acromatopsia e aponta pares que passam no
 * contraste normal mas caem abaixo do limite na simulação. Também captura
 * screenshots com Emulation.setEmulatedVisionDeficiency como evidência
 * (a análise das imagens é humana; o script não afirma sobre elas).
 *
 * Uso:
 *   node e2e/cdp/tools/vision-deficiency-check.mjs [--port 9222]
 *     [--url http://127.0.0.1:8000] [--width 390] [--out dir] [--strict] [--no-shots]
 *
 * Pré-requisitos: app servido e Chromium com --remote-debugging-port.
 * Escopo: SOMENTE QA.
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
    return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a)].map(Math.round);
  };
  const fundoEfetivo = (el) => {
    const cadeia = [];
    for (let n = el; n; n = n.parentElement) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c && c[3] > 0) cadeia.push(c);
      if (c && c[3] >= 1) break;
    }
    let base = [255, 255, 255];
    if (cadeia.length && cadeia[cadeia.length - 1][3] >= 1) {
      const topo = cadeia.pop();
      base = [topo[0], topo[1], topo[2]];
    }
    for (let i = cadeia.length - 1; i >= 0; i -= 1) base = compor(cadeia[i], base);
    return base;
  };
  const visivel = (el) => (el.checkVisibility ? el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : getComputedStyle(el).display !== 'none');
  const pares = new Map();
  const walker = document.createTreeWalker(view, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const texto = node.textContent.trim();
    const el = node.parentElement;
    if (!texto || !el || !visivel(el)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    if (!range.getClientRects().length) continue;
    const fg = parse(getComputedStyle(el).color);
    if (!fg) continue;
    const bg = fundoEfetivo(el);
    const chave = compor(fg, bg).join(',') + '|' + bg.join(',');
    if (!pares.has(chave)) {
      pares.set(chave, { label: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + '.' + String(el.className || '').split(' ').filter(Boolean).slice(0, 2).join('.'), fg: compor(fg, bg), bg, kind: 'text' });
    }
  }
  const resolver = (nome) => {
    const d = document.createElement('div');
    d.style.color = 'var(' + nome + ')';
    document.body.appendChild(d);
    const cor = getComputedStyle(d).color;
    d.remove();
    return cor;
  };
  const tokens = {};
  for (const nome of ['--success', '--success-subtle', '--danger', '--danger-subtle', '--warning', '--warning-subtle', '--accent', '--accent-foreground', '--surface', '--ink', '--ink-soft', '--paper']) {
    tokens[nome] = resolver(nome);
  }
  return { target: view.id || ${JSON.stringify(tab)}, pares: [...pares.values()], tokens };
})()`;

const TOKEN_PAIRS = [
  ['--success', '--success-subtle', 'text'],
  ['--danger', '--danger-subtle', 'text'],
  ['--warning', '--warning-subtle', 'text'],
  ['--ink', '--paper', 'text'],
  ['--ink-soft', '--paper', 'text'],
  ['--accent-foreground', '--accent', 'text'],
  ['--accent', '--surface', 'ui'],
];

function parseColorStr(str) {
  if (!str) return null;
  let m = /^rgba?\(([^)]+)\)$/.exec(str.trim());
  if (m) { const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] == null ? 1 : p[3]]; }
  m = /^color\(srgb\s+([^)]+)\)$/.exec(str.trim());
  if (m) { const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number); return [p[0] * 255, p[1] * 255, p[2] * 255, p[3] == null ? 1 : p[3]]; }
  return null;
}

(async () => {
  const port = cdpPort();
  const base = appBaseUrl();
  const width = Number(arg('width', process.argv) || 390);
  const strict = process.argv.includes('--strict');
  const noShots = process.argv.includes('--no-shots');
  const client = await connectCdp({ port });
  const pares = [];
  const tokens = {};
  try {
    await client.Page.enable();
    await client.Runtime.enable();
    await client.Emulation.setDeviceMetricsOverride({ width, height: HEIGHT, deviceScaleFactor: 1, mobile: true });
    await navigateAndWait(client, `${base}/index.html`, { timeoutMs: 60000 });
    await esperarPronto(client);
    await evalJs(client, "document.getElementById('authOverlay')?.classList.add('hidden'); true");

    const tabsRaw = await evalJs(client, "typeof TAB_NAMES !== 'undefined' && Array.isArray(TAB_NAMES) ? TAB_NAMES.slice() : null");
    const lista = Array.isArray(tabsRaw.value) && tabsRaw.value.length ? tabsRaw.value : TAB_FALLBACK;
    const vistos = new Set();
    for (const tab of lista) {
      const r = await evalJs(client, COLETA(tab));
      if (!r || r.error) throw new Error(`coleta falhou em ${tab}: ${r ? r.error : 'sem resposta'}`);
      const d = r.value;
      if (d.error) throw new Error(`coleta falhou em ${tab}: ${d.error}`);
      if (vistos.has(d.target)) continue;
      vistos.add(d.target);
      for (const par of d.pares) pares.push({ ...par, label: d.target + ' ' + par.label });
      Object.assign(tokens, d.tokens);
    }

    for (const [fgTok, bgTok, kind] of TOKEN_PAIRS) {
      const fg = parseColorStr(tokens[fgTok]);
      const bg = parseColorStr(tokens[bgTok]);
      if (!fg || !bg) continue;
      const a = fg[3];
      const fgComposto = [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a)].map(Math.round);
      pares.push({ label: `token ${fgTok} sobre ${bgTok}`, fg: fgComposto, bg: [bg[0], bg[1], bg[2]], kind });
    }
  } finally {
    try { await client.close(); } catch (e) { console.warn('[cdp] falha ao fechar cliente:', e.message); }
  }

  const resultados = auditPairs(pares);
  const resumo = summarizeAudit(resultados);
  const dir = artifactDir('vision-deficiency');
  fs.mkdirSync(dir, { recursive: true });

  const capturas = [];
  if (!noShots) {
    const shotClient = await connectCdp({ port });
    try {
      await shotClient.Page.enable();
      await shotClient.Emulation.setDeviceMetricsOverride({ width, height: HEIGHT, deviceScaleFactor: 1, mobile: true });
      await navigateAndWait(shotClient, `${base}/index.html`, { timeoutMs: 60000 });
      await dormir(1500);
      for (const tipo of ['none', ...TIPOS, 'blurredVision']) {
        await shotClient.Emulation.setEmulatedVisionDeficiency({ type: tipo });
        await dormir(150);
        const shot = await shotClient.Page.captureScreenshot({ format: 'png' });
        const arquivo = path.join(dir, `visao-${tipo}.png`);
        fs.writeFileSync(arquivo, Buffer.from(shot.data, 'base64'));
        capturas.push(path.relative(process.cwd(), arquivo));
      }
      await shotClient.Emulation.setEmulatedVisionDeficiency({ type: 'none' });
    } finally {
      try { await shotClient.close(); } catch (e) { console.warn('[cdp] falha ao fechar cliente:', e.message); }
    }
  }

  const relatorio = {
    schema: 'code-cdp-vision-deficiency/1.0',
    generatedAt: new Date().toISOString(),
    url: base,
    viewport: { width, height: HEIGHT },
    summary: resumo,
    results: resultados,
    screenshots: capturas,
  };
  const arquivo = path.join(dir, 'vision-deficiency.json');
  fs.writeFileSync(arquivo, JSON.stringify(relatorio, null, 2) + '\n');

  const atencao = resultados.filter((r) => r.status === 'ATENCAO');
  console.log(`deficiência visual de cor · ${pares.length} pares · viewport ${width}×${HEIGHT}`);
  console.log('par'.padEnd(46), 'base'.padStart(6), 'prot'.padStart(6), 'deut'.padStart(6), 'trit'.padStart(6), 'acro'.padStart(6));
  for (const r of resultados.slice(0, 40)) {
    console.log(
      r.label.slice(0, 46).padEnd(46),
      r.base.toFixed(2).padStart(6),
      r.simulacoes.protanopia.toFixed(2).padStart(6),
      r.simulacoes.deuteranopia.toFixed(2).padStart(6),
      r.simulacoes.tritanopia.toFixed(2).padStart(6),
      r.simulacoes.achromatopsia.toFixed(2).padStart(6)
    );
  }
  for (const r of atencao) console.log(`  ! ${r.label} (limite ${r.limite}): ${r.regressoes.join(', ')}`);
  console.log(`resultado: ${resumo.status} (${resumo.passed}/${resumo.total} pares sem regressão)`);
  if (capturas.length) console.log(`capturas: ${capturas.length} em ${path.relative(process.cwd(), dir)}`);
  console.log(`artefato: ${path.relative(process.cwd(), arquivo)}`);
  if (strict && resumo.status !== 'PASS') process.exitCode = 1;
})().catch((e) => {
  console.error(e && e.stack ? e.stack : e);
  process.exit(1);
});
