'use strict';

const { test, expect } = require('@playwright/test');
const app = require('../../api.cjs').helpers.app;
const { watchPage } = require('../../helpers/console-watch');
const { resolveCredentials } = require('../../helpers/env');
const qa = require('../../helpers/qa-account');

test.describe('C6-VISAOGERAL-02 — contexto único de período, conta e comparação', () => {
  let watchAtual = null;

  test.afterEach(async ({ page }, testInfo) => {
    await page
      .evaluate(() => {
        const original = window.__vgContextOriginalState;
        if (!original) return;
        entries = original.entries;
        banks = original.banks;
        categories = original.categories;
        Object.assign(dashFilters, original.dashFilters);
        if (typeof dashSaveFilters === 'function') dashSaveFilters();
        if (typeof window.LivroCaixaDashboard?.refreshAll === 'function') {
          window.LivroCaixaDashboard.refreshAll();
        }
        if (typeof renderInicioBudgets === 'function') renderInicioBudgets();
        delete window.__vgContextOriginalState;
      })
      .catch(() => {});
    watchAtual?.attach(testInfo);
    watchAtual = null;
  });

  async function abrir(page, tab) {
    const creds = resolveCredentials();
    app.attachDialogHandler(page);
    watchAtual = watchPage(page);
    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') {
      test.skip(true, `BLOCKED: sem sessão QA — ${sessao.error}`);
    }
    await app.waitForDataReady(page);
    await page.waitForFunction(() => typeof currentUser !== 'undefined', null, { timeout: 20_000 });
    await expect(page.locator('#syncOverlay')).toBeHidden({ timeout: 30_000 });
    await app.openTab(page, tab);
  }

  async function instalarFixture(page, options = {}) {
    return page.evaluate((options) => {
      if (!window.__vgContextOriginalState) {
        window.__vgContextOriginalState = {
          entries: entries.slice(),
          banks: banks.slice(),
          categories: categories.slice(),
          dashFilters: { ...dashFilters },
        };
      }
      const today = todayISO();
      const toISO = (date) =>
        `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const shift = (days) => {
        const date = new Date(`${today}T00:00:00`);
        date.setDate(date.getDate() + days);
        return toISO(date);
      };

      banks = [
        { id: 'banco_a', name: 'Banco A', type: 'bank' },
        { id: 'banco_b', name: 'Banco B', type: 'bank' },
      ];
      categories = [
        { id: 'cat_in', name: 'Entradas', type: 'in' },
        { id: 'cat_out', name: 'Saídas', type: 'out' },
      ];
      entries = [
        { id: 'ctx_in_a', type: 'in', bank: 'banco_a', category: 'cat_in', amount: 100, date: today },
        { id: 'ctx_out_a', type: 'out', bank: 'banco_a', category: 'cat_out', amount: 40, date: today },
        { id: 'ctx_in_b', type: 'in', bank: 'banco_b', category: 'cat_in', amount: 200, date: today },
        { id: 'ctx_out_b', type: 'out', bank: 'banco_b', category: 'cat_out', amount: 60, date: today },
        { id: 'ctx_prev_in_a', type: 'in', bank: 'banco_a', category: 'cat_in', amount: 50, date: shift(-7) },
        { id: 'ctx_prev_out_a', type: 'out', bank: 'banco_a', category: 'cat_out', amount: 20, date: shift(-7) },
        { id: 'ctx_old_in', type: 'in', bank: 'banco_a', category: 'cat_in', amount: 1000, date: shift(-400) },
      ];
      Object.assign(dashFilters, {
        period: '30d',
        account: '',
        compare: true,
        customStart: '',
        customEnd: '',
      });
      if (options.fluxoNegativo) {
        entries = [
          { id: 'neg_a_in', type: 'in', bank: 'banco_a', category: 'cat_in', amount: 100, date: today },
          { id: 'neg_a_out', type: 'out', bank: 'banco_a', category: 'cat_out', amount: 300, date: today },
          { id: 'neg_b_in', type: 'in', bank: 'banco_b', category: 'cat_in', amount: 1000, date: today },
          { id: 'neg_b_out', type: 'out', bank: 'banco_b', category: 'cat_out', amount: 100, date: today },
        ];
      }
      if (options.fluxoNegativoGeral) {
        entries = [
          { id: 'all_a_in', type: 'in', bank: 'banco_a', category: 'cat_in', amount: 100, date: today },
          { id: 'all_a_out', type: 'out', bank: 'banco_a', category: 'cat_out', amount: 300, date: today },
          { id: 'all_b_in', type: 'in', bank: 'banco_b', category: 'cat_in', amount: 100, date: today },
          { id: 'all_b_out', type: 'out', bank: 'banco_b', category: 'cat_out', amount: 300, date: today },
        ];
      }
      if (options.vazio) entries = [];
      if (typeof window.LivroCaixaDashboard?.refreshAll === 'function') {
        window.LivroCaixaDashboard.refreshAll();
      }
      return { today, previousDay: shift(-7), previousStart: shift(-13), oldDay: shift(-400) };
    }, options);
  }

  async function snapshot(page) {
    return page.evaluate(() => {
      const s = buildDashboardSummary();
      const overview = document.querySelector('#advancedDashboard .dashboard-page');
      const metrics = [...document.querySelectorAll('#advancedDashboard .dashboard-metrics > div')].map((el) => ({
        label: (el.querySelector('small')?.textContent || '').trim(),
        value: (el.querySelector('strong')?.textContent || '').trim(),
        delta: (el.querySelector('.dash-delta')?.textContent || '').trim(),
      }));
      const kpis = [...document.querySelectorAll('#dashContent .dash-kpi')].map((el) => ({
        label: (el.querySelector('small')?.textContent || '').trim(),
        value: (el.querySelector('strong')?.textContent || '').trim(),
        delta: (el.querySelector('.dash-delta')?.textContent || '').trim(),
      }));
      const reserve = (s.health || []).find((row) => row.label === 'Reserva financeira');
      const overviewHealthText = (document.querySelector('#advancedDashboard .dashboard-health-card')?.textContent || '')
        .replace(/\s+/g, ' ')
        .trim();
      const overviewScoreMatch = /score\s+(\d+)\/100/.exec(overviewHealthText);
      const health = Object.fromEntries((s.health || []).map((row) => [row.label, row.value]));
      const labels = [...document.querySelectorAll('#advancedDashboard .dashboard-metrics > div small')]
        .map((el) => (el.textContent || '').trim());
      const categoryCopy = (document.querySelector('#advancedDashboard .dashboard-income-cats .dashboard-trend-head span')?.textContent || '')
        .replace(/\s+/g, ' ')
        .trim();
      const overviewHealthLabel = (document.querySelector('#advancedDashboard .dashboard-health-card b')?.textContent || '').trim();
      const dashHealthLabel = (document.querySelector('#dashContent .dash-health-section .dashboard-health-card b')?.textContent || '').trim();
      const dashHealthText = (document.querySelector('#dashContent .dash-health-section .dashboard-health-card')?.textContent || '')
        .replace(/\s+/g, ' ')
        .trim();
      const scoreHelp = (document.querySelector('#dashContent .dash-health-section .dashboard-health-card small')?.textContent || '')
        .replace(/\s+/g, ' ')
        .trim();
      const flowNote = (document.querySelector('#advancedDashboard .dashboard-flow-note')?.textContent || '')
        .replace(/\s+/g, ' ')
        .trim();
      return {
        filters: { ...dashFilters },
        period: { ...s.period },
        previous: s.previous ? { ...s.previous } : null,
        account: { ...s.account },
        income: s.income,
        expense: s.expense,
        result: s.result,
        patrimony: s.patrimony.current,
        score: s.score ? s.score.value : null,
        health,
        scoreHelp,
        overviewHealthLabel,
        dashHealthLabel,
        dashHealthText,
        flowNote,
        overviewScore: overviewScoreMatch ? Number(overviewScoreMatch[1]) : null,
        overviewHealthText,
        dashScore: Number(document.querySelector('#dashContent .dash-health-section .dashboard-health-icon')?.textContent || '') || null,
        labels,
        categoryCopy,
        reserve: reserve ? reserve.value : null,
        monthComparison: {
          currentLabel: s.monthComparison?.currentLabel,
          previousLabel: s.monthComparison?.previousLabel,
          current: s.monthComparison?.current ? { ...s.monthComparison.current } : null,
        },
        overview: {
          periodKey: overview?.getAttribute('data-period-key') || '',
          accountId: overview?.getAttribute('data-account-id') || '',
          badge: (document.querySelector('#advancedDashboard .dashboard-period')?.textContent || '').trim(),
          metrics,
        },
        dash: {
          kpis,
          rangeLabel: (document.getElementById('dashRangeLabel')?.textContent || '').trim(),
        },
      };
    });
  }

  async function snapshotInicio(page) {
    return page.evaluate(() => {
      const health = document.querySelector('#viewInicio .advanced-dashboard');
      const next = document.querySelector('#viewInicio .next-pay-inner');
      return {
        health: (health?.textContent || '').replace(/\s+/g, ' ').trim(),
        next: (next?.textContent || '').replace(/\s+/g, ' ').trim(),
        budgetHosts: document.querySelectorAll('#inicioBudgets').length,
        select: document.getElementById('inicioPeriodSelect')?.value || '',
      };
    });
  }

  function daysBetween(start, end) {
    const inicio = new Date(`${start}T00:00:00Z`);
    const fim = new Date(`${end}T00:00:00Z`);
    return Math.round((fim - inicio) / 86400000) + 1;
  }

  function shiftISO(iso, days) {
    const data = new Date(`${iso}T00:00:00Z`);
    data.setUTCDate(data.getUTCDate() + days);
    return data.toISOString().slice(0, 10);
  }

  function expectIntervaloEquivalente(snap) {
    const atual = daysBetween(snap.period.start, snap.period.end);
    const anterior = daysBetween(snap.period.previous.start, snap.period.previous.end);
    expect(anterior).toBe(atual);
    expect(snap.period.previous.end).toBe(shiftISO(snap.period.start, -1));
  }

  test('período alterado na Visão Geral é refletido no Dashboard', async ({ page }) => {
    await abrir(page, 'dashboard');
    await instalarFixture(page);
    await page.click('[data-dash-period="7d"]');
    await app.openTab(page, 'dash');
    const snap = await snapshot(page);
    expect(snap.filters.period).toBe('7d');
    expect(snap.period.key).toBe('7d');
    expect(snap.dash.rangeLabel).toMatch(/\d{2}\/\d{2} a \d{2}\/\d{2}\/\d{4}/);
    expect(snap.dash.kpis.find((kpi) => kpi.label === 'Entradas')?.value).toContain('300');
  });

  test('período alterado no Dashboard é refletido na Visão Geral', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page);
    await page.click('[data-dash-period="3m"]');
    await app.openTab(page, 'dashboard');
    const snap = await snapshot(page);
    expect(snap.filters.period).toBe('3m');
    expect(snap.overview.periodKey).toBe('3m');
    expect(snap.overview.badge).toContain('3 meses');
    expect(snap.income).toBe(350);
    expect(snap.overview.metrics.find((metric) => metric.label === 'Entradas no período')?.value).toContain('350');
  });

  test('conta alterada em uma experiência é refletida na outra', async ({ page }) => {
    await abrir(page, 'dashboard');
    await instalarFixture(page);
    await page.click('[data-dash-period="7d"]');
    await page.selectOption('#dashAccountFilter', 'banco_a');
    await app.openTab(page, 'dash');
    let snap = await snapshot(page);
    expect(snap.account.id).toBe('banco_a');
    expect(snap.overview.accountId).toBe('banco_a');
    expect(snap.income).toBe(100);
    expect(snap.expense).toBe(40);
    expect(snap.result).toBe(60);

    await page.selectOption('#dashAccountFilter', 'banco_b');
    await app.openTab(page, 'dashboard');
    snap = await snapshot(page);
    expect(snap.account.id).toBe('banco_b');
    expect(snap.overview.accountId).toBe('banco_b');
    expect(snap.income).toBe(200);
    expect(snap.expense).toBe(60);
    expect(snap.result).toBe(140);
  });

  test('período personalizado mantém as datas selecionadas nas duas experiências', async ({ page }) => {
    await abrir(page, 'dash');
    const fixture = await instalarFixture(page);
    const start = fixture.previousDay;
    const end = fixture.today;
    await page.click('#dashCustomPeriodBtn');
    await page.fill('#customPeriodStart', start);
    await page.fill('#customPeriodEnd', end);
    await page.evaluate(() => window.applyCustomPeriod());
    const snap = await snapshot(page);
    expect(snap.filters.period).toBe('custom');
    expect(snap.period.start).toBe(start);
    expect(snap.period.end).toBe(end);
    expect(snap.overview.periodKey).toBe('custom');
    expect(snap.dash.rangeLabel).toContain(`${start.slice(8, 10)}/${start.slice(5, 7)}`);
    expect(snap.dash.rangeLabel).toContain(`${end.slice(8, 10)}/${end.slice(5, 7)}`);
  });

  test('comparação de período usa o intervalo anterior equivalente', async ({ page }) => {
    await abrir(page, 'dash');
    const fixture = await instalarFixture(page);
    await page.click('[data-dash-period="7d"]');
    const snap = await snapshot(page);
    expect(snap.previous.income).toBe(50);
    expect(snap.previous.expense).toBe(20);
    expect(snap.period.previous.start).toBe(fixture.previousStart);
    expect(snap.period.previous.end).toBe(fixture.previousDay);
    expect(snap.overview.metrics.some((metric) => metric.delta !== '')).toBeTruthy();
    expect(snap.dash.kpis.some((kpi) => kpi.delta !== '')).toBeTruthy();
    expectIntervaloEquivalente(snap);
  });

  test('comparação de 3 meses usa intervalo anterior de duração equivalente', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page);
    await page.click('[data-dash-period="3m"]');
    expectIntervaloEquivalente(await snapshot(page));
  });

  test('comparação de 6 meses usa intervalo anterior de duração equivalente', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page);
    await page.click('[data-dash-period="6m"]');
    expectIntervaloEquivalente(await snapshot(page));
  });

  test('comparação de 1 ano usa intervalo anterior de duração equivalente', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page);
    await page.click('[data-dash-period="1y"]');
    expectIntervaloEquivalente(await snapshot(page));
  });

  test('comparação personalizada usa intervalo anterior de duração equivalente', async ({ page }) => {
    await abrir(page, 'dash');
    const fixture = await instalarFixture(page);
    await page.click('#dashCustomPeriodBtn');
    await page.fill('#customPeriodStart', fixture.previousDay);
    await page.fill('#customPeriodEnd', fixture.today);
    await page.evaluate(() => window.applyCustomPeriod());
    expectIntervaloEquivalente(await snapshot(page));
  });

  test('intervalos comparados não têm lacuna nem sobreposição', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page);
    for (const period of ['3m', '6m', '1y']) {
      await page.click(`[data-dash-period="${period}"]`);
      const snap = await snapshot(page);
      expect(snap.period.previous.end).toBe(shiftISO(snap.period.start, -1));
      expect(snap.period.previous.start < snap.period.previous.end).toBeTruthy();
      expect(snap.period.start < snap.period.end).toBeTruthy();
    }
  });

  test('comparativo mensal permanece independente do período selecionado', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page);
    await page.click('[data-dash-period="7d"]');
    const curto = await snapshot(page);
    await page.click('[data-dash-period="1y"]');
    const longo = await snapshot(page);
    expect(longo.monthComparison.currentLabel).toBe(curto.monthComparison.currentLabel);
    expect(longo.monthComparison.previousLabel).toBe(curto.monthComparison.previousLabel);
    expect(longo.monthComparison.current.income).toBe(curto.monthComparison.current.income);
    expect(longo.filters.period).toBe('1y');
  });

  test('rótulos da Visão Geral acompanham o período selecionado', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page);
    await page.click('[data-dash-period="7d"]');
    await app.openTab(page, 'dashboard');
    const snap = await snapshot(page);
    expect(snap.labels).toContain('Entradas no período');
    expect(snap.labels).toContain('Saídas no período');
    expect(snap.categoryCopy).toContain('período');
    expect(snap.labels).not.toContain('Entradas no mês');
    expect(snap.labels).not.toContain('Saídas no mês');
  });

  test('score exibido na Visão Geral é igual ao score exibido no Dashboard', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page);
    await app.openTab(page, 'dashboard');
    const visao = await snapshot(page);
    await app.openTab(page, 'dash');
    const dash = await snapshot(page);
    expect(visao.overviewScore).not.toBeNull();
    expect(dash.dashScore).not.toBeNull();
    expect(visao.overviewScore).toBe(dash.dashScore);
    expect(visao.score).toBe(visao.overviewScore);
    expect(dash.score).toBe(dash.dashScore);
  });

  test('score global não muda ao trocar de conta', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page);
    await page.selectOption('#dashAccountFilter', '');
    const todas = await snapshot(page);
    await page.selectOption('#dashAccountFilter', 'banco_a');
    const filtrada = await snapshot(page);
    expect(todas.overviewScore).not.toBeNull();
    expect(todas.dashScore).not.toBeNull();
    expect(filtrada.score).toBe(todas.score);
    expect(filtrada.overviewScore).toBe(todas.overviewScore);
    expect(filtrada.dashScore).toBe(todas.dashScore);
    expect(filtrada.income).not.toBe(todas.income);
  });

  test('score indisponível é comunicado nas duas telas sem nota fictícia', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page, { vazio: true });
    const snap = await snapshot(page);
    expect(snap.score).toBeNull();
    expect(snap.overviewScore).toBeNull();
    expect(snap.dashScore).toBeNull();
    expect(snap.overviewHealthText).toContain('Sem dados suficientes');
    expect(snap.overviewHealthText).toContain('Registre movimentações');
    expect(snap.dashHealthText).toContain('indisponível');
    expect(snap.dashHealthText).toContain('Sem dados suficientes');
    expect(snap.dashHealthText).toContain('Registre movimentações');
    expect(snap.overviewHealthText).not.toMatch(/\d+\/100/);
    expect(snap.dashHealthText).not.toMatch(/\d+\/100/);
    expect(snap.dashHealthText).not.toMatch(/Saudável|Regular|Atenção/);
    expect(await page.evaluate(() => dashFinanceScore([]))).toBeNull();
  });

  test('score disponível é exibido normalmente nas duas telas', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page);
    const snap = await snapshot(page);
    expect(snap.overviewScore).not.toBeNull();
    expect(snap.dashScore).not.toBeNull();
    expect(snap.overviewHealthText).toContain('/100');
    expect(snap.dashHealthText).toContain('Score de saúde · 0 a 100');
    expect(snap.dashHealthText).not.toContain('indisponível');
  });

  test('as cinco métricas de saúde permanecem globais ao trocar de conta', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page);
    await page.selectOption('#dashAccountFilter', '');
    const todas = await snapshot(page);
    await page.selectOption('#dashAccountFilter', 'banco_a');
    const filtrada = await snapshot(page);
    const esperadas = [
      'Taxa de poupança',
      'Despesas fixas / entradas',
      'Comprometimento financeiro',
      'Crescimento patrimonial',
      'Reserva financeira',
    ];
    for (const label of esperadas) {
      expect(todas.health[label]).toBeDefined();
      expect(filtrada.health[label]).toBe(todas.health[label]);
    }
    expect(filtrada.patrimony).toBe(todas.patrimony);
    expect(filtrada.income).not.toBe(todas.income);
  });

  test('ajuda do score identifica os cinco componentes', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page);
    const snap = await snapshot(page);
    expect(snap.scoreHelp).toContain('taxa de poupança');
    expect(snap.scoreHelp).toContain('despesas fixas');
    expect(snap.scoreHelp).toContain('comprometimento financeiro');
    expect(snap.scoreHelp).toContain('evolução patrimonial');
    expect(snap.scoreHelp).toContain('atrasos');
    expect(snap.scoreHelp).not.toContain('reserva');
  });

  test('classificação global da Visão Geral não muda ao trocar de conta', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page);
    await page.selectOption('#dashAccountFilter', '');
    const todas = await snapshot(page);
    await page.selectOption('#dashAccountFilter', 'banco_a');
    const filtrada = await snapshot(page);
    expect(todas.overviewHealthLabel).toBeTruthy();
    expect(filtrada.overviewHealthLabel).toBe(todas.overviewHealthLabel);
    expect(filtrada.overviewScore).toBe(todas.overviewScore);
    expect(filtrada.dashScore).toBe(todas.dashScore);
  });

  test('score e classificação global são coerentes entre Visão Geral e Dashboard', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page);
    await page.selectOption('#dashAccountFilter', 'banco_a');
    const snap = await snapshot(page);
    const classificacaoVisao = snap.overviewHealthLabel.split('·').pop().trim();
    expect(snap.overviewScore).not.toBeNull();
    expect(snap.dashScore).not.toBeNull();
    expect(snap.overviewScore).toBe(snap.dashScore);
    expect(classificacaoVisao).toBe(snap.dashHealthLabel);
  });

  test('fluxo negativo de uma conta não altera a classificação global', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page, { fluxoNegativo: true });
    await page.selectOption('#dashAccountFilter', '');
    const todas = await snapshot(page);
    await page.selectOption('#dashAccountFilter', 'banco_a');
    const contaA = await snapshot(page);
    expect(contaA.overviewScore).toBe(todas.overviewScore);
    expect(contaA.overviewHealthLabel).toBe(todas.overviewHealthLabel);
    expect(contaA.dashHealthLabel).toBe(todas.dashHealthLabel);
    expect(contaA.flowNote).toContain('na conta Banco A');
    expect(contaA.flowNote).not.toContain('todas as contas');
    expect(contaA.flowNote).toContain('não altera a classificação global');
  });

  test('indicador contextual de fluxo muda conforme a conta', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page, { fluxoNegativo: true });
    await page.selectOption('#dashAccountFilter', '');
    const todas = await snapshot(page);
    await page.selectOption('#dashAccountFilter', 'banco_a');
    const contaA = await snapshot(page);
    expect(todas.flowNote).toBe('');
    expect(contaA.flowNote).toContain('No período, na conta Banco A');
    expect(contaA.flowNote).toContain('200');
  });

  test('fluxo negativo com todas as contas é identificado como agregado', async ({ page }) => {
    await abrir(page, 'dash');
    await instalarFixture(page, { fluxoNegativoGeral: true });
    await page.selectOption('#dashAccountFilter', '');
    const snap = await snapshot(page);
    expect(snap.flowNote).toContain('No período, considerando todas as contas');
    expect(snap.flowNote).toContain('400');
    expect(snap.flowNote).not.toContain('conta selecionada');
    expect(snap.flowNote).toContain('não altera a classificação global');
  });

  test('alternância entre as experiências não perde o estado dos filtros', async ({ page }) => {
    await abrir(page, 'dashboard');
    await instalarFixture(page);
    await page.click('[data-dash-period="6m"]');
    await page.selectOption('#dashAccountFilter', 'banco_b');
    await page.uncheck('#dashCompare');
    for (const tab of ['dash', 'dashboard', 'dash', 'dashboard']) {
      await app.openTab(page, tab);
    }
    const snap = await snapshot(page);
    expect(snap.filters).toMatchObject({ period: '6m', account: 'banco_b', compare: false });
    expect(snap.overview.periodKey).toBe('6m');
    expect(snap.overview.accountId).toBe('banco_b');
    expect(snap.overview.metrics.some((metric) => metric.delta !== '')).toBeFalsy();
  });

  test('Início permanece funcional e sem regressões', async ({ page }) => {
    await abrir(page, 'inicio');
    await instalarFixture(page);
    await app.openTab(page, 'inicio');
    const antes = await snapshotInicio(page);
    await page.evaluate(() => {
      dashFilters.account = 'banco_a';
      if (typeof window.LivroCaixaDashboard?.refreshAll === 'function') {
        window.LivroCaixaDashboard.refreshAll();
      }
    });
    await app.openTab(page, 'inicio');
    const depois = await snapshotInicio(page);
    expect(depois).toEqual(antes);
    expect(depois.budgetHosts).toBe(1);
    expect(depois.select).toBeTruthy();
  });
});
