/* LIVRO-CAIXA — 20-dash-tab.js: render da aba Dashboard (seções/cards + sync UI) */

  let dashCommitmentsExpanded = false;

  function renderDashSummary(s) {
    const kpi = (label, value, cls, note, delta, isMain = false) => `
      <div class="dash-kpi ${isMain ? 'dash-kpi-main' : ''}">
        <small>${escapeHTML(label)}</small>
        <strong class="js-money ${cls || ''}">${value}</strong>
        ${delta || ''}
        ${note ? `<span class="dash-kpi-note">${note}</span>` : ''}
      </div>`;

    const incomeDelta = s.previous ? dashDeltaHTML(dashPercentDelta(s.income, s.previous.income)) : '';
    const expenseDelta = s.previous ? dashDeltaHTML(dashPercentDelta(s.expense, s.previous.expense)) : '';
    const resultDelta = s.previous ? dashDeltaHTML(dashPercentDelta(s.result, s.previous.result)) : '';
    const patrimonyDelta = dashMoneyDelta(s.patrimony.current, s.patrimony.atStart);

    return `
      <section class="dash-section" aria-labelledby="dashSec1">
        ${dashSectionHead('01', 'Resumo', `Movimentação e posição em ${s.period.text}.`, escapeHTML(s.account.label))}
        <div class="dash-kpis">
          ${kpi('Entradas', fmt(s.income), 'positive', s.previous && s.previous.income > 0 ? 'vs. ' + escapeHTML(fmt(s.previous.income)) + ' no período anterior' : '', incomeDelta, true)}
          ${kpi('Saídas', fmt(s.expense), 'negative', s.previous && s.previous.expense > 0 ? 'vs. ' + escapeHTML(fmt(s.previous.expense)) + ' no período anterior' : '', expenseDelta, true)}
          ${kpi('Resultado', fmt(s.result), s.result >= 0 ? 'positive' : 'negative', s.previous ? 'vs. ' + escapeHTML(fmt(s.previous.result)) + ' no período anterior' : '', resultDelta, true)}
          ${kpi('Saldo disponível', fmt(s.balanceAvailable), '', 'Contas bancárias' + (s.account.id ? ' do filtro' : ''), '', true)}
          ${kpi('Patrimônio', fmt(s.patrimony.current), '', 'Bancos + caixinhas + investimentos', patrimonyDelta ? `<span class="dash-delta ${patrimonyDelta.up ? 'up' : 'down'}">${escapeHTML(patrimonyDelta.text)} no período</span>` : '')}
          ${kpi('Comprometido', fmt(s.committed.total), 'negative', 'Cartões + contas dos próximos 30 dias', '')}
          ${s.projectionEOM ? kpi('Projeção fim de mês', fmt(s.projectionEOM.value), s.projectionEOM.value >= s.balanceAvailable ? 'positive' : 'negative', `Saldo atual + ritmo médio registrado · ${s.projectionEOM.remaining} dia(s) até o fim do mês`, '', true) : ''}
        </div>
        ${s.flow.transfers ? `<p class="dash-inline-note">${s.flow.transfers} transferência(s) entre contas não contam como entrada/saída.</p>` : ''}
      </section>`;
  }

  // dashFlowChartInstance: definido em js/20-chart.js (binding lexical global)

  /* Comparativo do mês corrente com o mês anterior de calendário.
     Sempre calculado (independe do toggle de comparação do período). */
  function renderDashComparison(s) {
    const cmp = s.monthComparison;
    if (!cmp || !cmp.hasData) return '';

    const sentences = [];
    if (Number.isFinite(cmp.expensePct)) {
      const dir = cmp.expensePct >= 0 ? 'a mais' : 'a menos';
      sentences.push(`Você gastou ${Math.abs(cmp.expensePct).toFixed(1).replace('.', ',')}% ${dir} que em ${cmp.previousLabel}.`);
    } else if (cmp.current.expense > 0 && cmp.previous.expense === 0) {
      sentences.push(`Saídas iniciadas neste mês (${escapeHTML(fmt(cmp.current.expense))}), sem base em ${escapeHTML(cmp.previousLabel)}.`);
    } else if (cmp.previous.expense > 0 && cmp.current.expense === 0) {
      sentences.push(`Você não registrou saídas em ${escapeHTML(cmp.currentLabel)}, após ${escapeHTML(fmt(cmp.previous.expense))} em ${escapeHTML(cmp.previousLabel)}.`);
    }
    if (Number.isFinite(cmp.incomePct)) {
      sentences.push(`Suas entradas ${cmp.incomePct >= 0 ? 'aumentaram' : 'caíram'} ${Math.abs(cmp.incomePct).toFixed(1).replace('.', ',')}%.`);
    }
    if (!sentences.length) {
      sentences.push(`Movimentação registrada: ${escapeHTML(fmt(cmp.current.income))} em entradas e ${escapeHTML(fmt(cmp.current.expense))} em saídas este mês.`);
    }

    const metric = (label, icon, current, previous, pct, tone) => `
      <div class="dash-metric">
        <div class="dash-metric-icon ${tone}" aria-hidden="true">${icon}</div>
        <div class="dash-metric-content">
          <small>${escapeHTML(label)}</small>
          <strong class="dash-metric-value ${tone}">${fmt(current)}</strong>
          <span class="dash-metric-note">${Number.isFinite(pct)
            ? `${pct >= 0 ? '+' : ''}${pct.toFixed(1).replace('.', ',')}% vs. ${escapeHTML(fmt(previous))} em ${escapeHTML(cmp.previousLabel)}`
            : `Em ${escapeHTML(cmp.previousLabel)}: ${escapeHTML(fmt(previous))}`}</span>
        </div>
      </div>`;

    const topCategoryNote = cmp.topCategory && cmp.previous.expense > 0 && Math.abs(cmp.topCategory.delta) >= 0.005
      ? `<p class="dash-inline-note">Maior variação de saídas: <b>${escapeHTML(cmp.topCategory.name)}</b> — ${cmp.topCategory.delta > 0 ? '+' : '−'}${escapeHTML(fmt(Math.abs(cmp.topCategory.delta)))} frente a ${escapeHTML(cmp.previousLabel)}.</p>`
      : '';

    return `
      <section class="dash-section" aria-label="Comparativo mês a mês">
        ${dashSectionHead('03', 'Comparativo mês a mês', `${cmp.currentLabel} frente a ${cmp.previousLabel}.`, `dia ${cmp.day}/${cmp.daysInMonth}`)}
        <div class="dash-panel">
          <p class="dash-inline-note">${sentences.join(' ')}</p>
          <div class="dash-metrics">
            ${metric('Entradas', '↗', cmp.current.income, cmp.previous.income, cmp.incomePct, Number.isFinite(cmp.incomePct) ? (cmp.incomePct >= 0 ? 'positive' : 'negative') : 'neutral')}
            ${metric('Saídas', '↘', cmp.current.expense, cmp.previous.expense, cmp.expensePct, Number.isFinite(cmp.expensePct) ? (cmp.expensePct <= 0 ? 'positive' : 'negative') : 'neutral')}
            ${metric('Resultado', '=', cmp.current.net, cmp.previous.net, cmp.resultPct, cmp.current.net >= 0 ? 'positive' : 'negative')}
          </div>
          ${topCategoryNote}
        </div>
      </section>`;
  }


  function renderDashFlow(s) {
    const rows = s.flow.buckets;
    if (!rows.length) {
      return `
        <section class="dash-section" aria-labelledby="dashSec2">
          ${dashSectionHead('02', 'Fluxo de caixa', 'Entradas, saídas e patrimônio por período.', '')}
          <div class="dashboard-empty-state">Selecione um período válido para visualizar o fluxo de caixa.</div>
        </section>`;
    }

    return `
      <section class="dash-section" aria-labelledby="dashSec2">
        ${dashSectionHead('02', 'Fluxo de caixa', 'Entradas, saídas e patrimônio por período.', `${rows.length} bloco(s)`)}
        <div class="dash-panel dash-flow-panel">
          <div class="dash-chart-box" id="dashFlowChartBox">
            <canvas id="dashFlowChart" role="img" aria-label="Gráfico de entradas, saídas e patrimônio por período"></canvas>
          </div>
          <div class="dash-chart-fallback" id="dashFlowFallback" hidden></div>
          <p class="dashboard-footnote">Barras no eixo esquerdo: entradas e saídas do período. Linha no eixo direito: patrimônio estimado. O patrimônio histórico é uma estimativa quando não existe cotação registrada para cada data; ele não altera seus saldos atuais.</p>
        </div>
      </section>`;
  }

  // Fluxo de caixa do dashboard (chart/fallback): definido canonicamente em js/20-chart.js

  function renderDashSpending(s) {
    const categoriesHTML = s.categories.rows.length
      ? s.categories.rows.map(row => `
        <div class="dash-cat-row">
          <span class="dash-cat-dot" style="background:${escapeHTML(row.color)}" aria-hidden="true"></span>
          <div class="dash-cat-copy">
            <strong>${escapeHTML(row.name)}</strong>
            <span>${row.share.toFixed(1).replace('.', ',')}% do total do período</span>
          </div>
          <div class="dash-cat-value">
            <b class="js-money">${fmt(row.amount)}</b>
            ${row.delta ? `<span class="dash-delta ${row.delta.up == null ? 'muted' : row.delta.up ? 'up' : 'down'}">${escapeHTML(row.delta.text)}</span>` : ''}
          </div>
        </div>`).join('')
      : `<div class="dashboard-empty-state">Nenhuma saída registrada${s.account.id ? ' para a conta selecionada' : ''} neste período.</div>`;

    const budgetsHTML = s.budgets.rows.length
      ? s.budgets.rows.map(row => {
        const over = row.pct >= 100;
        let statusLabel = '';
        let statusClass = '';
        if (row.pct >= 100) { statusLabel = 'Excedido'; statusClass = 'excedido'; }
        else if (row.pct >= 80) { statusLabel = 'Atenção'; statusClass = 'atencao'; }
        else { statusLabel = 'Normal'; statusClass = 'normal'; }
        return `
        <div class="budget-summary-row">
          <div><strong>${escapeHTML(row.name)}</strong><span class="js-money">${fmt(row.spent)} de ${fmt(row.planned)}</span></div>
          <div class="budget-summary-track"><span class="${over ? 'over' : ''}" style="width:${Math.min(100, Math.max(0, row.pct)).toFixed(2)}%"></span></div>
          <b>${row.pct.toFixed(0).replace('.', ',')}%</b>
          <span class="budget-status ${statusClass}">${statusLabel}</span>
        </div>`;
      }).join('')
      : `<div class="dashboard-empty-state">Nenhum orçamento ativo no ciclo atual. Defina limites em Perfil → Preferências financeiras.</div>`;

    return `
      <section class="dash-section" aria-labelledby="dashSec3">
        ${dashSectionHead('04', 'Gastos e orçamento', 'Para onde o dinheiro saiu e o que já está planejado.', `Ciclo ${escapeHTML(s.budgets.cycle)}`)}
        <div class="dash-two-col">
          <div class="dash-panel">
            <div class="dash-panel-head"><strong>Categorias</strong><span class="js-money">${fmt(s.categories.total)}</span></div>
            ${categoriesHTML}
          </div>
          <div class="dash-panel dash-budgets">
            <div class="dash-panel-head"><strong>Orçamento do ciclo</strong><span>não segue o filtro de período</span></div>
            ${budgetsHTML}
          </div>
        </div>
      </section>`;
  }

  function renderDashCommitments(s) {
    const cards = s.cards;
    const cardLine = (tone, label, note, value) => `
      <div class="dash-card-line${tone ? ` tone-${tone}` : ''}">
        <div><strong>${escapeHTML(label)}</strong><span>${note}</span></div>
        <b class="js-money">${fmt(value)}</b>
      </div>`;

    const perCard = cards && cards.count > 1
      ? `<div class="dash-card-list">${cards.cards.map(row => cardLine(row.committed > 0 ? 'warn' : '', row.name, `referência ${escapeHTML(row.referencePeriod || '—')}`, row.committed)).join('')}</div>`
      : '';

    let cardsPanel;
    if (cards && cards.ready) {
      const limitPct = cards.totalLimit > 0 ? (cards.totalUsed / cards.totalLimit) * 100 : 0;
      const currentTone = cards.currentInvoiceRemaining > 0 ? 'warn' : '';
      const previousTone = cards.previousInvoiceRemaining > 0 ? 'critical' : '';
      const limitTone = limitPct >= 100 ? 'critical' : limitPct >= 80 ? 'warn' : '';
      const committedTone = cards.committed > 0 ? 'warn' : '';

      cardsPanel = `
        <div class="dash-panel">
          <div class="dash-panel-head"><strong>Cartões</strong><span>${cards.count} ativo(s)</span></div>
          ${cards.count ? `
            ${cardLine(currentTone, 'Fatura atual', `de ${escapeHTML(fmt(cards.currentInvoiceTotal))}`, cards.currentInvoiceRemaining)}
            ${cards.previousInvoiceRemaining > 0 ? cardLine(previousTone, 'Fatura anterior pendente', 'vencimento já ocorrido ou próximo', cards.previousInvoiceRemaining) : ''}
            ${cardLine('', 'Próxima fatura', `de ${escapeHTML(fmt(cards.nextInvoiceTotal))}`, cards.nextInvoiceRemaining)}
            ${cardLine(limitTone, 'Limite utilizado', `de ${escapeHTML(fmt(cards.totalLimit))}${limitPct > 0 ? ` · ${limitPct.toFixed(0)}%` : ''}`, cards.totalUsed)}
            ${cardLine('', 'Parcelas futuras', 'fora da fatura atual', cards.futureInstallmentsRemaining)}
            ${cardLine(committedTone, 'Comprometido (motor)', 'fonte: card-engine-v3', cards.committed)}
            ${perCard}
          ` : '<div class="dashboard-empty-state">Nenhum cartão ativo cadastrado.</div>'}
        </div>`;
    } else {
      cardsPanel = `<div class="dash-panel"><div class="dash-panel-head"><strong>Cartões</strong><span>indisponível</span></div><div class="dashboard-empty-state">Motor de cartões não carregado neste momento.</div></div>`;
    }

    const visibleBuckets = s.obligations.buckets
      .filter(bucket => bucket.key !== 'later')
      .filter(bucket => bucket.rows.length);
    const visibleTotal = visibleBuckets.reduce((sum, bucket) => sum + bucket.rows.length, 0);

    const allBucketRows = visibleBuckets
      .map(bucket => `
        <div class="dash-bucket">
          <div class="dash-bucket-head"><strong>${escapeHTML(bucket.label)}</strong><span class="dash-bucket-count">${bucket.rows.length}</span></div>
          ${bucket.rows.map(item => `
            <div class="dash-bucket-row ${bucket.key === 'overdue' ? 'overdue' : ''}">
              <div><strong>${escapeHTML(item.name)}</strong><span>${dashLongDate(item.due)}</span></div>
              <b class="js-money">${fmt(item.amount)}</b>
            </div>`).join('')}
        </div>`).join('')
      || '';

    const summaryRows = visibleBuckets
      .map(bucket => `
        <div class="dash-bucket-summary">
          <span>${escapeHTML(bucket.label)}</span>
          <span class="dash-bucket-count">${bucket.rows.length}</span>
          <b class="js-money">${fmt(bucket.rows.reduce((sum, r) => sum + r.amount, 0))}</b>
        </div>`).join('')
      || `<div class="dashboard-empty-state">Nenhuma conta ou fatura pendente nos próximos 30 dias.</div>`;

    const commitmentsContent = dashCommitmentsExpanded
      ? `<div class="dash-buckets-expanded">${allBucketRows}</div>`
      : `<div class="dash-buckets-summary">${summaryRows}</div>`;

    return `
      <section class="dash-section" aria-labelledby="dashSec4">
        ${dashSectionHead('05', 'Compromissos', `Vencimentos a partir de hoje (${dashLongDate(s.obligations.today)}).`, visibleTotal ? `${visibleTotal} compromisso(s)` : 'tudo em dia')}
        <div class="dash-two-col">
          ${cardsPanel}
          <div class="dash-panel">
            <div class="dash-panel-head">
              <strong>Contas e faturas por vencimento</strong>
              <span class="js-money">${fmt(s.committed.total)} comprometido</span>
            </div>
            <button type="button" class="dash-expand-btn" onclick="toggleDashCommitments()" aria-expanded="${dashCommitmentsExpanded}" aria-controls="dashCommitmentsContent">
              <i class="fi fi-rr-angle-${dashCommitmentsExpanded ? 'up' : 'down'}-small" aria-hidden="true"></i>
              <span>${dashCommitmentsExpanded ? 'Recolher' : 'Expandir'}</span>
            </button>
            <div id="dashCommitmentsContent" class="dash-commitments-content">
              ${commitmentsContent}
            </div>
          </div>
        </div>
      </section>`;
  }

  function renderDashPatrimony(s) {
    const parts = s.patrimony.parts;
    const totalParts = parts.banks + parts.pockets + parts.investments;
    const partRow = (label, value, share, color) => `
      <div class="dash-part-row">
        <div class="dash-part-copy"><strong>${escapeHTML(label)}</strong><span>${share.toFixed(1).replace('.', ',')}% do patrimônio</span></div>
        <div class="dash-part-mini-bar" style="--share:${Math.min(100, Math.max(0, share)).toFixed(2)}%;--bar-color:${color}"></div>
        <div class="dash-part-value js-money">${fmt(value)}</div>
      </div>`;

    const share = value => (totalParts > 0 ? (value / totalParts) * 100 : 0);

    const goalsHTML = s.goals.length
      ? s.goals.map(goal => `
        <div class="dash-goal-row">
          <div class="dash-goal-info">
            <strong>${escapeHTML(goal.name)}${goal.deadline ? ' · até ' + dashLongDate(goal.deadline) : ''}</strong>
            <span>${goal.hasCurrent ? fmt(goal.current) : '—'} de ${fmt(goal.target)}</span>
          </div>
          <div class="dash-goal-progress">
            <div class="dash-goal-bar" style="--pct:${goal.pct.toFixed(2)}%;--bar-color:${goal.pct >= 100 ? 'var(--color-green)' : 'var(--accent)'}"></div>
            <span class="dash-goal-pct">${goal.hasCurrent ? goal.pct.toFixed(0).replace('.', ',') + '%' : 'sem origem'}</span>
          </div>
        </div>`).join('')
      : `<div class="dashboard-empty-state">Nenhuma meta cadastrada. Crie metas na aba Metas para acompanhar o progresso aqui.</div>`;

    const evolution = s.patrimony.hasHistory
      ? `
        <div class="dash-evolution-grid">
          <div class="dash-evo-item">
            <small>No início do período</small>
            <strong class="js-money">${fmt(s.patrimony.atStart)}</strong>
          </div>
          <div class="dash-evo-item">
            <small>Hoje</small>
            <strong class="js-money">${fmt(s.patrimony.current)}</strong>
          </div>
          <div class="dash-evo-item dash-evo-delta ${s.patrimony.delta >= 0 ? 'positive' : 'negative'}">
            <small>Variação</small>
            <strong class="js-money ${s.patrimony.delta >= 0 ? 'positive' : 'negative'}">${fmt(s.patrimony.delta)}</strong>
          </div>
        </div>`
      : `<div class="dashboard-empty-state">Histórico insuficiente para comparar a evolução do patrimônio neste período. Registre movimentações anteriores a ${dashLongDate(s.period.start)}.</div>`;

    return `
      <section class="dash-section" aria-labelledby="dashSec5">
        ${dashSectionHead('06', 'Patrimônio e metas', 'Composição do patrimônio, evolução e progresso das metas.', '')}
        <div class="dash-two-col">
          <div class="dash-panel">
            <div class="dash-panel-head"><strong>Composição atual</strong><span class="js-money">${fmt(totalParts)}</span></div>
            ${partRow('Bancos', parts.banks, share(parts.banks), '#3E9B6E')}
            ${partRow('Caixinhas', parts.pockets, share(parts.pockets), '#B08D3E')}
            ${partRow('Investimentos', parts.investments, share(parts.investments), '#327957')}
            ${evolution}
          </div>
          <div class="dash-panel">
            <div class="dash-panel-head"><strong>Metas</strong><span>${s.goals.length} cadastrada(s)</span></div>
            ${goalsHTML}
          </div>
        </div>
      </section>`;
  }

  function renderDashHealth(s) {
    const rows = s.health.map(metric => `
      <div class="dash-metric">
        <div class="dash-metric-icon ${metric.tone}" aria-hidden="true">${metric.icon || ''}</div>
        <div class="dash-metric-content">
          <small>${escapeHTML(metric.label)}</small>
          <strong class="dash-metric-value ${metric.tone}">${escapeHTML(metric.value)}</strong>
          <span class="dash-metric-note">${escapeHTML(metric.detail)}</span>
          ${metric.base ? `<span class="dash-metric-base js-money">${escapeHTML(metric.base.value)}</span>` : ''}
        </div>
      </div>`).join('');

    const score = s.score
      ? `<div class="dashboard-health-card ${s.score.tone}"><span class="dashboard-health-icon">${s.score.value}</span><div><strong>Score de saúde · 0 a 100</strong><small>Média de ${s.score.components} indicador(es): taxa de poupança, despesas fixas, comprometimento financeiro, evolução patrimonial e atrasos. Quanto maior, melhor.</small></div><b>${escapeHTML(s.score.label)}</b></div>`
      : `<div class="dashboard-health-card neutral"><span class="dashboard-health-icon">○</span><div><strong>Score de saúde · indisponível</strong><small>Sem dados suficientes para calcular o score. Registre movimentações para ver sua saúde financeira.</small></div><b>Sem dados suficientes</b></div>`;

    return `
      <section class="dash-section dash-health-section" aria-labelledby="dashSec6">
        ${dashSectionHead('07', 'Saúde financeira', 'Indicadores-chave da sua situação financeira.', s.period.text)}
        ${score}
        <div class="dash-metrics">${rows}</div>
        <p class="dashboard-footnote">Poupança = resultado ÷ entradas · Despesas fixas = contas recorrentes com vencimento no período ÷ entradas · Comprometido = cartões + contas dos próximos 30 dias ÷ patrimônio · Reserva = patrimônio ÷ saída média mensal.</p>
      </section>`;
  }

  function dashSyncFilterUI(s) {
    const bar = document.getElementById('dashFilterBar');
    if (bar) {
      bar.querySelectorAll('[data-dash-period]').forEach(button => {
        const active = button.dataset.dashPeriod === dashFilters.period;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    const select = document.getElementById('dashAccountFilter');
    if (select) {
      const desired = dashFilters.account;
      const options = [`<option value="">Todas as contas</option>`]
        .concat(banks.map(item => `<option value="${escapeHTML(item.id)}">${escapeHTML(item.name)}</option>`))
        .join('');
      if (select.innerHTML !== options) select.innerHTML = options;
      select.value = desired;
      if (select.value !== desired) {
        dashFilters.account = '';
        select.value = '';
      }
    }

    const compare = document.getElementById('dashCompare');
    if (compare) compare.checked = dashFilters.compare;

    const label = document.getElementById('dashRangeLabel');
    if (label) {
      label.textContent = s.period.text + (s.compare && s.period.previousText ? ` · comparação ${s.period.previousText}` : '');
    }
  }

  // ---------------------------------------------------------------------------
  // Render: aba Dashboard (filtros + cards)
  // ---------------------------------------------------------------------------

  function renderDashboardTab() {
    if (currentTab !== 'dash') return;
    const host = document.getElementById('dashContent');
    if (!host) return;

    dashDestroyFlowChart();
    const summary = buildDashboardSummary();
    dashSyncFilterUI(summary);
    host.innerHTML = `
      <div class="dash-groups">
        <section class="dash-group dash-group-performance" aria-labelledby="dashGroupPerformance">
          <header class="dash-group-head">
            <span class="dash-group-index" aria-hidden="true">01</span>
            <div><h2 id="dashGroupPerformance">Desempenho financeiro</h2></div>
          </header>
          ${renderDashSummary(summary)}
          ${renderDashFlow(summary)}
          ${renderDashComparison(summary)}
        </section>
        <section class="dash-group dash-group-expenses" aria-labelledby="dashGroupExpenses">
          <header class="dash-group-head">
            <span class="dash-group-index" aria-hidden="true">02</span>
            <div><h2 id="dashGroupExpenses">Despesas e compromissos</h2></div>
          </header>
          ${renderDashSpending(summary)}
          ${renderDashCommitments(summary)}
        </section>
        <section class="dash-group dash-group-patrimony" aria-labelledby="dashGroupPatrimony">
          <header class="dash-group-head">
            <span class="dash-group-index" aria-hidden="true">03</span>
            <div><h2 id="dashGroupPatrimony">Patrimônio e evolução</h2></div>
          </header>
          ${renderDashPatrimony(summary)}
        </section>
        <section class="dash-group dash-group-health" aria-labelledby="dashGroupHealth">
          <header class="dash-group-head">
            <span class="dash-group-index" aria-hidden="true">04</span>
            <div><h2 id="dashGroupHealth">Saúde e indicadores</h2></div>
          </header>
          ${renderDashHealth(summary)}
          ${renderDashIndicators()}
        </section>
      </div>`;
    dashRenderFlowChart(summary);
  }

  window.toggleDashCommitments = function() {
    dashCommitmentsExpanded = !dashCommitmentsExpanded;
    renderDashboardTab();
  };
