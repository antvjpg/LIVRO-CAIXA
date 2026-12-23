/* C.O.D.E. CDP — medição de conforto visual: tipografia, legibilidade e densidade.
 *
 * Percorre todas as abas e coleta, por aba:
 *  - tamanhos de fonte, line-height, largura de linha e área de texto;
 *  - cobertura de conteúdo (união das caixas visíveis com fundo/borda).
 *
 * Uso:
 *   node e2e/cdp/tools/visual-comfort-check.mjs [--port 9222] [--url http://127.0.0.1:8000]
 *     [--width 390] [--out dir] [--strict]
 *
 * Sem --strict é somente medição (exit 0). Pré-requisitos: app servido e
 * Chromium com --remote-debugging-port. Escopo: SOMENTE QA.
 */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import {
  connectCdp, cdpPort, appBaseUrl, artifactDir,
  setViewport, navigateAndWait, evalJs,
} from '../core/cdp-client.mjs';

const require = createRequire(import.meta.url);
const { summarizeTypography, summarizeSpacing, summarizeOversized, summarizeHeadings, coverageRatio, classifyComfort, summarizeTabs } = require('../core/visual-comfort.cjs');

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
  const visivel = (el) => {
    if (el.checkVisibility) return el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    const s = getComputedStyle(el);
    return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0;
  };
  const textos = [];
  const walker = document.createTreeWalker(view, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const texto = node.textContent.trim();
    const el = node.parentElement;
    if (!texto || !el || !visivel(el)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
    if (!rects.length) continue;
    const cs = getComputedStyle(el);
    textos.push({
      fontSize: parseFloat(cs.fontSize),
      lineHeight: cs.lineHeight === 'normal' ? null : parseFloat(cs.lineHeight),
      width: Math.max(...rects.map((r) => r.width)),
      area: rects.reduce((soma, r) => soma + r.width * r.height, 0),
      textLength: texto.length,
    });
  }
  const descrever = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') +
    (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').filter(Boolean).slice(0, 2).join('.') : '');
  const caixas = [];
  const espacos = [];
  const tamanhos = [];
  for (const el of view.querySelectorAll('*')) {
    if (!visivel(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    const cs = getComputedStyle(el);
    const num = (v) => parseFloat(v) || 0;
    tamanhos.push({ el: descrever(el), h: r.height, w: r.width, overflowY: cs.overflowY });
    espacos.push({
      el: descrever(el),
      pt: num(cs.paddingTop), pr: num(cs.paddingRight), pb: num(cs.paddingBottom), pl: num(cs.paddingLeft),
      mt: num(cs.marginTop), mr: num(cs.marginRight), mb: num(cs.marginBottom), ml: num(cs.marginLeft),
      gap: num(cs.rowGap), gapCol: num(cs.columnGap),
    });
    const temFundo = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent';
    const temBorda = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none';
    if (temFundo || temBorda) caixas.push([r.left, r.top, r.right, r.bottom]);
  }
  const titulos = [...view.querySelectorAll('h1,h2,h3,h4')].filter(visivel).map((h) => {
    const r = h.getBoundingClientRect();
    return { el: descrever(h), tag: h.tagName.toLowerCase(), text: (h.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 40), left: r.left };
  });
  const safeInline = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-inline')) || 14;
  return { target: view.id || ${JSON.stringify(tab)}, viewport: { width: window.innerWidth, height: window.innerHeight }, textos, caixas, espacos, tamanhos, titulos, safeInline };
})()`;

(async () => {
  const port = cdpPort();
  const base = appBaseUrl();
  const width = Number(arg('width', process.argv) || 390);
  const strict = process.argv.includes('--strict');
  const client = await connectCdp({ port });
  const tabs = [];
  try {
    await client.Page.enable();
    await client.Runtime.enable();
    await setViewport(client, { width, height: HEIGHT, mobile: true });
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
      const tipografia = summarizeTypography(d.textos);
      const contentCoverage = coverageRatio(d.caixas, d.viewport);
      const areaViewport = d.viewport.width * d.viewport.height;
      const textCoverage = areaViewport ? tipografia.textArea / areaViewport : 0;
      const espacamento = summarizeSpacing(d.espacos);
      const grandes = summarizeOversized((d.tamanhos || []).filter((x) => x.overflowY !== 'auto' && x.overflowY !== 'scroll'), d.viewport);
      const titulosResumo = summarizeHeadings(d.titulos, { safeInline: d.safeInline });
      const metricas = {
        tab: d.target,
        viewport: d.viewport,
        ...tipografia,
        textCoverage: Number(textCoverage.toFixed(3)),
        contentCoverage: Number(contentCoverage.toFixed(3)),
        whitespace: Number((1 - contentCoverage).toFixed(3)),
        spacingAcima: espacamento.acimaDoLimite,
        maxPadding: espacamento.maxPadding,
        maxMargin: espacamento.maxMargin,
        maxGap: espacamento.maxGap,
        spacingPrincipais: espacamento.principais,
        overflowWidth: grandes.largos.length,
        headingIndentAtencao: titulosResumo.atencao,
        titulosRecuados: titulosResumo.titulos.filter((t) => t.status === 'ATENCAO').slice(0, 5),
        titulosDesvio: titulosResumo.titulos.slice(0, 5),
        maioresElementos: grandes.maiores,
      };
      const classificacao = classifyComfort(metricas);
      tabs.push({ ...metricas, status: classificacao.status, issues: classificacao.issues });
    }
  } finally {
    try { await client.close(); } catch (e) { console.warn('[cdp] falha ao fechar cliente:', e.message); }
  }

  const resumo = summarizeTabs(tabs);
  const relatorio = {
    schema: 'code-cdp-visual-comfort/1.0',
    generatedAt: new Date().toISOString(),
    url: base,
    viewport: { width, height: HEIGHT },
    summary: resumo,
    tabs,
  };
  const dir = artifactDir('visual-comfort');
  fs.mkdirSync(dir, { recursive: true });
  const arquivo = path.join(dir, 'visual-comfort.json');
  fs.writeFileSync(arquivo, JSON.stringify(relatorio, null, 2) + '\n');

  console.log(`conforto visual · viewport ${width}×${HEIGHT}`);
  console.log('aba'.padEnd(16), 'textos'.padStart(6), 'fonte'.padStart(6), '<10'.padStart(5), '<12'.padStart(5), 'lh fora'.padStart(8), 'ch'.padStart(5), 'texto%'.padStart(7), 'livre%'.padStart(7), 'esp>'.padStart(5), 'largos'.padStart(7), 'status');
  for (const t of tabs) {
    console.log(
      String(t.tab).padEnd(16),
      String(t.count).padStart(6),
      String(t.minFontSize ?? '-').padStart(6),
      String(t.belowCritical).padStart(5),
      String(t.belowSmall).padStart(5),
      String(t.outsideComfortable).padStart(8),
      String(t.maxCh).padStart(5),
      (t.textCoverage * 100).toFixed(1).padStart(7),
      (t.whitespace * 100).toFixed(1).padStart(7),
      String(t.spacingAcima).padStart(5),
      String(t.overflowWidth).padStart(7),
      t.status === 'PASS' ? 'PASS' : 'ATENCAO'
    );
    for (const i of t.issues) console.log('  ! ' + i);
    if (t.spacingPrincipais && t.spacingPrincipais.length) console.log('  · ' + t.spacingPrincipais.map((x) => x.valor + ' (' + x.ocorrencias + (x.exemplo ? ', ' + x.exemplo : '') + ')').join(', '));
    if (t.maioresElementos && t.maioresElementos.length) console.log('  · maior: ' + t.maioresElementos[0].el + ' ' + t.maioresElementos[0].h + 'px');
    for (const tt of t.titulosRecuados || []) console.log('  · título recuado: ' + tt.el + ' (+' + tt.desvio + 'px) ' + tt.text);
  }
  console.log(`resultado: ${resumo.status} (${resumo.passed}/${resumo.total} abas sem atenção)`);
  console.log(`artefato: ${path.relative(process.cwd(), arquivo)}`);
  if (strict && resumo.status !== 'PASS') process.exitCode = 1;
})().catch((e) => {
  console.error(e && e.stack ? e.stack : e);
  process.exit(1);
});
