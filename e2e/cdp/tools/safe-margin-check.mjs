/* C.O.D.E. CDP — medição da margem horizontal de segurança (`--safe-inline`).
 *
 * Abre o app no Chromium já em execução com CDP, percorre todas as abas e
 * verifica se o conteúdo visível (exceto elementos fixos) respeita a margem
 * esquerda/direita definida pelo token. Falha (exit 1) se alguma aba violar.
 *
 * Uso:
 *   node e2e/cdp/tools/safe-margin-check.mjs [--port 9222] [--url http://127.0.0.1:8000] [--out dir]
 *
 * Pré-requisitos: app servido (ex.: npm run code:serve) e Chromium aberto com
 * --remote-debugging-port. Escopo: SOMENTE QA. Não altera arquivos de produção.
 */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import {
  connectCdp, cdpPort, appBaseUrl, artifactDir,
  setViewport, navigateAndWait, evalJs,
} from '../core/cdp-client.mjs';

const require = createRequire(import.meta.url);
const { parseSafeInline, marginViolations, summarizeTargets } = require('../core/safe-margin.cjs');

const VIEWPORT = Object.freeze({ width: 390, height: 844 });
const TAB_FALLBACK = ['inicio', 'contas', 'invest', 'pockets', 'cards', 'receivables', 'bills', 'goals', 'menu', 'dashboard', 'dash'];
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

function arg(nome, argv) {
  const i = argv.indexOf(`--${nome}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : null;
}

/* Mede uma view ativa: devolve retângulos visíveis (sem position:fixed). */
function measureExpression(prepare) {
  return `(async () => {
    ${prepare}
    await new Promise((r) => setTimeout(r, 180));
    const view = document.querySelector('.tab-content.active');
    if (!view) return { target: 'desconhecido', error: 'sem view ativa' };
    const vw = window.innerWidth;
    const descrever = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') +
      (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').filter(Boolean).slice(0, 2).join('.') : '');
    const visivel = (el) => {
      /* sr-only e recortes de 1px não são conteúdo visível. */
      if (el.classList && el.classList.contains('sr-only')) return false;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return false;
      if (r.width <= 1 && r.height <= 1) return false;
      const s = getComputedStyle(el);
      return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0 && s.position !== 'fixed';
    };
    const elements = [...view.querySelectorAll('*')].filter(visivel).map((el) => {
      const r = el.getBoundingClientRect();
      return [descrever(el), r.left, r.right];
    });
    return {
      target: view.id || 'view',
      viewport: vw,
      safeInlineRaw: getComputedStyle(document.documentElement).getPropertyValue('--safe-inline'),
      elements,
    };
  })()`;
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

async function capturar(client, prepare) {
  const r = await evalJs(client, measureExpression(prepare));
  if (!r || r.error) throw new Error(`medição falhou: ${r ? r.error : 'sem resposta'}`);
  const value = r.value;
  if (value.error) throw new Error(`medição falhou: ${value.error}`);
  const elements = value.elements.map(([name, left, right]) => ({ name, left, right }));
  const medida = marginViolations(elements, parseSafeInline(value.safeInlineRaw), value.viewport);
  return { target: value.target, ...medida, elements: elements.length };
}

(async () => {
  const port = cdpPort();
  const base = appBaseUrl();
  const client = await connectCdp({ port });
  try {
    await client.Page.enable();
    await client.Runtime.enable();
    await setViewport(client, VIEWPORT);
    await navigateAndWait(client, `${base}/index.html`, { timeoutMs: 60000 });
    await esperarPronto(client);
    await evalJs(client, "document.getElementById('authOverlay')?.classList.add('hidden'); true");

    const tabsRaw = await evalJs(client, "typeof TAB_NAMES !== 'undefined' && Array.isArray(TAB_NAMES) ? TAB_NAMES.slice() : null");
    const tabs = Array.isArray(tabsRaw.value) && tabsRaw.value.length ? tabsRaw.value : TAB_FALLBACK;

    const targets = [];
    const vistos = new Set();
    for (const tab of tabs) {
      const medida = await capturar(client, `switchTab(${JSON.stringify(tab)});`);
      if (vistos.has(medida.target)) continue;
      vistos.add(medida.target);
      targets.push(medida);
    }

    /* Subpágina da carteira: foi a única que violou a margem no passado. */
    const carteira = await capturar(client, `switchTab('invest');
      document.querySelector('#viewInvest [data-invest-view="wallet"]')?.click();`);
    targets.push({ ...carteira, target: 'invest:wallet' });
    await evalJs(client, "document.querySelector('#viewInvest [data-invest-view=\"overview\"]')?.click(); true");

    const resumo = summarizeTargets(targets);
    const safeInline = targets[0] ? targets[0].safeInline : 14;
    const relatorio = {
      schema: 'code-cdp-safe-margin/1.0',
      generatedAt: new Date().toISOString(),
      url: base,
      viewport: VIEWPORT,
      safeInline,
      summary: resumo,
      targets,
    };
    const dir = artifactDir('safe-margin');
    fs.mkdirSync(dir, { recursive: true });
    const arquivo = path.join(dir, 'safe-margin.json');
    fs.writeFileSync(arquivo, JSON.stringify(relatorio, null, 2) + '\n');

    console.log(`margem segura: ${safeInline}px (--safe-inline) · viewport ${VIEWPORT.width}px`);
    console.log('alvo'.padEnd(18), 'esq'.padStart(5), 'dir'.padStart(5), '  status');
    for (const t of targets) {
      console.log(String(t.target).padEnd(18), String(t.minLeft).padStart(5), String(t.minRight).padStart(5), '  ' + t.status);
      for (const v of t.violations.slice(0, 5)) console.log('  ! ' + v.name + ' (esq ' + v.distLeft + ', dir ' + v.distRight + ')');
    }
    console.log(`resultado: ${resumo.status} (${resumo.passed}/${resumo.total} alvos conformes)`);
    console.log(`artefato: ${path.relative(process.cwd(), arquivo)}`);
    if (resumo.status !== 'PASS') process.exitCode = 1;
  } finally {
    try { await client.close(); } catch (e) { console.warn('[cdp] falha ao fechar cliente:', e.message); }
  }
})().catch((e) => {
  console.error(e && e.stack ? e.stack : e);
  process.exit(1);
});
