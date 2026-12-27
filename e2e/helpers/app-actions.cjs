'use strict';

/* C.O.D.E. — Ações de escrita no app: banco, novo lançamento e entrada. */

async function ensureBankExists(page, bankName, initial = 0) {
  const options = await page.$$eval('#fBanco option', (o) => o.map((x) => x.textContent.trim())).catch(() => []);
  if (options.includes(bankName)) return;

  /* O cartão de bancos fica na faixa da Início ou no slot dedicado de Contas. */
  const activeTab = await page.locator('body').getAttribute('data-tab');
  const bankCard = activeTab === 'contas'
    ? '#contasBankBalance .bank-summary-card'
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

function budgetInput(page, categoryName) {
  return page
    .locator('#featureBudgetRows .feature-budget-row', { hasText: categoryName })
    .locator('input[data-budget-category]');
}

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

module.exports = {
  ensureBankExists,
  openNewEntry,
  addEntry,
  budgetInput,
  esperaTravaAntiDuplo,
};
