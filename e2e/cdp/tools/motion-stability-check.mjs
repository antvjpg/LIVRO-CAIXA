/* C.O.D.E. CDP — estabilidade visual e fadiga por movimento.
 *
 * Por aba: coleta deslocamentos de layout (CLS por janela de sessão) e conta
 * animações em execução. Em seguida emula `prefers-reduced-motion: reduce`
 * (Emulation.setEmulatedMedia) e verifica se animações relevantes continuam.
 *
 * Uso:
 *   node e2e/cdp/tools/motion-stability-check.mjs [--port 9222]
 *     [--url http://127.0.0.1:8000] [--width 390] [--out dir] [--strict]
 *
 * Pré-requisitos: app servido e Chromium com --remote-debugging-port.
 * Escopo: SOMENTE QA.
 */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import {
  connectCdp, cdpPort, appBaseUrl, artifactDir,
  navigateAndWait, evalJs,
} from '../core/cdp-client.mjs';

const require = createRequire(import.meta.url);
const { sessionWindowCls, classifyMotion, summarizeMotion } = require('../core/motion-stability.cjs');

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

const ANIMS = `document.getAnimations().filter((a) => a.playState === 'running').map((a) => {
  const timing = a.effect && a.effect.getTiming ? a.effect.getTiming() : {};
  return { nome: String(a.animationName || a.constructor.name || 'anim').slice(0, 40), duracao: Number(timing.duration) || 0, iteracoes: timing.iterations == null ? 1 : timing.iterations };
})`;

const COLETA = (tab) => `(async () => {
  const antes = window.__ls.length;
  switchTab(${JSON.stringify(tab)});
  await new Promise((r) => setTimeout(r, 600));
  const view = document.querySelector('.tab-content.active');
  return { target: view ? view.id : ${JSON.stringify(tab)}, entries: window.__ls.slice(antes), anims: ${ANIMS} };
})()`;

(async () => {
  const port = cdpPort();
  const base = appBaseUrl();
  const strict = process.argv.includes('--strict');
  const client = await connectCdp({ port });
  const abas = [];
  try {
    await client.Page.enable();
    await client.Runtime.enable();
    await client.Emulation.setDeviceMetricsOverride({ width: Number(arg('width', process.argv) || 390), height: HEIGHT, deviceScaleFactor: 1, mobile: true });
    await navigateAndWait(client, `${base}/index.html`, { timeoutMs: 60000 });
    await esperarPronto(client);
    await evalJs(client, "document.getElementById('authOverlay')?.classList.add('hidden'); true");
    await evalJs(client, `(() => {
      window.__ls = window.__ls || [];
      if (!window.__lsObs) {
        window.__lsObs = new PerformanceObserver((list) => {
          for (const e of list.getEntries()) if (!e.hadRecentInput) window.__ls.push({ startTime: e.startTime, value: e.value });
        });
        window.__lsObs.observe({ type: 'layout-shift', buffered: true });
      }
      return true;
    })()`);

    const tabsRaw = await evalJs(client, "typeof TAB_NAMES !== 'undefined' && Array.isArray(TAB_NAMES) ? TAB_NAMES.slice() : null");
    const lista = Array.isArray(tabsRaw.value) && tabsRaw.value.length ? tabsRaw.value : TAB_FALLBACK;
    const vistos = new Set();
    for (const tab of lista) {
      const r = await evalJs(client, COLETA(tab));
      if (!r || r.error) throw new Error(`coleta falhou em ${tab}: ${r ? r.error : 'sem resposta'}`);
      const d = r.value;
      if (vistos.has(d.target)) continue;
      vistos.add(d.target);

      const cls = sessionWindowCls(d.entries);
      const animsNormal = (d.anims || []).length;

      await client.Emulation.setEmulatedMedia({ features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await dormir(150);
      const rr = await evalJs(client, `({ matches: matchMedia('(prefers-reduced-motion: reduce)').matches, anims: ${ANIMS} })`);
      await client.Emulation.setEmulatedMedia({ features: [] });
      const reduzido = rr && rr.value ? rr.value : { matches: false, anims: [] };
      const relevantes = (reduzido.anims || [])
        .filter((a) => a.iteracoes === Infinity || a.iteracoes > 1 || a.duracao > 200)
        .map((a) => a.nome);

      const metricas = {
        tab: d.target,
        cls,
        shifts: (d.entries || []).length,
        animacoesNormais: animsNormal,
        animacoesReduzidas: (reduzido.anims || []).length,
        animacoesRelevantesReduzidas: relevantes,
        mediaReduzidaAtiva: !!reduzido.matches,
        reducaoRespeitada: relevantes.length === 0,
      };
      const c = classifyMotion(metricas);
      abas.push({ ...metricas, status: c.status, severidade: c.severidade, issues: c.issues });
    }
  } finally {
    try { await client.close(); } catch (e) { console.warn('[cdp] falha ao fechar cliente:', e.message); }
  }

  const resumo = summarizeMotion(abas);
  const relatorio = {
    schema: 'code-cdp-motion-stability/1.0',
    generatedAt: new Date().toISOString(),
    url: base,
    viewport: { width: Number(arg('width', process.argv) || 390), height: HEIGHT },
    summary: resumo,
    tabs: abas,
  };
  const dir = artifactDir('motion-stability');
  fs.mkdirSync(dir, { recursive: true });
  const arquivo = path.join(dir, 'motion-stability.json');
  fs.writeFileSync(arquivo, JSON.stringify(relatorio, null, 2) + '\n');

  console.log(`estabilidade e movimento · viewport ${relatorio.viewport.width}×${HEIGHT}`);
  console.log('aba'.padEnd(16), 'shifts'.padStart(6), 'CLS'.padStart(7), 'anim'.padStart(5), 'anim rm'.padStart(7), 'relev. rm'.padStart(9), 'status');
  for (const t of abas) {
    console.log(
      String(t.tab).padEnd(16),
      String(t.shifts).padStart(6),
      String(t.cls).padStart(7),
      String(t.animacoesNormais).padStart(5),
      String(t.animacoesReduzidas).padStart(7),
      String(t.animacoesRelevantesReduzidas.length).padStart(9),
      t.status === 'PASS' ? 'PASS' : 'ATENCAO'
    );
    for (const i of t.issues) console.log('  ! ' + i);
  }
  console.log(`resultado: ${resumo.status} (${resumo.passed}/${resumo.total} abas sem atenção; maior CLS ${resumo.maiorCls})`);
  console.log(`artefato: ${path.relative(process.cwd(), arquivo)}`);
  if (strict && resumo.status !== 'PASS') process.exitCode = 1;
})().catch((e) => {
  console.error(e && e.stack ? e.stack : e);
  process.exit(1);
});
