/* LIVRO-CAIXA · js/20-dashboard.js — dashboard: render/orquestração (DOM).
 * Clusters extraídos: 20-filters.js (filtros/range), 20-chart.js (helpers chart),
 * 20-dash-calc.js (cálculo/resumo). Este módulo: render + init/orquestração.
 */

// ---------------------------------------------------------------------------
// Render: dashboard avançado (Inicio)
// ---------------------------------------------------------------------------

  function renderAdvancedDashboard({ budgetRows: precomputedBudgetRows = null } = {}) {
    const wrap = document.getElementById('advancedDashboard');
    const inicioHealthHost = document.querySelector(
      '#viewInicio .advanced-dashboard'
    );
    const mini = document.getElementById('cashflowMiniSummary');
    const inicioMini = document.querySelector('#viewInicio .cashflow-mini-summary');
    if (!wrap && !inicioHealthHost) return;

    const dashboardMonth = currentMonthYM();
    const month = dashboardMonth;
    const monthIncome = entries.filter(entry => entry.type === 'in' && String(entry.date || '').startsWith(month)).reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
    const monthExpense = entries.filter(entry => entry.type === 'out' && String(entry.date || '').startsWith(month)).reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
    const monthNet = monthIncome - monthExpense;
    const series = dashboardMonthSeries(6);
    const current = series.at(-1) || { income: monthIncome, expense: monthExpense, net: monthNet, patrimony: totalBankBalance() + totalPocketBalance() + totalInvestBalance() };
    const overviewSummary = buildDashboardSummary({ budgetsSummary: precomputedBudgetRows });
    const overviewScope = dashBuildScope(dashRange(false)).map(row => row.entry);
    const overviewIncome = overviewSummary.income;
    const overviewExpense = overviewSummary.expense;
    const overviewNet = overviewSummary.result;
    const overviewPatrimony = overviewSummary.patrimony.current;
    const overviewScore = overviewSummary.score;
    const overviewDeltaIncome = dashDeltaHTML(dashPercentDelta(overviewIncome, overviewSummary.previous?.income));
    const overviewDeltaExpense = dashDeltaHTML(dashPercentDelta(overviewExpense, overviewSummary.previous?.expense));
    const overviewDeltaNet = dashDeltaHTML(dashPercentDelta(overviewNet, overviewSummary.previous?.result));
    const avgNet = series.reduce((sum, item) => sum + item.net, 0) / Math.max(1, series.length);
    const projectionMonths = Number(featureSettings.projectionMonths || 6);
    const projected = current.patrimony + avgNet * projectionMonths;
    const savingsGoal = Number(featureSettings.monthlySavingsGoal) || 0;
    const savingsProgress = savingsGoal > 0 ? Math.max(0, Math.min(100, (monthNet / savingsGoal) * 100)) : 0;
    const savingsGoalHTML = savingsGoal > 0 ? `<div class="pocket-goal dashboard-savings-goal"><div class="pocket-goal-head"><span>Meta de economia mensal</span><strong>${savingsProgress.toFixed(0).replace('.', ',')}%</strong></div><div class="pocket-goal-track"><span style="width:${savingsProgress.toFixed(2)}%"></span></div><div class="pocket-goal-values">${fmt(Math.max(0, monthNet))} de ${fmt(savingsGoal)}</div></div>` : '';
    const miniHTML = `<div class="cashflow-mini-head"><div><strong>Resumo do fluxo</strong><span class="hint">${formatMonthLabel(month)}</span></div><button type="button" class="cashflow-mini-link" onclick="window.switchTab('dashboard')">Ver visão geral</button></div><div class="cashflow-mini-metrics"><div><small>Entradas</small><strong class="positive">${fmt(monthIncome)}</strong></div><div><small>Saídas</small><strong class="negative">${fmt(monthExpense)}</strong></div><div><small>Saldo do mês</small><strong class="${monthNet >= 0 ? 'positive' : 'negative'}">${fmt(monthNet)}</strong></div></div>`;
    if (mini) mini.innerHTML = miniHTML;
    if (inicioMini) inicioMini.innerHTML = miniHTML;
    const now = new Date();
    const year = now.getFullYear();
    const monthIndex = now.getMonth();
    const activeBills = recurringBills.filter(bill => bill.active !== false && billAppliesToMonth(bill, year, monthIndex));
    const pendingBills = activeBills.filter(bill => !billGeneratedForMonth(bill, month));
    const overdueBills = pendingBills.filter(bill => String(billDueDateForMonth(bill, year, monthIndex)) < todayISO());
    const upcomingBills = pendingBills.slice().sort((a, b) => billDueDateForMonth(a, year, monthIndex).localeCompare(billDueDateForMonth(b, year, monthIndex))).slice(0, 3);
    const health = monthNet < 0 ? { label: 'Atenção', detail: 'As saídas superaram as entradas neste mês.', tone: 'warning', icon: '!' } : overdueBills.length ? { label: 'Revisar compromissos', detail: `${overdueBills.length} conta(s) aguardam atenção.`, tone: 'warning', icon: '!' } : (monthIncome > 0 || monthExpense > 0) ? { label: 'Equilibrado', detail: 'Fluxo positivo e compromissos sob acompanhamento.', tone: 'positive', icon: '✓' } : { label: 'Comece seu acompanhamento', detail: 'Registre movimentações para ver sua saúde financeira.', tone: 'neutral', icon: '○' };
    const overviewHealth = overviewScore
      ? {
          label: overviewScore.label,
          detail: `Classificação global com ${overviewScore.components} indicador(es) disponíveis.`,
          tone: overviewScore.tone,
          icon: overviewScore.tone === 'positive' ? '✓' : overviewScore.tone === 'neutral' ? '○' : '!',
        }
      : { label: 'Sem dados suficientes', detail: 'Registre movimentações para ver sua saúde financeira.', tone: 'neutral', icon: '○' };
    const overviewFlowScope = overviewSummary.account.id
      ? `na conta ${escapeHTML(overviewSummary.account.label)}`
      : 'considerando todas as contas';
    const overviewFlowNote = overviewNet < 0
      ? `<p class="dashboard-footnote dashboard-flow-note">No período, ${overviewFlowScope}, as saídas superaram as entradas em ${fmt(Math.abs(overviewNet))}. Esta informação não altera a classificação global de saúde.</p>`
      : '';
    const visaoScoreParts = [];
    if (monthIncome > 0) visaoScoreParts.push(dashClampPct((monthNet / monthIncome) * 100, 20));
    if (series.length) visaoScoreParts.push((series.filter(item => item.net >= 0).length / series.length) * 100);
    const visaoScore = dashFinanceScore(visaoScoreParts);
    if (inicioHealthHost) {
      inicioHealthHost.innerHTML = `
        <div class="inicio-health-content">

          <div class="inicio-health-status">
            <div class="inicio-health-copy">
              <span class="inicio-health-eyebrow">
                Seu momento financeiro
              </span>

              <strong class="inicio-health-label ${health.tone}">
                ${health.label}
              </strong>

              <p>${health.detail}</p>
            </div>

            ${
              visaoScore
                ? `
                  <div
                    class="inicio-health-score"
                    role="img"
                    aria-label="Score de saúde financeira: ${visaoScore.value} de 100"
                  >
                    <strong>${visaoScore.value}</strong>
                    <span>de 100</span>
                  </div>
                `
                : ''
            }
          </div>

          <div class="inicio-health-metrics">

            <div class="inicio-health-metric">
              <small>Entradas</small>
              <strong class="positive">${fmt(monthIncome)}</strong>
            </div>

            <div class="inicio-health-metric">
              <small>Saídas</small>
              <strong class="negative">${fmt(monthExpense)}</strong>
            </div>

            <div class="inicio-health-metric">
              <small>Resultado</small>
              <strong class="${monthNet >= 0 ? 'positive' : 'negative'}">
                ${fmt(monthNet)}
              </strong>
            </div>

          </div>
        </div>
      `;
    }
    const budgetCycle = currentFinancialCycleKey();
    const budgetRows = categories.map(cat => { const budget = budgetFor(cat.id); if (!budget || !(budget.amount > 0)) return ''; const spent = budgetSpent(cat.id, budgetCycle); const pct = Math.max(0, spent / budget.amount * 100); const visualPct = Math.min(100, pct); const overLabel = pct >= 100 ? ' · limite excedido' : ''; return `<div class="budget-summary-row"><div><strong>${escapeHTML(cat.name)}</strong><span>${fmt(spent)} de ${fmt(budget.amount)}${overLabel}</span></div><div class="budget-summary-track"><span class="${pct >= 100 ? 'over' : ''}" style="width:${visualPct.toFixed(2)}%" data-real-percent="${pct.toFixed(2)}"></span></div><b>${pct.toFixed(0).replace('.', ',')}%</b></div>`; }).filter(Boolean).join('');

    const incomeCats = categoryTypeTotals('in', overviewScope);
    const incomeCatSectionHTML = buildIncomeCatSectionHTML(overviewSummary.period.text, incomeCats);


    const commitments = upcomingBills.map(bill => { const dueDate = billDueDateForMonth(bill, year, monthIndex); const status = billStatus(bill, month); const tone = status === 'Atrasado' ? 'overdue' : ''; return `<div class="dashboard-commitment-row ${tone}"><div><strong>${escapeHTML(bill.name || 'Conta recorrente')}</strong><span>${status} · ${dueDate.split('-').reverse().join('/')}</span></div><b>${fmt(bill.amount)}</b></div>`; }).join('');
    const alerts = [];
    if (monthNet < 0) alerts.push(`<div class="dashboard-alert-row warning"><span><i class="fi fi-rr-triangle-warning" aria-hidden="true"></i></span><div><strong>Fluxo negativo</strong><small>As saídas superam as entradas em ${fmt(Math.abs(monthNet))}.</small></div></div>`);
    if (overdueBills.length) alerts.push(`<div class="dashboard-alert-row warning"><span><i class="fi fi-rr-triangle-warning" aria-hidden="true"></i></span><div><strong>${overdueBills.length} compromisso(s) atrasado(s)</strong><small>Confira os avisos antes de gerar lançamentos automáticos.</small></div></div>`);
    const overBudgetCount = categories.filter(cat => { const budget = budgetFor(cat.id); return budget && budget.amount > 0 && budgetSpent(cat.id, budgetCycle) > budget.amount; }).length;
    categories.forEach(cat => {
      const budget = budgetFor(cat.id);
      if (!budget || !(budget.amount > 0)) return;
      const spent = budgetSpent(cat.id, budgetCycle);
      const pct = spent / budget.amount * 100;
      const tier = pct >= 100 ? 'over' : pct >= 80 ? '80' : null;
      if (!tier) return;
      const msg = tier === 'over'
        ? `Você ultrapassou o limite de ${cat.name} em ${fmt(spent - budget.amount)}.`
        : `Você já utilizou ${pct.toFixed(0)}% do limite de ${cat.name}.`;
      alerts.push(`<div class="dashboard-alert-row warning"><span><i class="fi fi-rr-triangle-warning" aria-hidden="true"></i></span><div><strong>${tier === 'over' ? 'Limite ultrapassado' : 'Limite quase no fim'}</strong><small>${escapeHTML(msg)}</small></div></div>`);
    });
    const advanceDays = Number(featureSettings.reminderAdvanceDays) || 0; const advanceBills = advanceDays ? pendingBills.filter(bill => { const due = new Date(`${month}-${String(billDueDateForMonth(bill, year, monthIndex).slice(-2)).padStart(2, '0')}T23:59:59`); return due >= new Date() && (due - new Date()) / 86400000 <= advanceDays; }) : []; if (advanceBills.length) alerts.push(`<div class="dashboard-alert-row"><span><i class="fi fi-rr-info" aria-hidden="true"></i></span><div><strong>Fatura próxima</strong><small>${advanceBills.length} conta(s) vencem nos próximos ${advanceDays} dia(s).</small></div></div>`);
    if (!alerts.length) alerts.push(`<div class="dashboard-alert-row positive"><span><i class="fi fi-rr-check-circle" aria-hidden="true"></i></span><div><strong>Nenhum alerta importante</strong><small>Seu painel não encontrou pendências críticas neste momento.</small></div></div>`);

    if (wrap) wrap.innerHTML = wrap ? `<section class="advanced-dashboard dashboard-page" data-period-key="${escapeHTML(overviewSummary.period.key)}" data-account-id="${escapeHTML(overviewSummary.account.id)}"><div class="dashboard-page-heading"><div><span class="eyebrow">Visão geral</span><h2>Como está seu dinheiro?</h2></div><span class="dashboard-period" title="${escapeHTML(overviewSummary.period.text)}">${escapeHTML(overviewSummary.period.label)}${overviewSummary.account.id ? ` · ${escapeHTML(overviewSummary.account.label)}` : ''}</span></div><div class="dashboard-health-card ${overviewHealth.tone}"><span class="dashboard-health-icon">${overviewHealth.icon}</span><div><strong>Saúde financeira${overviewScore ? ` · score ${overviewScore.value}/100` : ''}</strong><small>${overviewHealth.detail}</small></div><b>${overviewScore ? `${overviewScore.value} · ${overviewScore.label}` : overviewHealth.label}</b></div>${overviewFlowNote}<div class="dashboard-metrics"><div><small>Entradas</small><strong class="positive">${fmt(overviewIncome)}</strong>${overviewDeltaIncome}</div><div><small>Saídas</small><strong class="negative">${fmt(overviewExpense)}</strong>${overviewDeltaExpense}</div><div><small>Resultado</small><strong class="${overviewNet >= 0 ? 'positive' : 'negative'}">${fmt(overviewNet)}</strong>${overviewDeltaNet}</div><div><small>Patrimônio</small><strong>${fmt(overviewPatrimony)}</strong></div></div><div class="dashboard-projection-card"><div><small>Estimativa em ${projectionMonths} meses</small><strong>${fmt(projected)}</strong></div><p>Base: patrimônio atual + média de ${fmt(avgNet)}/mês.</p></div>${savingsGoalHTML}<div class="dashboard-trend dashboard-flow-chart"><div class="dashboard-trend-head"><div><h3>Entradas e saídas no período</h3></div><span>${escapeHTML(overviewSummary.period.label)}</span></div><div class="dash-chart-box dashboard-monthly-flow-box" id="dashMonthlyFlowChartBox"><canvas id="dashMonthlyFlowChart" role="img" aria-label="Gráfico de entradas, saídas e patrimônio estimado do período selecionado"></canvas></div><div class="dash-chart-fallback dashboard-monthly-flow-fallback" id="dashMonthlyFlowFallback" hidden></div><p class="dashboard-footnote">Patrimônio histórico estimado quando falta cotação mensal. Não altera saldos atuais.</p></div>${incomeCatSectionHTML}${budgetRows ? `<div class="dashboard-budgets"><div class="dashboard-section-heading"><h3>Orçamento do mês</h3></div>${budgetRows}</div>` : '<div class="dashboard-empty-state">Defina orçamentos em Perfil → Preferências financeiras para acompanhar limites por categoria nesta visão.</div>'}<div class="dashboard-commitments"><div class="dashboard-section-heading"><h3>Próximos compromissos</h3><span>${upcomingBills.length ? `${upcomingBills.length} pendente(s)` : 'Tudo em dia'}</span></div>${commitments || '<div class="dashboard-empty-state">Nenhuma conta ou fatura encontrada para o filtro/titular selecionado neste mês.</div>'}</div><div class="dashboard-alerts"><div class="dashboard-section-heading"><h3>Avisos importantes</h3></div>${alerts.join('')}</div></section>` : '';
    renderDashboardMonthlyFlowChart(overviewSummary.flow.buckets);
    renderDashboardIncomeCatChart(incomeCats);
  }

  let dashboardIncomeCatChartInstance = null;


  function destroyDashboardIncomeCatChart() {
    if (!dashboardIncomeCatChartInstance) return;
    try {
      dashboardIncomeCatChartInstance.destroy();
    } catch (err) {}
    dashboardIncomeCatChartInstance = null;
  }

  function buildIncomeCatSectionHTML(month, incomeCats) {
    if (!incomeCats.length) return '';
    const periodLabel = /^\d{4}-\d{2}$/.test(String(month)) ? formatMonthLabel(month) : String(month);
    const total = incomeCats.reduce((sum, item) => sum + item.total, 0);
    const chartRows = groupCategoryRowsForChart(incomeCats, total, 2);
    const max = chartRows[0].total;
    return `<div class="dashboard-trend dashboard-income-cats"><div class="dashboard-trend-head"><div><strong>Entradas por categoria</strong><span>Como as entradas do período se distribuem</span></div><span>${escapeHTML(periodLabel)}</span></div><div class="cat-summary-content"><div class="chart-container"><canvas id="dashIncomeCatChart" role="img" aria-label="Gráfico de entradas por categoria do período selecionado"></canvas></div><div class="cat-bars-list"><div class="cat-legend-head"><span>Categoria</span><span>Movimentação</span><span>%</span></div>${chartRows.map(x => `
      <div class="cat-row" style="--category-color:${categoryColor(x.cat)}">
        <span class="cat-name">${escapeHTML(x.cat.name)}</span>
        <span class="cat-bar-wrap"><div class="cat-bar" style="width:${(x.total / max * 100).toFixed(0)}%"></div></span>
        <span class="cat-amt">${fmt(x.total)}</span>
        <span class="cat-pct">${(x.total / total * 100).toFixed(1).replace('.', ',')}%</span>
      </div>`).join('')}</div></div></div>`;
  }

  function renderDashboardIncomeCatChart(incomeCats) {
    const canvas = document.getElementById('dashIncomeCatChart');
    destroyDashboardIncomeCatChart();
    if (!canvas || !incomeCats.length || typeof Chart === 'undefined') return;
    const incomeTotal = incomeCats.reduce((sum, item) => sum + item.total, 0);
    const chartRows = groupCategoryRowsForChart(incomeCats, incomeTotal, 2);
    const realIncomeData = chartRows.map(x => x.total);
    const isDark = document.body.classList.contains('dark-mode');
    const textColor = getComputedStyle(document.body).getPropertyValue('--ink').trim() || (isDark ? '#E3E8E4' : '#1C2B24');
    const borderColor = getComputedStyle(document.body).getPropertyValue('--paper').trim() || (isDark ? '#121915' : '#F7F5EF');
    const isMobileLayout = window.matchMedia('(max-width: 680px)').matches;

    dashboardIncomeCatChartInstance = new Chart(canvas, {
      type: 'doughnut',
      plugins: [dashLegendDividerPlugin(getComputedStyle(document.body).getPropertyValue('--line').trim() || '#D8D2C1')],
      data: {
        labels: chartRows.map(x => x.cat.name),
        datasets: [{
          data: pieSliceDisplayData(chartRows, incomeTotal),
          backgroundColor: chartRows.map(x => categoryColor(x.cat)),
          borderColor: borderColor,
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: isMobileLayout ? '67%' : '62%',
        plugins: {
          legend: {
            display: !isMobileLayout,
            position: 'bottom',
            labels: {
              font: { family: dashChartFontFamily(), size: dashChartTypographyToken('--font-size-label', 11), weight: dashChartTypographyToken('--font-weight-medium', 500) },
              color: textColor,
              boxWidth: 12
            }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const head = ' ' + context.label + ': ';
                const real = realIncomeData[context.dataIndex];
                const val = typeof real === 'number' ? real : (context.raw || 0);
                return head + fmt(val);
              }
            }
          }
        }
      }
    });
  }

  /* Gráfico de barras "Entradas e saídas por mês" (aba Visão geral).
     Reusa dashFlowFallbackHTML quando o Chart.js não está disponível. */
  let dashboardMonthlyFlowChartInstance = null;


  function destroyDashboardMonthlyFlowChart() {
    if (!dashboardMonthlyFlowChartInstance) return;
    try {
      dashboardMonthlyFlowChartInstance.destroy();
    } catch (err) {
      /* canvas já removido do DOM */
    }
    dashboardMonthlyFlowChartInstance = null;
  }

  function renderDashboardMonthlyFlowChart(series) {
    const canvas = document.getElementById('dashMonthlyFlowChart');
    const box = document.getElementById('dashMonthlyFlowChartBox');
    const fallback = document.getElementById('dashMonthlyFlowFallback');

    destroyDashboardMonthlyFlowChart();

    if (!canvas || typeof Chart === 'undefined') {
      if (box) box.hidden = true;
      if (fallback) {
        fallback.hidden = false;
        fallback.innerHTML = dashFlowFallbackHTML(series);
      }
      return;
    }

    if (fallback) fallback.hidden = true;
    if (box) box.hidden = false;

    const { ink, inkSoft, lineColor, green, red, gold, money, tick } = dashChartTheme();

    dashboardMonthlyFlowChartInstance = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: series.map(item => item.label),
        datasets: [
          {
            label: 'Entradas',
            data: series.map(item => item.income),
            backgroundColor: green,
            borderRadius: 4,
            maxBarThickness: 22,
            yAxisID: 'y',
            order: 2
          },
          {
            label: 'Saídas',
            data: series.map(item => item.expense),
            backgroundColor: red,
            borderRadius: 4,
            maxBarThickness: 22,
            yAxisID: 'y',
            order: 2
          },
          {
            label: 'Patrimônio estimado',
            data: series.map(item => item.patrimony),
            type: 'line',
            borderColor: gold,
            backgroundColor: gold,
            borderWidth: 2,
            tension: 0.3,
            pointRadius: 2,
            pointHoverRadius: 4,
            yAxisID: 'y1',
            order: 1
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              font: { family: dashChartFontFamily(), size: dashChartTypographyToken('--font-size-label', 11), weight: dashChartTypographyToken('--font-weight-medium', 500) },
              color: inkSoft,
              boxWidth: 12,
              padding: 12
            }
          },
          tooltip: {
            callbacks: {
              label: context => ` ${context.dataset.label}: ${money(context.parsed.y)}`,
              afterBody: items => {
                const index = items && items.length ? items[0].dataIndex : -1;
                const item = series[index];
                return item ? `Resultado: ${money(item.net)}` : '';
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: ink, font: { size: dashChartTypographyToken('--font-size-caption', 10), weight: dashChartTypographyToken('--font-weight-semibold', 600) }, maxRotation: 0, autoSkip: true }
          },
          y: {
            position: 'left',
            beginAtZero: true,
            grid: { color: lineColor },
            ticks: { color: inkSoft, font: { size: dashChartTypographyToken('--font-size-caption', 10) }, callback: tick }
          },
          y1: {
            position: 'right',
            beginAtZero: true,
            grid: { drawOnChartArea: false },
            ticks: { color: gold, font: { size: dashChartTypographyToken('--font-size-caption', 10) }, callback: tick }
          }
        }
      }
    });
  }

  /* =====================================================================
     [DASHBOARD] Aba "dash" — análise financeira (aba nova, separada da
     "Visão geral"). Reaproveita as fontes de verdade já existentes:
       entradas/bancos/caixinhas/investimentos → saldo, fluxo e patrimônio
       categories/budgets + ciclo financeiro    → gastos e orçamento
       recurringBills (billAppliesToMonth…)      → compromissos pendentes
       goals (goalPlanning/goalCurrentAmount)    → metas
       LivroCaixaCardEngineV3 + Adapter (js/domain/card-engine-v3-combined.js)  → faturas, limites, parcelas
       getDashboardAlerts()                      → camada determinística
     Nenhuma regra financeira é duplicada neste bloco.
     ===================================================================== */

  // DASH_FILTERS_KEY/DASH_SCHEMA_VERSION/DASH_DAYS_PER_MONTH/DASH_PERIODS/dashFilters + dashLoadFilters/dashSaveFilters/applyCustomPeriod/dashPreset/dashRange: canônicos em js/20-filters.js
  // dashCommitmentsExpanded: movido para js/20-dash-tab.js


  /* Escopo de lançamentos do período já marcado como transferência ou não. */

  // Cálculo/modelo do dashboard: extraído para js/20-dash-calc.js

  // render da aba Dashboard: extraído para js/20-dash-tab.js

  // ---------------------------------------------------------------------------
  // Orquestração / API pública
  // ---------------------------------------------------------------------------

  function renderDashboardViews() {
    renderAdvancedDashboard();
    if (currentTab === 'dash') {
      renderDashboardTab();
    } else {
      dashSyncFilterUI(buildDashboardSummary());
    }
  }

  // toggleDashCommitments: movido para js/20-dash-tab.js

  function initDashboardUI() {
    dashLoadFilters();
    window.LivroCaixaDashboard = {
      schemaVersion: DASH_SCHEMA_VERSION,
      buildSummary: buildDashboardSummary,
      refresh: renderDashboardTab,
      refreshAll: renderDashboardViews
    };
    dashFlowChartInstance = null;
    const bar = document.getElementById('dashFilterBar');
    if (!bar) return;
    bar.querySelectorAll('[data-dash-period]').forEach(button => {
      button.addEventListener('click', () => {
        const period = button.dataset.dashPeriod;
        if (period === 'custom') { openCustomPeriodModal(); return; }
        if (!DASH_PERIODS[period]) return;
        dashFilters.period = period;
        dashSaveFilters();
        renderDashboardViews();
      });
    });
    const select = document.getElementById('dashAccountFilter');
    select?.addEventListener('change', () => {
      dashFilters.account = select.value;
      dashSaveFilters();
      renderDashboardViews();
    });
    const compare = document.getElementById('dashCompare');
    compare?.addEventListener('change', () => {
      dashFilters.compare = Boolean(compare.checked);
      dashSaveFilters();
      renderDashboardViews();
    });
  }
  window.initDashboardUI = initDashboardUI;
