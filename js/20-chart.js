/* LIVRO-CAIXA · js/20-chart.js — helpers de tema/tipografia para charts do dashboard. */

  function dashChartTypographyToken(name, fallback) {
    return typeof getTypographyTokenSize === 'function' ? getTypographyTokenSize(name, fallback) : fallback;
  }

  function dashChartFontFamily() {
    return typeof getTypographyTokenFamily === 'function' ? getTypographyTokenFamily() : (getComputedStyle(document.body).fontFamily || 'sans-serif');
  }

  function dashChartTheme() {
    const styles = getComputedStyle(document.body);
    const readVar = (name, fallbackValue) => styles.getPropertyValue(name).trim() || fallbackValue;
    const money = value => fmt(value);
    return {
      ink: readVar('--ink', '#1C2B24'),
      inkSoft: readVar('--ink-soft', '#4C5A52'),
      lineColor: readVar('--line', '#D8D2C1'),
      green: readVar('--dash-flow-income', readVar('--color-green', '#3E9B6E')),
      red: readVar('--dash-flow-expense', readVar('--color-red', '#C2553B')),
      gold: readVar('--dash-flow-patrimony', readVar('--color-gold', '#B08D3E')),
      money,
      tick: value => {
        return fmt(Math.round(Number(value) || 0));
      }
    };
  }

  /* Traço tracejado separando a área do gráfico da legenda desenhada dentro
     do canvas (position:'bottom'). Padrão visual já usado nas listas HTML
     (.cat-bars-list). Quando a legenda não existe (mobile/oculta), não faz nada. */
  // Helpers de UI dashboard (usados por 20-dashboard/20-dtab)
  function dashSectionHead(index, title, subtitle, meta) {
    return `<div class="dash-section-head"><div><span class="dash-section-index">${escapeHTML(index)}</span><h3>${escapeHTML(title)}</h3><p>${escapeHTML(subtitle)}</p></div>${meta ? `<span class="dash-section-meta">${meta}</span>` : ''}</div>`;
  }

  function dashDeltaHTML(delta) {
    if (!delta) return '';
    return `<span class="dash-delta ${delta.up ? 'up' : 'down'}">${escapeHTML(delta.text)}</span>`;
  }

  function dashLegendDividerPlugin(color) {
    return {
      id: 'dashLegendDivider',
      afterDraw(chart) {
        const boxes = chart.legend && chart.legend.legendHitBoxes;
        if (!boxes || !boxes.length) return;
        const first = boxes[0];
        if (!first || !first.height || !first.width) return;
        const { ctx, chartArea } = chart;
        const y = Math.round(first.y - 6) + 0.5;
        if (y <= chartArea.bottom + 2) return;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(chartArea.left, y);
        ctx.lineTo(chartArea.right, y);
        ctx.stroke();
        ctx.restore();
      }
    };
  }

  /* Fluxo de caixa (chart/fallback) — estado/instância compartilhada (top-level lexical binding) */
  let dashFlowChartInstance = null;

  function dashFlowFallbackHTML(rows) {
    const maxFlow = Math.max(1, ...rows.flatMap(item => [item.income, item.expense]));
    const body = rows.map(item => {
      const incomePct = item.income > 0 ? Math.max(4, (item.income / maxFlow) * 100) : 0;
      const expensePct = item.expense > 0 ? Math.max(4, (item.expense / maxFlow) * 100) : 0;
      return `
        <div class="monthly-flow-row">
          <div class="monthly-flow-label"><strong>${escapeHTML(item.label)}</strong><span>Fluxo ${item.net >= 0 ? '+' : ''}${fmt(item.net)}</span></div>
          <div class="monthly-flow-bars">
            <div class="flow-bar-line"><span>Entradas</span><div class="flow-track"><i class="income" style="width:${Math.min(100, incomePct).toFixed(2)}%"></i></div><b class="js-money">${fmt(item.income)}</b></div>
            <div class="flow-bar-line"><span>Saídas</span><div class="flow-track"><i class="expense" style="width:${Math.min(100, expensePct).toFixed(2)}%"></i></div><b class="js-money">${fmt(item.expense)}</b></div>
          </div>
          <div class="monthly-patrimony"><small>Patrimônio estimado</small><strong class="js-money">${fmt(item.patrimony)}</strong></div>
        </div>`;
    }).join('');

    return `<div class="dashboard-explainer"><span class="legend-dot income"></span> Entradas <span class="legend-dot expense"></span> Saídas <span class="legend-dot patrimony"></span> Patrimônio estimado</div><div class="monthly-flow-chart">${body}</div>`;
  }

  function dashDestroyFlowChart() {
    if (!dashFlowChartInstance) return;
    try {
      dashFlowChartInstance.destroy();
    } catch (err) {
      /* canvas já removido do DOM */
    }
    dashFlowChartInstance = null;
  }

  function dashRenderFlowChart(s) {
    const rows = s.flow.buckets;
    if (!rows.length) return;

    const canvas = document.getElementById('dashFlowChart');
    const box = document.getElementById('dashFlowChartBox');
    const fallback = document.getElementById('dashFlowFallback');

    if (!canvas || typeof Chart === 'undefined') {
      if (box) box.hidden = true;
      if (fallback) {
        fallback.hidden = false;
        fallback.innerHTML = dashFlowFallbackHTML(rows);
      }
      return;
    }

    if (fallback) fallback.hidden = true;
    if (box) box.hidden = false;

    const { ink, inkSoft, lineColor, green, red, gold, money, tick } = dashChartTheme();

    dashFlowChartInstance = new Chart(canvas, {
      type: 'bar',
      plugins: [dashLegendDividerPlugin(lineColor)],
      data: {
        labels: rows.map(item => item.label),
        datasets: [
          {
            label: 'Entradas',
            data: rows.map(item => item.income),
            backgroundColor: green,
            borderRadius: 4,
            maxBarThickness: 26,
            yAxisID: 'y',
            order: 2
          },
          {
            label: 'Saídas',
            data: rows.map(item => item.expense),
            backgroundColor: red,
            borderRadius: 4,
            maxBarThickness: 26,
            yAxisID: 'y',
            order: 2
          },
          {
            label: 'Patrimônio estimado',
            data: rows.map(item => item.patrimony),
            type: 'line',
            borderColor: gold,
            backgroundColor: gold,
            borderWidth: 2,
            tension: 0.3,
            pointRadius: rows.length > 31 ? 0 : 2,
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
              title: items => {
                const index = items && items.length ? items[0].dataIndex : -1;
                return rows[index] ? rows[index].title : '';
              },
              label: context => ` ${context.dataset.label}: ${money(context.parsed.y)}`,
              afterBody: items => {
                const index = items && items.length ? items[0].dataIndex : -1;
                const row = rows[index];
                return row ? `Resultado: ${money(row.net)}` : '';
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
            grid: { drawOnChartArea: false },
            ticks: { color: gold, font: { size: dashChartTypographyToken('--font-size-caption', 10) }, callback: tick }
          }
        }
      }
    });
  }
