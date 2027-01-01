/* LIVRO-CAIXA · js/42-balance.js — patrimônio, sparkline, saldos e breakdown (DOM + estado global). */

/* LIVRO-CAIXA · js/18-views.js — renderização principal e views (app.js: 2416-4290). Separação por responsabilidade; conteúdo preservado. */

function getTypographyTokenSize(token, fallback) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const size = Number.parseFloat(value);
  return Number.isFinite(size) ? size : fallback;
}

function getTypographyTokenFamily() {
  return getComputedStyle(document.body).fontFamily || 'sans-serif';
}

  /* [JS 08] RENDERIZAÇÃO / VIEWS */
  /* B.1.3.3 — uma instância Chart.js por contexto (Início e strip), para que
     os dois gráficos coexistam sem que um destrua o outro. */
  const patrimonySparklineInstances = { inicio: null, strip: null };
  let investBreakdownChartInstance;

  let PATRIMONY_SPARK_STORAGE_KEY = 'livro-caixa-patrimony-spark';

  function initPatrimonySparkPref() {
    patrimonySparkVisible = localStorage.getItem(PATRIMONY_SPARK_STORAGE_KEY) !== '0';
  }
  window.initPatrimonySparkPref = initPatrimonySparkPref;

  function setInicioEvolutionEmpty(show) {
    const empty = document.getElementById('inicioPatrimonyEvolutionEmpty');
    const box = document.getElementById('patrimonySparkBoxInicio');
    const symbol = document.querySelector('#viewInicio .inicio-patrimony-evolution .balance-symbol');
    const expanded = !show && !!patrimonySparkVisible;
    if (empty) empty.hidden = !show;
    if (box) {
      box.classList.toggle('is-empty', show);
      box.setAttribute('aria-hidden', String(show || !patrimonySparkVisible));
    }
    if (symbol) {
      symbol.setAttribute('aria-expanded', String(expanded));
      symbol.setAttribute('aria-label', expanded ? 'Recolher gráfico do patrimônio' : 'Mostrar gráfico do patrimônio');
    }
    hideInicioEvolutionTooltip();
    const data = document.getElementById('inicioEvolutionData');
    if (data) data.textContent = '';
  }

  function hideInicioEvolutionTooltip() {
    const tooltip = document.getElementById('inicioEvolutionTooltip');
    if (tooltip) tooltip.hidden = true;
  }

  function inicioPeriodKey() {
    const period = typeof dashFilters !== 'undefined' ? dashFilters?.period : null;
    return period === '3m' || period === '1y' ? period : '6m';
  }

  function inicioEvolutionPeriodPhrase() {
    return inicioPeriodKey() === '3m'
      ? 'nos últimos 3 meses'
      : inicioPeriodKey() === '1y'
        ? 'no último ano'
        : 'nos últimos 6 meses';
  }

  function updateInicioEvolutionData(series) {
    const host = document.getElementById('inicioEvolutionData');
    if (!host) return;
    const values = Array.isArray(series)
      ? series.map(item => `${item.label}: ${fmt(item.patrimony)}`).join('; ')
      : '';
    host.textContent = values
      ? `Evolução do patrimônio ${inicioEvolutionPeriodPhrase()}: ${values}.`
      : '';
  }

  function syncInicioPeriodUI() {
    const active = inicioPeriodKey();
    const select = document.getElementById('inicioPeriodSelect');
    if (select) select.value = active;
  }

  function destroyPatrimonySparkline(context) {
    const existing = patrimonySparklineInstances[context];
    try { existing?.destroy(); } catch (_) { /* instância já inválida */ }
    patrimonySparklineInstances[context] = null;
    if (context === 'inicio') setInicioEvolutionEmpty(false);
  }

  function activePatrimonySparkContext() {
    const tab = document.body.dataset.tab;
    if (tab === 'inicio') return 'inicio';
    if (tab === 'contas') return 'strip';
    return null;
  }

  function syncPatrimonySparklines(enabled) {
    const active = activePatrimonySparkContext();
    ['inicio', 'strip'].forEach((context) => {
      if (context !== active || !enabled || !patrimonySparkVisible) {
        destroyPatrimonySparkline(context);
      }
    });
    if (active && enabled && patrimonySparkVisible) {
      renderPatrimonySparkline(true, active);
    }
  }

  let patrimonySparkVisible;
  let investBreakdownVisible = false;
  let investTotalViewMode = 'asset';
  const INVEST_TOTAL_VIEW_MODE_KEY = 'livro-caixa-invest-total-view-mode';

  function saveInvestTotalViewMode() {
    try {
      localStorage.setItem(INVEST_TOTAL_VIEW_MODE_KEY, investTotalViewMode);
    } catch (_) { /* armazenamento indisponível */ }
  }

  function renderPatrimonySparkline(enabled, context) {
    const ctx = context === 'inicio' ? 'inicio' : 'strip';
    const isInicioEvolution = ctx === 'inicio';
    const targetCanvasId = isInicioEvolution ? 'patrimonySparklineInicio' : 'patrimonySparkline';
    const canvas = document.getElementById(targetCanvasId);
    if (isInicioEvolution && canvas) canvas.setAttribute('aria-label', `Evolução do patrimônio ${inicioEvolutionPeriodPhrase()}`);
    if (!enabled || !patrimonySparkVisible || !canvas) {
      destroyPatrimonySparkline(ctx);
      return;
    }
    const hasHistory = (Array.isArray(banks) && banks.length > 0)
      || (Array.isArray(pockets) && pockets.length > 0)
      || (Array.isArray(investments) && investments.length > 0);
    if (isInicioEvolution && !hasHistory) {
      destroyPatrimonySparkline(ctx);
      setInicioEvolutionEmpty(true);
      return;
    }
    const inicioPeriod = isInicioEvolution ? inicioPeriodKey() : null;
    const seriesCount = inicioPeriod === '1y' ? 12 : inicioPeriod === '3m' ? 3 : 6;
    const series = dashboardMonthSeries(seriesCount);
    const styles = getComputedStyle(canvas);
    const bgStyles = getComputedStyle(canvas.closest('main') || document.body);
    const readVar = (name, fallbackValue) => styles.getPropertyValue(name).trim() || fallbackValue;
    const toRgb = (value) => {
      const v = String(value || '').trim();
      let match = v.match(/^#([0-9a-fA-F]{6})$/);
      if (match) {
        const n = parseInt(match[1], 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      }
      match = v.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
      return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
    };
    const luminance = (rgb) => {
      const channel = (value) => {
        const s = value / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
    };
    const contrastRatio = (a, b) => {
      const la = luminance(a);
      const lb = luminance(b);
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    };
    const toHex = (rgb) => '#' + rgb.map(value => value.toString(16).padStart(2, '0')).join('');
    const card = canvas.closest('.balance-card');
    const cardStyles = card ? getComputedStyle(card) : bgStyles;
    const bgStops = Array.from(String(cardStyles.backgroundImage).matchAll(/rgba?\([^)]+\)/g), match => toRgb(match[0])).filter(Boolean);
    const bgSolid = toRgb(cardStyles.backgroundColor);
    const bgRgbs = bgStops.length ? bgStops : (bgSolid ? [bgSolid] : [[28, 43, 36]]);
    const meanBg = bgRgbs.reduce((acc, rgb) => [acc[0] + rgb[0], acc[1] + rgb[1], acc[2] + rgb[2]], [0, 0, 0]).map(value => Math.round(value / bgRgbs.length));
    const baseColor = toRgb(readVar('--accent', ''))
      || toRgb(readVar('--color-green', ''))
      || toRgb(readVar('--color-gold', ''))
      || [50, 121, 87];
    const toward = luminance(meanBg) > 0.5 ? [0, 0, 0] : [255, 255, 255];
    let chosen = baseColor;
    for (let step = 0; step <= 10 && contrastRatio(chosen, meanBg) < 4.5; step += 1) {
      const amount = step / 10;
      chosen = baseColor.map((value, index) => Math.round(value + (toward[index] - value) * amount));
    }
    const lineColor = toHex(chosen);
    const values = series.map(item => Number(item.patrimony || 0));
    const min = Math.min(...values);
    const max = Math.max(...values);
    const pad = Math.max((max - min) * 0.15, 1);
    const tickColor = readVar('--ink-soft', readVar('--ink', '#5f6b63'));
    const gridColor = readVar('--line', 'rgba(0, 0, 0, 0.08)');
    const lineDataset = {
      data: values,
      borderColor: lineColor,
      borderWidth: 2,
      tension: 0.4,
      fill: true,
      backgroundColor: (chartContext) => {
        const chart = chartContext.chart;
        if (!chart.chartArea) return lineColor + '2E';
        const gradient = chart.ctx.createLinearGradient(0, chart.chartArea.top, 0, chart.chartArea.bottom);
        gradient.addColorStop(0, lineColor + '59');
        gradient.addColorStop(1, lineColor + '0A');
        return gradient;
      },
      pointRadius: 3,
      pointHoverRadius: 5,
      pointHitRadius: 10,
      pointBorderWidth: 0,
      pointBackgroundColor: lineColor,
      pointHoverBackgroundColor: lineColor
    };
    const barDataset = {
      data: values,
      backgroundColor: lineColor + 'E6',
      hoverBackgroundColor: lineColor,
      borderRadius: 4,
      borderSkipped: false,
      barPercentage: 0.88,
      categoryPercentage: 0.92,
      maxBarThickness: seriesCount === 3 ? 48 : seriesCount === 6 ? 34 : 14
    };
    const existing = patrimonySparklineInstances[ctx];
    if (existing && existing.canvas === canvas && existing.config.type === (isInicioEvolution ? 'bar' : 'line')) {
      const dataset = existing.data.datasets[0];
      existing.data.__inicioSeries = series;
      existing.data.labels = series.map(item => item.label);
      dataset.data = values;
      if (isInicioEvolution) {
        dataset.backgroundColor = lineColor + 'E6';
        dataset.hoverBackgroundColor = lineColor;
        dataset.maxBarThickness = barDataset.maxBarThickness;
        existing.options.datasets.bar.barPercentage = 0.9;
        existing.options.datasets.bar.categoryPercentage = 0.94;
        existing.options.scales.x.ticks.color = tickColor;
        existing.options.scales.y.grid.color = gridColor;
        existing.options.scales.y.ticks.color = tickColor;
      } else {
        dataset.borderColor = lineColor;
        dataset.backgroundColor = lineDataset.backgroundColor;
        dataset.pointBackgroundColor = lineColor;
        dataset.pointHoverBackgroundColor = lineColor;
      }
      existing.update();
      if (isInicioEvolution) {
        setInicioEvolutionEmpty(false);
        updateInicioEvolutionData(series);
      }
      return;
    }
    destroyPatrimonySparkline(ctx);
    patrimonySparklineInstances[ctx] = new Chart(canvas, {
      type: isInicioEvolution ? 'bar' : 'line',
      data: {
        labels: series.map(item => item.label),
        datasets: [isInicioEvolution ? barDataset : lineDataset],
        __inicioSeries: isInicioEvolution ? series : undefined
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        datasets: isInicioEvolution ? { bar: { barPercentage: 0.9, categoryPercentage: 0.94 } } : undefined,
        layout: isInicioEvolution ? { padding: { top: 6 } } : undefined,
        animation: isInicioEvolution ? {
          duration: 620,
          easing: 'easeOutQuart',
          onComplete: () => {
            if (patrimonySparklineInstances[ctx]) {
              patrimonySparklineInstances[ctx].options.animations = { x: { duration: 0 }, width: { duration: 0 } };
            }
          }
        } : undefined,
        animations: isInicioEvolution ? {
          x: { duration: 0 },
          width: { duration: 0 },
          y: { from: (animationCtx) => animationCtx.chart.scales.y?.getBasePixel?.() ?? animationCtx.chart.chartArea?.bottom ?? 0 },
          base: { from: (animationCtx) => animationCtx.chart.scales.y?.getBasePixel?.() ?? animationCtx.chart.chartArea?.bottom ?? 0 }
        } : undefined,
        interaction: { mode: 'index', intersect: isInicioEvolution },
        ...(isInicioEvolution ? {
          onHover: () => hideInicioEvolutionTooltip(),
          onClick: (event, elements, chart) => {
            if (!elements.length) {
              hideInicioEvolutionTooltip();
              return;
            }
            const tooltip = document.getElementById('inicioEvolutionTooltip');
            const bar = elements[0].element;
            const index = elements[0].index;
            const currentSeries = chart?.data?.__inicioSeries || series;
            if (!tooltip || !bar || !currentSeries[index] || !chart) return;
            tooltip.textContent = `${currentSeries[index].label}: ${fmt(chart.data.datasets[0].data[index])}`;
            tooltip.hidden = false;
            const width = tooltip.offsetWidth || 70;
            const height = tooltip.offsetHeight || 20;
            const center = Math.max(width / 2 + 2, Math.min(chart.width - width / 2 - 2, bar.x + bar.width / 2));
            const middle = Math.max(height / 2 + 2, Math.min(chart.height - height / 2 - 2, bar.y + bar.height / 2));
            tooltip.style.left = `${center}px`;
            tooltip.style.top = `${middle}px`;
            tooltip.style.transform = 'translate(-50%, -50%)';
          }
        } : {}),
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: !isInicioEvolution,
            displayColors: false,
            callbacks: {
              title: items => (items && items.length && series[items[0].dataIndex] ? series[items[0].dataIndex].label : ''),
              label: chartContext => ' ' + fmt(chartContext.parsed.y)
            }
          }
        },
        scales: isInicioEvolution
          ? {
              x: { display: true, grid: { display: false }, ticks: { color: tickColor, font: { family: getTypographyTokenFamily(), size: getTypographyTokenSize('--font-size-caption', 10) } } },
              y: {
                display: true,
                beginAtZero: true,
                grace: '10%',
                border: { display: false },
                grid: { color: gridColor },
                ticks: { color: tickColor, font: { family: getTypographyTokenFamily(), size: getTypographyTokenSize('--font-size-micro', 9) }, maxTicksLimit: 4, padding: 6, callback: value => fmt(value) }
              }
            }
          : { x: { display: false }, y: { display: false, min: min - pad, max: max + pad } }
      }
    });
    if (isInicioEvolution) {
      setInicioEvolutionEmpty(false);
      updateInicioEvolutionData(series);
    }
  }

  function togglePatrimonySparkline(context) {
    patrimonySparkVisible = !patrimonySparkVisible;
    try {
      localStorage.setItem(PATRIMONY_SPARK_STORAGE_KEY, patrimonySparkVisible ? '1' : '0');
    } catch (error) { /* armazenamento indisponível: estado vale só para a sessão */ }
    const symbol = context === 'inicio'
      ? document.querySelector('#viewInicio .inicio-patrimony-evolution .balance-symbol')
      : document.querySelector('#balanceStrip .balance-card.total .balance-symbol');
    const box = context === 'inicio'
      ? document.querySelector('#viewInicio .inicio-patrimony-evolution .patrimony-spark-box')
      : document.getElementById('patrimonySparkBox');
    const syncControl = (controlSymbol, controlBox) => {
      const isEmpty = !!controlBox?.classList.contains('is-empty');
      const expanded = !!patrimonySparkVisible && !isEmpty;
      if (controlSymbol) {
        controlSymbol.setAttribute('aria-expanded', String(expanded));
        controlSymbol.setAttribute('aria-label', expanded ? 'Recolher gráfico do patrimônio' : 'Mostrar gráfico do patrimônio');
      }
      if (controlBox) {
        controlBox.classList.toggle('is-collapsed', !patrimonySparkVisible);
        controlBox.setAttribute('aria-hidden', String(isEmpty || !patrimonySparkVisible));
      }
    };
    syncControl(symbol, box);
    // Sincroniza o outro contexto
    const otherContext = context === 'inicio' ? 'strip' : 'inicio';
    const otherSymbol = otherContext === 'inicio'
      ? document.querySelector('#viewInicio .inicio-patrimony-evolution .balance-symbol')
      : document.querySelector('#balanceStrip .balance-card.total .balance-symbol');
    const otherBox = otherContext === 'inicio'
      ? document.querySelector('#viewInicio .inicio-patrimony-evolution .patrimony-spark-box')
      : document.getElementById('patrimonySparkBox');
    syncControl(otherSymbol, otherBox);
    const sparkReady = !!currentUser && !!firstLoadDone;
    if (patrimonySparkVisible) {
      syncPatrimonySparklines(sparkReady);
    } else {
      setTimeout(() => { if (!patrimonySparkVisible) syncPatrimonySparklines(sparkReady); }, 320);
    }
  }

  function toggleInvestBreakdown() {
    investBreakdownVisible = !investBreakdownVisible;
    const symbol = document.querySelector('.invest-summary-card .balance-symbol');
    const box = document.getElementById('investBreakdownBox');
    if (symbol) {
      symbol.setAttribute('aria-expanded', String(investBreakdownVisible));
      symbol.setAttribute('aria-label', investBreakdownVisible ? 'Recolher gráfico de investimentos' : 'Mostrar gráfico de investimentos');
    }
    if (box) {
      box.classList.toggle('is-collapsed', !investBreakdownVisible);
      box.setAttribute('aria-hidden', String(!investBreakdownVisible));
      if (investBreakdownVisible) {
        renderInvestBreakdown();
      }
    }
  }

  // truncateText: definido canonicamente em js/10-state.js

  function renderInvestBreakdown() {
    if (investBreakdownChartInstance) {
      investBreakdownChartInstance.destroy();
      investBreakdownChartInstance = null;
    }
    const box = document.getElementById('investBreakdownBox');
    if (!box || !Array.isArray(investments)) return;
    const groups = typeof groupInvestmentsByInstitution === 'function' ? groupInvestmentsByInstitution(investments) : [];
    if (!groups.length) {
      box.innerHTML = '<div style="padding:14px;font-size:var(--font-size-small);color:var(--ink-soft);">Nenhum investimento cadastrado.</div>';
      return;
    }
    box.innerHTML = '<canvas id="investBreakdownChart" role="img" aria-label="Separação de investimentos por instituição" style="max-height:260px;"></canvas>';
    const canvas = document.getElementById('investBreakdownChart');
    if (!canvas) return;
    const totalValue = investments.reduce((sum, inv) => sum + (Number(inv?.value || 0) * Number(inv?.units || 1)), 0);
    const labels = groups.map(g => g.label);
    const values = groups.map(g => {
      const groupTotal = g.investments.reduce((sum, inv) => sum + (Number(inv?.value || 0) * Number(inv?.units || 1)), 0);
      return totalValue > 0 ? (groupTotal / totalValue) * 100 : 0;
    });
    const styles = getComputedStyle(document.body);
    const readVar = (name, fallbackValue) => styles.getPropertyValue(name).trim() || fallbackValue;
    const toRgb = (value) => {
      const v = String(value || '').trim();
      let match = v.match(/^#([0-9a-fA-F]{6})$/);
      if (match) return [(parseInt(match[1], 16) >> 16) & 255, (parseInt(match[1], 16) >> 8) & 255, parseInt(match[1], 16) & 255];
      match = v.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
      return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
    };
    const hueCandidates = [readVar('--accent', ''), readVar('--color-gold', ''), readVar('--color-green', '')].map(toRgb).filter(Boolean);
    const colors = hueCandidates.length ? hueCandidates : [[28, 43, 36]];
    investBreakdownChartInstance = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: '% do total',
          data: values,
          backgroundColor: colors.map((c, i) => {
            const alpha = 0.85 - (i * 0.1);
            return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + Math.max(alpha, 0.35) + ')';
          }),
          borderRadius: 8,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            displayColors: true,
            callbacks: {
              label: context => ' ' + context.raw.toFixed(0) + '% do total'
            }
          }
        },
        scales: {
          y: { beginAtZero: true, max: Math.max(100, ...values.map(Math.ceil)) + 10, ticks: { callback: v => v + '%' } },
          x: { ticks: { font: { family: getTypographyTokenFamily(), size: getTypographyTokenSize('--font-size-label', 11) } } }
        }
      }
    });
  }

  function patrimonioDeltaHTML(current, previous) {
    if (!Number.isFinite(current) || !Number.isFinite(previous) || Math.abs(previous) < 0.005) return '';
    const pct = ((current - previous) / Math.abs(previous)) * 100;
    if (!Number.isFinite(pct) || Math.abs(pct) > 999) return '';
    const rounded = Math.abs(pct) < 0.05 ? 0 : pct;
    if (rounded === 0) return '';
    const magnitude = Math.abs(rounded);
    const value = magnitude < 10 && Math.abs(magnitude - Math.round(magnitude)) < 0.05
      ? String(Math.round(magnitude))
      : magnitude.toFixed(1).replace('.', ',');
    const arrow = rounded >= 0 ? '↑' : '↓';
    const detail = `${rounded >= 0 ? 'Crescimento' : 'Redução'} de ${value}% em relação ao mês anterior`;
    return `<span class="inicio-patrimonio-delta ${rounded >= 0 ? 'up' : 'down'}" title="${detail}" aria-label="${detail}">${arrow} ${value}%</span>`;
  }

  // Cabeçalho de seção do dashboard/indicadores (usado por 18-views e 20-dashboard).
  // dashSectionHead/dashDeltaHTML: canônicos em js/20-dashboard.js; dashHealthMetric em js/20-dash-calc.js

  function renderBalances() {
    const strip = document.getElementById('balanceStrip');
    const contasBalance = document.getElementById('contasBankBalance');
    if (!strip) return;
    const tab = document.body.dataset.tab;
    if (tab !== 'inicio' && tab !== 'contas') return;

    const balancesReady = !!currentUser && !!firstLoadDone;
    const bankTotal = totalBankBalance();
    const investTotal = totalInvestBalance();
    const pocketTotal = totalPocketBalance();
    const totalPatrimonio = bankTotal + pocketTotal + investTotal;
    const flowInsight = monthlyFlowInsight();
    const bankShare = balancesReady ? percentOfTotal(bankTotal, totalPatrimonio) : null;
    const investShare = balancesReady ? percentOfTotal(investTotal, totalPatrimonio) : null;
    const pocketShare = balancesReady ? percentOfTotal(pocketTotal, totalPatrimonio) : null;

    const totalLabel = balancesReady ? fmt(totalPatrimonio) : '—';
    const bankLabel = balancesReady ? fmt(bankTotal) : '—';
    const pocketLabel = balancesReady ? fmt(pocketTotal) : '—';
    const investLabel = balancesReady ? fmt(investTotal) : '—';
    const insightValue = balancesReady ? flowInsight.value : '—';
    const insightDetail = balancesReady ? flowInsight.detail : 'Aguardando dados';
    const previousPatrimonio = tab === 'inicio' ? dashboardMonthSeries(2)[0]?.patrimony : undefined;
    const patrimonioForDelta = tab === 'inicio' && typeof dashPatrimonyAt === 'function' && typeof todayISO === 'function'
      ? dashPatrimonyAt(todayISO())
      : totalPatrimonio;
    const patrimonioDeltaHTMLValue = balancesReady ? patrimonioDeltaHTML(patrimonioForDelta, previousPatrimonio) : '';

    const totalCardHTML = `
    <div class="balance-card total">
      <div class="balance-card-head"><span class="label">Patrimônio Total</span><span class="balance-symbol" role="button" tabindex="0" aria-expanded="${patrimonySparkVisible}" ${balancesReady ? 'aria-controls="patrimonySparkBox"' : ''} aria-label="${patrimonySparkVisible ? 'Recolher gráfico do patrimônio' : 'Mostrar gráfico do patrimônio'}"><i class="fi fi-rr-wallet" aria-hidden="true"></i></span></div>
      <span class="amount ${balancesReady && totalPatrimonio < 0 ? 'neg' : ''}">${totalLabel}</span>
      ${balancesReady ? `<div class="patrimony-spark-box${patrimonySparkVisible ? '' : ' is-collapsed'}" id="patrimonySparkBox" aria-hidden="${!patrimonySparkVisible}"><canvas id="patrimonySparkline" role="img" aria-label="Evolução do patrimônio nos últimos 6 meses"></canvas></div>` : ''}
      
    </div>`;
    let html = '';
    html += `
    <div class="balance-card bank-summary-card" role="button" tabindex="0" title="Ver saldos dos bancos">
      <div class="balance-card-head"><span class="label" title="Bancos">Bancos</span><span class="balance-symbol" aria-hidden="true"><i class="fi fi-rr-bank" aria-hidden="true"></i></span></div>
      <span class="amount ${balancesReady && bankTotal < 0 ? 'neg' : ''}">${bankLabel}</span>
      ${bankShare === null ? '' : `<span class="balance-share">${formatIndicatorPercent(bankShare, 1)} do patrimônio</span>`}
    </div>
    <div class="balance-card pocket-summary-card" role="button" tabindex="0" title="Ver caixinhas">
      <div class="balance-card-head"><span class="label" title="Caixinhas">Caixinhas</span><span class="balance-symbol" aria-hidden="true"><i class="fi fi-rr-piggy-bank" aria-hidden="true"></i></span></div>
      <span class="amount ${balancesReady && pocketTotal < 0 ? 'neg' : ''}">${pocketLabel}</span>
      ${pocketShare === null ? '' : `<span class="balance-share">${formatIndicatorPercent(pocketShare, 1)} do patrimônio</span>`}
    </div>
    <div class="balance-card invest-summary-card" role="group" aria-label="Investimentos" title="Ver investimentos">
      <div class="balance-card-head"><span class="label" title="Investimentos">Investimentos</span><span class="balance-symbol" role="button" tabindex="0" aria-expanded="${investBreakdownVisible}" aria-controls="investBreakdownBox" aria-label="${investBreakdownVisible ? 'Recolher gráfico de investimentos' : 'Mostrar gráfico de investimentos'}"><i class="fi fi-rr-chat-arrow-grow" aria-hidden="true"></i></span></div>
      <span class="amount">${investLabel}</span>
      ${investShare === null ? '' : `<span class="balance-share">${formatIndicatorPercent(investShare, 1)} do patrimônio</span>`}
    </div>
    <div class="invest-breakdown-box${investBreakdownVisible ? '' : ' is-collapsed'}" id="investBreakdownBox" aria-hidden="${!investBreakdownVisible}"></div>`;
    strip.innerHTML = tab === 'inicio' ? html : '';
    if (tab === 'contas' && contasBalance) {
      contasBalance.innerHTML = `<div class="balance-card bank-summary-card contas-bank-balance-card" role="button" tabindex="0" title="Ver saldos dos bancos"><div class="balance-card-head"><span class="label">Saldo em bancos</span><span class="balance-symbol" aria-hidden="true"><i class="fi fi-rr-bank" aria-hidden="true"></i></span></div><span class="amount ${balancesReady && bankTotal < 0 ? 'neg' : ''}">${bankLabel}</span></div>`;
      markValueRefresh(contasBalance);
    } else if (contasBalance) contasBalance.innerHTML = '';
    markValueRefresh(strip);
    // C6-INICIO-04 — a Início sempre abre com a evolução visível; a preferência
    // salva continua valendo para o gráfico da faixa do Livro-Caixa.
    if (tab === 'inicio' && !window.__inicioSparkForcedVisible) {
      patrimonySparkVisible = true;
      window.__inicioSparkForcedVisible = true;
    }
    // C6-INICIO-02 — mantém vivo somente o gráfico do contexto visível.
    syncPatrimonySparklines(balancesReady);
    const sparkToggleSymbol = strip.querySelector('.balance-card.total .balance-symbol');
    sparkToggleSymbol?.addEventListener('click', () => togglePatrimonySparkline('strip'));
    sparkToggleSymbol?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        togglePatrimonySparkline('strip');
      }
    });
    const bankSummaryCard = (tab === 'contas' ? contasBalance : strip).querySelector('.bank-summary-card');
    const openBankPanel = () => openBankManagementPanel();

    // Atualiza card de Patrimônio Total da view Início
    const inicioBalanceCard = document.querySelector('#viewInicio .inicio-patrimonio .amount');
    if (inicioBalanceCard) {
      inicioBalanceCard.textContent = totalLabel;
      inicioBalanceCard.className = `amount ${balancesReady && totalPatrimonio < 0 ? 'neg' : ''}`;
    }
    const inicioDeltaSlot = document.querySelector('#viewInicio .inicio-patrimonio .inicio-patrimonio-delta-slot');
    if (inicioDeltaSlot) inicioDeltaSlot.innerHTML = patrimonioDeltaHTMLValue;
    syncInicioPeriodUI();
    bankSummaryCard?.addEventListener('click', openBankPanel);
    bankSummaryCard?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openBankPanel();
      }
    });
    const pocketSummaryCard = strip.querySelector('.pocket-summary-card');
    const openPocketsTab = () => { window.closePocketDetail?.(); window.switchTab('pockets'); };
    pocketSummaryCard?.addEventListener('click', openPocketsTab);
    pocketSummaryCard?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openPocketsTab();
      }
    });
    // P2.4.2 — mesmo padrão de navegação dos cards Contas e Caixinhas
    const investSummaryCard = strip.querySelector('.invest-summary-card');
    const openInvestTab = () => window.switchTab('invest');
    investSummaryCard?.addEventListener('click', openInvestTab);
    // C6-INICIO-02 — o detalhamento não deve navegar pelo card pai.
    const investToggleSymbol = investSummaryCard?.querySelector('.balance-symbol');
    investToggleSymbol?.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleInvestBreakdown();
    });
    investToggleSymbol?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        toggleInvestBreakdown();
      }
    });
    // B.1.3.3 — estado visual do gráfico do Início sempre derivado de
    // patrimonySparkVisible (não apenas quando há preferência salva).
    const inicioBox = document.querySelector('#viewInicio .inicio-patrimony-evolution .patrimony-spark-box');
    const inicioSymbol = document.querySelector('#viewInicio .inicio-patrimony-evolution .balance-symbol');
    const inicioEmpty = !!inicioBox?.classList.contains('is-empty');
    const inicioExpanded = !!patrimonySparkVisible && !inicioEmpty;
    if (inicioBox) {
      inicioBox.classList.toggle('is-collapsed', !patrimonySparkVisible);
      inicioBox.setAttribute('aria-hidden', String(inicioEmpty || !patrimonySparkVisible));
    }
    if (inicioSymbol) {
      inicioSymbol.setAttribute('aria-expanded', String(inicioExpanded));
      inicioSymbol.setAttribute('aria-label', inicioExpanded ? 'Recolher gráfico do patrimônio' : 'Mostrar gráfico do patrimônio');
    }

    // C6-INICIO-04 — listener na seção de evolução da Início: host estático dentro da view Início.
    if (!window.__patrimonyInicioListenerSetup) {
      const patrimonioHost = document.querySelector('#viewInicio .inicio-patrimony-evolution');
      if (patrimonioHost) {
        const isSparkSymbol = (target) => target instanceof Element && !!target.closest('.balance-symbol');
        patrimonioHost.addEventListener('click', (event) => {
          if (isSparkSymbol(event.target)) togglePatrimonySparkline('inicio');
        });
        patrimonioHost.addEventListener('keydown', (event) => {
          if ((event.key === 'Enter' || event.key === ' ') && isSparkSymbol(event.target)) {
            event.preventDefault();
            togglePatrimonySparkline('inicio');
          }
        });
        window.__patrimonyInicioListenerSetup = true;
      }
    }
    if (!window.__inicioTooltipOutsideListenerSetup) {
      document.addEventListener('click', (event) => {
        const box = document.getElementById('patrimonySparkBoxInicio');
        if (!box) return;
        if (event.target instanceof Node && box.contains(event.target)) return;
        hideInicioEvolutionTooltip();
      });
      window.__inicioTooltipOutsideListenerSetup = true;
    }
    if (!window.__inicioPeriodListenerSetup) {
      const periodSelect = document.getElementById('inicioPeriodSelect');
      periodSelect?.addEventListener('change', () => {
        const period = periodSelect.value;
        if (period === inicioPeriodKey()) return;
        if (typeof dashFilters !== 'undefined' && dashFilters) {
          dashFilters.period = period;
          if (typeof dashSaveFilters === 'function') dashSaveFilters();
        }
        syncInicioPeriodUI();
        syncPatrimonySparklines(!!currentUser && !!firstLoadDone);
      });
      window.__inicioPeriodListenerSetup = true;
    }
  }

  // getDashboardAlerts: movido para js/20-dash-calc.js (consumido por modelo e notificações)

  /* Notificações/gaveta: extraídas para js/36-notify.js */

  /* Busca universal: extraída para js/35-search.js */

  // Bancos: extraído para js/37-bank.js


  // Categorias/emoji: extraído para js/38-category.js

  // Investimentos: extraído para js/40-invest.js
