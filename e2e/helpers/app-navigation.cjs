'use strict';

/* C.O.D.E. — Navegação e prontidão da página: abrir o app, sessão, dados e abas. */

async function openApp(page, path = '/') {
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#authOverlay', { state: 'attached' });
}

async function authOverlayHidden(page) {
  return page.evaluate(() => document.getElementById('authOverlay')?.classList.contains('hidden') === true);
}

async function waitForAuthResolved(page, timeout = 15_000) {
  await page
    .evaluate(
      (ms) =>
        new Promise((resolve) => {
          let settled = false;
          let unsub = null;
          const done = () => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            try {
              if (typeof unsub === 'function') unsub();
            } catch (_) {
              /* unsubscribe nunca derruba a espera */
            }
            resolve(true);
          };
          const timer = setTimeout(done, ms);
          try {
            const auth = window.firebase && window.firebase.auth && window.firebase.auth();
            if (!auth) return done();
            unsub = auth.onAuthStateChanged(done, done);
          } catch (_) {
            done();
          }
        }),
      timeout
    )
    .catch(() => {});
}

async function isLoggedIn(page) {
  /* O overlay começa visível e só some quando o SDK aplica a sessão
     persistida no primeiro onAuthStateChanged (asincrônico). Uma leitura
     imediata enxerga a corrida e devolveria falso mesmo com sessão válida
     (BLOCKED falso no smoke). Havendo sessão persistida, espera a aplicação
     (com limite) antes de responder; sem sessão persistida, responde na hora.
     O gate anterior cobre só o caso de a chave já estar em localStorage; sem
     ela a mesma corrida persiste — por isso o estado do SDK é resolvido
     primeiro. */
  await waitForAuthResolved(page);
  const persistida = await page
    .evaluate(() => Object.keys(localStorage).some((k) => k.indexOf('firebase:authUser:') === 0))
    .catch(() => false);
  if (!persistida) return authOverlayHidden(page);
  await page
    .waitForFunction(
      () => document.getElementById('authOverlay')?.classList.contains('hidden') === true,
      null,
      { timeout: 15_000 }
    )
    .catch(() => {});
  return authOverlayHidden(page);
}

async function waitForDataReady(page, timeout = 60_000) {
  await page.waitForFunction(
    () =>
      !document.body.classList.contains('is-data-loading') &&
      (document.getElementById('syncOverlay')?.classList.contains('hidden') ?? true),
    null,
    { timeout }
  );
  /* dois frames de renderização — evita ler DOM ainda em transição */
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

async function openTab(page, tab /* 'inicio' | 'dashboard' | 'caixa' | ... | 'profile' */) {
  const known = ['inicio', 'dashboard', 'caixa', 'contas', 'pockets', 'cards', 'invest', 'goals', 'dash', 'receivables', 'profile', 'menu'];
  if (!known.includes(tab)) throw new Error(`Aba desconhecida: ${tab}`);
  /* Perfil agora é uma subárea do Menu, não uma view principal. */
  if (tab === 'profile') {
    await page.evaluate(() => window.switchTab('menu'));
    await page.waitForFunction(() => document.getElementById('viewMenu')?.classList.contains('active') === true, null, { timeout: 10_000 });
    await page.locator('#viewMenu button[data-profile-section="account"]').click();
    await page.waitForFunction(() => { const view = document.getElementById('viewProfile'); return !!view && !view.hidden; }, null, { timeout: 10_000 });
    return;
  }
  await page.evaluate((t) => window.switchTab(t), tab);
  const viewTab = tab === 'caixa' ? 'contas' : tab;
  await page.waitForFunction((t) => document.getElementById('view' + t.charAt(0).toUpperCase() + t.slice(1))?.classList.contains('active') === true, viewTab, { timeout: 10_000 });
}

module.exports = {
  openApp,
  authOverlayHidden,
  waitForAuthResolved,
  isLoggedIn,
  waitForDataReady,
  openTab,
};
