/* C.O.D.E. — FASE 4/5: primeira suíte financeira real + persistência.
   Fluxo (usuário real, pela interface):
     conta QA efêmera (setup) → criar banco → entrada +1000 → saída −250
       → valida UI (livro + patrimônio)
       → valida com ORACLE independente
       → reload → valida persistência na UI
       → compara com FIRESTORE (REST, somente-leitura) → classifica divergência
   Limpeza: teardown global (não reset destrutivo dentro do teste).
   Qualquer divergência é FAIL com evidência; nada é corrigido automaticamente (§48). */
'use strict';

const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const app = require('../../api.cjs').helpers.app;
const qa = require('../../helpers/qa-account');
const { watchPage } = require('../../helpers/console-watch');
const { resolveCredentials } = require('../../helpers/env');
const { signIn, listCollection } = require('../../helpers/firestore-rest');
const { fixtures } = require('../../fixtures/api.cjs').loadFixture('base');
const { banksBalance, patrimonio } = require('../oracles/balance');
const { ledgerSummary, entriesByDescription } = require('../oracles/movement');

test.describe.serial('Movimentações — criação, saldo e persistência', () => {
  let watchAtual = null;
  let dialogsAtual = null;
  let motivoAtual = '';
  /* Falha ⇒ forense completa (console, diálogos e log de diagnóstico do app no
     Firestore) gravada em e2e/reports/evidencia/ — arquivo lido diretamente
     pelo relatório (imune à sanitização do base64 dos anexos). */
  test.afterEach(async ({ page }, testInfo) => {
    const watch = watchAtual;
    watchAtual = null;
    watch?.attach(testInfo);
    if (testInfo.status === testInfo.expectedStatus) return;

    const partes = [
      `motivo: ${motivoAtual || (testInfo.error && testInfo.error.message) || '(sem motivo capturado)'}`,
    ];
    partes.push(`console ERROR: ${watch?.summarize('ERROR', 10) || 'nenhum'}`);
    partes.push(`console WARNING: ${watch?.summarize('WARNING', 5) || 'nenhum'}`);
    partes.push(
      `dialogos: ${dialogsAtual.map((d) => `${d.type}: ${d.message}`).join(' | ') || 'nenhum'}`
    );
    try {
      const creds = resolveCredentials();
      if (!creds) throw new Error('credenciais QA indisponíveis');
      const rest = await signIn(creds.email, creds.password);
      const diags = await listCollection(rest.uid, rest.idToken, rest.projectId, 'diagnostics');
      const stored = await listCollection(rest.uid, rest.idToken, rest.projectId, 'entries');
      partes.push(`firestore entries=${stored.length} diagnostics=${diags.length}`);
      for (const f of diags.map((d) => d.fields).slice(-14)) {
        partes.push(
          `log ${String(f.id || '').slice(0, 16)} ${f.type || '?'} ${f.module || ''}/${f.action || ''} → ${f.status || ''} — ${String(f.description || '').slice(0, 200)}`
        );
      }
    } catch (err) {
      partes.push(`coleta de evidência falhou: ${err.message}`);
    }
    const corpo = partes.join('\n');
    try {
      const dir = path.join(__dirname, '..', '..', 'reports', 'evidencia');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'movimentacao.spec.txt'), `${corpo}\n`);
    } catch {
      /* o anexo abaixo segue sendo a evidência primária */
    }
    await testInfo
      .attach('log-diagnostico-firestore.txt', { body: corpo, contentType: 'text/plain' })
      .catch(() => {});
  });

  test('entrada de 1.000 e saída de 250: UI × oracle × Firestore', async ({ page }, testInfo) => {
    test.setTimeout(240_000);

    const creds = resolveCredentials();
    if (!creds) {
      test.skip(true, `BLOCKED: credenciais QA indisponíveis — ${require('../../helpers/env').guardReasonText() || 'sem credencial'}`);
    }

    /* 1) Pré-condição: conta QA efêmera deve iniciar limpa (setup é dono do ambiente).
       Não fazemos reset destrutivo aqui (apagaria seed/base e consome cota Firestore). */

    const dialogs = app.attachDialogHandler(page);
    dialogsAtual = dialogs;
    const watch = watchPage(page);
    watchAtual = watch;
    /* quando um passo falha, diálogos (alert/confirm do app) e console entram
       no próprio motivo da falha (seção "Falhas e evidências" do relatório) */
    const comEvidencia = async (fn) => {
      try {
        return await fn();
      } catch (err) {
        const cons = watch.summarize('ERROR', 10);
        const warn = watch.summarize('WARNING', 3);
        const dlg = dialogs
          .slice(-4)
          .map((d) => `${d.type}: ${d.message}`)
          .join(' | ');
        motivoAtual = err.message;
        if (!cons && !dlg && !warn) throw err;
        const partes = [err.message];
        const rastro = [
          `dialogos: ${dlg || 'nenhum'}`,
          `console: ${cons || 'nenhum'}`,
          `aviso: ${warn || 'nenhum'}`,
        ].join(' | ');
        partes.push(rastro);
        const erro = new Error(partes.join('\n'));
        erro.cause = err;
        throw erro;
      }
    };

    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') {
      test.skip(true, `BLOCKED: sessão QA indisponível — ${sessao.error} | ${sessao.hint || ''}`);
    }
    await app.waitForDataReady(page);
    await app.openTab(page, 'caixa');

    /* 2) baseline — sem reset destrutivo: captura estado atual e valida por delta. */
    const baseline = await app.ledgerCount(page);
    const baselineSaldoBancario = await app.readBankBalance(page);

    /* 3) banco de teste */
    await comEvidencia(() => app.ensureBankExists(page, fixtures.bank.name, fixtures.bank.initial));

    /* 4) movimentações pela interface */
    await comEvidencia(() =>
      app.addEntry(page, {
        type: fixtures.movements.in.type,
        desc: fixtures.movements.in.desc,
        amount: fixtures.movements.in.amount,
        bank: fixtures.bank.name,
      })
    );
    await comEvidencia(() =>
      app.addEntry(page, {
        type: fixtures.movements.out.type,
        desc: fixtures.movements.out.desc,
        amount: fixtures.movements.out.amount,
        bank: fixtures.bank.name,
      })
    );

    /* 5) ORACLE — cálculo independente do app */
    /* ids fictícios só dentro do oracle: a regra é a mesma, os ids reais vêm do Firestore */
    const oracleBankId = 'oracle-bank';
    const oracleEntries = [
      { id: 'e1', bank: oracleBankId, type: fixtures.movements.in.type, amount: fixtures.movements.in.amount },
      { id: 'e2', bank: oracleBankId, type: fixtures.movements.out.type, amount: fixtures.movements.out.amount },
    ];
    const banks = [{ id: oracleBankId, initial: fixtures.bank.initial }];
    const oraclePatrimonio = patrimonio({ banks, entries: oracleEntries });
    const oracleLedger = ledgerSummary(oracleEntries);
    expect(oraclePatrimonio).toBe(fixtures.expected.patrimonio);
    expect(oracleLedger.net).toBe(fixtures.expected.patrimonio);

    /* 6) UI depois da ação */
    await expect
      .poll(() => app.ledgerCount(page), { timeout: 30_000, message: 'livro não mostrava os lançamentos criados' })
      .toBe(baseline + oracleLedger.count);

    const rowIn = await app.findLedgerRow(page, fixtures.movements.in.desc);
    const rowOut = await app.findLedgerRow(page, fixtures.movements.out.desc);
    expect(rowIn, `linha ${fixtures.movements.in.desc} não apareceu no livro`).toBeTruthy();
    expect(rowOut, `linha ${fixtures.movements.out.desc} não apareceu no livro`).toBeTruthy();
    // A lista abre os detalhes em bottom sheet, com histórico e ações.
    const rowInLocator = page.locator('#ledgerBody .card-lancamento').filter({ hasText: fixtures.movements.in.desc });
    await rowInLocator.click();
    await expect(page.locator('#panelEntryDetails.open')).toBeVisible();
    await expect(page.locator('#entryDetailsContent .entry-details-summary h4')).toHaveText(fixtures.movements.in.desc);
    await expect(page.locator('#entryDetailsContent .entry-details-amount')).toHaveClass(/is-income/);
    await expect(page.locator('#entryDetailsContent .entry-details-fields')).toContainText(fixtures.bank.name);
    await expect(page.locator('#entryDetailsContent .entry-history-timeline')).toContainText('Lançamento criado');
    await expect(page.locator('#entryDetailsContent .entry-details-edit')).toBeVisible();
    await expect(page.locator('#entryDetailsContent .entry-details-delete')).toBeVisible();
    await page.locator('#panelEntryDetails .modal-close').click();
    await expect(page.locator('#panelEntryDetails.open')).toBeHidden();

    // Injeta duas linhas somente em memória para validar o limite de três e o botão real.
    const countAntesInjecao = baseline + oracleLedger.count;
    await page.evaluate(() => {
      window.__codeE2eOriginalEntries = entries.slice();
      const source = entries[0];
      const extras = [1, 2].map((n) => ({
        ...source,
        id: `e999999999999999999${n}`,
        desc: `CODE E2E extra ${n}`,
        amount: 1,
        history: [],
      }));
      entries = [...entries, ...extras];
      render();
    });
    const esperadoLista = Math.min(countAntesInjecao + 2, 3); /* ledger mostra no máx. 3 */
    await expect(page.locator('#ledgerBody .card-lancamento')).toHaveCount(esperadoLista);
    await expect(page.locator('#ledgerMore')).toBeVisible();
    await page.locator('#ledgerMore').click();
    await expect(page.locator('#contasMovementsView')).toBeVisible();
    await expect(page.locator('#contasMovementsList .card-lancamento')).toHaveCount(countAntesInjecao + 2);
    await expect(page.locator('#contasMovementsList .contas-movements-day')).toHaveCount(1);
    await page.locator('#contasMovementsList .card-lancamento').filter({ hasText: fixtures.movements.in.desc }).click();
    await expect(page.locator('#panelEntryDetails.open')).toBeVisible();
    await page.locator('#panelEntryDetails .modal-close').click();
    await page.locator('#contasMovementsView .contas-movements-back').click();
    await expect(page.locator('#contasMovementsView')).toBeHidden();
    await page.evaluate(() => {
      if (window.__codeE2eOriginalEntries) {
        entries = window.__codeE2eOriginalEntries;
        delete window.__codeE2eOriginalEntries;
        render();
      }
    });

    const uiIn = app.parseCurrency(rowIn.amountText);
    const uiOut = app.parseCurrency(rowOut.amountText);
    const uiSaldoBancario = await app.readBankBalance(page);
    const oraclePatrimonioDelta = oraclePatrimonio;
    const esperadoPatrimonio = baselineSaldoBancario + oraclePatrimonioDelta;

    const evidencia = [
      `UI  : entrada=${uiIn} saida=${uiOut} saldoBancario=${uiSaldoBancario} lancamentos=${await app.ledgerCount(page)}`,
      `ORACLE: saldoBancarioDelta=${oraclePatrimonioDelta} esperado=${esperadoPatrimonio} net=${oracleLedger.net} lancamentos=${oracleLedger.count}`,
      `baseline: saldo=${baselineSaldoBancario} lancamentos=${baseline} | dialogos=${dialogs.length}`,
    ].join('\n');
    await testInfo.attach('ui-vs-oracle.txt', { body: evidencia, contentType: 'text/plain' });

    expect(uiIn, 'valor da entrada na UI diverge do esperado').toBe(fixtures.movements.in.amount);
    expect(uiOut, 'valor da saída na UI diverge do esperado').toBe(-fixtures.movements.out.amount);
    expect(uiSaldoBancario, 'saldo bancário da UI diverge do ORACLE (delta)').toBe(esperadoPatrimonio);

    /* 7) persistência: reload e reconferência */
    await page.reload({ waitUntil: 'domcontentloaded' });
    await app.waitForDataReady(page);
    await app.openTab(page, 'caixa');
    expect(await app.ledgerCount(page), 'lançamentos sumiram após reload').toBe(baseline + oracleLedger.count);
    expect(await app.readBankBalance(page), 'patrimônio mudou após reload').toBe(esperadoPatrimonio);

    /* 8) Firestore (somente leitura) × UI × oracle */
    const rest = await signIn(creds.email, creds.password);
    const stored = await listCollection(rest.uid, rest.idToken, rest.projectId, 'entries');
    const storedIn = entriesByDescription(stored.map((d) => d.fields), fixtures.movements.in.desc);
    const storedOut = entriesByDescription(stored.map((d) => d.fields), fixtures.movements.out.desc);

    const firestoreInfo = [
      `firestore: entries=${stored.length} in=${storedIn.length} out=${storedOut.length}`,
      `firestore in.amount=${storedIn[0]?.amount} type=${storedIn[0]?.type}`,
      `firestore out.amount=${storedOut[0]?.amount} type=${storedOut[0]?.type}`,
    ].join('\n');
    await testInfo.attach('firestore-vs-ui.txt', { body: `${evidencia}\n${firestoreInfo}`, contentType: 'text/plain' });

    expect(storedIn.length, 'entrada não encontrada no Firestore').toBe(1);
    expect(storedOut.length, 'saída não encontrada no Firestore').toBe(1);
    expect(Number(storedIn[0].amount), 'DIVERGÊNCIA DE PERSISTÊNCIA: valor da entrada no Firestore').toBe(
      fixtures.movements.in.amount
    );
    expect(Number(storedOut[0].amount), 'DIVERGÊNCIA DE PERSISTÊNCIA: valor da saída no Firestore').toBe(
      fixtures.movements.out.amount
    );
    expect(storedIn[0].type, 'tipo da entrada no Firestore').toBe('in');
    expect(storedOut[0].type, 'tipo da saída no Firestore').toBe('out');

    /* caixa de banco no Firestore coerente com UI (cross-check independente de baseline) */
    const storedBanks = await listCollection(rest.uid, rest.idToken, rest.projectId, 'banks');
    const testBank = storedBanks.find((b) => b.fields.name === fixtures.bank.name);
    expect(testBank, 'banco de teste ausente no Firestore').toBeTruthy();
    const firestoreSaldo = banksBalance(storedBanks.map((b) => b.fields), stored.map((d) => d.fields));
    expect(firestoreSaldo, 'DIVERGÊNCIA: saldo no Firestore ≠ UI').toBe(uiSaldoBancario);

    expect(watch.pageErrors(), 'erros não tratados durante o fluxo').toHaveLength(0);
  });
});
