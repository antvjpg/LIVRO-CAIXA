/* C.O.D.E. — página-objeto do LIVRO-CAIXA.
   Usa apenas seletores já existentes no aplicativo (auditoria: docs/auditorias/autenticacao/AUDITORIA-ARQUITETURA-AUTH-PERSISTENCIA.md).
   Sem sleeps: todas as esperas são por condição/elemento. */
'use strict';

/* Aceita alert/confirm do app (Playwright descarta por padrão e cancelaria
   confirmações, quebrando o fluxo real). Registra o texto como evidência. */
function attachDialogHandler(page, sink = []) {
  page.on('dialog', async (dialog) => {
    sink.push({ type: dialog.type(), message: dialog.message() });
    await dialog.accept();
  });
  return sink;
}

async function openApp(page, path = '/') {
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#authOverlay', { state: 'attached' });
}

async function authOverlayHidden(page) {
  return page.evaluate(() => document.getElementById('authOverlay')?.classList.contains('hidden') === true);
}

/* O SDK restaura a sessão de forma assíncrona: até o primeiro estado ser
   resolvido, #authOverlay segue visível e isLoggedIn responderia "sem sessão"
   mesmo com sessão válida no disco. O login começaria e o formulário sumiria
   no meio do clique quando a sessão antiga fosse aplicada (flake nos testes de
   isolamento por conta). Assinando o próprio SDK — o build compat expõe
   window.firebase — espera-se o estado resolvido sem depender de detalhes do
   app. Sem listeners órfãos: a inscrição é cancelada ao resolver. */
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

/* Espera o app terminar de sincronizar (gate real: body.is-data-loading + #syncOverlay). */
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

function parseCurrency(text) {
  if (text == null) return NaN;
  let s = String(text).replace(/\u00a0/g, ' ').trim();
  if (!s) return NaN;
  let neg = false;
  if (s.includes('−') || s.startsWith('-')) neg = true;
  s = s.replace(/[^\d.,-]/g, '');
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.');
  else if (lastDot > lastComma) s = s.replace(/,/g, '');
  else if (lastComma >= 0) s = s.replace(',', '.');
  const n = Number(s);
  if (Number.isNaN(n)) return NaN;
  return neg ? -n : n;
}

function budgetInput(page, categoryName) {
  return page
    .locator('#featureBudgetRows .feature-budget-row', { hasText: categoryName })
    .locator('input[data-budget-category]');
}

/* Patrimônio total exibido na Início. */
async function readPatrimonio(page) {
  const text = await page.textContent('main > .inicio-patrimonio .amount');
  return parseCurrency(text);
}

/* Saldo bancário consolidado: cartão dedicado em Contas ou card Bancos na Início. */
async function readBankBalance(page) {
  const tab = await page.locator('body').getAttribute('data-tab');
  const selector = tab === 'contas'
    ? '#caixaBankBalance .bank-summary-card .amount'
    : '#balanceStrip > .bank-summary-card .amount';
  return parseCurrency(await page.textContent(selector));
}

async function readCardAmount(page, selector) {
  const text = await page.textContent(selector);
  return parseCurrency(text);
}

async function ledgerCount(page) {
  const text = await page.textContent('#ledgerCount');
  const m = /(\d+)/.exec(text || '');
  return m ? Number(m[1]) : 0;
}

/* Linhas do livro-caixa: [{ desc, amount, date, raw }] */
async function ledgerRows(page) {
  return page.$$eval('#ledgerBody .card-lancamento', (cards) =>
    cards.map((c) => ({
      desc: (c.querySelector('.card-title')?.textContent || '').trim(),
      amountText: (c.querySelector('.card-amount')?.textContent || '').trim(),
      date: (c.querySelector('.card-date')?.textContent || '').trim(),
      bank: (c.querySelector('.card-badge')?.textContent || '').trim(),
      category: (c.querySelector('.card-category')?.textContent || '').trim(),
    }))
  );
}

/* Guard anti-clique-duplo do app (index.html, listener de CAPTURA no document):
   cada botão [data-single-action] é travado por 1200ms após um clique e o
   clique seguinte é engolido com stopImmediatePropagation() — sem alerta, sem
   erro de console e sem execução do onclick (o CSS só muda a opacidade, então
   o Playwright ainda considera o botão clicável). Espera a trava liberar. */
async function esperaTravaAntiDuplo(page, selector) {
  await page
    .waitForFunction(
      (sel) => {
        const btn = document.querySelector(sel);
        return !btn || Date.now() >= Number(btn.dataset.actionLockedUntil || 0);
      },
      selector,
      { timeout: 5_000 }
    )
    .catch(() => {});
}

async function ensureBankExists(page, bankName, initial = 0) {
  const options = await page.$$eval('#fBanco option', (o) => o.map((x) => x.textContent.trim())).catch(() => []);
  if (options.includes(bankName)) return;

  /* O cartão de bancos fica na faixa da Início ou no slot dedicado de Contas. */
  const activeTab = await page.locator('body').getAttribute('data-tab');
  const bankCard = activeTab === 'contas'
    ? '#caixaBankBalance .bank-summary-card'
    : '#balanceStrip .bank-summary-card';
  await page.locator(bankCard).click();
  await page.waitForSelector('#panelBanco.open', { timeout: 10_000 });
  await page.fill('#bNome', bankName);
  /* máscara de dinheiro: dígitos = centavos (readMoneyInput /100) */
  await page.fill('#bSaldo', String(Math.round(initial * 100)));
  await esperaTravaAntiDuplo(page, '#bSalvar');
  await page.click('#bSalvar');
  await page.waitForSelector('#panelBanco.open', { state: 'detached', timeout: 15_000 }).catch(async () => {
    await page.waitForFunction(() => !document.querySelector('#panelBanco.open'), null, { timeout: 15_000 });
  });
}

/* Abre o modal de novo lançamento; cria banco automaticamente se preciso. */
async function openNewEntry(page, bankName) {
  await page.click('#fabAdd');
  const bankPanel = await page.isVisible('#panelBanco.open').catch(() => false);
  if (bankPanel) {
    /* app exige ≥1 banco (index.html:10446) — cria e reabre */
    await page.fill('#bNome', bankName);
    await page.fill('#bSaldo', '0');
    await esperaTravaAntiDuplo(page, '#bSalvar');
    await page.click('#bSalvar');
    await page.waitForFunction(() => !document.querySelector('#panelBanco.open'), null, { timeout: 15_000 });
    await page.click('#fabAdd');
  }
  await page.waitForSelector('#panelNovo.open', { timeout: 10_000 });
}

/* type: 'in' | 'out' */
async function addEntry(page, { type, desc, amount, bank, date, category } = {}) {
  if (!desc) throw new Error('addEntry: desc é obrigatório');
  if (!(amount > 0)) throw new Error('addEntry: amount deve ser > 0');
  await openNewEntry(page, bank);
  await page.click(type === 'out' ? '#tglOut' : '#tglIn');
  if (date) await page.fill('#fData', date);
  await page.fill('#fDesc', desc);
  if (bank) await page.selectOption('#fBanco', { label: bank });
  if (category) await page.selectOption('#fCategoria', { label: category });
  await page.fill('#fValor', amount.toFixed(2).replace('.', ','));
  /* sem espera, um 2º salvar <1200ms após o anterior seria engolido em silêncio
     pelo guard anti-clique-duplo do app (ver esperaTravaAntiDuplo) */
  await esperaTravaAntiDuplo(page, '#fSalvar');
  await page.click('#fSalvar');
  /* fecha o painel ao salvar (closeAllPanels) — em timeout, captura o estado
     real do formulário para a evidência do relatório (não mascara a falha) */
  try {
    await page.waitForFunction(() => !document.querySelector('#panelNovo.open'), null, { timeout: 20_000 });
  } catch (waitErr) {
    const diag = await page
      .evaluate(() => {
        const painel = document.querySelector('#panelNovo');
        const btn = document.getElementById('fSalvar');
        const campoValor = document.getElementById('fValor');
        const campoDesc = document.getElementById('fDesc');
        const avisos = [...(painel || document).querySelectorAll('[role="alert"], .error, .alert')]
          .filter((n) => n.offsetParent !== null)
          .map((n) => (n.textContent || '').trim().replace(/\s+/g, ' '))
          .filter(Boolean)
          .slice(0, 3);
        /* valorParseado reproduz a leitura do app (dígitos/100) para o
           relatório mostrar o que o handler realmente veria ao salvar */
        const bruto = campoValor ? String(campoValor.value) : '';
        return {
          painelAberto: !!(painel && painel.classList.contains('open')),
          botao: btn ? btn.textContent.trim() : null,
          botaoDesabilitado: btn ? btn.disabled : null,
          travaAntiDuplo: btn ? Number(btn.dataset.actionLockedUntil || 0) > Date.now() : null,
          tipo: document.getElementById('tglOut')?.classList.contains('active-out')
            ? 'out'
            : document.getElementById('tglIn')?.classList.contains('active-in')
              ? 'in'
              : null,
          descricao: campoDesc ? campoDesc.value.trim() : null,
          valorBruto: bruto || null,
          valorParseado: bruto ? Number(bruto.replace(/\D/g, '')) / 100 : null,
          avisosVisiveis: avisos,
        };
      })
      .catch(() => ({ erro: 'sem diagnóstico do painel' }));
    const erro = new Error(
      `painel de novo lançamento não fechou em 20s após Salvar — ${JSON.stringify(diag)}`
    );
    erro.cause = waitErr;
    throw erro;
  }
}

async function findLedgerRow(page, desc) {
  const rows = await ledgerRows(page);
  return rows.find((r) => r.desc === desc) || null;
}

module.exports = {
  attachDialogHandler,
  openApp,
  authOverlayHidden,
  waitForAuthResolved,
  isLoggedIn,
  waitForDataReady,
  openTab,
  parseCurrency,
  readPatrimonio,
  readBankBalance,
  readCardAmount,
  ledgerCount,
  ledgerRows,
  esperaTravaAntiDuplo,
  ensureBankExists,
  openNewEntry,
  addEntry,
  findLedgerRow,
  budgetInput,
};
