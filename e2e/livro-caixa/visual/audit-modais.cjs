/* C.O.D.E. — auditoria visual dos modais em desktop.
 *
 * Escopo: SOMENTE QA. Não altera nenhum arquivo de produção.
 * Objetivo: abrir cada painel do aplicativo em viewport desktop, capturar
 * screenshot e medir problemas objetivos de layout (overflow, corte,
 * conteúdo fora da viewport, alvo de toque sem altura, texto ilegível).
 *
 * IMPORTANTE — modo de execução:
 *   Este script NÃO autentica. Ele esconde o #authOverlay apenas no contexto
 *   do navegador de teste para poder inspecionar a GEOMETRIA dos painéis.
 *   Portanto ele valida ESTRUTURA/LAYOUT (estado vazio), não conteúdo
 *   preenchido. A validação com dados reais exige a conta QA e a cota do
 *   Firestore disponível (ver e2e/README.md).
 *
 * Uso:
 *   node e2e/livro-caixa/visual/audit-modais.cjs [--url http://127.0.0.1:8000] [--out dir]
 */
'use strict';

const fs = require('fs');
const path = require('path');

/* Termux/Android: lançamento do Chromium e servidor estático extraídos para
   e2e/cdp/core/. */
const { withPlatform, PLATAFORMA_HOST, resolveChromiumExecutable, launchOptions } = require('../../cdp/core/browser-launch.cjs');
const { startStaticServer } = require('../../cdp/core/static-server.cjs');
const { waitForAppPage } = require('../../cdp/core/app-readiness.cjs');
const { PANELS } = require('../../cdp/core/panel-catalog.cjs');
const { openPanel } = require('../../cdp/core/panel-opener.cjs');
const { measurePanel } = require('../../cdp/core/visual-measure.cjs');
const { chromium } = withPlatform(PLATAFORMA_HOST, () => require('@playwright/test'));
const EXECUTAVEL_CHROMIUM = resolveChromiumExecutable();

function arg(nome, fallback) {
  const i = process.argv.indexOf(`--${nome}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

/* Raiz do repositório por marcadores do app, com --root explícito. */
const { findRepoRoot } = require('../../cdp/core/repo-root.cjs');
const ROOT = path.resolve(arg('root', findRepoRoot(__dirname)));

/* Servidor HTTP embutido extraído para e2e/cdp/core/static-server.cjs. */

let OUT_DIR = path.resolve(ROOT, arg('out', 'e2e/livro-caixa/visual/saida'));
const SHOT_DIR = path.join(OUT_DIR, 'modais');
const VIEWPORT = { width: 1440, height: 900 };

/* Catálogo de painéis e abridores: e2e/cdp/core/panel-catalog.cjs. */

/* Abertura de painéis: e2e/cdp/core/panel-opener.cjs. */

/* Medições objetivas: e2e/cdp/core/visual-measure.cjs. */

let browser = null;
let embutido = null;
async function limpar() {
  try {
    if (browser) await browser.close();
  } catch (e) {
    console.warn('[visual] falha ao fechar navegador:', e.message);
  }
  try {
    if (embutido) await embutido.close();
  } catch (e) {
    console.warn('[visual] falha ao fechar servidor:', e.message);
  }
}

async function principal() {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  /* Remove capturas da execução anterior: painel bloqueado não gera print, e
     um PNG órfão faria o relatório mostrar um estado que não existe mais. */
  for (const f of fs.readdirSync(SHOT_DIR)) {
    if (f.endsWith('.png')) fs.unlinkSync(path.join(SHOT_DIR, f));
  }
  const externo = arg('url', null);
  embutido = externo ? null : await startStaticServer({ rootDir: ROOT });
  const baseUrl = externo || embutido.url;
  console.log(`[visual] servidor ${externo ? 'externo' : 'embutido'}: ${baseUrl}`);

  browser = await chromium.launch(launchOptions(EXECUTAVEL_CHROMIUM));
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    locale: 'pt-BR',
    timezoneId: process.env.CODE_TIMEZONE || 'America/Sao_Paulo',
  });
  const page = await context.newPage();

  const errosConsole = [];
  const dialogos = [];
  page.on('pageerror', (e) => errosConsole.push(String(e.message).slice(0, 200)));
  page.on('console', (m) => {
    if (m.type() === 'error') errosConsole.push(String(m.text()).slice(0, 200));
  });
  /* Alertas do app são evidência: é assim que ele bloqueia fluxos sem dados. */
  page.on('dialog', async (d) => {
    dialogos.push(d.message());
    await d.dismiss();
  });

  console.log(`[visual] abrindo ${baseUrl}/index.html`);
  await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
  /* O init (js/99-init.js) roda DEPOIS do DOM e chama closeAllPanels(); abrir
     um painel antes disso faz a classe .open ser removida por ele. */
  await waitForAppPage(page).catch((e) => console.warn(`[visual] aviso: ${e.message}; seguindo`));
  await page.waitForTimeout(600);

  /* SOMENTE NO NAVEGADOR DE TESTE: esconder overlays de autenticação/sync para
     os painéis ficarem inspecionáveis sem sessão. Não toca no app. */
  await page.addStyleTag({
    content: '#authOverlay,#syncOverlay,#authDiagnosticPanel{display:none!important}',
  });

  const resultados = [];
  for (const id of PANELS) {
    const antes = errosConsole.length;
    const aberto = await openPanel(page, id);
    if (!aberto.existe) {
      const status = aberto.bloqueado ? 'bloqueado-pelo-app' : 'ausente-no-dom';
      resultados.push({
        id,
        status,
        via: aberto.via,
        motivo: aberto.motivo || 'painel não renderizado',
        dialogo: dialogos.length ? dialogos[dialogos.length - 1] : null,
      });
      console.log(
        `[visual] ${id}: ${status.toUpperCase()} (${aberto.via}` +
        `${aberto.motivo ? ': ' + aberto.motivo : ''})`
      );
      continue;
    }
    /* Espera a transição de opacidade (0.2s) terminar: medir no meio dela
       produzia falso "não exposto". */
    await page
      .waitForFunction(
        () => {
          const o = document.getElementById('modalOverlay');
          return !!o && getComputedStyle(o).opacity === '1';
        },
        null,
        { timeout: 3000 }
      )
      .catch(() => {});
    /* duas frames: evita medir durante transição de classe */
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.waitForTimeout(120);

    const m = await measurePanel(page, id);
    const arquivo = path.join(SHOT_DIR, `${id}.png`);
    await page.screenshot({ path: arquivo, fullPage: false });

    /* Conteúdo rolável: o print do topo corta um controle ao meio e isso é
       normal. Para não confundir rolagem com defeito, capturo também o fim e
       meço o respiro entre o último elemento e a borda inferior. */
    let fim = null;
    if (m.scrollH > m.clientH + 2 || (m.containersRolaveis || []).length > 0) {
      await page.evaluate((panelId) => {
        const p = document.getElementById(panelId);
        if (!p) return;
        p.scrollTop = p.scrollHeight;
        for (const el of p.querySelectorAll('*')) {
          const cs = getComputedStyle(el);
          if (cs.overflowY === 'auto' || cs.overflowY === 'scroll') el.scrollTop = el.scrollHeight;
        }
      }, id);
      await page.waitForTimeout(120);
      const arquivoFim = path.join(SHOT_DIR, `${id}--fim.png`);
      await page.screenshot({ path: arquivoFim, fullPage: false });
      fim = await page.evaluate((panelId) => {
        const p = document.getElementById(panelId);
        if (!p) return null;
        const base = p.getBoundingClientRect().bottom;
        let maior = -Infinity;
        let alvo = null;
        for (const el of p.querySelectorAll('*')) {
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') continue;
          const b = el.getBoundingClientRect();
          if (b.height <= 0) continue;
          if (b.bottom > maior) { maior = b.bottom; alvo = el; }
        }
        return {
          respiroInferior: Math.round(base - maior),
          ultimoElemento: alvo ? `${alvo.tagName.toLowerCase()}${alvo.id ? '#' + alvo.id : ''}` : null,
        };
      }, id);
      if (fim) fim.screenshot = path.relative(ROOT, arquivoFim);
      /* devolve ao topo para o próximo painel não herdar a rolagem */
      await page.evaluate((panelId) => {
        const p = document.getElementById(panelId);
        if (!p) return;
        p.scrollTop = 0;
        for (const el of p.querySelectorAll('*')) {
          const cs = getComputedStyle(el);
          if (cs.overflowY === 'auto' || cs.overflowY === 'scroll') el.scrollTop = 0;
        }
      }, id);
    }

    resultados.push({
      id,
      status: 'ok',
      via: aberto.via,
      screenshot: path.relative(ROOT, arquivo),
      rolagemFim: fim,
      ...m,
      errosConsole: errosConsole.slice(antes, antes + 3),
    });
    console.log(
      `[visual] ${id}: ${m.painel.largura}x${m.painel.altura}` +
      `${m.exposto ? '' : ' NAO-EXPOSTO'}` +
      `${m.overflowX ? ' OVERFLOW-X' : ''}${m.qtdForaHorizontal ? ` fora=${m.qtdForaHorizontal}` : ''}` +
      `${m.qtdCampos ? ` campos=${m.qtdCampos}` : ''}`
    );
  }

  const json = {
    geradoEm: new Date().toISOString(),
    url: baseUrl,
    viewport: VIEWPORT,
    modo: 'estrutura-sem-autenticacao',
    resultados,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'auditoria-modais.json'), JSON.stringify(json, null, 2));

  /* Resumo em markdown para leitura humana. */
  const problemas = resultados.filter(
    (r) => r.status !== 'ok' || !r.exposto || r.overflowX || r.qtdForaHorizontal > 0 || r.semAltura?.length > 0
  );
  const linhas = [
    '# Auditoria visual dos modais — desktop',
    '',
    `- Executado: ${json.geradoEm}`,
    `- Viewport: ${VIEWPORT.width}x${VIEWPORT.height}`,
    `- Modo: **estrutura sem autenticação** (estado vazio, sem dados reais)`,
    `- Modais medidos: ${resultados.filter((r) => r.status === 'ok').length}/${PANELS.length}`,
    `- Com achados: ${problemas.length}`,
    '',
    '| Modal | Via | Tamanho | Exposto | Overflow X | Fora da tela | Sem altura | Campos |',
    '|---|---|---|---|---|---|---|---|',
    ...resultados.map((r) =>
      r.status === 'ok'
        ? `| ${r.id} | ${r.via} | ${r.painel.largura}x${r.painel.altura} | ${r.exposto ? 'sim' : '**NÃO**'} | ${r.overflowX ? '**SIM**' : 'não'} | ${r.qtdForaHorizontal} | ${r.semAltura?.length || 0} | ${r.qtdCampos} |`
        : `| ${r.id} | ${r.via || '—'} | ${r.status} | - | - | - | - | - |`
    ),
    '',
  ];
  fs.writeFileSync(path.join(OUT_DIR, 'RELATORIO.md'), linhas.join('\n'));

  console.log(`\n[visual] saida: ${path.relative(ROOT, OUT_DIR)}`);
  console.log(`[visual] modais com achados: ${problemas.length}`);
  await limpar();
}

withPlatform(PLATAFORMA_HOST, principal).catch(async (e) => {
  console.error('[visual] falhou:', e.message);
  await limpar();
  process.exit(1);
});
