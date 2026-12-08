/* Auditoria visual do modal de categorias via Chromium headless (CDP).
   Uso: node e2e/livro-caixa/visual/audit-categorias.mjs
   Requer: servidor local em :8000 e Chromium com --remote-debugging-port=9222 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectCdp, appBaseUrl, evalJs, screenshotTo } from '../../cdp/core/cdp-client.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, '../../.artifacts/audit-categorias');
const BASE = `${appBaseUrl()}/index.html`;

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const client = await connectCdp();
  const { Page, Runtime, Emulation, Input } = client;

  await Page.enable();
  await Runtime.enable();

  /* Mobile 390×844 (iPhone 14) */
  await Emulation.setDeviceMetricsOverride({
    width: 390, height: 844, deviceScaleFactor: 2, mobile: true,
  });

  /* Navega para o app */
  await Page.navigate({ url: BASE });
  await Page.loadEventFired();
  await sleep(3000); /* espera app inicializar + Firebase */

  /* Screenshot 1: estado inicial (dashboard) */
  await screenshotTo(client, OUT, '01-dashboard');

  /* Abre o perfil para chegar no botão Categorias */
  const r1 = await evalJs(client, `
    (() => {
      const btn = document.querySelector('[data-tab="profile"]') ||
                  document.querySelector('.nav-tab[data-tab="profile"]');
      if (btn) { btn.click(); return 'clicked-tab'; }
      /* fallback: nav mobile */
      const tabs = [...document.querySelectorAll('.nav-tab, [data-tab]')];
      const p = tabs.find(t => (t.dataset.tab || t.getAttribute('data-tab') || '').includes('profile'));
      if (p) { p.click(); return 'clicked-profile'; }
      return 'no-tab-found: ' + tabs.map(t => t.dataset.tab || t.className).join(', ');
    })()
  `);
  console.log('nav perfil:', r1.error ?? r1.value);
  await sleep(1000);
  await screenshotTo(client, OUT, '02-perfil');

  /* Clica em #btnCategoria */
  const r2 = await evalJs(client, `
    (() => {
      const btn = document.getElementById('btnCategoria');
      if (!btn) return 'btnCategoria-not-found';
      btn.click();
      return 'clicked-categoria';
    })()
  `);
  console.log('abrir categoria:', r2.error ?? r2.value);
  await sleep(1500);

  /* Screenshot 3: modal de categorias aberto */
  await screenshotTo(client, OUT, '03-modal-categorias');

  /* Verifica estrutura interna */
  const r3 = await evalJs(client, `
    (() => {
      const modal = document.getElementById('panelCategoria');
      if (!modal || !modal.classList.contains('open')) return 'modal-not-open';
      const list = document.getElementById('catManageList');
      const rows = list ? list.querySelectorAll('.cat-list-item') : [];
      const subs = list ? list.querySelectorAll('.sub-cat-label') : [];
      const dels = list ? list.querySelectorAll('.sub-del') : [];
      const dashed = list ? list.querySelectorAll('.cat-list-item') : [];
      let dashedCount = 0;
      dashed.forEach(el => {
        const s = getComputedStyle(el);
        if (s.borderBottomStyle === 'dashed') dashedCount++;
      });
      return JSON.stringify({
        modalOpen: true,
        catCount: rows.length,
        subCount: subs.length,
        delCount: dels.length,
        dashedCount,
        firstRow: rows[0] ? {
          name: rows[0].querySelector('.cat-name')?.textContent?.trim(),
          hasAdd: !!rows[0].querySelector('.action-btn.add'),
          hasDel: !!rows[0].querySelector('.action-btn.del'),
          hasSubsLine: !!rows[0].querySelector('.sub-cats-line'),
        } : null,
      });
    })()
  `);
  console.log('estrutura:', r3.error ?? r3.value);

  /* Se houver categorias, clica em "+ sub" da primeira para ver o popover */
  const r4 = await evalJs(client, `
    (() => {
      const addBtn = document.querySelector('#catManageList .cat-list-item .action-btn.add');
      if (!addBtn) return 'no-add-btn';
      addBtn.click();
      return 'clicked-add-sub';
    })()
  `);
  console.log('popover:', r4.error ?? r4.value);
  await sleep(800);
  await screenshotTo(client, OUT, '04-popover-subcategoria');

  /* Fecha o popover se existir */
  await evalJs(client, `
    (() => {
      const cancel = document.querySelector('#subcat-popover button');
      if (cancel) cancel.click();
    })()
  `);
  await sleep(500);

  /* Screenshot 5: tema escuro (se suportado) */
  await evalJs(client, `document.body.classList.add('dark-mode')`);
  await sleep(500);
  await screenshotTo(client, OUT, '05-tema-escuro');
  await evalJs(client, `document.body.classList.remove('dark-mode')`);

  /* Screenshot 6: viewport desktop 1280×800 */
  await Emulation.setDeviceMetricsOverride({
    width: 1280, height: 800, deviceScaleFactor: 1, mobile: false,
  });
  await sleep(500);
  await screenshotTo(client, OUT, '06-desktop');

  await client.close();
  console.log('Screenshots em:', OUT);
}

main().catch(e => { console.error(e); process.exit(1); });
