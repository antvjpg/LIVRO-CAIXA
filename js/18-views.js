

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
  function dashSectionHead(index, title, subtitle, meta) {
    return `<div class="dash-section-head"><div><span class="dash-section-index">${escapeHTML(index)}</span><h3>${escapeHTML(title)}</h3><p>${escapeHTML(subtitle)}</p></div>${meta ? `<span class="dash-section-meta">${meta}</span>` : ''}</div>`;
  }

  function dashHealthMetric(label, value, tone, detail, base, icon) {
    return { label, value, tone, detail: detail || '', base: base || null, icon: icon || '' };
  }

  function dashDeltaHTML(delta) {
    if (!delta) return '';
    return `<span class="dash-delta ${delta.up ? 'up' : 'down'}">${escapeHTML(delta.text)}</span>`;
  }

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

  function getDashboardAlerts() {
    const alerts = [];
    if (banks.length === 0) {
      alerts.push({ icon: '▦', title: 'Adicione uma conta bancária', detail: 'Cadastre um banco para acompanhar seu saldo disponível.' });
    }
    banks.filter(bank => bankBalance(bank.id) < 0).forEach(bank => {
      alerts.push({ icon: '!', title: `${bank.name} está com saldo negativo`, detail: `Saldo atual: ${fmt(bankBalance(bank.id))}.` });
    });
    const cryptoWithoutQuote = investments.filter(inv => isCryptoType(inv.type) && !inv.lastQuoteAt);
    cryptoWithoutQuote.slice(0, 2).forEach(inv => {
      alerts.push({ icon: '↻', title: `Atualize a cotação de ${inv.alias || inv.name}`, detail: 'Este ativo ainda não possui uma atualização de cotação registrada.' });
    });
    if (entries.length === 0 && banks.length > 0) {
      alerts.push({ icon: '+', title: 'Registre seu primeiro lançamento', detail: 'Use “Novo lançamento” para começar a acompanhar suas movimentações.' });
    }
    if (featureSettings.reminders) {
      const key = billMonthKey(new Date());
      recurringBills.filter(bill => billAppliesToMonth(bill, new Date().getFullYear(), new Date().getMonth()) && !billGeneratedForMonth(bill, key) && !billPaidForMonth(bill, key)).slice(0, 3).forEach(bill => {
        const status = billStatus(bill, key);
        alerts.push({ icon: status === 'Atrasado' ? '!' : '◷', title: `${status}: ${bill.name}`, detail: `Vencimento ${billDueDateForMonth(bill, new Date().getFullYear(), new Date().getMonth())} · ${fmt(bill.amount)}` });
      });
      // Alerta antes do fechamento da fatura dos cartões: X dias antes do
      // fechamento, com o valor previsto da fatura em aberto (mesmo motor do app).
      // X = reminderAdvanceDays (0 = sem antecedência, mesma regra das contas).
      try {
        const engine = window.LivroCaixaCardEngineV3;
        const advance = Math.min(30, Math.max(0, Number(featureSettings.reminderAdvanceDays) || 0));
        const today = todayISO();
        if (advance > 0) (Array.isArray(cards) ? cards : []).filter(card => card && card.active !== false).forEach(card => {
          try {
            if (typeof engine?.invoicePeriodKeyForDate !== 'function' || typeof engine?.invoiceCycleRange !== 'function') return;
            const periodKey = engine.invoicePeriodKeyForDate(card, today);
            const cycle = engine.invoiceCycleRange(card, periodKey);
            if (!cycle || !cycle.end) return;
            const daysUntil = Math.round((new Date(`${cycle.end}T00:00:00`) - new Date(`${today}T00:00:00`)) / 86400000);
            if (daysUntil < 0 || daysUntil > advance) return;
            if (typeof engine.invoice !== 'function') return;
            const invoice = engine.invoice(card.id, periodKey, purchases || [], cards || [], invoiceLaunches || []);
            const value = Number((invoice && (invoice.payableTotal || invoice.total)) || 0);
            if (!(value > 0)) return;
            alerts.push({
              icon: '▤',
              title: `Fatura de ${card.name || 'cartão'} fecha ${daysUntil === 0 ? 'hoje' : `em ${daysUntil} dia(s)`}`,
              detail: `Fecha em ${String(cycle.end).split('-').reverse().join('/')} · valor previsto: ${fmt(value)}.`
            });
          } catch (err) { /* cartão sem cálculo disponível */ }
        });
      } catch (err) { /* motor de cartões indisponível */ }
    }
    return alerts.slice(0, 8);
  }

  function renderNotifications() {
    const list = document.getElementById('notificationList');
    const badge = document.getElementById('notificationBadge');
    if (!list || !badge) return;
    const alerts = getDashboardAlerts();
    badge.hidden = alerts.length === 0;
    badge.textContent = alerts.length > 9 ? '9+' : String(alerts.length);
    const botaoAvisos = document.getElementById('btnNotifications');
    if (botaoAvisos) {
      botaoAvisos.setAttribute('aria-label', alerts.length ? `Abrir avisos: ${badge.textContent}` : 'Abrir avisos');
    }
    list.innerHTML = alerts.length ? alerts.map(alert => `<article class="notification-item"><span class="notification-item-icon">${alert.icon}</span><div><strong>${escapeHTML(alert.title)}</strong><p>${escapeHTML(alert.detail)}</p></div></article>`).join('') : `<div class="notification-empty">Nenhum aviso pendente. Seus dados estão organizados.</div>`;
  }

  function closeDrawer() {
    document.body.classList.remove('nav-menu-open');
    document.documentElement.classList.remove('nav-menu-locked');
  }

  function closeNotifications() {
    const overlay = document.getElementById('notificationOverlay');
    overlay?.classList.remove('is-open');
    overlay?.setAttribute('aria-hidden', 'true');
  }

  function openDrawer() {
    closeNotifications();
    if (typeof closeUniversalSearch === 'function') closeUniversalSearch();
    if (typeof window.switchTab === 'function') window.switchTab('menu');
  }

  function openNotifications() {
    closeDrawer();
    if (typeof closeUniversalSearch === 'function') closeUniversalSearch();
    renderNotifications();
    const overlay = document.getElementById('notificationOverlay');
    overlay?.classList.add('is-open');
    overlay?.setAttribute('aria-hidden', 'false');
  }

  /* [Busca universal] — lupa no topo: busca nome de lançamento, banco,
     categoria ou valor em todo o aplicativo (feature 11). */
  function universalSearchNormalize(value) {
    return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  function universalSearchNumber(query) {
    const raw = String(query ?? '').trim();
    if (!/^-?\d[\d.,]*$/.test(raw)) return null;
    const n = Number(raw.replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }

  function openUniversalSearch() {
    closeDrawer();
    if (typeof closeNotifications === 'function') closeNotifications();
    const overlay = document.getElementById('universalSearchOverlay');
    overlay?.classList.add('is-open');
    overlay?.setAttribute('aria-hidden', 'false');
    const input = document.getElementById('universalSearchInput');
    if (input) {
      renderUniversalSearchResults(input.value);
      input.focus();
      input.select();
    }
  }

  function closeUniversalSearch() {
    const overlay = document.getElementById('universalSearchOverlay');
    overlay?.classList.remove('is-open');
    overlay?.setAttribute('aria-hidden', 'true');
  }

  function universalSearchGo(kind, id) {
    closeUniversalSearch();
    try {
      if (kind === 'entry') {
        window.switchTab('contas');
        if (typeof window.editEntry === 'function') window.editEntry(id);
        return;
      }
      if (kind === 'bank' || kind === 'category') {
        const selectId = kind === 'bank' ? 'filterBank' : 'filterCategory';
        clearSelectedFilterValues(selectId);
        const select = document.getElementById(selectId);
        if (select) Array.from(select.options).forEach(option => { option.selected = option.value === id; });
        refreshFilterChoiceSummaries();
        window.switchTab('contas');
        refreshFilteredViews();
        return;
      }
      const tabByKind = { bill: 'bills', card: 'cards', purchase: 'cards', pocket: 'pockets', goal: 'goals', investment: 'invest' };
      if (tabByKind[kind]) window.switchTab(tabByKind[kind]);
    } catch (err) {
      console.error('[universalSearch] Falha ao abrir resultado:', err);
    }
  }

  function renderUniversalSearchResults(query) {
    const box = document.getElementById('universalSearchResults');
    if (!box) return;
    const q = universalSearchNormalize(query);
    if (!q) {
      box.innerHTML = '<div class="universal-search-hint">Busque por nome de lançamento, banco, categoria ou valor.</div>';
      return;
    }
    const num = universalSearchNumber(query);
    const matchesText = (...values) => values.some(value => universalSearchNormalize(value).includes(q));
    const matchesAmount = value => num !== null && Math.abs(Number(value || 0) - num) < 0.005;
    const row = (kind, id, title, meta, value) => ({ kind, id, title, meta, value: value || '' });
    const groups = [];

    const entryRows = entries
      .filter(entry => matchesText(entry.desc, banks.find(bank => bank.id === entry.bank)?.name, categories.find(cat => cat.id === entry.category)?.name, entry.amount)
        || matchesAmount(entry.amount))
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
      .slice(0, 10)
      .map(entry => row(
        'entry',
        entry.id,
        entry.desc || 'Sem descrição',
        `${String(entry.date || '').split('-').reverse().join('/')} · ${categories.find(cat => cat.id === entry.category)?.name || 'Sem categoria'} · ${banks.find(bank => bank.id === entry.bank)?.name || 'Sem conta'}`,
        `${entry.type === 'out' ? '−' : '+'}${fmt(entry.amount)}`
      ));
    if (entryRows.length) groups.push({ label: 'Lançamentos', rows: entryRows });

    const bankRows = banks
      .filter(bank => matchesText(bank.name) || matchesAmount(bankBalance(bank.id)))
      .slice(0, 4)
      .map(bank => row('bank', bank.id, bank.name, 'Conta bancária', fmt(bankBalance(bank.id))));
    if (bankRows.length) groups.push({ label: 'Contas', rows: bankRows });

    const categoryRows = categories
      .filter(cat => matchesText(cat.name))
      .slice(0, 4)
      .map(cat => row('category', cat.id, cat.name, 'Categoria'));
    if (categoryRows.length) groups.push({ label: 'Categorias', rows: categoryRows });

    const billRows = recurringBills
      .filter(bill => matchesText(bill.name) || matchesAmount(bill.amount))
      .slice(0, 4)
      .map(bill => row('bill', bill.id, bill.name, 'Conta recorrente', fmt(bill.amount)));
    if (billRows.length) groups.push({ label: 'Contas recorrentes', rows: billRows });

    const cardRows = cards
      .filter(card => matchesText(card.name) || matchesAmount(card.limit))
      .slice(0, 4)
      .map(card => row('card', card.id, card.name, 'Cartão de crédito', fmt(card.limit)));
    if (cardRows.length) groups.push({ label: 'Cartões', rows: cardRows });

    const purchaseRows = purchases
      .filter(purchase => matchesText(purchase.description) || matchesAmount(purchase.totalValue) || matchesAmount(purchase.installmentValue))
      .slice(0, 4)
      .map(purchase => row('purchase', purchase.id, purchase.description || 'Compra sem descrição', 'Compra no cartão', fmt(purchase.totalValue)));
    if (purchaseRows.length) groups.push({ label: 'Compras', rows: purchaseRows });

    const pocketRows = pockets
      .filter(pocket => matchesText(pocket.name))
      .slice(0, 3)
      .map(pocket => row('pocket', pocket.id, pocket.name, 'Caixinha'));
    if (pocketRows.length) groups.push({ label: 'Caixinhas', rows: pocketRows });

    const goalRows = goals
      .filter(goal => matchesText(goal.name))
      .slice(0, 3)
      .map(goal => row('goal', goal.id, goal.name, 'Meta'));
    if (goalRows.length) groups.push({ label: 'Metas', rows: goalRows });

    const investmentRows = investments
      .filter(inv => matchesText(inv.name, inv.alias))
      .slice(0, 3)
      .map(inv => row('investment', inv.id, inv.name || inv.alias || 'Investimento', 'Investimento'));
    if (investmentRows.length) groups.push({ label: 'Investimentos', rows: investmentRows });

    const total = groups.reduce((sum, group) => sum + group.rows.length, 0);
    if (!total) {
      box.innerHTML = `<div class="universal-search-hint">Nenhum resultado para “${escapeHTML(query)}”.</div>`;
      return;
    }
    box.innerHTML = groups.map(group => `
      <div class="universal-search-group">${escapeHTML(group.label)}</div>
      ${group.rows.map(item => `
        <button type="button" class="universal-search-item" data-search-kind="${item.kind}" data-search-id="${escapeHTML(String(item.id))}">
          <span class="universal-search-copy"><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.meta)}</small></span>
          ${item.value ? `<b>${escapeHTML(item.value)}</b>` : ''}
        </button>`).join('')}
    `).join('');
  }

  function renderBankSelects() {
    const options = banks.map(b => `<option value="${b.id}">${escapeHTML(b.name)}</option>`).join('');
    document.getElementById('fBanco').innerHTML = options;
    const pocketBank = document.getElementById('pBancoOrigem');
    if (pocketBank) {
      const current = pocketBank.value;
      pocketBank.innerHTML = `<option value="">A definir</option>${options}`;
      if (current && banks.some(b => b.id === current)) pocketBank.value = current;
    }

    const bankOptGroup = banks.map(b => `<option value="${b.id}">🏦 ${escapeHTML(b.name)}</option>`).join('');
    const pocketOptGroup = pockets.map(p => `<option value="${p.id}">🐷 ${escapeHTML(p.name)} (Caixinha)</option>`).join('');
    const investmentOptGroup = investments.map(i => {
      const inst = i.institution ? ` · ${escapeHTML(i.institution)}` : '';
      return `<option value="${i.id}">🪙 ${escapeHTML(i.name)}${inst} (Investimento)</option>`;
    }).join('');
    const transferOptions =
      (bankOptGroup ? `<optgroup label="Bancos">${bankOptGroup}</optgroup>` : '') +
      (pocketOptGroup ? `<optgroup label="Caixinhas">${pocketOptGroup}</optgroup>` : '') +
      (investmentOptGroup ? `<optgroup label="Investimentos">${investmentOptGroup}</optgroup>` : '');

    const tDe = document.getElementById('tDe');
    const tPara = document.getElementById('tPara');
    tDe.innerHTML = transferOptions;
    tPara.innerHTML = transferOptions;
    const firstOther = [...banks, ...pockets, ...investments].find(item => item.id !== tDe.value);
    if (firstOther) tPara.value = firstOther.id;
  }

  function renderBankManageList() {
    const container = document.getElementById('bankManageList');
    if (!container) return;
    const total = totalBankBalance();
    const totalEl = document.getElementById('bankTotalValue');
    const metaEl = document.getElementById('bankTotalMeta');
    if (totalEl) totalEl.textContent = fmt(total);
    if (metaEl) {
      const n = banks.length;
      metaEl.textContent = n === 1 ? '1 banco' : `${n} bancos`;
    }
    const sortedBanks = [...banks].sort((a, b) => {
      const diff = bankBalance(b.id) - bankBalance(a.id);
      return diff !== 0 ? diff : String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR');
    });
    container.innerHTML = sortedBanks.length ? sortedBanks.map(b => {
      const balance = bankBalance(b.id);
      const share = percentOfTotal(balance, total);
      const shareLabel = share == null ? 'Sem participação no total' : share.toFixed(1).replace('.', ',') + '% do total';
      const initial = (String(b.name || '?').trim().charAt(0) || '?').toUpperCase();
      const shareWidth = share == null ? 0 : Math.max(0, Math.min(100, share));
      return `<div class="bank-list-item">
        <div class="bank-list-avatar" aria-hidden="true">${escapeHTML(initial)}</div>
        <div class="manage-item-copy">
          <strong>${escapeHTML(b.name)}</strong>
          <span class="bank-share-line">${shareLabel}</span>
          <div class="bank-share-bar" aria-hidden="true"><span style="width:${shareWidth}%"></span></div>
        </div>
        <strong class="manage-item-value">${fmt(balance)}</strong>
        <div class="manage-item-actions">
          <button type="button" class="action-btn icon-button edit" onclick="editBank('${b.id}')" aria-label="Editar banco" title="Editar banco"></button>
          <button type="button" class="action-btn icon-button delete" onclick="deleteBank('${b.id}')" aria-label="Excluir banco" title="Excluir banco"></button>
        </div>
      </div>`;
    }).join('') : `<div class="bank-empty-state">Nenhuma conta bancária cadastrada ainda. Use “+ Nova conta bancária” para começar.</div>`;
  }

  let CATEGORY_PALETTE = ['#93584B', '#386D54', '#B89034', '#426980', '#593553', '#AA825A', '#678974', '#AC5E88'];

  let CATEGORY_ICON_RULES = [
    [/aliment|restaur|mercado|comida/i, '🍔'], [/transporte|uber|ônibus|combust/i, '🚗'],
    [/moradia|casa|aluguel|luz|água/i, '🏠'], [/salário|renda|receb|trabalho/i, '💰'],
    [/invest|cripto|cdb|renda fixa/i, '📈'], [/lazer|jogo|cinema|stream/i, '🎮'],
    [/compra|loja/i, '🛒'], [/saúde|farmácia|médic/i, '❤️'], [/educa|curso|livro/i, '📚'], [/transfer/i, '↔️']
  ];

  let categoryColorMap = new Map();

  function pickCategoryColor(key) {
    const used = new Set(categoryColorMap.values());
    const seed = [...key].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    for (let i = 0; i < CATEGORY_PALETTE.length; i++) {
      const candidate = CATEGORY_PALETTE[(seed + i) % CATEGORY_PALETTE.length];
      if (!used.has(candidate)) return candidate;
    }
    return `hsl(${(216 + categoryColorMap.size * 137.508) % 360}, 24%, 58%)`;
  }
  function categoryColor(category) {
    if (!category) return '#66746B';
    if (category.color) return category.color;
    const key = String(category.id || category.name || 'outros');
    if (!categoryColorMap.has(key)) {
      (Array.isArray(categories) ? categories : []).forEach(cat => {
        const catKey = cat && String(cat.id || cat.name || 'outros');
        if (catKey && !categoryColorMap.has(catKey)) categoryColorMap.set(catKey, pickCategoryColor(catKey));
      });
      if (!categoryColorMap.has(key)) categoryColorMap.set(key, pickCategoryColor(key));
    }
    return categoryColorMap.get(key);
  }

  let normalizeTextKey = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('pt-BR');

  function findCategoryByName(name) {
    const key = normalizeTextKey(name);
    return categories.find(c => normalizeTextKey(c.name) === key) || null;
  }

  function categoryIcon(category, flow = 'in') {
    const resolve = typeof LC_ICON !== 'undefined' ? LC_ICON.resolveIcon : null;
    const base = category?.icon || '';
    if (base) return resolve ? resolve(base) : base;
    const name = String(category?.name || '');
    const match = CATEGORY_ICON_RULES.find(([rule]) => rule.test(name));
    if (match) return resolve ? resolve(match[1]) : match[1];
    return flow === 'out' ? 'trending-down' : 'trending-up';
  }
  function categoryIconHTML(category, flow = 'in') {
    if (typeof LC_ICON !== 'undefined') {
      return `<i class="${LC_ICON.getIconClass(categoryIcon(category, flow))}" aria-hidden="true"></i>`;
    }
    return escapeHTML(categoryIcon(category, flow));
  }

  let EMOJI_CATALOG = window.LC_EMOJI_CATALOG || [];

  function emojiLabel(icon) {
    return (EMOJI_CATALOG.find(([emoji]) => emoji === icon) || [icon, 'Emoji personalizado'])[1];
  }
  function isEmojiValue(value) {
    try { return /\p{Extended_Pictographic}/u.test(String(value || '')); } catch (err) { return String(value || '').trim().length > 0; }
  }
  function setCategoryDraftIcon(icon) {
    const resolved = typeof LC_ICON !== 'undefined'
      ? LC_ICON.resolveIcon(icon)
      : String(icon || 'package').trim();
    document.getElementById('cIcon').value = resolved;
    document.getElementById('cEmojiPreview').innerHTML = typeof LC_ICON !== 'undefined'
      ? `<i class="${LC_ICON.getIconClass(resolved)}" aria-hidden="true"></i>`
      : escapeHTML(resolved);
    const label = typeof LC_ICON !== 'undefined' ? LC_ICON.getIconLabel(resolved) : null;
    document.getElementById('cEmojiLabel').textContent = label || 'Ícone personalizado';
  }
  let emojiFloatPending = null;

  let categoryIconTouched = false;

  let categoryIconSuggested = null;

  function normalizeEmojiSearch(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }
  function suggestIconForCategoryName(name) {
    const query = normalizeEmojiSearch(name);
    if (!query || typeof LC_ICON === 'undefined') return null;
    const entries = LC_ICON.getTablerIconCatalog().map((entry) => ({ id: entry.id, l: normalizeEmojiSearch(entry.label), g: normalizeEmojiSearch(entry.group) }));
    const match = entries.find(e => e.l === query)
      || entries.find(e => e.l.startsWith(query))
      || entries.find(e => e.l.includes(query))
      || entries.find(e => e.g === query)
      || entries.find(e => query.includes(e.l));
    return match ? match.id : null;
  }
  function applyCategoryNameSuggestion() {
    if (categoryIconTouched) return;
    const suggestion = suggestIconForCategoryName(document.getElementById('cNome').value);
    const current = document.getElementById('cIcon').value || 'package';
    if (suggestion) {
      if (current !== suggestion) {
        categoryIconSuggested = suggestion;
        setCategoryDraftIcon(suggestion);
      }
    } else if (categoryIconSuggested && current === categoryIconSuggested) {
      categoryIconSuggested = null;
      setCategoryDraftIcon('package');
    }
  }
  function renderEmojiFloatGrid() {
    const entries = typeof LC_ICON !== 'undefined' ? LC_ICON.getTablerIconCatalog() : [];
    const current = typeof LC_ICON !== 'undefined' ? LC_ICON.resolveIcon(emojiFloatPending || document.getElementById('cIcon').value || 'package') : (emojiFloatPending || document.getElementById('cIcon').value || 'package');
    const rawQuery = document.getElementById('emojiFloatSearch')?.value || '';
    const query = normalizeEmojiSearch(rawQuery);
    const matches = entries.filter((entry) => !query
      || normalizeEmojiSearch(entry.label).includes(query)
      || normalizeEmojiSearch(entry.group).includes(query)
      || entry.id.includes(query));
    let html = '';
    let lastGroup = '';
    for (const entry of matches) {
      if (entry.group && entry.group !== lastGroup) {
        lastGroup = entry.group;
        html += `<div class="emoji-float-group">${escapeHTML(entry.group)}</div>`;
      }
      const selected = entry.id === current;
      html += `<button type="button" class="${selected ? 'selected' : ''}" data-icon="${entry.id}" title="${escapeHTML(entry.label)}" aria-label="${escapeHTML(entry.label)}" aria-pressed="${selected}"><i class="${LC_ICON.getIconClass(entry.id)}" aria-hidden="true"></i><span class="emoji-float-btn-label">${escapeHTML(entry.label)}</span></button>`;
    }
    if (!matches.length) {
      html = `<div class="emoji-float-empty">Nenhum ícone encontrado para “${escapeHTML(rawQuery)}”</div>`;
    }
    document.getElementById('emojiFloatGrid').innerHTML = html;
  }
  function openEmojiFloat() {
    emojiFloatPending = typeof LC_ICON !== 'undefined' ? LC_ICON.resolveIcon(document.getElementById('cIcon').value || 'package') : (document.getElementById('cIcon').value || 'package');
    document.getElementById('emojiFloatOverlay').classList.add('open');
    document.getElementById('emojiFloatSearch').value = '';
    renderEmojiFloatGrid();
  }
  function closeEmojiFloat() {
    document.getElementById('emojiFloatOverlay').classList.remove('open');
  }
  function initCategoryEmojiPicker() {
    document.getElementById('btnEmojiCatalog').onclick = openEmojiFloat;
    document.getElementById('emojiFloatSearch').addEventListener('input', renderEmojiFloatGrid);
    document.getElementById('cNome').addEventListener('input', applyCategoryNameSuggestion);
    document.getElementById('emojiFloatClose').onclick = closeEmojiFloat;
    document.getElementById('emojiFloatOverlay').onclick = event => {
      if (event.target.id === 'emojiFloatOverlay') closeEmojiFloat();
    };
    document.getElementById('emojiFloatGrid').onclick = event => {
      const button = event.target.closest('[data-icon]');
      if (!button) return;
      emojiFloatPending = button.dataset.icon;
      renderEmojiFloatGrid();
    };
    document.getElementById('emojiFloatConfirm').onclick = () => {
      categoryIconTouched = true;
      setCategoryDraftIcon(emojiFloatPending || document.getElementById('cIcon').value);
      closeEmojiFloat();
    };
    setCategoryDraftIcon(document.getElementById('cIcon').value || 'package');
  }

  // --- Objetivo: seletor de ícones Tabler (reutiliza LC_ICON catálogo) ---
  function openGoalEmojiFloat() {
    emojiFloatPending = typeof LC_ICON !== 'undefined' ? LC_ICON.resolveIcon(document.getElementById('goalIcone').value || 'target') : (document.getElementById('goalIcone').value || 'target');
    document.getElementById('goalEmojiFloatOverlay').classList.add('open');
    renderGoalEmojiFloatGrid();
  }

  function renderGoalEmojiFloatGrid() {
    const current = emojiFloatPending || document.getElementById('goalIcone').value || 'target';
    const rawQuery = document.getElementById('goalEmojiFloatSearch')?.value || '';
    const query = normalizeEmojiSearch(rawQuery);
    const entries = typeof LC_ICON !== 'undefined' ? LC_ICON.getTablerIconCatalog() : [];
    const matches = entries.filter((entry) => !query
      || normalizeEmojiSearch(entry.label).includes(query)
      || normalizeEmojiSearch(entry.group).includes(query)
      || entry.id.includes(query));
    let html = '';
    let lastGroup = '';
    for (const entry of matches) {
      if (entry.group && entry.group !== lastGroup) {
        lastGroup = entry.group;
        html += `<div class="emoji-float-group">${escapeHTML(entry.group)}</div>`;
      }
      const selected = entry.id === current;
      html += `<button type="button" class="${selected ? 'selected' : ''}" data-icon="${entry.id}" title="${escapeHTML(entry.label)}" aria-label="${escapeHTML(entry.label)}" aria-pressed="${selected}"><i class="${LC_ICON.getIconClass(entry.id)}" aria-hidden="true"></i><span class="emoji-float-btn-label">${escapeHTML(entry.label)}</span></button>`;
    }
    if (!matches.length) {
      html = `<div class="emoji-float-empty">Nenhum ícone encontrado para “${escapeHTML(rawQuery)}”</div>`;
    }
    document.getElementById('goalEmojiFloatGrid').innerHTML = html;
  }

  function openGoalEmojiFloatWrapper() {
    openGoalEmojiFloat();
  }

  function closeGoalEmojiFloat() {
    document.getElementById('goalEmojiFloatOverlay').classList.remove('open');
  }

  function goalEmojiFloatConfirm() {
    const selected = emojiFloatPending || document.getElementById('goalIcone').value;
    setGoalDraftIcon(selected);
    closeGoalEmojiFloat();
  }

  function setGoalDraftIcon(icon) {
    const resolved = typeof LC_ICON !== 'undefined' ? LC_ICON.resolveIcon(icon) : icon;
    document.getElementById('goalIcone').value = resolved;
    updateGoalPreviewIcon(resolved);
  }

  function updateGoalPreviewIcon(icon) {
    const resolved = typeof LC_ICON !== 'undefined' ? LC_ICON.getIconClass(icon) : 'fi fi-rr-star';
    document.getElementById('goalEmojiPreview').innerHTML = `<i class="${resolved}" aria-hidden="true"></i>`;
    document.getElementById('goalEmojiLabel').textContent = typeof LC_ICON !== 'undefined' ? LC_ICON.getIconLabel(icon) : emojiLabel(icon);
  }

  // Hooks de abertura/fecho do seletor de metas
  document.getElementById('goalEmojiCatalog').onclick = openGoalEmojiFloatWrapper;
  document.getElementById('goalEmojiFloatClose').onclick = closeGoalEmojiFloat;
  document.getElementById('goalEmojiFloatOverlay').onclick = event => {
    if (event.target.id === 'goalEmojiFloatOverlay') closeGoalEmojiFloat();
  };
  document.getElementById('goalEmojiFloatSearch').addEventListener('input', renderGoalEmojiFloatGrid);
  document.getElementById('goalEmojiFloatGrid').onclick = event => {
    const button = event.target.closest('[data-icon]');
    if (!button) return;
    emojiFloatPending = button.dataset.icon;
    renderGoalEmojiFloatGrid();
  };
  document.getElementById('goalEmojiFloatConfirm').onclick = goalEmojiFloatConfirm;

  function renderCategorySelect() {
    const sel = document.getElementById('fCategoria');
    const currentVal = sel.value;
    sel.innerHTML = categories.map(c => {
      const subs = Array.isArray(c.subcategories) ? c.subcategories.filter(s => s && s.id) : [];
      const parentOption = `<option value="${c.id}">${escapeHTML(subs.length ? c.name + ' (sem subcategoria)' : c.name)}</option>`;
      if (!subs.length) return parentOption;
      const subOptions = subs.map(s => `<option value="${c.id}::${s.id}">${escapeHTML(c.name)} › ${escapeHTML(s.name || '')}</option>`).join('');
      return `<optgroup label="${escapeHTML(c.name)}">${parentOption}${subOptions}</optgroup>`;
    }).join('');
    const isKnown = value => value && (categories.some(c => c.id === value) ||
      (value.includes('::') && (() => { const [catId, subId] = value.split('::'); return (categories.find(c => c.id === catId)?.subcategories || []).some(s => s.id === subId); })()));
    if (isKnown(currentVal)) sel.value = currentVal;
    updateCategoryTriggerLabel();
  }

  function updateCategoryTriggerLabel() {
    const sel = document.getElementById('fCategoria');
    const summary = document.getElementById('fCategoriaSummary');
    if (!sel || !summary) return;
    const value = sel.value;
    if (!value) { summary.textContent = 'Sem categoria'; return; }
    const [catId, subId] = value.includes('::') ? value.split('::') : [value, ''];
    const cat = categories.find(c => c.id === catId);
    if (!cat) { summary.textContent = 'Sem categoria'; return; }
    const sub = subId && Array.isArray(cat.subcategories) ? cat.subcategories.find(s => s.id === subId) : null;
    summary.innerHTML = sub
      ? `${categoryIconHTML(cat)} ${escapeHTML(cat.name)} › ${escapeHTML(sub.name)}`
      : `${categoryIconHTML(cat)} ${escapeHTML(cat.name)}`;
  }

  function renderCatPickerList() {
    const list = document.getElementById('catPickerList');
    const sel = document.getElementById('fCategoria');
    if (!list || !sel) return;
    const current = sel.value;
    const query = (catPickerSearchTerm || '').toLocaleLowerCase('pt-BR');
    const rows = [`<button type="button" class="filter-choice-option cat-pick-option ${!current ? 'is-selected' : ''}" data-value=""><span class="category-dot" style="background:#66746B">—</span><span>Sem categoria</span></button>`];
    categories.forEach(c => {
      const name = String(c.name || '');
      const subs = Array.isArray(c.subcategories) ? c.subcategories.filter(s => s && s.id) : [];
      const catMatch = !query || name.toLocaleLowerCase('pt-BR').includes(query);
      const matchingSubs = subs.filter(s => !query || String(s.name || '').toLocaleLowerCase('pt-BR').includes(query));
      if (!catMatch && !matchingSubs.length) return;
      const color = categoryColor(c);
      if (catMatch || !subs.length) {
        rows.push(`<button type="button" class="filter-choice-option cat-pick-option ${current === c.id ? 'is-selected' : ''}" data-value="${c.id}"><span class="category-dot" style="background:${color}">${categoryIconHTML(c)}</span><span>${escapeHTML(c.name)}${subs.length ? ' (sem subcategoria)' : ''}</span></button>`);
      }
      matchingSubs.forEach(s => {
        const val = `${c.id}::${s.id}`;
        rows.push(`<button type="button" class="filter-choice-option cat-pick-option cat-pick-sub ${current === val ? 'is-selected' : ''}" data-value="${val}"><span class="category-dot" style="background:${color};opacity:.7">${categoryIconHTML(c)}</span><span>${escapeHTML(c.name)} › ${escapeHTML(s.name || '')}</span></button>`);
      });
    });
    list.innerHTML = rows.join('') + (categories.length === 0 && !query ? '<div class="filter-choice-empty">Nenhuma categoria cadastrada. Toque em + para criar.</div>' : '');
    list.querySelectorAll('.cat-pick-option').forEach(btn => {
      btn.addEventListener('click', () => {
        sel.value = btn.dataset.value || '';
        updateCategoryTriggerLabel();
        closeCategoryPicker();
      });
    });
  }

  function openCategoryPicker() {
    const sheet = document.getElementById('catPickerSheet');
    const search = document.getElementById('catPickerSearch');
    if (!sheet) return;
    catPickerSearchTerm = '';
    if (search) { search.value = ''; search.placeholder = 'Buscar categoria'; }
    sheet.classList.add('open');
    sheet.setAttribute('aria-hidden', 'false');
    document.getElementById('panelNovo')?.classList.add('sheet-open');
    renderCatPickerList();
  }

  function closeCategoryPicker() {
    const sheet = document.getElementById('catPickerSheet');
    if (sheet) {
      sheet.classList.remove('open');
      sheet.setAttribute('aria-hidden', 'true');
      const list = document.getElementById('catPickerList');
      if (list) list.replaceChildren();
      const search = document.getElementById('catPickerSearch');
      if (search) search.value = '';
    }
    document.getElementById('panelNovo')?.classList.remove('sheet-open');
  }

function renderCategoryManageList() {
    const container = document.getElementById('catManageList');
    if (!container) return;
    const summary = document.getElementById('categorySummaryCard');
    const cats = Array.isArray(categories) ? categories : [];
    const subCount = cats.reduce((acc, c) => acc + (Array.isArray(c.subcategories) ? c.subcategories.filter(s => s && s.id).length : 0), 0);
    if (summary) {
      summary.innerHTML = `
        <div class="budget-summary-hero-main">
          <span class="label">Categorias</span>
          <strong>${cats.length}</strong>
          <small>${cats.length === 1 ? '1 categoria cadastrada' : `${cats.length} categorias cadastradas`}</small>
        </div>
        <div class="budget-summary-hero-meta">
          <span>Subcategorias</span>
          <b>${subCount}</b>
          <small>${subCount ? 'Organização detalhada ativa' : 'Nenhuma subcategoria criada'}</small>
        </div>`;
    }
    if (!cats.length) {
      container.innerHTML = '<div class="bank-empty-state"><strong>Nenhuma categoria cadastrada</strong><span>Crie uma categoria para organizar seus lançamentos.</span></div>';
      return;
    }
    container.innerHTML = cats.map(c => {
      const subs = Array.isArray(c.subcategories) ? c.subcategories.filter(s => s && s.id) : [];
      const subList = subs.map(s => {
        const subId = s.id || Date.now() + '';
        return `<span class="sub-cat-label" onclick="editSubcategory('${c.id}', '${subId}')" style="cursor:pointer;user-select:none;">${escapeHTML(s.name || '')}<span class="sub-del" title="Excluir" onclick="event.stopPropagation(); removeSubcategory('${c.id}', '${subId}')">×</span></span>`;
      }).join(' ');
      const subMeta = subs.length ? `${subs.length} subcategoria(s)` : 'Sem subcategorias';
      return `
      <div class="category-manage-card">
        <div class="cat-list-item">
          <span class="category-dot" style="background:${categoryColor(c)}">${categoryIconHTML(c)}</span>
          <div class="manage-item-copy">
            <strong class="cat-name">${escapeHTML(c.name)}</strong>
            <span>${subMeta}</span>
          </div>
          <div class="cat-actions">
            <button type="button" class="action-btn icon-button tiny add" onclick="openSubcategoryPopover('${c.id}')" aria-label="Adicionar subcategoria" title="Adicionar subcategoria"><i class="fi fi-rr-plus" aria-hidden="true"></i></button>
            <button type="button" class="action-btn icon-button tiny edit" onclick="editCategory('${c.id}')" aria-label="Editar categoria" title="Editar categoria"></button>
            <button type="button" class="action-btn icon-button tiny delete danger" onclick="deleteCategory('${c.id}')" aria-label="Excluir categoria" title="Excluir categoria"></button>
          </div>
        </div>
        <div class="sub-cats-line">${subList || '<span class="sub-cats-empty">Nenhuma subcategoria</span>'}</div>
      </div>
      `;
}).join('');
  }
  function openSubcategoryPopover(catId) {
    let popover = document.getElementById('subcat-popover');
    if (!popover) {
      const overlay = document.createElement('div');
      overlay.id = 'subcat-popover';
      overlay.style.position = 'fixed';
      overlay.style.top = '0';
      overlay.style.left = '0';
      overlay.style.width = '100%';
      overlay.style.height = '100%';
      overlay.style.background = 'rgba(0,0,0,0.5)';
      overlay.style.display = 'flex';
      overlay.style.justifyContent = 'center';
      overlay.style.alignItems = 'center';
      overlay.style.zIndex = '1500';
      const content = document.createElement('div');
      content.style.background = 'var(--surface)';
      content.style.padding = '20px';
      content.style.borderRadius = '8px';
      content.style.minWidth = '250px';
      content.style.width = 'min(250px, 80vw)';
      const input = document.createElement('input');
      input.type = 'text';
      input.placeholder = 'Nome da subcategoria';
      input.ariaLabel = 'Nome da subcategoria';
      input.style.width = '100%';
      input.style.padding = '8px';
      input.style.marginBottom = '12px';
      input.style.boxSizing = 'border-box';
      const confirmBtn = document.createElement('button');
      confirmBtn.type = 'button';
      confirmBtn.style.background = 'var(--accent)';
      confirmBtn.style.color = 'var(--accent-foreground)';
      confirmBtn.style.padding = '8px 16px';
      confirmBtn.style.border = 'none';
      confirmBtn.style.borderRadius = '4px';
      confirmBtn.style.cursor = 'pointer';
      confirmBtn.textContent = 'Confirmar';
      confirmBtn.onclick = () => {
        const name = input.value.trim();
        if (name) {
          addSubcategory(catId, name);
          closeSubcategoryPopover();
        }
      };
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.style.background = 'var(--surface)';
      cancelBtn.style.color = 'var(--ink)';
      cancelBtn.style.padding = '8px 16px';
      cancelBtn.style.border = '1px solid var(--line)';
      cancelBtn.style.borderRadius = '4px';
      cancelBtn.style.marginLeft = '12px';
      cancelBtn.textContent = 'Cancelar';
      cancelBtn.onclick = closeSubcategoryPopover;
      content.appendChild(input);
      content.appendChild(confirmBtn);
      content.appendChild(cancelBtn);
      overlay.appendChild(content);
      document.body.appendChild(overlay);
      popover = overlay;
    }
    popover.style.display = 'flex';
  }
  function closeSubcategoryPopover() {
    const popover = document.getElementById('subcat-popover');
    if (popover) {
      popover.style.display = 'none';
    }
  }
  function updateFixedIncomeFormCurrent() {
    const currentInput = document.getElementById('iValorAtualSimples');
    if (!currentInput) return;
    const item = editingInvestId ? investments.find(x => x.id === editingInvestId) : null;
    const initial = readMoneyInput('iValorSimples');
    const movements = item ? fixedIncomeMovementTotal(item) : 0;
    setMoneyInput('iValorAtualSimples', Math.max(0, initial + movements));
  }
  // crypto helpers (SATS_PER_BTC/isCryptoType/crypto*): definidos canonicamente em js/11-domain.js

  function formatMovementPeriod(y) {
    return (y.date || '').split('-').reverse().join('/');
  }

  function movementKindLabel(kind) {
    if (kind === 'aporte') return 'Aporte';
    if (kind === 'resgate') return 'Resgate';
    return 'Rendimento';
  }


  function formatQuoteUpdatedAt(value) {
    if (!value) return 'sem atualização registrada';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'atualização registrada' : date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  }

  function movementHistoryRows(targetType, targetId) {
    const item = (targetType === 'invest' ? investments : pockets).find(x => x.id === targetId);
    // Calcula o saldo auditável usando TODO o histórico e só depois aplica o período visualizado.
    // Assim, um lançamento de agosto continua mostrando corretamente o saldo anterior,
    // mesmo quando julho ou meses anteriores estiverem ocultos pela interface.
    const allItems = yieldsLog.filter(y => y.targetType === targetType && y.targetId === targetId)
      .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.id || '').localeCompare(String(b.id || '')));
    const isCryptoTarget = !!(item && targetType === 'invest' && isCryptoType(item.type));
    let running = isCryptoTarget ? cryptoInitialUnits(item) : (item && targetType === 'invest' ? fixedIncomeInitialValue(item) : Number(item?.initial ?? item?.value ?? 0) || 0);
    const rows = [];
    allItems.forEach(y => {
      const before = running;
      /* Movimentação cripto sem 'units' não tem variação conhecida em unidades:
         somar movementDelta(y) aqui misturaria reais no saldo auditável.
         O registro continua listado, apenas sem alterar o saldo. */
      const delta = !isCryptoTarget ? movementDelta(y) : (y.units != null ? (y.kind === 'resgate' ? -1 : 1) * Number(y.units || 0) : 0);
      running += delta;
      if (periodMatchesMovement(y)) rows.push({ y, before, delta, after: running, item, isCrypto: isCryptoTarget });
    });
    return rows;
  }
  function yieldHistoryHTML(targetType, targetId) {
    const rowsData = movementHistoryRows(targetType, targetId);
    if (rowsData.length === 0) return '';
    const rows = rowsData.slice().reverse().map(({ y, before, delta, after, item, isCrypto }) => {
      const kind = y.kind || 'rendimento';
      const positive = kind !== 'resgate';
      const sign = positive ? '+' : '−';
      const label = movementKindLabel(kind);
      let description = String(y.desc || '').trim();
      const duplicateLabel = new RegExp(`^${label}\\s*[-–—:]?\\s*`, 'i');
      description = description.replace(duplicateLabel, '');
      const hasUnits = !!(isCrypto && y.units != null);
      /* Unidade conhecida: quantidade + valor aproximado. Sem unidade (registro
         legado) só há o valor a mostrar — o saldo auditável segue em unidades. */
      const valueLabel = hasUnits
        ? `${sign}${formatCryptoUnits(item.type, Math.abs(y.units), item.name)} · ≈ ${fmtPrecise(Math.abs(y.amount || 0))}`
        : `${sign}${fmtPrecise(Math.abs(y.amount || 0))}`;
      const beforeLabel = isCrypto ? formatCryptoUnits(item.type, before, item.name) : fmtPrecise(before);
      const deltaLabel = isCrypto ? `${sign}${formatCryptoUnits(item.type, Math.abs(delta), item.name)}` : `${sign}${fmtPrecise(Math.abs(delta))}`;
      const afterLabel = isCrypto ? formatCryptoUnits(item.type, after, item.name) : fmtPrecise(after);
      return `<article class="yield-row">
        <div class="history-main">
          <div class="history-head"><strong class="history-date">${escapeHTML(formatMovementPeriod(y))}</strong><span class="history-kind ${positive ? '' : 'negative'}">${escapeHTML(label)}</span></div>
          ${description ? `<div class="history-description">${escapeHTML(description)}</div>` : ''}
          <div class="history-value ${positive ? 'positive' : 'negative'}">${valueLabel}${y.price ? `<span class="history-quote">Cotação ${fmt(y.price)}</span>` : ''}</div>
          <div class="history-audit"><span><small>Saldo anterior</small><strong>${beforeLabel}</strong></span><span><small>Alteração</small><strong>${deltaLabel}</strong></span><span><small>Saldo posterior</small><strong>${afterLabel}</strong></span></div>
        </div>
        <div class="yield-actions"><button type="button" class="action-btn icon-button edit" onclick="editYield('${y.id}')" aria-label="Editar movimentação" title="Editar movimentação"></button><button type="button" class="action-btn icon-button delete" onclick="deleteYield('${y.id}')" aria-label="Excluir movimentação" title="Excluir movimentação"></button></div>
      </article>`;
    }).join('');
    return `<details class="yield-history"><summary><i class="fi fi-rr-clipboard-list" aria-hidden="true"></i> Histórico auditável (${rowsData.length})</summary><div class="yield-history-list">${rows}</div></details>`;
  }

  function rentabilityHTML(targetType, targetId, currentValue) {
    const items = yieldsLog.filter(y => y.targetType === targetType && y.targetId === targetId && periodMatchesMovement(y) && (y.kind || 'rendimento') === 'rendimento' && !y.isReconciliationAdjustment && !/^Ajuste de conciliação/.test(String(y.desc || '')));
    if (items.length === 0) return '';
    const totalYield = items.reduce((s, y) => s + y.amount, 0);
    const sign = totalYield >= 0 ? '+' : '';
    if (targetType === 'pocket') {
      return `<span class="rentability-inline">${sign}${fmt(totalYield)} (Rendimento)</span>`;
    }
    const baseValue = currentValue - totalYield;
    const firstDate = items.map(y => y.date).sort()[0];
    const days = Math.max(1, Math.round((new Date(todayISO()) - new Date(firstDate)) / 86400000));
    const monthly = totalYield / (days / 30);
    const pct = baseValue > 0 ? (totalYield / baseValue * 100) : null;
    return `<div class="rentability-box">
      <span><i class="fi fi-rr-financial-health" aria-hidden="true"></i> Rendimento total: <strong class="${totalYield >= 0 ? 'yield-pos' : 'yield-neg'}">${fmt(totalYield)}</strong>${pct !== null ? ` (${pct.toFixed(2)}%)` : ''}</span>
      <span>Média: ${fmt(monthly)}/mês · desde ${firstDate.split('-').reverse().join('/')}</span>
    </div>`;
  }

  /* P2.6 — UI de histórico de cotações removida; priceHistory/upsertPriceHistory permanecem para cálculos */


  let priceChartInstances = {};


  function renderPriceCharts() {
    // P2.6: gráficos de cotação não são mais exibidos na interface de Investimentos.
    Object.keys(priceChartInstances).forEach(id => {
      try { priceChartInstances[id]?.destroy?.(); } catch (err) {}
      delete priceChartInstances[id];
    });
  }

  /* Dedupe: logInfo/logWarn gravam no Firestore, então cada render não pode
     reemitir o mesmo aviso. Limpa sozinho quando a contagem volta a zero. */
  let unitsWarningLogged = new Set();

  function investmentTypeIcon(type) {
    const t = String(type || '').toLowerCase();
    if (/cripto|bitcoin|stable|eth|sol|usdt|usdc|coin/.test(t)) return 'fi-rr-coins';
    if (/tesouro/.test(t)) return 'fi-rr-bank';
    if (/fii|im[oó]vel|fundo imobili[aá]rio/.test(t)) return 'fi-rr-building';
    if (/etf|[ií]ndice/.test(t)) return 'fi-rr-chart-pie';
    if (/renda fixa|cdb|lci|lca|deb[eê]nture|previd[eê]ncia/.test(t)) return 'fi-rr-chart-line-up';
    if (/a[cç][aã]o|stock/.test(t)) return 'fi-rr-chart-line-up';
    return 'fi-rr-chat-arrow-grow';
  }

  function investmentDisplayValueFor(inv) {
    if (inv.type === 'Renda Fixa') return fixedIncomeCurrentValue(inv);
    const v = Number(inv.value);
    if (Number.isFinite(v) && v > 0) return v;
    return cryptoValueFromUnits(inv.type, cryptoCurrentUnits(inv), inv.price || 0);
  }

  function investmentsGroupYieldTotal(list) {
    let totalYield = 0;
    (list || []).forEach(inv => {
      yieldsLog.filter(y => y.targetType === 'invest' && y.targetId === inv.id && periodMatchesMovement(y) && (y.kind || 'rendimento') === 'rendimento')
        .forEach(y => { totalYield += Number(y.amount) || 0; });
    });
    return totalYield;
  }

  function buildInvestmentCardsHTML(list) {
    return (list || []).map(inv => {
      const displayVal = investmentDisplayValueFor(inv);
      const missingUnits = isCryptoType(inv.type) ? cryptoMissingUnitsCount(inv) : 0;
      if (missingUnits > 0) {
        if (!unitsWarningLogged.has(inv.id)) {
          unitsWarningLogged.add(inv.id);
        }
      } else {
        unitsWarningLogged.delete(inv.id);
      }
      const typeShort = ({
        'Stablecoin':'STABLE', 'Bitcoin':'BTC', 'Criptomoeda':'CRIPTO', 'Ações':'AÇÕES',
        'Renda Fixa':'RF', 'FII':'FII', 'ETF':'ETF', 'Tesouro':'TESOURO'
      })[inv.type] || String(inv.type || '').slice(0, 10);
      return [
        '      <article class="invest-box asset-card" data-item-id="' + inv.id + '">',
        '        <div class="asset-card-head">',
        '          <div class="asset-card-title">',
        '            <div class="asset-card-name-row">',
        '              <strong class="asset-card-name">' + escapeHTML(inv.alias || inv.name) + '</strong>',
        '              <span class="asset-card-tag">' + escapeHTML(typeShort) + '</span>',
        '            </div>',
        '            ' + (inv.alias ? '<span class="asset-card-sub">' + escapeHTML(inv.name) + '</span>' : ''),
        '          </div>',
        '        </div>',
        '        <div class="asset-card-value">' + fmt(displayVal) + '</div>',
        '        <div class="asset-card-meta">',
        '          ' + (isCryptoType(inv.type) ? '<span>Qtd: ' + formatCryptoUnits(inv.type, cryptoCurrentUnits(inv), inv.name) + '</span>' : ''),
        '          ' + (isCryptoType(inv.type) ? '<span>' + fmt(inv.price || 0) + ' · ' + (inv.quoteSource === 'api' ? 'Auto' : 'Manual') + ' · ' + formatQuoteUpdatedAt(inv.lastQuoteAt) + '</span>' : ''),
        '          ' + (missingUnits > 0 ? '<span class="asset-card-units-warning">' + missingUnits + ' ' + (missingUnits === 1 ? 'movimentação' : 'movimentações') + ' sem quantidade não ' + (missingUnits === 1 ? 'entra' : 'entram') + ' no saldo</span>' : ''),
        '          ' + (inv.institution ? '<span>' + escapeHTML(inv.institution) + (inv.rate ? ' · ' + escapeHTML(inv.rate) : '') + '</span>' : ''),
        '          ' + investmentReferenceHTML(inv),
        '          ' + (inv.dueDate ? '<span>Venc.: ' + inv.dueDate.split('-').reverse().join('/') + '</span>' : ''),
        '        </div>',
        '        ' + rentabilityHTML('invest', inv.id, displayVal),
                '<div class="asset-card-actions item-action-row">',
        '          <button type="button" class="action-btn asset-open-detail" data-investment-open="' + escapeHTML(String(inv.id)) + '" aria-label="Abrir detalhes do investimento" title="Detalhes"><i class="fi fi-rr-angle-small-right" aria-hidden="true"></i></button>',
        '          <button type="button" class="action-btn" onclick="openInvestmentMovementModal(' + "'" + 'aporte' + "'" + ',' + "'" + inv.id + "'" + ')" aria-label="Aportar" title="Aportar"><i class="fi fi-rr-inbox-in" aria-hidden="true"></i></button>',
        '          <button type="button" class="action-btn" onclick="openInvestmentMovementModal(' + "'" + 'resgate' + "'" + ',' + "'" + inv.id + "'" + ')" aria-label="Resgatar" title="Resgatar"><i class="fi fi-rr-inbox-out" aria-hidden="true"></i></button>',
        '          <button type="button" class="action-btn reconcile-btn" onclick="openCryptoReconcileModal(' + "'" + inv.id + "'" + ')" aria-label="Conciliar saldo"><i class="fi fi-rr-money-bill-wave" aria-hidden="true"></i></button>',
        '          <button type="button" class="action-btn icon-button edit" onclick="editInvest(' + "'" + inv.id + "'" + ')" aria-label="Editar"></button>',
        '          <button type="button" class="action-btn icon-button delete" onclick="deleteInvest(' + "'" + inv.id + "'" + ')" aria-label="Excluir"></button>',
        '        </div>',
        '      </article>',
        ''
      ].join('\n');
    }).join('');
  }

  let activeInvestmentDetailId = null;
  function renderInvestmentDetail(investment) {
    const host = document.getElementById('investDetailView');
    if (!host || !investment) return;
    const balance = investmentDisplayValueFor(investment);
    const moves = yieldsLog.filter(move => move && move.targetType === 'invest' && String(move.targetId) === String(investment.id)).slice().sort((a,b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')) || String(b.id || '').localeCompare(String(a.id || '')));
    const earnings = moves.filter(move => (move.kind || 'rendimento') === 'rendimento' && !move.isReconciliationAdjustment && !/^Ajuste de conciliação/.test(String(move.desc || ''))).reduce((sum,move) => sum + (Number(move.amount) || 0),0);
    const history = moves.length ? moves.map(move => {
      const kind = move.kind || 'rendimento';
      const amount = Number(move.amount) || 0;
      const negative = kind === 'resgate' || amount < 0;
      const label = movementKindLabel(kind);
      const date = investmentWorkspaceDate(move.date || move.createdAt);
      return '<article class="pocket-detail-movement">' +
        '<span class="pocket-movement-mark ' + (negative ? 'is-negative' : '') + '" aria-hidden="true"><i class="fi ' + (negative ? 'fi-rr-arrow-up-right' : 'fi-rr-arrow-down-left') + '"></i></span>' +
        '<span class="pocket-movement-copy"><strong>' + escapeHTML(label) + '</strong><small>' + escapeHTML(move.desc || 'Sem descrição') + ' · ' + escapeHTML(date) + (move.units != null ? ' · ' + formatCryptoUnits(investment.type, move.units, investment.name) : '') + '</small></span>' +
        '<strong class="pocket-movement-amount ' + (negative ? 'is-negative' : 'is-positive') + '">' + (negative ? '−' : '+') + fmtPrecise(Math.abs(amount)) + '</strong>' +
        '<span class="pocket-movement-actions"><button type="button" class="action-btn icon-button edit" onclick="editYield(\'' + escapeHTML(String(move.id)) + '\')" aria-label="Editar movimentação" title="Editar"></button><button type="button" class="action-btn icon-button delete" onclick="deleteYield(\'' + escapeHTML(String(move.id)) + '\')" aria-label="Excluir movimentação" title="Excluir"></button></span>' +
      '</article>';
    }).join('') : '<p class="pocket-detail-empty">Nenhuma movimentação registrada neste ativo.</p>';
    const due = investment.dueDate ? investmentWorkspaceDate(investment.dueDate) : 'Não informado';
    host.innerHTML = '<div class="pocket-detail-top"><button type="button" class="pocket-back-button" onclick="closeInvestmentDetail()"><span aria-hidden="true">‹</span> Minha carteira</button><div class="pocket-detail-heading"><span class="pockets-item-icon" aria-hidden="true"><i class="fi fi-rr-chart-histogram"></i></span><div><h3>' + escapeHTML(investment.alias || investment.name || 'Investimento') + '</h3><p>' + escapeHTML([investment.institution,investment.type].filter(Boolean).join(' · ') || 'Instituição não informada') + '</p></div><div class="pocket-detail-manage"><button type="button" class="action-btn icon-button edit" onclick="editInvest(\'' + escapeHTML(String(investment.id)) + '\')" aria-label="Editar investimento"></button><button type="button" class="action-btn icon-button delete" onclick="deleteInvest(\'' + escapeHTML(String(investment.id)) + '\')" aria-label="Excluir investimento"></button></div></div></div>' +
      '<section class="pocket-detail-balance invest-detail-balance"><span>Saldo atual</span><strong>' + fmt(balance) + '</strong><div class="pocket-detail-stats"><div><small>Rendimento acumulado</small><strong>' + fmt(earnings) + '</strong></div><div><small>Vencimento</small><strong>' + due + '</strong></div></div></section>' +
      '<section class="pocket-detail-history"><div class="pocket-detail-section-head"><h4>Movimentações</h4><span>' + moves.length + ' registro(s)</span></div><div class="pocket-detail-movement-list">' +
        history +
      '</div></section>';
  }
  window.openInvestmentDetail = function(id) {
    if (!investments.some(item => String(item.id) === String(id))) return;
    activeInvestmentDetailId = id; renderInvestments();
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    document.getElementById('investDetailView')?.scrollIntoView({block:'start',behavior});
    document.querySelector('#investDetailView .pocket-back-button')?.focus();
  };
  window.closeInvestmentDetail = function() {
    const id = activeInvestmentDetailId; activeInvestmentDetailId = null; renderInvestments();
    if (id) document.querySelector('#investGrid [data-investment-open="' + CSS.escape(String(id)) + '"]')?.focus();
  };

  window.closeInvestWallet = function() {
    investmentWorkspaceSection = 'overview';
    renderInvestments();
  };

  let investmentWorkspaceSection = 'overview';
  let investmentWorkspaceQuery = '';
  let investmentWorkspaceType = 'all';
  let investmentWorkspaceSort = 'value';
  let investmentActivitiesExpanded = false;

  function investmentWorkspaceDate(value) {
    const raw = String(value || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return 'Data não informada';
    return raw.split('-').reverse().join('/');
  }

  function renderInvestmentWorkspaceContent() {
    const periodInvestmentMoves = yieldsLog.filter(move => move && move.targetType === 'invest' && periodMatchesMovement(move));
    const yieldTotal = periodInvestmentMoves.filter(move => (move.kind || 'rendimento') === 'rendimento' && !move.isReconciliationAdjustment && !/^Ajuste de conciliação/.test(String(move.desc || ''))).reduce((sum, move) => sum + (Number(move.amount) || 0), 0);
    const upcoming = investments
      .filter(inv => /^\d{4}-\d{2}-\d{2}$/.test(String(inv.dueDate || '')))
      .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const metrics = document.getElementById('investWorkspaceMetrics');
    if (metrics) {
      metrics.innerHTML = [
        '<article class="invest-workspace-metric"><span>Rendimentos no período</span><strong class="' + (yieldTotal >= 0 ? 'positive' : 'negative') + '">' + (yieldTotal > 0 ? '+' : '') + fmt(yieldTotal) + '</strong></article>',
        '<article class="invest-workspace-metric"><span>Ativos cadastrados</span><strong>' + investments.length + '</strong></article>'
      ].join('');
    }

    const navButtons = document.querySelectorAll('#viewInvest [data-invest-view]');
    navButtons.forEach(button => {
      const active = button.getAttribute('data-invest-view') === investmentWorkspaceSection;
      if (button.closest('.invest-workspace-nav')) {
        button.classList.toggle('is-active', active);
        if (active) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
      }
    });
    document.querySelectorAll('#viewInvest [data-invest-panel]').forEach(panel => {
      panel.hidden = panel.getAttribute('data-invest-panel') !== investmentWorkspaceSection;
    });
    document.body.classList.toggle('invest-wallet-open', investmentWorkspaceSection === 'wallet');

    const search = document.getElementById('investWorkspaceSearch');
    if (search && search.value !== investmentWorkspaceQuery) search.value = investmentWorkspaceQuery;
    const typeSelect = document.getElementById('investWorkspaceType');
    const filterType = document.getElementById('investFilterType');
    const sortSelect = document.getElementById('investWorkspaceSort');
    if (sortSelect) sortSelect.value = investmentWorkspaceSort;
    const types = Array.from(new Set(investments.map(inv => String(inv.type || 'Outros')).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    const typeOptions = '<option value="all">Todos os tipos</option>' + types.map(type => '<option value="' + escapeHTML(type) + '">' + escapeHTML(type) + '</option>').join('');
    for (const select of [typeSelect, filterType]) {
      if (!select) continue;
      select.innerHTML = typeOptions;
      select.value = types.includes(investmentWorkspaceType) ? investmentWorkspaceType : 'all';
    }
    investmentWorkspaceType = typeSelect?.value || filterType?.value || 'all';

    const activityHost = document.getElementById('investActivityList');
    if (activityHost) {
      const assetNames = new Map(investments.map(inv => [inv.id, inv.alias || inv.name || 'Investimento']));
      const moves = periodInvestmentMoves
        .slice()
        .sort((a, b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')));
      const visibleMoves = investmentActivitiesExpanded ? moves : moves.slice(0, 5);
      activityHost.innerHTML = moves.length ? visibleMoves.map(move => {
        const kind = String(move.kind || 'rendimento');
        const labels = { aporte: 'Aporte', resgate: 'Resgate', rendimento: 'Rendimento' };
        const positive = kind !== 'resgate';
        const amount = Math.abs(Number(move.amount) || 0);
        const name = assetNames.get(move.targetId) || 'Ativo não localizado';
        const date = investmentWorkspaceDate(move.date || move.createdAt);
        return '<article class="invest-activity-row"><span class="invest-activity-symbol ' + (positive ? 'positive' : 'negative') + '"><i class="fi ' + (kind === 'aporte' ? 'fi-rr-arrow-down-left' : kind === 'resgate' ? 'fi-rr-arrow-up-right' : 'fi-rr-chart-line-up') + '" aria-hidden="true"></i></span><span class="invest-activity-copy"><strong>' + (labels[kind] || 'Movimentação') + '</strong><small>' + escapeHTML(name) + (move.desc ? ' · ' + escapeHTML(move.desc) : '') + '</small></span><span class="invest-activity-value"><strong class="' + (positive ? 'positive' : 'negative') + '">' + (positive ? '+' : '−') + fmt(amount) + '</strong><small>' + date + '</small></span></article>';
      }).join('') + (moves.length > 5 ? '<button type="button" class="invest-activity-toggle" data-invest-activity-toggle aria-expanded="' + String(investmentActivitiesExpanded) + '">' + (investmentActivitiesExpanded ? 'Mostrar menos' : 'Ver todas as ' + moves.length + ' atividades') + '</button>' : '') : '<div class="invest-workspace-empty">Nenhuma atividade registrada no período selecionado.</div>';
    }

    const maturityHost = document.getElementById('investMaturitiesList');
    if (maturityHost) {
      maturityHost.innerHTML = upcoming.length ? upcoming.map(inv => {
        const due = new Date(String(inv.dueDate) + 'T00:00:00');
        const days = Math.ceil((due.getTime() - today.getTime()) / 86400000);
        const status = days < 0 ? 'Vencido' : days === 0 ? 'Vence hoje' : days <= 30 ? 'Próximos 30 dias' : 'Agendado';
        const statusClass = days < 0 ? 'overdue' : days <= 30 ? 'soon' : '';
        return '<article class="invest-maturity-row"><span class="invest-maturity-date">' + investmentWorkspaceDate(inv.dueDate) + '</span><span class="invest-maturity-copy"><strong>' + escapeHTML(inv.alias || inv.name || 'Investimento') + '</strong><small>' + escapeHTML(inv.institution || inv.type || 'Instituição não informada') + '</small></span><span class="invest-maturity-status ' + statusClass + '">' + status + '</span><strong class="invest-maturity-value">' + fmt(investmentDisplayValueFor(inv)) + '</strong></article>';
      }).join('') : '<div class="invest-workspace-empty">Nenhum vencimento cadastrado. Quando um ativo tiver data de vencimento, ele aparecerá aqui.</div>';
    }

    const view = document.getElementById('viewInvest');
    if (view && !view.dataset.workspaceBound) {
      view.addEventListener('click', event => {
        const activityToggle = event.target.closest('[data-invest-activity-toggle]');
        if (activityToggle) { investmentActivitiesExpanded = !investmentActivitiesExpanded; renderInvestments(); return; }
        const openTarget = event.target.closest('[data-investment-open]');
        if (openTarget) { window.openInvestmentDetail(openTarget.getAttribute('data-investment-open')); return; }
        const target = event.target.closest('[data-invest-view]');
        if (target) { investmentWorkspaceSection = target.getAttribute('data-invest-view') || 'overview'; renderInvestments(); return; }
        const grid = event.target.closest('#investGrid');
        if (grid && !grid.dataset.suppressClick && !event.target.closest('button,a,input,select,textarea,.drag-handle')) {
          const card = event.target.closest('.asset-card');
          if (card?.dataset.itemId) window.openInvestmentDetail(card.dataset.itemId);
        }
      });
      
      search?.addEventListener('input', () => {
        investmentWorkspaceQuery = search.value.trim();
        renderInvestments();
      });
      const syncType = (value) => {
        investmentWorkspaceType = value;
        if (typeSelect) typeSelect.value = value;
        if (filterType) filterType.value = value;
        renderInvestments();
      };
      typeSelect?.addEventListener('change', () => syncType(typeSelect.value));
      filterType?.addEventListener('change', () => syncType(filterType.value));
      sortSelect?.addEventListener('change', () => {
        investmentWorkspaceSort = sortSelect.value;
        renderInvestments();
      });
      const filterBtn = document.getElementById('investWorkspaceFilterBtn');
      const filterPanel = document.getElementById('investWorkspaceFilters');
      filterBtn?.addEventListener('click', () => {
        if (!filterPanel) return;
        const open = filterPanel.hidden;
        filterPanel.hidden = !open;
        filterBtn.setAttribute('aria-expanded', String(open));
      });
      document.getElementById('investFilterClear')?.addEventListener('click', () => {
        investmentWorkspaceQuery = '';
        investmentWorkspaceType = 'all';
        investmentWorkspaceSort = 'value';
        if (search) search.value = '';
        if (typeSelect) typeSelect.value = 'all';
        if (filterType) filterType.value = 'all';
        if (sortSelect) sortSelect.value = 'value';
        renderInvestments();
        filterPanel.hidden = true;
        filterBtn?.setAttribute('aria-expanded', 'false');
      });
      document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !filterPanel || filterPanel.hidden) return;
        filterPanel.hidden = true;
        filterBtn?.setAttribute('aria-expanded', 'false');
      });
      document.getElementById('btnInvestNew')?.addEventListener('click', () => document.getElementById('fabAdd')?.click());
      view.dataset.workspaceBound = '1';
    }
  }

  function filteredInvestmentWorkspaceItems() {
    const query = investmentWorkspaceQuery.toLocaleLowerCase('pt-BR');
    const filtered = investments.filter(inv => {
      const type = String(inv.type || 'Outros');
      if (investmentWorkspaceType !== 'all' && type !== investmentWorkspaceType) return false;
      if (!query) return true;
      return [inv.name, inv.alias, inv.institution, inv.type, inv.rate]
        .some(value => String(value || '').toLocaleLowerCase('pt-BR').includes(query));
    });
    return filtered.sort((a, b) => {
      if (investmentWorkspaceSort === 'name') return String(a.alias || a.name || '').localeCompare(String(b.alias || b.name || ''), 'pt-BR');
      if (investmentWorkspaceSort === 'due') return String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31'));
      return investmentDisplayValueFor(b) - investmentDisplayValueFor(a);
    });
  }

  /* Interruptor local: desliga a exibição dos cards de ativo.
     O markup, as regras de estilo e os dados permanecem preservados. */
  const INVEST_ASSET_CARDS_ENABLED = true;

  function renderInvestments() {
    applyCachedQuotesToInvestments();
    const container = document.getElementById('investGrid');
    const summary = document.getElementById('investBalanceStrip');
    const total = totalInvestBalance();
    summary.innerHTML = `<div class="balance-card total"><div class="balance-card-head"><span class="label">Total investido</span><span class="balance-symbol" aria-hidden="true">${financialIcon('growth')}</span></div><span class="amount">${fmt(total)}</span></div>`;
    const filteredInvestments = filteredInvestmentWorkspaceItems();
    const resultCount = document.getElementById('investWorkspaceResultCount');
    if (resultCount) {
      const count = filteredInvestments.length;
      resultCount.textContent = count === 1 ? '1 ativo' : count + ' ativos';
    }
    const listHeading = document.querySelector('#viewInvest .invest-list-heading');
    if (listHeading) listHeading.hidden = !INVEST_ASSET_CARDS_ENABLED;
    if (container) {
      if (!INVEST_ASSET_CARDS_ENABLED) {
        container.innerHTML = '';
      } else if (investments.length === 0) {
        container.innerHTML = `<div class="empty" style="grid-column: 1 / -1;">Nenhum ativo ou investimento cadastrado. Use “Novo ativo” para começar sua carteira.</div>`;
      } else if (!filteredInvestments.length) {
        container.innerHTML = '<div class="invest-workspace-empty">Nenhum investimento corresponde à busca ou ao filtro selecionado.</div>';
      } else {
        container.innerHTML = buildInvestmentCardsHTML(filteredInvestments);
      }
    }
    const distribution = document.getElementById('investDistribution');
    if (distribution) {
      const palette = ['#5F7A43', '#C66F50', '#40916C', '#426980', '#B89034', '#593553', '#678974', '#AC5E88'];
      const byClass = new Map();
      for (const inv of investments) {
        const label = String(inv.type || 'Outros');
        byClass.set(label, (byClass.get(label) || 0) + Math.max(0, investmentDisplayValueFor(inv)));
      }
      const items = [...byClass.entries()]
        .map(([name, value]) => ({ name, value }))
        .filter(item => item.value > 0)
        .sort((a, b) => b.value - a.value);
      const sum = items.reduce((acc, item) => acc + item.value, 0);
      if (!sum) {
        distribution.innerHTML = '<div class="invest-distribution-empty">Ainda não há saldo positivo suficiente para exibir a distribuição.</div>';
        distribution.setAttribute('aria-label', 'Distribuição por classe: sem saldo');
      } else {
        distribution.innerHTML = items.map((item, index) => {
          const pct = (item.value / sum) * 100;
          const color = palette[index % palette.length];
          return '<div class="invest-distribution-row"><span class="invest-distribution-head"><span class="invest-distribution-icon" style="color:' + color + '"><i class="fi ' + investmentTypeIcon(item.name) + '" aria-hidden="true"></i></span><strong class="invest-distribution-name">' + escapeHTML(item.name) + '</strong><span class="invest-distribution-value">' + fmt(item.value) + '</span><span class="invest-distribution-pct">' + pct.toFixed(0) + '%</span></span><span class="invest-distribution-track"><i style="width:' + pct.toFixed(2) + '%;background:' + color + '"></i></span></div>';
        }).join('');
        distribution.setAttribute('aria-label', 'Distribuição por classe: ' + items.slice(0, 6).map(item => item.name + ' ' + ((item.value / sum) * 100).toFixed(0) + '%').join(', '));
      }
    }
    const walletTopCards = document.getElementById('investWalletTopCards');
    if (walletTopCards) {
      const top = investments.slice()
        .sort((a, b) => investmentDisplayValueFor(b) - investmentDisplayValueFor(a))
        .slice(0, 3);
      walletTopCards.innerHTML = top.length
        ? top.map(inv => '<span class="invest-wallet-mini"><span class="invest-wallet-mini-icon"><i class="fi ' + investmentTypeIcon(inv.type) + '" aria-hidden="true"></i></span><span class="invest-wallet-mini-copy"><span class="invest-wallet-mini-name">' + escapeHTML(inv.alias || inv.name || 'Ativo') + '</span><span class="invest-wallet-mini-inst">' + escapeHTML(inv.institution || 'Sem instituição') + '</span></span><strong class="invest-wallet-mini-value">' + fmt(investmentDisplayValueFor(inv)) + '</strong></span>').join('')
        : '<span class="invest-wallet-mini is-empty">Sem ativos</span>';
    }
    renderPriceCharts();
    renderInvestmentWorkspaceContent();
    const mainView = document.getElementById('investMainView');
    const detailView = document.getElementById('investDetailView');
    const selectedInvestment = activeInvestmentDetailId && investments.find(item => String(item.id) === String(activeInvestmentDetailId));
    if (selectedInvestment) {
      if (mainView) mainView.hidden = true;
      if (detailView) { detailView.hidden = false; renderInvestmentDetail(selectedInvestment); }
      document.getElementById('viewInvest')?.classList.add('invest-detail-open');
      document.body.classList.add('investment-detail-open');
    } else {
      activeInvestmentDetailId = null;
      if (mainView) mainView.hidden = false;
      if (detailView) detailView.hidden = true;
      document.getElementById('viewInvest')?.classList.remove('invest-detail-open');
      document.body.classList.remove('investment-detail-open');
    }
  }

  function renderPocketBalances() {
    const strip = document.getElementById('pocketBalanceStrip');
    if (!strip) return;
    const moves = yieldsLog.filter(y => y && y.targetType === 'pocket');
    const periodMoves = moves.filter(periodMatchesMovement);
    const total = totalPocketBalance();
    const earningsOf = list => list.filter(y => (y.kind || 'rendimento') === 'rendimento' && !y.isReconciliationAdjustment && !/^Ajuste de conciliação/.test(String(y.desc || ''))).reduce((s,y) => s + (Number(y.amount)||0), 0);
    const earnings = earningsOf(moves);
    const earningsPeriod = earningsOf(periodMoves);
    const saved = total - earnings;
    strip.innerHTML = `<article class="balance-card total pockets-total-card">
      <div class="balance-card-head"><span class="label">Total em caixinhas</span><span class="balance-symbol" aria-hidden="true"><i class="fi fi-rr-piggy-bank" aria-hidden="true"></i></span></div>
      <span class="amount">${fmt(total)}</span>
    </article>
    <article class="pockets-metric">
      <span class="pockets-metric-icon" aria-hidden="true"><i class="fi fi-rr-arrow-down-left"></i></span>
      <span class="pockets-metric-label">Total guardado</span>
      <strong class="pockets-metric-value">${fmt(saved)}</strong>
    </article>
    <article class="pockets-metric">
      <span class="pockets-metric-icon" aria-hidden="true"><i class="fi fi-rr-chart-line-up"></i></span>
      <span class="pockets-metric-label">Rendimento no período</span>
      <strong class="pockets-metric-value">${fmt(earningsPeriod)}</strong>
    </article>`;
    const count = document.getElementById('pocketCount');
    if (count) count.textContent = `${pockets.length} ${pockets.length === 1 ? 'caixinha' : 'caixinhas'}`;
  }

  let activePocketDetailId = null;
  let activePocketMovementsId = null;

  function renderPockets() {
    const container = document.getElementById('pocketGrid');
    if (!container) return;
    const listView = document.getElementById('pocketListView');
    const detailView = document.getElementById('pocketDetailView');
    const heading = document.getElementById('pocketsHeader');
    const overview = document.getElementById('pocketsOverview');
    const count = document.getElementById('pocketCount');
    if (count) count.textContent = `${pockets.length} ${pockets.length === 1 ? 'caixinha' : 'caixinhas'}`;
    const movementsView = document.getElementById('pocketMovementsView');
    const selected = activePocketDetailId && pockets.find(p => p.id === activePocketDetailId);
    const movementsSelected = activePocketMovementsId && pockets.find(p => p.id === activePocketMovementsId);
    if (selected) {
      document.body.classList.add('pocket-detail-open');
      document.body.classList.toggle('pocket-movements-open', !!movementsSelected);
      if (listView) listView.hidden = true;
      if (heading) heading.hidden = true;
      if (overview) overview.hidden = true;
      if (detailView) detailView.hidden = !!movementsSelected;
      if (movementsView) movementsView.hidden = !movementsSelected;
      if (movementsSelected) renderPocketMovements(movementsSelected);
      else renderPocketDetail(selected);
      return;
    }
    document.body.classList.remove('pocket-detail-open');
    document.body.classList.remove('pocket-movements-open');
    activePocketDetailId = null;
    activePocketMovementsId = null;
    if (movementsView) movementsView.hidden = true;
    if (listView) listView.hidden = false;
    if (heading) heading.hidden = false;
    if (overview) overview.hidden = false;
    if (detailView) detailView.hidden = true;
    if (!pockets.length) {
      container.innerHTML = `<div class="empty pockets-empty" style="grid-column:1/-1;">
        <span class="pockets-empty-icon"><i class="fi fi-rr-piggy-bank" aria-hidden="true"></i></span>
        <strong>Nenhuma caixinha cadastrada</strong>
        <span>Comece criando uma caixinha para separar dinheiro por objetivo.</span>
        <button type="button" class="primary pockets-empty-cta" onclick="document.getElementById('fabAdd')?.click()">Criar caixinha</button>
      </div>`;
      return;
    }
    container.innerHTML = pockets.map((p,index) => {
      const current = pocketCurrentBalance(p);
      const goalAmount = Number(p.goalAmount)||0;
      const percent = goalAmount > 0 ? Math.min(100,Math.max(0,current/goalAmount*100)) : null;
      const goal = goalAmount > 0 ? `<div class="pockets-compact-goal"><span class="pockets-compact-track"><i style="width:${percent.toFixed(2)}%"></i></span><span>${percent.toFixed(0).replace('.',',')}% da meta</span></div>` : '';
      return `<article class="pockets-item" data-item-id="${escapeHTML(String(p.id))}" tabindex="0" title="Segure para mover; teclado: Alt+↑/↓">
        <div class="pockets-item-heading">
          <span class="pockets-item-icon" aria-hidden="true"><i class="fi fi-rr-piggy-bank"></i></span>
          <h4>${escapeHTML(p.name)}</h4>
          <span class="pockets-item-menu">
            <button type="button" class="action-btn icon-button edit" onclick="editPocket('${p.id}')" aria-label="Editar caixinha" title="Editar"></button>
            <button type="button" class="action-btn icon-button delete" onclick="deletePocket('${p.id}')" aria-label="Excluir caixinha" title="Excluir"></button>
          </span>
        </div>
        <strong class="pockets-item-balance">${fmt(current)}</strong>${goal}
        <div class="pockets-item-actions">
          <span class="pockets-drag-hint"><i class="fi fi-rr-grip-dots-vertical" aria-hidden="true"></i> Segure para mover</span>
          <button type="button" class="pockets-detail-link" onclick="openPocketDetail('${p.id}')">Ver caixinha <span class="pockets-detail-chevron" aria-hidden="true"></span></button>
        </div>
      </article>`;
    }).join('');
    setupDisplayCardDrag(container,'pockets');
    container.onclick = (event) => {
      if (container.dataset.suppressClick) return;
      if (event.target.closest('button,a,input,select,textarea,.pockets-drag-hint')) return;
      const card = event.target.closest('.pockets-item');
      if (card?.dataset.itemId) window.openPocketDetail(card.dataset.itemId);
    };
    container.onkeydown = (event) => {
      if (!event.altKey || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
      const card = event.target.closest('.pockets-item');
      if (!card?.dataset.itemId) return;
      event.preventDefault();
      window.movePocket(card.dataset.itemId, event.key === 'ArrowUp' ? -1 : 1);
    };
  }

  function renderPocketDetail(pocket) {
    const host = document.getElementById('pocketDetailView');
    if (!host || !pocket) return;
    const current = pocketCurrentBalance(pocket);
    const goalAmount = Number(pocket.goalAmount)||0;
    const percent = goalAmount > 0 ? Math.min(100,Math.max(0,current/goalAmount*100)) : null;
    const bank = banks.find(b => b.id === pocket.sourceBankId);
    const moves = yieldsLog.filter(y => y && y.targetType === 'pocket' && y.targetId === pocket.id).slice().sort((a,b) => String(b.date||b.createdAt||'').localeCompare(String(a.date||a.createdAt||'')) || String(b.id||'').localeCompare(String(a.id||'')));
    /* Card do detalhe lista todas as movimentações do mês atual. */
    const mesAtual = typeof currentMonthYM === 'function' ? currentMonthYM() : new Date().toISOString().slice(0, 7);
    const movesDoMes = moves.filter((y) => String(y.date || y.createdAt || '').startsWith(mesAtual));
    const received = Math.max(0,Number(pocket.initial ?? pocket.value ?? 0)||0) + moves.filter(y => y.kind === 'aporte').reduce((s,y) => s+Math.abs(Number(y.amount)||0),0);
    const earnings = moves.filter(y => (y.kind||'rendimento') === 'rendimento' && !y.isReconciliationAdjustment && !/^Ajuste de conciliação/.test(String(y.desc||''))).reduce((s,y) => s+(Number(y.amount)||0),0);
    const goal = goalAmount > 0 ? `<section class="pocket-detail-goal"><div class="pocket-detail-section-head"><strong>${escapeHTML(pocket.goal||'Objetivo')}</strong><span>${percent.toFixed(0).replace('.',',')}%</span></div><div class="pocket-detail-progress-track" role="progressbar" aria-label="Progresso do objetivo" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent.toFixed(0)}"><i style="width:${percent.toFixed(2)}%"></i></div><div class="pocket-detail-goal-values"><span>${fmt(current)} de ${fmt(goalAmount)}</span><span>Faltam ${fmt(Math.max(0,goalAmount-current))}</span></div></section>` : (pocket.goal ? `<p class="pocket-detail-description">${escapeHTML(pocket.goal)}</p>` : '');
    const history = movesDoMes.length ? movesDoMes.map(pocketMovementPreviewRow).join('') : '<p class="pocket-detail-empty">Nenhuma movimentação neste mês.</p>';
    host.innerHTML = `<div class="pocket-detail-top">
      <button type="button" class="pocket-back-button" onclick="closePocketDetail()"><span aria-hidden="true">‹</span> Todas as caixinhas</button>
      <div class="pocket-detail-heading"><span class="pockets-item-icon" aria-hidden="true"><i class="fi fi-rr-piggy-bank"></i></span><div><h3>${escapeHTML(pocket.name)}</h3><p>${bank?'Banco de origem: '+escapeHTML(bank.name):'Banco de origem não definido'}</p></div>
      <div class="pocket-detail-manage"><button type="button" class="action-btn icon-button edit" onclick="editPocket('${pocket.id}')" aria-label="Editar caixinha" title="Editar"></button><button type="button" class="action-btn icon-button delete" onclick="deletePocket('${pocket.id}')" aria-label="Excluir caixinha" title="Excluir"></button></div></div>
    </div>
    <section class="pocket-detail-balance"><span>Saldo atual</span><strong>${fmt(current)}</strong>${goal}
      <div class="pocket-detail-stats"><div><small>Total recebido</small><strong>${fmt(received)}</strong></div><div><small>Rendimento acumulado</small><strong>${fmt(earnings)}</strong></div></div>
    </section>
    <div class="pocket-detail-operations">
      <div class="pocket-detail-section-head pocket-detail-operations-heading"><h4>Operações</h4><span>Gerenciar saldo</span></div>
      <section class="pocket-detail-actions" aria-label="Ações da caixinha">
      <button type="button" class="pocket-operation-button" onclick="openPocketMovementModal('aporte','${pocket.id}')"><i class="fi fi-rr-inbox-in" aria-hidden="true"></i> Depositar</button>
      <button type="button" class="pocket-operation-button" onclick="openPocketMovementModal('resgate','${pocket.id}')"><i class="fi fi-rr-inbox-out" aria-hidden="true"></i> Retirar</button>
      <button type="button" class="pocket-operation-button" onclick="openPocketMovementModal('rendimento','${pocket.id}')"><i class="fi fi-rr-chart-line-up" aria-hidden="true"></i> Rendimento</button>
      <button type="button" class="pocket-operation-button" onclick="openPocketReconcileModal('${pocket.id}')"><i class="fi fi-rr-refresh" aria-hidden="true"></i> Conciliar</button>
      </section>
    </div>
    <section class="pocket-detail-history"><div class="pocket-detail-section-head"><h4>Movimentações</h4><button type="button" class="pockets-detail-link" onclick="openPocketMovements('${pocket.id}')">${moves.length} registro(s) <span class="pockets-detail-chevron" aria-hidden="true"></span></button></div><div class="pocket-detail-movement-list pocket-movement-preview-list">${history}</div></section>`;
  }

  function pocketMovementDate(y) {
    const raw = String((y && (y.date || y.createdAt)) || '').slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw.split('-').reverse().join('/') : 'Sem data';
  }

  function pocketMovementPreviewRow(y) {
    const kind = y.kind || 'rendimento';
    const amount = Number(y.amount) || 0;
    const negative = kind === 'resgate' || amount < 0;
    return '<article class="pocket-movement-preview">' +
      '<span class="pocket-movement-preview-copy"><strong>' + escapeHTML(y.desc || movementKindLabel(kind)) + '</strong><small>' + escapeHTML(pocketMovementDate(y)) + '</small></span>' +
      '<strong class="pocket-movement-amount ' + (negative ? 'is-negative' : 'is-positive') + '">' + (negative ? '−' : '+') + fmtPrecise(Math.abs(amount)) + '</strong>' +
    '</article>';
  }

  function pocketMovementFullRow(y) {
    const kind = y.kind || 'rendimento';
    const amount = Number(y.amount) || 0;
    const negative = kind === 'resgate' || amount < 0;
    return `<article class="pocket-detail-movement">
      <span class="pocket-movement-mark ${negative?'is-negative':''}" aria-hidden="true"><i class="fi ${negative?'fi-rr-arrow-up-right':'fi-rr-arrow-down-left'}"></i></span>
      <span class="pocket-movement-copy"><strong>${movementKindLabel(kind)}</strong><small>${escapeHTML(y.desc||'Sem descrição')} · ${escapeHTML(pocketMovementDate(y))}</small></span>
      <strong class="pocket-movement-amount ${negative?'is-negative':'is-positive'}">${negative?'−':'+'}${fmt(Math.abs(amount))}</strong>
      <span class="pocket-movement-actions"><button type="button" class="action-btn icon-button edit" onclick="editYield('${escapeHTML(String(y.id))}')" aria-label="Editar movimentação" title="Editar"></button><button type="button" class="action-btn icon-button delete" onclick="deleteYield('${escapeHTML(String(y.id))}')" aria-label="Excluir movimentação" title="Excluir"></button></span>
    </article>`;
  }

  function renderPocketMovements(pocket) {
    const host = document.getElementById('pocketMovementsList');
    if (!host || !pocket) return;
    const moves = yieldsLog
      .filter(y => y && y.targetType === 'pocket' && y.targetId === pocket.id && periodMatchesMovement(y))
      .slice()
      .sort((a, b) => String(b.date||b.createdAt||'').localeCompare(String(a.date||a.createdAt||'')) || String(b.id||'').localeCompare(String(a.id||'')));
    const count = document.getElementById('pocketMovementsCount');
    if (count) count.textContent = moves.length + (moves.length === 1 ? ' registro' : ' registros');
    host.innerHTML = moves.length ? moves.map(pocketMovementFullRow).join('') : '<p class="pocket-detail-empty">Nenhuma movimentação no período selecionado.</p>';
  }

  function placePeriodSelector(selector) {
    const bar = document.getElementById('universalPeriodBar');
    if (!bar) return;
    const target = selector ? document.querySelector(selector) : null;
    if (target && bar.parentElement !== target) target.appendChild(bar);
    bar.classList.toggle('section-hidden', !target);
  }

  window.openPocketMovements = function(id) {
    if (!pockets.some(p => p.id === id)) return;
    activePocketMovementsId = id;
    renderPockets();
    placePeriodSelector('#pocketMovementsPeriodHost');
    document.querySelector('#pocketMovementsView .pocket-back-button')?.focus();
  };

  window.closePocketMovements = function() {
    activePocketMovementsId = null;
    document.body.classList.remove('pocket-movements-open');
    renderPockets();
    placePeriodSelector('#viewPockets .pockets-header-title-row');
    document.querySelector('#pocketDetailView .pocket-back-button')?.focus();
  };

  window.openPocketDetail = function(id) {
    if (!pockets.some(p => p.id === id)) return;
    activePocketDetailId=id;
    activePocketMovementsId=null;
    renderPockets();
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    document.getElementById('pocketDetailView')?.scrollIntoView({block:'start',behavior});
    document.querySelector('#pocketDetailView .pocket-back-button')?.focus();
  };
  window.closePocketDetail = function() {
    const id = activePocketDetailId;
    activePocketDetailId=null;
    activePocketMovementsId=null;
    document.body.classList.remove('pocket-movements-open');
    renderPockets();
    placePeriodSelector('#viewPockets .pockets-header-title-row');
    if (id) document.querySelector(`.pockets-item[data-item-id="${id}"]`)?.focus();
  };

  function getSelectedFilterValues(id) {
    const select = document.getElementById(id);
    return select ? Array.from(select.selectedOptions).map(option => option.value).filter(Boolean) : [];
  }

  function clearSelectedFilterValues(id) {
    const select = document.getElementById(id);
    if (select) Array.from(select.options).forEach(option => { option.selected = false; });
  }

  let activeFilterChoice = null;

  let filterChoiceSearchTerm = '';
  let catPickerSearchTerm;


  function filterChoiceConfig(target) {
    return target === 'bank' ? { selectId: 'filterBank', summaryId: 'filterBankSummary', title: 'Escolha os bancos', subtitle: 'Selecione um ou mais bancos para filtrar.', placeholder: 'Buscar banco ou conta', items: banks } : { selectId: 'filterCategory', summaryId: 'filterCategorySummary', title: 'Escolha as categorias', subtitle: 'Selecione uma ou mais categorias para filtrar.', placeholder: 'Buscar categoria', items: categories };
  }

  function refreshFilterChoiceSummaries() {
    const bankCount = getSelectedFilterValues('filterBank').length;
    const categoryCount = getSelectedFilterValues('filterCategory').length;
    const bankSummary = document.getElementById('filterBankSummary');
    const categorySummary = document.getElementById('filterCategorySummary');
    if (bankSummary) bankSummary.textContent = bankCount ? `${bankCount} selecionado${bankCount === 1 ? '' : 's'}` : 'Todos os bancos';
    if (categorySummary) categorySummary.textContent = categoryCount ? `${categoryCount} selecionada${categoryCount === 1 ? '' : 's'}` : 'Todas as categorias';
  }

  function renderFilterChoiceList() {
    if (!activeFilterChoice) return;
    const config = filterChoiceConfig(activeFilterChoice);
    const selected = new Set(getSelectedFilterValues(config.selectId));
    const query = filterChoiceSearchTerm.toLocaleLowerCase('pt-BR');
    const items = config.items.filter(item => !query || String(item.name || '').toLocaleLowerCase('pt-BR').includes(query));
    const list = document.getElementById('filterChoiceList');
    if (!list) return;
    list.innerHTML = items.length ? items.map(item => `<label class="filter-choice-option ${selected.has(item.id) ? 'is-selected' : ''}"><input type="checkbox" value="${item.id}" ${selected.has(item.id) ? 'checked' : ''}><span>${escapeHTML(item.name)}</span></label>`).join('') : '<div class="filter-choice-empty">Nenhuma opção encontrada.</div>';
    list.querySelectorAll('input[type="checkbox"]').forEach(input => input.addEventListener('change', () => {
      const select = document.getElementById(config.selectId);
      const option = Array.from(select.options).find(current => current.value === input.value);
      if (option) option.selected = input.checked;
      input.closest('.filter-choice-option')?.classList.toggle('is-selected', input.checked);
      refreshFilterChoiceSummaries();
    }));
  }

  function openFilterChoice(target) {
    activeFilterChoice = target;
    filterChoiceSearchTerm = '';
    const config = filterChoiceConfig(target);
    const sheet = document.getElementById('filterChoiceSheet');
    const search = document.getElementById('filterChoiceSearch');
    if (!sheet || !search) return;

    // V19-20: submodal de filtro com fechamento determinístico.
    // Ordem importa: adicionar .open e sheet-open ANTES de renderFilterChoiceList
    // para que uma exceção no render não deixe o sheet sem .open (invisível,
    // recortado por overflow:hidden do painel).
    sheet.style.display = 'flex';
    sheet.style.visibility = 'visible';
    sheet.style.pointerEvents = 'auto';
    sheet.style.transform = '';
    document.getElementById('filterChoiceTitle').textContent = config.title;
    document.getElementById('filterChoiceSubtitle').textContent = config.subtitle;
    search.placeholder = config.placeholder;
    search.value = '';
    sheet.classList.add('open');
    sheet.setAttribute('aria-hidden', 'false');
    document.getElementById('panelFiltros')?.classList.add('sheet-open');
    try {
      renderFilterChoiceList();
    } catch (err) {
      console.error('[filterChoice] Falha ao renderizar lista:', err);
      const list = document.getElementById('filterChoiceList');
      if (list) list.innerHTML = '<div class="filter-choice-empty">Não foi possível carregar as opções.</div>';
    }
  }

  function closeFilterChoice() {
    activeFilterChoice = null;
    filterChoiceSearchTerm = '';

    const sheet = document.getElementById('filterChoiceSheet');

    if (sheet) {
      sheet.classList.remove('open');
      sheet.setAttribute('aria-hidden', 'true');

      // Impede que bancos/categorias permaneçam visíveis
      // sobre o modal ou outra camada da aplicação.
      sheet.style.display = 'none';
      sheet.style.visibility = 'hidden';
      sheet.style.pointerEvents = 'none';
      sheet.style.transform = 'translateY(105%)';

      const list = document.getElementById('filterChoiceList');
      if (list) list.replaceChildren();

      const search = document.getElementById('filterChoiceSearch');
      if (search) search.value = '';
    }

    document.getElementById('panelFiltros')?.classList.remove('sheet-open');
  }

  function populateFilterControls(isInitial = false) {
    const flowSel = document.getElementById('filterFlow');
    const bankSel = document.getElementById('filterBank');
    const catSel = document.getElementById('filterCategory');
    const currFlowVal = flowSel.value;
    const currBankVals = getSelectedFilterValues('filterBank');
    const currCatVals = getSelectedFilterValues('filterCategory');

    flowSel.value = currFlowVal || '';

    bankSel.innerHTML = banks.map(b => `<option value="${b.id}">${escapeHTML(b.name)}</option>`).join('');
    Array.from(bankSel.options).forEach(option => { option.selected = currBankVals.includes(option.value); });

    catSel.innerHTML = categories.map(c => `<option value="${c.id}">${escapeHTML(c.name)}</option>`).join('');
    Array.from(catSel.options).forEach(option => { option.selected = currCatVals.includes(option.value); });
    refreshFilterChoiceSummaries();
  }

  function getFilteredEntries() {
    const flow = document.getElementById('filterFlow').value;
    const dateStart = document.getElementById('filterDateStart').value;
    const dateEnd = document.getElementById('filterDateEnd').value;
    const selectedBanks = getSelectedFilterValues('filterBank');
    const selectedCategories = getSelectedFilterValues('filterCategory');
    const query = (document.getElementById('filterText')?.value || '').trim().toLocaleLowerCase('pt-BR');

    return entries.filter(e => {
      if (!periodMatchesDate(e.date)) return false;
      if (flow && e.type !== flow) return false;
      if (dateStart && e.date < dateStart) return false;
      if (dateEnd && e.date > dateEnd) return false;
      if (selectedBanks.length && !selectedBanks.includes(e.bank)) return false;
      if (selectedCategories.length && !selectedCategories.includes(e.category)) return false;
      if (query) {
        const bankName = banks.find(bank => bank.id === e.bank)?.name || '';
        const categoryName = categories.find(cat => cat.id === e.category)?.name || '';
        if (![e.desc, bankName, categoryName].some(value => String(value || '').toLocaleLowerCase('pt-BR').includes(query))) return false;
      }
      return true;
    });
  }

  /* Transferências entre contas: não devem ser contadas como entradas/saídas.
     Fonte compartilhada por resumo de categorias e pelo Dashboard (dash). */
  function transferCategoryIds() {
    return new Set(categories.filter(c => normalizeTextKey(c.name) === 'transferencia').map(c => c.id));
  }
  function isTransferEntry(entry, transferCatIds) {
    const set = transferCatIds || transferCategoryIds();
    return set.has(entry.category) || normalizeTextKey(entry.desc).startsWith('transferencia para ');
  }
  function categoryTypeTotals(mode, list) {
    const transferCatIds = transferCategoryIds();
    return categories
      .map(c => ({
        cat: c,
        total: list.filter(e => e.type === mode && e.category === c.id && !isTransferEntry(e, transferCatIds)).reduce((s, e) => s + e.amount, 0)
      })).filter(x => x.total > 0).sort((a, b) => b.total - a.total);
  }
  function groupCategoryRowsForChart(totals, totalSpend, minPct = 0) {
    if (minPct > 0 && totalSpend > 0) {
      const kept = [];
      let othersTotal = 0;
      for (const x of totals) {
        const pct = (x.total / totalSpend) * 100;
        if (pct >= minPct) kept.push(x);
        else othersTotal += x.total;
      }
      if (othersTotal > 0) kept.push({ cat: { id: '__others__', name: 'Outras', color: '#8B9A92' }, total: othersTotal });
      kept.sort((a, b) => b.total - a.total);
      return kept.length > 7 ? [...kept.slice(0, 6), { cat: { id: '__others__', name: 'Outras', color: '#8B9A92' }, total: kept.slice(6).reduce((sum, item) => sum + item.total, 0) }] : kept;
    }
    return totals.length > 7
      ? [...totals.slice(0, 6), { cat: { id: '__others__', name: 'Outras', color: '#8B9A92' }, total: totals.slice(6).reduce((sum, item) => sum + item.total, 0) }]
      : totals;
  }

  /* Piso de 4% para fatias de pizza: fatias menores que 4% do total ocupam
     4% da área do gráfico (senão ficam invisíveis). Os valores exibidos em
     tooltip/legenda continuam sendo os reais — nunca este array. */
  function pieSliceDisplayData(rows, total, minPct = 4) {
    if (!rows.length || !(total > 0)) return rows.map((row) => row.total);
    const floor = total * (minPct / 100);
    return rows.map((row) => Math.max(row.total, floor));
  }

  function updateCatViewPill(wrap) {
    if (!wrap) return;
    const buttons = wrap.querySelectorAll('[data-cat-chart-view]');
    if (!buttons.length) return;
    const active = wrap.querySelector('[data-cat-chart-view].is-active') || buttons[0];
    const rect = active.getBoundingClientRect();
    const wrapRect = wrap.getBoundingClientRect();
    const padding = 3;
    wrap.style.setProperty('--pill-left', `${rect.left - wrapRect.left - padding}px`);
    wrap.style.setProperty('--pill-width', `${rect.width + padding * 2}px`);
    wrap.style.setProperty('--pill-height', `${rect.height + padding * 2}px`);
  }

  function periodSummaryHTML(items) {
    return items.map(item => `<div class="period-summary-card"><small>${escapeHTML(item.label)}</small><strong class="${item.tone || ''}">${escapeHTML(item.value)}</strong></div>`).join('');
  }
  function renderPeriodSummaries() {
    const entryItems = entries.filter(e => periodMatchesDate(e.date));
    const income = entryItems.filter(e => e.type === 'in').reduce((s,e)=>s+Number(e.amount||0),0);
    const expense = entryItems.filter(e => e.type === 'out').reduce((s,e)=>s+Number(e.amount||0),0);
    const net = income - expense;
    const contasSummary = document.getElementById('contasPeriodSummary');
    if (contasSummary) contasSummary.innerHTML = periodSummaryHTML([
      {label:'Entradas', value:fmt(income), tone:'positive'},
      {label:'Saídas', value:fmt(expense), tone:'negative'},
      {label:'Resultado', value:fmt(net), tone:net >= 0 ? 'positive' : 'negative'}
    ]);

    const investMoves = yieldsLog.filter(y => y.targetType === 'invest' && periodMatchesMovement(y));
    const investAportes = investMoves.filter(y => (y.kind||'rendimento') === 'aporte').reduce((s,y)=>s+Math.abs(Number(y.amount||0)),0);
    const investResgates = investMoves.filter(y => y.kind === 'resgate').reduce((s,y)=>s+Math.abs(Number(y.amount||0)),0);
    const investYields = investMoves.filter(y => (y.kind||'rendimento') === 'rendimento').reduce((s,y)=>s+Number(y.amount||0),0);
    const investSummary = document.getElementById('investPeriodSummary');
    if (investSummary) investSummary.innerHTML = periodSummaryHTML([
      {label:'Movimentações', value:String(investMoves.length)},
      {label:'Aportes', value:fmt(investAportes), tone:'positive'},
      {label:'Resgates', value:fmt(investResgates), tone:'negative'},
      {label:'Rendimentos', value:fmt(investYields), tone:investYields >= 0 ? 'positive' : 'negative'}
    ]);

  }

  function renderCategorySummary() {
    const flowVal = document.getElementById('filterFlow').value;
    renderCategoryChartCard('categorySummary', flowVal === 'in' ? 'in' : 'out');
  }

  function destroyCatCharts() {
    if (catChartOutsideClickHandler) {
      document.removeEventListener('click', catChartOutsideClickHandler);
      catChartOutsideClickHandler = null;
    }
    ['out', 'in'].forEach(key => {
      if (catChartInstances[key]) {
        catChartInstances[key].destroy();
        catChartInstances[key] = null;
      }
    });
  }

  function renderCategoryChartCard(wrapId, mode) {
    const wrap = document.getElementById(wrapId);
    if (!wrap) return;
    const viewMode = wrap.dataset.catChartView === 'bar' ? 'bar' : 'pie';
    const isBarView = viewMode === 'bar';
    const activeEntries = getFilteredEntries();
    const totals = categoryTypeTotals(mode, activeEntries);

    if (totals.length === 0) {
      destroyCatCharts();
      wrap.innerHTML = '';
      return;
    }
    const totalSpend = totals.reduce((sum, item) => sum + item.total, 0);
    const leader = totals[0];
    const chartSpend = groupCategoryRowsForChart(totals, totalSpend, 2);
    const max = chartSpend[0].total;
    const isIncome = mode === 'in';
    const canvasId = isIncome ? 'catIncomePieChart' : 'catPieChart';

    const flowVal = document.getElementById('filterFlow').value;
    const ds = document.getElementById('filterDateStart').value;
    const de = document.getElementById('filterDateEnd').value;
    let subtitle = '';
    if (!isIncome) {
      if (flowVal === 'in') subtitle = '— Entradas';
      else if (flowVal === 'out') subtitle = '— Saídas';
    }
    if (ds || de) subtitle += `${subtitle ? ' · ' : '— '}${ds ? ds.split('-').reverse().join('/') : 'Início'} até ${de ? de.split('-').reverse().join('/') : 'Hoje'}`;

    destroyCatCharts();

    const title = isIncome ? 'Entradas por Categoria' : 'Gastos por Categoria';
    const leaderLabel = isIncome ? 'Maior entrada' : 'Maior gasto';

    wrap.innerHTML = `<div class="cat-summary${isBarView ? ' is-bar' : ''}">
      <div class="cat-summary-head">
        <h3>${title} ${subtitle}</h3>
        <div class="cat-view-toggle" role="group" aria-label="Modo de visualização do gráfico">
          <button type="button" class="${viewMode === 'pie' ? 'is-active' : ''}" data-cat-chart-view="pie" aria-pressed="${viewMode === 'pie'}" aria-label="Gráfico de pizza" title="Gráfico de pizza"><i class="fi fi-rr-chart-pie" aria-hidden="true"></i></button>
          <button type="button" class="${viewMode === 'bar' ? 'is-active' : ''}" data-cat-chart-view="bar" aria-pressed="${viewMode === 'bar'}" aria-label="Gráfico de barras" title="Gráfico de barras"><i class="fi fi-rr-chart-histogram" aria-hidden="true"></i></button>
        </div>
      </div>
      <p class="cat-summary-leader">${leaderLabel}: <strong>${escapeHTML(leader.cat.name)}</strong> · ${(leader.total / totalSpend * 100).toFixed(1).replace('.', ',')}%</p>
      <div class="cat-summary-content">
        <div class="chart-container">
          <canvas id="${canvasId}" role="img" aria-label="${isBarView ? 'Gráfico de barras' : 'Gráfico de pizza'} de ${isIncome ? 'entradas' : 'gastos'} por categoria"></canvas>
          <div class="chart-center-total" aria-hidden="true">
            <span class="chart-center-total-label">Total</span>
            <strong class="chart-center-total-value">${fmt(totalSpend)}</strong>
          </div>
        </div>
        <div class="cat-bars-list">
          <div class="cat-legend-head"><span>Categoria</span><span>Movimentação</span><span>%</span></div>
          ${chartSpend.map(x => `
            <div class="cat-row" style="--category-color:${categoryColor(x.cat)}">
              <span class="cat-name">${escapeHTML(x.cat.name)}</span>
              <span class="cat-bar-wrap"><div class="cat-bar" style="width:${(x.total / max * 100).toFixed(0)}%"></div></span>
              <span class="cat-amt">${fmt(x.total)}</span>
              <span class="cat-pct">${(x.total / totalSpend * 100).toFixed(1).replace('.', ',')}%</span>
            </div>
          `).join('')}
        </div>
      </div>
    </div>`;

    wrap.querySelectorAll('[data-cat-chart-view]').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        const next = button.getAttribute('data-cat-chart-view');
        if (!next || next === viewMode) return;
        wrap.dataset.catChartView = next;
        renderCategoryChartCard(wrapId, mode);
      });
    });

    const ctx = document.getElementById(canvasId);
    if (ctx && typeof Chart !== 'undefined') {
      const isDark = document.body.classList.contains('dark-mode');
      const textColor = getComputedStyle(document.body).getPropertyValue('--ink').trim() || (isDark ? '#E3E8E4' : '#1C2B24');
      const borderColor = getComputedStyle(document.body).getPropertyValue('--paper').trim() || (isDark ? '#121915' : '#F7F5EF');
      const gridColor = getComputedStyle(document.body).getPropertyValue('--line').trim() || (isDark ? '#2A3A2E' : '#E1E1D9');
      const isMobileLayout = window.matchMedia('(max-width: 680px)').matches;
      const tooltipCallbacks = {
        label: function(context) {
          const val = context.raw || 0;
          const formatted = fmt(val);
          return isMobileLayout ? ' ' + formatted : ' ' + context.label + ': ' + formatted;
        }
      };
      if (isMobileLayout) tooltipCallbacks.title = function() { return []; };

      const baseSliceColors = chartSpend.map(x => categoryColor(x.cat));
      let activeSliceIndex = null;
      const dimSliceColor = (color) => {
        if (typeof color !== 'string') return color;
        if (/^#[0-9a-fA-F]{6}$/.test(color)) return color + '40';
        const hslMatch = color.match(/^hsl\((.+)\)$/);
        if (hslMatch) return 'hsla(' + hslMatch[1] + ', 0.3)';
        return color;
      };
      const applyActiveSlice = () => {
        const valueEl = wrap.querySelector('.chart-center-total-value');
        if (valueEl) {
          const slice = activeSliceIndex === null ? null : chartSpend[activeSliceIndex];
          valueEl.textContent = fmt(slice ? slice.total : totalSpend);
        }
        const chart = catChartInstances[mode];
        if (!chart) return;
        chart.data.datasets[0].backgroundColor = baseSliceColors.map((color, sliceIndex) => (activeSliceIndex === null || sliceIndex === activeSliceIndex) ? color : dimSliceColor(color));
        if (!isBarView) {
          chart.data.datasets[0].offset = chartSpend.map((_, sliceIndex) => sliceIndex === activeSliceIndex ? 6 : 0);
        }
        chart.update();
      };
      const toggleActiveSlice = (index) => {
        activeSliceIndex = activeSliceIndex === index ? null : index;
        applyActiveSlice();
      };

      const centerTotalOverlayPlugin = {
        id: 'centerTotalOverlay',
        afterDraw: function(chart) {
          const overlay = wrap.querySelector('.chart-center-total');
          const area = chart.chartArea;
          if (!overlay || !area) return;
          const width = chart.width || 0;
          const height = chart.height || 0;
          if (!width || !height) return;
          overlay.style.left = (((area.left + area.right) / 2) / width * 100) + '%';
          overlay.style.top = (((area.top + area.bottom) / 2) / height * 100) + '%';
        }
      };

      const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        onClick: function(event, elements) {
          if (elements.length) toggleActiveSlice(elements[0].index);
          else if (activeSliceIndex !== null) {
            activeSliceIndex = null;
            applyActiveSlice();
          }
        },
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            enabled: false
          }
        }
      };
      if (isBarView) {
        chartOptions.indexAxis = 'y';
        chartOptions.scales = {
          x: {
            display: true,
            grid: { color: gridColor, drawTicks: false },
            border: { display: false },
            ticks: { display: false }
          },
          y: {
            display: true,
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: textColor,
              font: { family: getTypographyTokenFamily(), size: getTypographyTokenSize('--font-size-micro', 9) },
              autoSkip: false,
              padding: 4,
              callback: function(value) {
                const label = this.getLabelForValue(value);
                return label.length > 18 ? label.slice(0, 17) + '…' : label;
              }
            }
          }
        };
      } else {
        chartOptions.cutout = isMobileLayout ? '67%' : '62%';
      }

      catChartInstances[mode] = new Chart(ctx, {
        type: isBarView ? 'bar' : 'doughnut',
        plugins: isBarView ? [] : [centerTotalOverlayPlugin],
        data: {
          labels: chartSpend.map(x => x.cat.name),
          datasets: [{
            data: isBarView ? chartSpend.map(x => x.total) : pieSliceDisplayData(chartSpend, totalSpend),
            backgroundColor: baseSliceColors,
            borderColor: isBarView ? 'transparent' : borderColor,
            borderWidth: isBarView ? 0 : 2,
            borderRadius: isBarView ? 7 : 6,
            borderSkipped: false,
            barPercentage: 0.72,
            categoryPercentage: 0.82
          }]
        },
        options: chartOptions
      });

      wrap.querySelectorAll('.cat-bars-list .cat-row').forEach((row, index) => {
        row.addEventListener('click', () => toggleActiveSlice(index));
      });

      if (catChartOutsideClickHandler) document.removeEventListener('click', catChartOutsideClickHandler);
      catChartOutsideClickHandler = (event) => {
        if (activeSliceIndex === null) return;
        const target = event.target;
        if (target instanceof Element && wrap.contains(target) && (target.closest('.chart-container') || target.closest('.cat-bars-list .cat-row'))) return;
        activeSliceIndex = null;
        applyActiveSlice();
      };
      document.addEventListener('click', catChartOutsideClickHandler);

      updateCatViewPill(wrap);
    }
  }

  function movementSummaryRowHTML(e) {
    const cat = categories.find(c => c.id === e.category);
    const dateFmt = String(e.date || '').split('-').reverse().join('/');
    const tipoClasse = e.type === 'in' ? 'receita' : 'despesa';
    const sinal = e.type === 'in' ? '+' : '−';
    const entryId = escapeHTML(String(e.id || ''));
    const description = escapeHTML(String(e.desc || 'Lançamento'));
    return `
        <div class="card-lancamento movement-detail-trigger" role="button" tabindex="0"
          data-entry-details="${entryId}" aria-label="Ver detalhes de ${description}, ${sinal} ${fmt(Math.abs(e.amount))}"
          onclick="openEntryDetails(this.dataset.entryDetails)"
          onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openEntryDetails(this.dataset.entryDetails)}">
          <div class="card-left">
            <div class="card-border-line"><span class="movement-category-icon">${categoryIconHTML(cat, e.type)}</span></div>
            <div class="card-info">
              <span class="card-date">${dateFmt}</span>
              <h3 class="card-title" title="${description}">${description}</h3>
            </div>
          </div>
          <div class="card-right">
            <span class="card-amount ${tipoClasse}">${sinal} ${fmt(Math.abs(e.amount))}</span>
            <span class="movement-detail-chevron" aria-hidden="true"><i class="fi fi-rr-angle-right"></i></span>
          </div>
        </div>
      `;
  }

  window.openContasMovementsFilters = function() {
    if (typeof closeFilterChoice === 'function') closeFilterChoice();
    openModal('panelFiltros');
  };

  function renderContasMovements() {
    const lista = document.getElementById('contasMovementsList');
    if (!lista) return;
    const doPeriodo = getFilteredEntries()
      .sort((a, b) => b.date.localeCompare(a.date) || String(b.id || '').localeCompare(String(a.id || '')));
    const count = document.getElementById('contasMovementsCount');
    if (count) count.textContent = doPeriodo.length + (doPeriodo.length === 1 ? ' lançamento' : ' lançamentos');
    const grupos = new Map();
    for (const e of doPeriodo) {
      if (!grupos.has(e.date)) grupos.set(e.date, []);
      grupos.get(e.date).push(e);
    }
    lista.innerHTML = doPeriodo.length
      ? [...grupos.entries()].map(([data, itens]) => {
          const titulo = String(data).split('-').reverse().join('/');
          return '<section class="contas-movements-day"><h4 class="contas-movements-day-title">' + escapeHTML(titulo) + '</h4><div class="contas-movements-day-list">' + itens.map(movementSummaryRowHTML).join('') + '</div></section>';
        }).join('')
      : '<div class="empty">Nenhuma movimentação no período selecionado.</div>';
  }

  window.openContasMovements = function() {
    document.body.classList.add('contas-movements-open');
    const view = document.getElementById('contasMovementsView');
    if (view) view.hidden = false;
    placePeriodSelector('#contasMovementsPeriodHost');
    renderContasMovements();
    document.querySelector('#contasMovementsView .pocket-back-button')?.focus();
  };

  window.closeContasMovements = function() {
    document.body.classList.remove('contas-movements-open');
    const view = document.getElementById('contasMovementsView');
    if (view) view.hidden = true;
    placePeriodSelector('#contasHeader .contas-header-title-row');
    document.getElementById('ledgerMore')?.focus();
  };

  function renderLedger() {
    const body = document.getElementById('ledgerBody');
    const filtered = getFilteredEntries();

    const more = document.getElementById('ledgerMore');
    if (filtered.length === 0) {
      body.innerHTML = `<div class="empty">Nenhum lançamento encontrado para os filtros selecionados.</div>`;
      if (more) more.hidden = true;
      return;
    }

    const sorted = [...filtered].sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      // Dentro do mesmo dia: ordem de criação, mais recente primeiro (padrão bancário).
      // IDs de lançamento começam com 'e' + timestamp, então a comparação de string já reflete a ordem cronológica.
      return String(b.id || '').localeCompare(String(a.id || ''));
    });

    /* O card exibe as 3 movimentações mais recentes; o botão abre a página
       completa com todas as movimentações do período atual. */
    const exibidos = sorted.slice(0, 3);
    document.getElementById('ledgerCount').textContent = sorted.length > exibidos.length
      ? exibidos.length + ' de ' + sorted.length + ' lançamento(s)'
      : sorted.length + ' lançamento(s)';
    if (more) more.hidden = sorted.length <= 3;

    let html = '';
    exibidos.forEach(e => { html += movementSummaryRowHTML(e); });

    body.innerHTML = html;
  }

  function normalizeFeatureSettings(raw = {}) {
    const source = raw && typeof raw === 'object' ? raw : {};
    const graceRaw = String(source.lockGraceMinutes ?? '').trim();
    const graceNum = Number(graceRaw);
    return {
      reminders: source.reminders !== false,
      pushNotifications: source.pushNotifications === true,
      projectionMonths: Math.min(24, Math.max(1, Number(source.projectionMonths) || 6)),
      reminderAdvanceDays: Math.min(30, Math.max(0, Number(source.reminderAdvanceDays) || 0)),
      monthlySavingsGoal: Math.max(0, Number(source.monthlySavingsGoal) || 0),
      lockOnOpen: source.lockOnOpen !== false,
      lockGraceMinutes: graceRaw !== '' && Number.isFinite(graceNum) ? Math.min(30, Math.max(0, Math.round(graceNum))) : 5
    };
  }
  function loadFeatureSettings() {
    try { featureSettings = normalizeFeatureSettings(JSON.parse(localStorage.getItem(FEATURE_SETTINGS_KEY) || '{}')); } catch (err) { featureSettings = normalizeFeatureSettings(); }
  }
  function persistFeatureSettings() {
    try { localStorage.setItem(FEATURE_SETTINGS_KEY, JSON.stringify(featureSettings)); } catch (err) {}
  }

  // V19-20: preferências do Perfil também acompanham a conta na nuvem.
  function normalizeProfileSettings(raw = {}, base = {}) {
    const source = raw && typeof raw === 'object' ? raw : {};
    const local = base && typeof base === 'object' ? base : {};
    const remoteFeatures = source.featureSettings && typeof source.featureSettings === 'object'
      ? source.featureSettings
      : {};
    const localFeatures = local.featureSettings && typeof local.featureSettings === 'object'
      ? local.featureSettings
      : {};

    const merged = {
      featureSettings: normalizeFeatureSettings({ ...localFeatures, ...remoteFeatures }),
      financialCycleStartDay: Number.isFinite(Number(local.financialCycleStartDay))
        ? Math.min(28, Math.max(1, Number(local.financialCycleStartDay)))
        : 1
    };

    if (Object.prototype.hasOwnProperty.call(source, 'financialCycleStartDay')) {
      const remoteDay = Number(source.financialCycleStartDay);
      if (Number.isFinite(remoteDay) && remoteDay >= 1 && remoteDay <= 28) {
        merged.financialCycleStartDay = Math.min(28, Math.max(1, remoteDay));
      }
    }

    return merged;
  }

  async function loadProfileSettingsFromCloud() {
    if (!currentUser) return;
    try {
      const snap = await docRef().get();
      if (!snap.exists) return;

      const data = snap.data() || {};
      if (!data.profileSettings || typeof data.profileSettings !== 'object') {
        // V19-20: conta antiga ainda sem preferências de Perfil na nuvem.
        // Mantém as preferências locais para não sobrescrever configurações válidas.
        return;
      }

      const local = {
        featureSettings: normalizeFeatureSettings(featureSettings || {}),
        financialCycleStartDay: getFinancialCycleStartDay()
      };

      const remote = normalizeProfileSettings(data.profileSettings, local);
      featureSettings = remote.featureSettings;
      persistFeatureSettings();

      localStorage.setItem(
        FINANCIAL_CYCLE_STORAGE_KEY,
        String(remote.financialCycleStartDay)
      );

      const cycleInput = document.getElementById('inputFinancialCycleDay');
      if (cycleInput) cycleInput.value = remote.financialCycleStartDay;
    } catch (err) {
      console.warn('[Perfil] Preferências remotas indisponíveis:', err);
    }
  }

  async function persistProfileSettings() {
    if (!currentUser) return;

    const profileSettings = {
      featureSettings: normalizeFeatureSettings(featureSettings),
      financialCycleStartDay: getFinancialCycleStartDay(),
      updatedAt: new Date().toISOString()
    };

    await docRef().set({ profileSettings }, { merge: true });
  }

  function sanitizePushToken(token) {
    return String(token || '').replace(/\//g, '_');
  }

  function setupPushForegroundHandler() {
    if (pushForegroundBound) return;
    if (typeof firebase === 'undefined' || !firebase.messaging || !firebase.messaging.isSupported()) return;
    pushForegroundBound = true;
    firebase.messaging().onMessage(payload => {
      const data = payload && payload.data ? payload.data : {};
      const notice = payload && payload.notification ? payload.notification : {};
      const title = notice.title || data.title || 'Livro-Caixa';
      const body = notice.body || data.body || '';
      navigator.serviceWorker.ready.then(reg => {
        reg.showNotification(title, { body, icon: './icon-192.png', badge: './icon-192.png', tag: data.tag || undefined });
      }).catch(() => {});
    });
  }

  async function setPushNotifications(enabled) {
    const toggle = document.getElementById('featurePushNotifications');
    if (!enabled) {
      featureSettings = normalizeFeatureSettings({ ...featureSettings, pushNotifications: false });
      persistFeatureSettings();
      if (toggle) toggle.checked = false;
      try {
        const savedToken = localStorage.getItem(FCM_TOKEN_KEY);
        if (savedToken && currentUser) await docRef().collection('pushTokens').doc(sanitizePushToken(savedToken)).delete();
        localStorage.removeItem(FCM_TOKEN_KEY);
      } catch (err) { console.error(err); }
      persistProfileSettings().catch(err => console.error(err));
      return;
    }
    const revertPushToggle = () => { setTimeout(() => { if (toggle) toggle.checked = false; }, 300); };
    try {
      if (!('Notification' in window)) throw new Error('Este navegador não suporta notificações.');
      if (typeof firebase === 'undefined' || !firebase.messaging || !firebase.messaging.isSupported()) throw new Error('Notificações push não são suportadas neste navegador.');
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        if (toggle) toggle.checked = false;
        alert('Permissão de notificações não concedida. Ative-a nas configurações do navegador para usar notificações push.');
        return;
      }
      const vapidKey = window.__FCM_VAPID_KEY;
      if (!vapidKey) {
        revertPushToggle();
        alert('Configure a chave VAPID (Web Push) em app.js no campo window.__FCM_VAPID_KEY antes de ativar as notificações push.');
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const token = await firebase.messaging().getToken({ vapidKey, serviceWorkerRegistration: registration });
      if (!token) throw new Error('Não foi possível gerar o token de notificação.');
      localStorage.setItem(FCM_TOKEN_KEY, token);
      if (currentUser) {
        await docRef().collection('pushTokens').doc(sanitizePushToken(token)).set({ token, createdAt: todayISO(), updatedAt: new Date().toISOString() }, { merge: true });
      }
      featureSettings = normalizeFeatureSettings({ ...featureSettings, pushNotifications: true });
      persistFeatureSettings();
      if (toggle) toggle.checked = true;
      setupPushForegroundHandler();
      await persistProfileSettings();
    } catch (err) {
      revertPushToggle();
      featureSettings = normalizeFeatureSettings({ ...featureSettings, pushNotifications: false });
      persistFeatureSettings();
      alert('Não foi possível ativar as notificações push: ' + (err && err.message ? err.message : String(err)));
    }
  }

  /* =====================================================================
     [JS INDICADORES] BCB SGS + Tesouro Nacional — camada de exibição.

     Consome window.LivroCaixaFinancial (js/domain/financial-client.js) e serve
     apenas três superfícies de leitura: seção do Dashboard, contexto da
     IA e uma linha de referência nos cards de Renda Fixa/Tesouro.

     Regras desta camada:
     - não escreve nem lê o modelo financeiro (saldos, investimentos,
       caixinhas e cartões continuam exatamente os mesmos);
     - cotação de cripto continua exclusiva do CoinGecko;
     - não envia token: /financial é rota pública do Worker.

     Persistência: snapshot no documento raiz, campo aditivo
     "financialIndicators" gravado com { merge: true } — mesmo padrão de
     profileSettings. Campo ausente ou inválido em conta antiga não
     quebra nada (sem indicadores até a próxima busca) e versões antigas
     do app simplesmente ignoram o campo.
     ===================================================================== */
  let FINANCIAL_INDICATORS_DOC_FIELD = 'financialIndicators';

  let financialIndicatorsPersistedJson = '';

  let financialIndicatorsOwnerUid = '';

  let financialIndicatorsWarnedNoClient = false;

  let financialIndicatorsLastError = '';


  function financialIndicatorsClient() {
    const client = window.LivroCaixaFinancial;
    return client && typeof client.getIndicators === 'function' ? client : null;
  }

  function financialIndicatorsState() {
    const client = financialIndicatorsClient();
    if (!client) return null;
    const snapshot = typeof client.getSnapshot === 'function' ? client.getSnapshot() : null;
    if (!snapshot || !snapshot.indicators || !Object.keys(snapshot.indicators).length) return null;
    const state = typeof client.getState === 'function' ? client.getState() : {};
    return {
      indicators: snapshot.indicators,
      fetchedAt: snapshot.fetchedAt || '',
      status: state.status || 'ready',
      errors: Array.isArray(state.lastErrors) ? state.lastErrors : []
    };
  }

  function financialIndicatorsSnapshot() {
    const info = financialIndicatorsState();
    return info ? info.indicators : null;
  }

  function formatIndicatorDate(iso) {
    return typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : '';
  }

  function formatIndicatorMonth(iso) {
    return typeof iso === 'string' && /^\d{4}-\d{2}/.test(iso) ? iso.slice(0, 7).split('-').reverse().join('/') : '';
  }

  function formatIndicatorPercent(value, digits) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '—';
    return `${n.toFixed(digits).replace('.', ',')}%`;
  }

  async function loadFinancialIndicatorsFromCloud() {
    const client = financialIndicatorsClient();
    if (!client || !currentUser) return null;
    try {
      /* Troca de conta no mesmo aparelho: o snapshot anterior é de outra
         pessoa e não pode ser reaproveitado nem persistido por engano. */
      if (financialIndicatorsOwnerUid && financialIndicatorsOwnerUid !== currentUser.uid) {
        if (typeof client.forget === 'function') client.forget();
        financialIndicatorsPersistedJson = '';
      }
      financialIndicatorsOwnerUid = currentUser.uid;

      const snap = await docRef().get();
      if (!currentUser) return null;
      const raw = snap && snap.exists ? snap.data()?.[FINANCIAL_INDICATORS_DOC_FIELD] : null;
      const restored = typeof client.restoreFromPersisted === 'function'
        ? client.restoreFromPersisted(raw)
        : null;
      if (restored) financialIndicatorsPersistedJson = JSON.stringify(restored);
      return restored;
    } catch (err) {
      /* Offline ou leitura negada: segue sem cache remoto — a busca
         abaixo recria os indicadores em memória. */
      return null;
    }
  }

  async function persistFinancialIndicators() {
    const client = financialIndicatorsClient();
    if (!client || !currentUser) return false;

    let payload = null;
    try {
      payload = typeof client.snapshotToPersist === 'function' ? client.snapshotToPersist() : null;
    } catch (err) {
      return false;
    }
    if (!payload) return false;

    const json = JSON.stringify(payload);
    if (json === financialIndicatorsPersistedJson) return true;

    try {
      await docRef().set({ [FINANCIAL_INDICATORS_DOC_FIELD]: payload }, { merge: true });
      financialIndicatorsPersistedJson = json;
      return true;
    } catch (err) {
      console.warn('[Livro-Caixa] Indicadores não persistidos:', err?.code || err?.message || err);
      return false;
    }
  }

  /* Busca pública (sem login), mas só faz sentido com a tela pronta.
     O TTL do adaptador (6 h) impede nova leva de chamadas ao reabrir. */
  async function refreshFinancialIndicators(options = {}) {
    try {
      const client = financialIndicatorsClient();
      if (!client) {
        if (!financialIndicatorsWarnedNoClient) {
          financialIndicatorsWarnedNoClient = true;
          financialIndicatorsLastError = 'script_ausente';
          console.warn('[Livro-Caixa] Adaptador de indicadores não encontrado (js/domain/financial-client.js).');
          renderIndicatorsSection();
        }
        return null;
      }

      const before = JSON.stringify(financialIndicatorsSnapshot());
      const snapshot = await client.getIndicators({ force: options.force === true });
      financialIndicatorsLastError = '';
      if (!snapshot) {
        renderIndicatorsSection();
        return null;
      }

      if (firstLoadDone && JSON.stringify(financialIndicatorsSnapshot()) !== before) render();
      await persistFinancialIndicators();
      return snapshot;
    } catch (err) {
      /* Camada de exibição: falha aqui nunca pode derrubar a tela — mas
         fica registrada para o usuário conseguir enxergar o motivo. */
      const code = (err && err.code) || (err && err.name) || 'erro';
      financialIndicatorsLastError = String(code);
      console.warn('[Livro-Caixa] Indicadores indisponíveis:', code, (err && err.message) || '');
      renderIndicatorsSection();
      return null;
    } finally {
      renderAiIndicatorsStatus();
    }
  }

  /* Repinta só o Dashboard (e só quando ele está na tela), para o aviso de
     indisponibilidade aparecer sem depender de outra ação do usuário. */
  function renderIndicatorsSection() {
    if (!firstLoadDone || typeof currentTab === 'undefined' || currentTab !== 'dash') return;
    try {
      render();
    } catch (err) {
      console.warn('[Livro-Caixa] Repaint do Dashboard falhou:', err?.message || err);
    }
  }

  /* Chip no cabeçalho do chat da LIA: diz quais indicadores externos estão
     faltando, para a recusa de simulação não parecer misteriosa. */
  function renderAiIndicatorsStatus() {
    const el = document.querySelector('[data-ai-indicators]');
    if (!el) return;
    try {
      const info = financialIndicatorsState();
      const ind = info && info.indicators ? info.indicators : {};
      const names = { cdi: 'CDI', selic: 'Selic', ipca: 'IPCA', tesouro: 'Tesouro' };
      const missing = ['cdi', 'selic', 'ipca', 'tesouro'].filter((key) => !ind[key]);
      if (!missing.length) {
        el.hidden = true;
        el.textContent = '';
        return;
      }
      el.hidden = false;
      el.textContent = `Indicadores indisponíveis: ${missing.map((key) => names[key]).join(', ')}. Simulações da LIA com essas referências podem ficar limitadas até a consulta voltar.`;
    } catch (err) { /* chip é informativo; falha aqui não pode derrubar o refresh */ }
  }

  /* --- superfície 1: seção do Dashboard (somente leitura) --- */
  function renderDashIndicators() {
    const info = financialIndicatorsState();
    if (!info) return renderDashIndicatorsUnavailable();
    const ind = info.indicators;
    const rows = [];
    const add = (label, value, detail, icon) => rows.push(dashHealthMetric(label, value, 'neutral', detail, null, icon));

    if (ind.selic) {
      add('Selic (ao dia)', formatIndicatorPercent(ind.selic.value, 4),
        `Último valor apurado em ${formatIndicatorDate(ind.selic.date)}`, '％');
    }
    if (ind.cdi) {
      add('CDI (ao dia)', formatIndicatorPercent(ind.cdi.value, 4),
        `Último valor apurado em ${formatIndicatorDate(ind.cdi.date)}`, '％');
    }
    if (ind.ipca) {
      add('IPCA (mês)', formatIndicatorPercent(ind.ipca.value, 2),
        `Variação de ${formatIndicatorMonth(ind.ipca.date)}`, '％');
    }
    if (ind.tesouro && Array.isArray(ind.tesouro.titles)) {
      add('Tesouro Direto', `${ind.tesouro.titles.length} títulos`,
        `Taxas e preços do dia ${formatIndicatorDate(ind.tesouro.date)}`, '▤');
    }
    if (!rows.length) return '';

    const rowsHtml = rows.map(metric => `
      <div class="dash-metric">
        <div class="dash-metric-icon ${metric.tone}" aria-hidden="true">${metric.icon || ''}</div>
        <div class="dash-metric-content">
          <small>${escapeHTML(metric.label)}</small>
          <strong class="dash-metric-value ${metric.tone}">${escapeHTML(metric.value)}</strong>
          <span class="dash-metric-note">${escapeHTML(metric.detail)}</span>
        </div>
      </div>`).join('');

    const meta = info.fetchedAt
      ? `Atualizado em ${formatIndicatorDate(String(info.fetchedAt).slice(0, 10))}`
      : '';
    const missing = ['selic', 'cdi', 'ipca', 'tesouro'].filter(key => !ind[key]);
    const missingNote = missing.length
      ? `<p class="dashboard-footnote">Indicador(es) indisponível(is) no momento: ${escapeHTML(missing.join(', '))}. O app mantém o último valor conhecido.</p>`
      : '';

    return `
      <section class="dash-section dash-indicators-section" aria-label="Indicadores do mercado">
        ${dashSectionHead('08', 'Indicadores do mercado', 'Banco Central (SGS) e Tesouro Nacional — referência externa.', meta)}
        <div class="dash-metrics">${rowsHtml}</div>
        ${missingNote}
        <p class="dashboard-footnote">Fonte: BCB SGS e Tesouro Transparente, consultados pelo Worker do Livro-Caixa. Valores de referência; nenhum saldo seu é calculado a partir deles.</p>
      </section>`;
  }

  /* Sem snapshot a seção não some em silêncio: quando houve falha
     registrada, ela aparece dizendo o que travou. Nada de dado inventado. */
  function renderDashIndicatorsUnavailable() {
    const client = financialIndicatorsClient();
    const state = client && typeof client.getState === 'function' ? client.getState() : {};
    const codes = [];
    if (financialIndicatorsLastError) codes.push(financialIndicatorsLastError);
    (Array.isArray(state.lastErrors) ? state.lastErrors : []).forEach(err => {
      const code = err && err.code;
      if (code && !codes.includes(code)) codes.push(code);
    });
    if (!codes.length && state.status !== 'error') return '';

    const detail = codes.length ? ` (código: ${escapeHTML(codes.join(', '))})` : '';
    return `
      <section class="dash-section dash-indicators-section" aria-label="Indicadores do mercado">
        ${dashSectionHead('08', 'Indicadores do mercado', 'Banco Central (SGS) e Tesouro Nacional — referência externa.', 'indisponível')}
        <p class="dashboard-footnote">Os indicadores externos não puderam ser consultados agora${detail}. Nada dos seus dados foi afetado: saldos, lançamentos e cálculos continuam locais. A seção volta sozinha quando a consulta funcionar.</p>
      </section>`;
  }

  /* --- superfície 2: cards de Renda Fixa/Tesouro (só leitura) --- */
  function normalizeIndicatorKey(text) {
    return String(text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function matchTesouroTitle(inv, tesouro) {
    if (!inv || !tesouro || !Array.isArray(tesouro.titles)) return null;
    const keys = [normalizeIndicatorKey(inv.alias), normalizeIndicatorKey(inv.name)]
      .filter(key => key.length >= 5);
    if (!keys.length) return null;

    /* O CSV separa "Tipo Titulo" de "Data Vencimento": o mesmo tipo
       (ex.: "Tesouro Selic") tem vários vencimentos e alguns tipos se
       contêm ("Tesouro Prefixado" e "… com Juros Semestrais"). Sem o
       vencimento do investimento o par seria ambíguo — nesse caso nada é
       exibido, em vez de apontar taxa/PU do título errado. */
    const due = typeof inv.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(inv.dueDate)
      ? inv.dueDate
      : '';
    if (!due) return null;

    const candidates = tesouro.titles.filter(title => {
      if (!title || title.maturity !== due) return false;
      const name = normalizeIndicatorKey(title.name);
      if (!name) return false;
      return keys.some(key => name === key
        || key.startsWith(`${name} `)
        || name.startsWith(`${key} `)
        || name.includes(key));
    });

    if (!candidates.length) return null;
    if (candidates.length === 1) return candidates[0];

    /* Mesmo vencimento em duas variantes do tipo (ex.: "Tesouro Prefixado"
       e "… com Juros Semestrais" em 2027-01-01): fica o que o próprio
       investimento nomeia; empate vira "não mostra", nunca chute. */
    const wantsSemiannual = keys.some(key => key.includes('juros') || key.includes('semestrais'));
    const pool = candidates.filter(title => {
      const name = normalizeIndicatorKey(title.name);
      const semiannual = name.includes('juros') || name.includes('semestrais');
      return wantsSemiannual ? semiannual : !semiannual;
    });
    if (pool.length === 1) return pool[0];
    if (pool.length > 1) {
      const exact = pool.filter(title => keys.includes(normalizeIndicatorKey(title.name)));
      return exact.length === 1 ? exact[0] : null;
    }
    return null;
  }

  function investmentReferenceHTML(inv) {
    if (!inv || (inv.type !== 'Renda Fixa' && inv.type !== 'Tesouro')) return '';
    const ind = financialIndicatorsSnapshot();
    if (!ind) return '';

    const parts = [];
    if (ind.selic) parts.push(`Selic ${formatIndicatorPercent(ind.selic.value, 4)}`);
    if (ind.cdi) parts.push(`CDI ${formatIndicatorPercent(ind.cdi.value, 4)}`);

    const title = matchTesouroTitle(inv, ind.tesouro);
    if (title) {
      parts.push(`${title.name}: taxa ${formatIndicatorPercent(title.purchaseRate, 2)} · PU ${fmt(title.purchasePrice)}`);
    }

    if (!parts.length) return '';
    return `<span title="Referência externa (BCB/Tesouro), não altera este saldo">Ref.: ${escapeHTML(parts.join(' · '))}</span>`;
  }
  let pinUnlocked;
let biometricAuthInProgress = false;

  let lastPinActivity = {};

  function localPinKey() { return `livrocaixa-local-pin-${currentUser?.uid || 'anonymous'}`; }
  function getLocalPinRecord() {
    let raw;
    try {
      raw = localStorage.getItem(localPinKey());
    } catch (err) {
      return { exists: true, valid: false, error: 'storage_unavailable', record: null };
    }
    if (window.PinProtection && typeof window.PinProtection.classifyPinRecord === 'function') {
      return window.PinProtection.classifyPinRecord(raw);
    }
    // Fallback: mesma lógica, mínima. Mantida para ambientes sem o módulo.
    if (raw === null) return { exists: false, valid: false, error: 'no_record', record: null };
    try {
      const record = JSON.parse(raw);
      if (record === null) return { exists: true, valid: false, error: 'json_null', record: null };
      if (typeof record !== 'object') return { exists: true, valid: false, error: 'json_type_invalid', record: null };
      if (record.version === 2 && record.algorithm === 'PBKDF2-SHA256') {
        const valid = Number.isInteger(record.iterations) && record.iterations >= 100000 && record.iterations <= 2000000
          && typeof record.salt === 'string' && /^[0-9a-f]{32}$/i.test(record.salt)
          && typeof record.hash === 'string' && /^[0-9a-f]{64}$/i.test(record.hash);
        return valid
          ? { exists: true, valid: true, error: null, format: 'pbkdf2', record }
          : { exists: true, valid: false, error: 'pbkdf2_record_invalid', record };
      }
      if (record.version == null && record.algorithm == null && typeof record.hash === 'string' && /^[0-9a-f]{64}$/i.test(record.hash)) {
        return { exists: true, valid: true, error: null, format: 'legacy-sha256', record };
      }
      return { exists: true, valid: false, error: 'hash_missing_or_invalid', record };
    } catch (err) {
      return { exists: true, valid: false, error: 'parse_error', record: null };
    }
  }
  function validLocalPin(pin) { return /^\d{4,8}$/.test(String(pin || '')); }
  async function saveLocalPin(pin) {
    if (!validLocalPin(pin)) throw new Error('O PIN deve ter entre 4 e 8 dígitos.');
    const sessionUid = currentUser?.uid;
    if (!sessionUid) throw new Error('Faça login antes de configurar o PIN.');
    try {
      const existing = getLocalPinRecord();
      if (existing.exists) {
        throw new Error(existing.valid
          ? 'Já existe um PIN cadastrado neste dispositivo. Use Alterar PIN.'
          : 'Existe um registro de PIN inválido. Recupere a proteção local antes de cadastrar outro.');
      }
      const credentials = await window.PinProtection.createPinRecord(pin);
      if (!currentUser?.uid || currentUser.uid !== sessionUid) throw new Error('A conta foi alterada durante a operação. Tente novamente.');
      localStorage.setItem(localPinKey(), JSON.stringify({
        ...credentials,
        createdAt: new Date().toISOString(),
        uid: sessionUid
      }));
      pinUnlocked = true;
      markPinActivity();
    } catch (err) {
      throw new Error('Não foi possível salvar o PIN: ' + err.message);
    }
  }
  async function changeLocalPin(pin) {
    if (!validLocalPin(pin)) throw new Error('O PIN deve ter entre 4 e 8 dígitos.');
    const sessionUid = currentUser?.uid;
    if (!sessionUid) throw new Error('Faça login antes de alterar o PIN.');
    const existing = getLocalPinRecord();
    if (!existing.exists || !existing.valid) throw new Error('Não foi possível confirmar o PIN atual. Redefina a proteção local.');
    const credentials = await window.PinProtection.createPinRecord(pin);
    if (!currentUser?.uid || currentUser.uid !== sessionUid) throw new Error('A conta foi alterada durante a operação. Tente novamente.');
    try {
      localStorage.setItem(localPinKey(), JSON.stringify({
        ...existing.record,
        ...credentials,
        uid: sessionUid,
        updatedAt: new Date().toISOString()
      }));
      pinUnlocked = true;
      markPinActivity();
    } catch (err) {
      throw new Error('Não foi possível alterar o PIN: ' + err.message);
    }
  }
  async function removeLocalPin() {
    localStorage.removeItem(localPinKey());
    try {
      await removeBiometric();
    } finally {
      pinUnlocked = true;
      hidePinOverlay();
      clearPinActivity();
    }
  }
  function hasLocalPin() { const r = getLocalPinRecord(); return r.exists && r.valid; }
  function biometricKey() { return `livrocaixa-webauthn-${currentUser?.uid || 'anonymous'}`; }
function getBiometricRecord() {
  try { 
    const record = JSON.parse(localStorage.getItem(biometricKey()) || 'null');
    // Isolamento por usuário: se o registro pertencer a outro usuário, retornar null
    if (record && record.uid && record.uid !== currentUser?.uid) return null;
    return record; 
  } catch (e) { return null; }
}
function hasBiometric() {
  const rec = getBiometricRecord();
  return Boolean(rec && rec.credentialId && rec.uid === currentUser?.uid);
}
  function bufferToBase64Url(buffer) {
    const bytes = new Uint8Array(buffer);
    let str = '';
    bytes.forEach(b => { str += String.fromCharCode(b); });
    return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }
  function base64UrlToBuffer(value) {
    const pad = '='.repeat((4 - (value.length % 4)) % 4);
    const base64 = (value + pad).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes.buffer;
  }
  function supportsWebAuthn() {
    if (typeof window === 'undefined') return false;
    if (!window.PublicKeyCredential) return false;
    if (typeof navigator.credentials?.create !== 'function') return false;
    // A API WebAuthn (navigator.credentials.create/get) está disponível.
    // A verificação de autenticador de plataforma (isUserVerifyingPlatformAuthenticatorAvailable)
    // retorna uma Promise e nao pode ser usada diretamente em condicao booleana sem async/await.
    // Consumidores que necessitam verificar a disponibilidade do autenticador devem fazer
    // uma chamada assíncrona separada. Esta funcao apenas confirma o suporte basico da API.
    return true;
  }
  async function webauthnIdToken() {
    if (!currentUser || typeof currentUser.getIdToken !== 'function') {
      throw new Error('Sessão inválida. Faça login novamente.');
    }
    return currentUser.getIdToken();
  }

  async function registerBiometric() {
    if (!currentUser) throw new Error('Faça login antes de ativar a biometria.');
    if (!hasLocalPin()) throw new Error('Ative um PIN local antes de vincular a biometria.');
    if (!supportsWebAuthn()) throw new Error('Este aparelho/navegador não oferece biometria via WebAuthn.');
    const client = window.LivroCaixaWebAuthn;
    if (!client || typeof client.register !== 'function' || !client.isConfigured()) {
      throw new Error('Validação biométrica no servidor não está configurada neste ambiente.');
    }
    const sessionUid = currentUser.uid;
    const idToken = await webauthnIdToken();
    const result = await client.register({ idToken });
    if (!currentUser?.uid || currentUser.uid !== sessionUid) throw new Error('A sessão foi encerrada ou alterada durante o registro biométrico.');
    const credentialId = result && result.credentialId;
    if (!credentialId) throw new Error('O servidor não confirmou o cadastro biométrico.');
    try {
      localStorage.setItem(biometricKey(), JSON.stringify({ credentialId, createdAt: new Date().toISOString(), uid: sessionUid, serverValidated: true }));
    } catch (err) {
      throw new Error('Biometria cadastrada no servidor, mas não foi possível salvar o vínculo local: ' + err.message);
    }
    return true;
  }

  async function removeBiometric() {
    const rec = getBiometricRecord();
    const client = window.LivroCaixaWebAuthn;
    let serverError = null;
    if (rec && rec.credentialId && client && typeof client.removeCredential === 'function' && client.isConfigured() && currentUser) {
      try {
        const idToken = await webauthnIdToken();
        await client.removeCredential({ idToken, credentialId: rec.credentialId });
      } catch (err) {
        serverError = err;
      }
    }
    localStorage.removeItem(biometricKey());
    if (serverError) throw serverError;
  }
  function sanitizePinInput(value) {
    return String(value || '').replace(/\D/g, '').slice(0, 8);
  }
  async function attemptPinUnlock({ showIncomplete = false } = {}) {
    const input = document.getElementById('pinUnlockInput');
    const error = document.getElementById('pinUnlockError');
    if (!input) return false;

    const pin = sanitizePinInput(input.value);
    if (pin !== input.value) input.value = pin;
    if (pin.length < 4) {
      if (showIncomplete && error) error.textContent = 'O PIN deve ter entre 4 e 8 dígitos.';
      return false;
    }

    const ok = await unlockWithLocalPin(pin);
    if (ok) {
      input.value = '';
      if (error) error.textContent = '';
      return true;
    }

    if (pin.length >= 8) {
      if (error) error.textContent = 'PIN incorreto.';
      input.value = '';
      input.focus();
    }
    return false;
  }
  async function unlockWithBiometric() {
    if (!currentUser?.uid) return false;
    const sessionUid = currentUser.uid;
    if (!hasBiometric() || !supportsWebAuthn()) return false;
    const client = window.LivroCaixaWebAuthn;
    if (!client || typeof client.authenticate !== 'function' || !client.isConfigured()) {
      throw new Error('Validação biométrica no servidor não está configurada neste ambiente.');
    }
    const idToken = await webauthnIdToken();
    const result = await client.authenticate({ idToken });
    if (!result || result.ok !== true) return false;
    if (!currentUser?.uid || currentUser.uid !== sessionUid) return false;
    pinUnlocked = true;
    hidePinOverlay();
    return true;
  }
  async function tryBiometricUnlockOnShow() {
    const btn = document.getElementById('btnBiometricUnlock');
    const pinInput = document.getElementById('pinUnlockInput');
    const error = document.getElementById('pinUnlockError');

    const canBio = hasBiometric() && supportsWebAuthn();
    if (btn) btn.hidden = !canBio;
    if (!canBio) { pinInput?.focus(); biometricAuthInProgress = false; return; }

    if (error) error.textContent = 'Aguarde a verificação no dispositivo…';
    try {
      const ok = await unlockWithBiometric();
      if (!ok) {
        if (error) error.textContent = 'Falha na verificação. Use o PIN.';
        pinInput?.focus();
      }
    } catch (err) {
      if (error) error.textContent = 'Biometria cancelada ou indisponível. Use o PIN.';
      pinInput?.focus();
    }
    biometricAuthInProgress = false;
  }

  let pinOverlayPreviousFocus = null;

  function setRestOfAppInert(active) {
    const targets = document.querySelectorAll('body > *:not(#pinOverlay):not(script):not(style)');
    targets.forEach(el => {
      if (active) {
        el.setAttribute('inert', '');
        el.setAttribute('aria-hidden', 'true');
      } else {
        el.removeAttribute('inert');
        el.removeAttribute('aria-hidden');
      }
    });
  }

  function trapPinFocus(event) {
    const overlay = document.getElementById('pinOverlay');
    if (!overlay || overlay.classList.contains('hidden')) return;
    if (event.key !== 'Tab') return;
    const focusable = Array.from(overlay.querySelectorAll('button:not([hidden]), input:not([hidden]), [href]')).filter(el => el.offsetParent !== null || el === document.activeElement);
    if (!focusable.length) { event.preventDefault(); return; }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!overlay.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
      return;
    }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function restorePinFocus() {
    const prev = pinOverlayPreviousFocus;
    pinOverlayPreviousFocus = null;
    if (prev && document.contains(prev) && typeof prev.focus === 'function') {
      try { prev.focus(); } catch (err) {}
    }
  }

  function showPinOverlay() {
    if (!currentUser || pinUnlocked || biometricAuthInProgress) return;
    biometricAuthInProgress = true;
    const overlay = document.getElementById('pinOverlay');
    // Guardar o elemento com foco antes de mostrar o modal
    if (document.activeElement && document.activeElement !== document.body && !overlay?.contains(document.activeElement)) {
      pinOverlayPreviousFocus = document.activeElement;
    } else {
      pinOverlayPreviousFocus = null;
    }
    overlay?.classList.remove('hidden');
    overlay?.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-pin-locked');
    setRestOfAppInert(true);
    document.addEventListener('keydown', trapPinFocus, true);
    const pinRecord = getLocalPinRecord();
    const pinInput = document.getElementById('pinUnlockInput');
    const unlockBtn = document.getElementById('btnPinUnlock');
    const resetBtn = document.getElementById('btnResetLocalProtection');
    const pinError = document.getElementById('pinUnlockError');
    const invalidRecord = pinRecord.exists && !pinRecord.valid;
    if (pinInput) pinInput.hidden = invalidRecord;
    if (unlockBtn) unlockBtn.hidden = invalidRecord;
    if (resetBtn) resetBtn.hidden = !invalidRecord;
    if (pinError && invalidRecord) pinError.textContent = 'O registro de proteção local está corrompido ou indisponível. Redefina a proteção para continuar; sua conta continuará protegida pelo login.';
    const bioBtn = document.getElementById('btnBiometricUnlock');
    if (bioBtn) bioBtn.hidden = invalidRecord || !(hasBiometric() && supportsWebAuthn());
    if (invalidRecord) {
      resetBtn?.focus();
      biometricAuthInProgress = false;
      return;
    }
    if (hasBiometric() && supportsWebAuthn()) {
      setTimeout(tryBiometricUnlockOnShow, 50);
      return;
    }
    setTimeout(() => { document.getElementById('pinUnlockInput')?.focus(); biometricAuthInProgress = false; }, 0);
  }
  function hidePinOverlay() {
    markPinActivity();
    biometricAuthInProgress = false;
    const overlay = document.getElementById('pinOverlay');
    overlay?.classList.add('hidden');
    overlay?.setAttribute('aria-hidden', 'true');
    const pinInput = document.getElementById('pinUnlockInput');
    const unlockBtn = document.getElementById('btnPinUnlock');
    const resetBtn = document.getElementById('btnResetLocalProtection');
    if (pinInput) pinInput.hidden = false;
    if (unlockBtn) unlockBtn.hidden = false;
    if (resetBtn) resetBtn.hidden = true;
    document.body.classList.remove('is-pin-locked');
    setRestOfAppInert(false);
    document.removeEventListener('keydown', trapPinFocus, true);
    restorePinFocus();
  }
  async function unlockWithLocalPin(pin) {
    const sessionUid = currentUser?.uid;
    const r = getLocalPinRecord();
    if (!r.exists || !r.valid || !sessionUid) return false;
    const verification = await window.PinProtection.verifyPinRecord(pin, r.record);
    if (!currentUser?.uid || currentUser.uid !== sessionUid) return false;
    if (!verification.valid) return false;
    // Evita desbloqueio/migração com uma cópia antiga se o PIN foi alterado
    // enquanto o PBKDF2 estava sendo calculado.
    const latest = getLocalPinRecord();
    if (!latest.valid || latest.format !== r.format
        || JSON.stringify(latest.record) !== JSON.stringify(r.record)) return false;
    if (verification.needsRehash && verification.upgradedRecord) {
      try {
        localStorage.setItem(localPinKey(), JSON.stringify({
          ...r.record,
          ...verification.upgradedRecord,
          uid: sessionUid,
          migratedAt: new Date().toISOString()
        }));
      } catch (err) {
        // A validação do PIN já foi concluída. Falha de persistência não deve
        // bloquear o usuário; a migração será tentada no próximo desbloqueio.
        console.warn('Não foi possível persistir a migração do PIN legado.', err);
      }
    }
    pinUnlocked = true;
    markPinActivity();
    hidePinOverlay();
    return true;
  }
  function pinGraceMs() { const m = Number(featureSettings.lockGraceMinutes); return Number.isFinite(m) && m > 0 ? Math.round(m) * 60000 : 0; }
  function markPinActivity() { if (currentUser?.uid) lastPinActivity[currentUser.uid] = Date.now(); else lastPinActivity = {} }
  function persistPinActivity() { try { if (pinUnlocked && hasLocalPin() && featureSettings.lockOnOpen !== false) { const stamp = currentUser?.uid && lastPinActivity[currentUser.uid] ? lastPinActivity[currentUser.uid] : Date.now(); sessionStorage.setItem('livrocaixa-pin-grace-' + (currentUser?.uid || 'global'), String(stamp)); } } catch (err) {} }
  function clearPinActivity() { lastPinActivity = {}; try { sessionStorage.removeItem('livrocaixa-pin-grace-' + (currentUser?.uid || 'global')); } catch (err) {} }
  function lockPinNow() { pinUnlocked = false; clearPinActivity(); showPinOverlay(); }
function checkLocalPinLock() {
    // Se ainda não inicializou, não tomar decisões de bloqueio
    if (window.initialisationState === 'loading') {
      // O início do ciclo de vida resolve a inicialização; nao usar setTimeout como garantia
      return;
    }

    const result = getLocalPinRecord();

    // Caso 1: Nenhum registro de PIN existe (PIN não configurado)
    if (!result.exists) {
        // Sem PIN cadastrado não há bloqueio efetivo.
        pinUnlocked = true;
        hidePinOverlay();
        clearPinActivity();
        return;
    }

    // Caso 2: Registro de PIN existe, mas está corrompido ou inválido (hash ausente/errado)
    if (!result.valid) {
        // Registro corrompido/indisponível: manter o app bloqueado e oferecer
        // recuperação explícita da proteção local após autenticação da conta.
        lockPinNow();
        return;
    }

    // Caso 3: PIN válido configurado - verificar grace period
    const grace = pinGraceMs();
    const key = 'livrocaixa-pin-grace-' + (currentUser?.uid || 'global');
    let saved = 0;
    try { saved = Number(sessionStorage.getItem(key)) || 0; } catch (err) {}
    const decision = (window.PinProtection && typeof window.PinProtection.evaluateLock === 'function')
      ? window.PinProtection.evaluateLock({ recordResult: result, lockOnOpen: featureSettings.lockOnOpen, graceMs: grace, lastPinActivity: saved, now: Date.now() })
      : { pinUnlocked: grace > 0 && saved > 0 && Date.now() - saved < grace };
    if (decision.pinUnlocked) {
        pinUnlocked = true;
        lastPinActivity = currentUser?.uid ? { [currentUser.uid]: saved } : {};
        return;
    }
    lockPinNow();
}

  function budgetFor(categoryId, cycleKey = currentFinancialCycleKey()) {
    const allowedMonths = new Set([cycleKey]);
    if (typeof currentMonthYM === 'function') allowedMonths.add(currentMonthYM());
    const matches = budgets.filter(item => item.categoryId === categoryId && allowedMonths.has(item.month));
    if (!matches.length) return null;
    const exact = matches.filter(item => item.month === cycleKey);
    const candidates = exact.length ? exact : matches;
    return candidates.reduce((latest, item) => (!latest || new Date(item.updatedAt || 0) > new Date(latest.updatedAt || 0)) ? item : latest, null);
  }
  function budgetSpent(categoryId, cycleKey = currentFinancialCycleKey()) {
    const { start, end } = financialCycleRangeForKey(cycleKey);
    return entries.filter(entry => entry.type === 'out' && entry.category === categoryId && entry.date >= start && entry.date <= end).reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
  }
  function renderInicioBudgets(precomputed = null) {
    const host = document.getElementById('inicioBudgets');
    if (!host) return;
    const result = precomputed || (typeof dashBudgetRows === 'function' ? dashBudgetRows() : { cycle: currentFinancialCycleKey(), rows: [] });
    const cycle = result && result.cycle ? result.cycle : currentFinancialCycleKey();
    const cycleHost = document.getElementById('inicioBudgetCycle');
    if (cycleHost) cycleHost.textContent = typeof formatMonthLabel === 'function' ? formatMonthLabel(cycle) : cycle;
    const rows = Array.isArray(result && result.rows) ? result.rows : [];
    const planned = rows.reduce((sum, row) => sum + Math.max(0, Number(row.planned) || 0), 0);
    const spent = rows.reduce((sum, row) => sum + Math.max(0, Number(row.spent) || 0), 0);
    const rest = planned - spent;
    const rawPct = planned > 0 ? spent / planned * 100 : 0;
    const pct = Number.isFinite(rawPct) ? rawPct : 0;
    const tierFor = value => value >= 100 ? 'excedido' : value >= 80 ? 'atencao' : 'normal';
    const tierRank = { normal: 0, atencao: 1, excedido: 2 };
    const tier = rows.reduce((worst, row) => {
      const rowTier = tierFor(Math.max(0, Number(row.pct) || 0));
      return tierRank[rowTier] > tierRank[worst] ? rowTier : worst;
    }, tierFor(pct));
    const statusLabel = tier === 'excedido' ? 'Limite excedido' : tier === 'atencao' ? 'Atenção' : 'Dentro do limite';
    const percentText = value => `${Math.round(Number.isFinite(value) ? value : 0).toString().replace('-', '−')}%`;
    const pctText = planned > 0 ? percentText(pct) : '—';
    const visualPct = Math.max(0, Math.min(100, pct));
    const hasCurrentBudget = Array.isArray(budgets) && budgets.some(item => {
      if (!item || !item.categoryId) return false;
      const selected = budgetFor(item.categoryId);
      return !!selected && selected.id === item.id;
    });
    if (!hasCurrentBudget || planned <= 0) {
      const message = hasCurrentBudget
        ? 'Defina limites para acompanhar seus orçamentos neste ciclo.'
        : 'Você ainda não tem orçamentos cadastrados para este ciclo.';
      host.innerHTML = `<div class="inicio-budget-empty"><p>${message}</p><button type="button" class="inicio-budget-action" data-open-budget>Configurar orçamentos<span class="inicio-budget-chevron" aria-hidden="true"></span></button></div>`;
      host.querySelector('[data-open-budget]')?.addEventListener('click', () => { if (typeof openBudgetModal === 'function') openBudgetModal(); });
      return;
    }
    const priority = row => {
      const value = Number(row.pct) || 0;
      return value >= 100 ? 0 : value >= 80 ? 1 : 2;
    };
    const top = rows.slice().sort((a, b) =>
      priority(a) - priority(b)
      || (Number(b.pct) || 0) - (Number(a.pct) || 0)
      || String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR')
    ).slice(0, 3);
    const categoryHTML = top.map(row => {
      const name = String(row.name || 'Categoria');
      const categoryPlanned = Math.max(0, Number(row.planned) || 0);
      const categorySpent = Math.max(0, Number(row.spent) || 0);
      const categoryPct = categoryPlanned > 0 ? categorySpent / categoryPlanned * 100 : 0;
      const categoryTier = categoryPct >= 100 ? 'excedido' : categoryPct >= 80 ? 'atencao' : 'normal';
      const categoryFlag = categoryTier === 'excedido' ? 'Excedido' : categoryTier === 'atencao' ? 'Atenção' : '';
      const categoryVisual = Math.max(0, Math.min(100, categoryPct));
      return `<div class="inicio-budget-category"><div class="inicio-budget-category-head"><strong>${escapeHTML(name)}</strong><b class="${categoryTier}">${percentText(categoryPct)}</b></div><div class="inicio-budget-track" role="progressbar" aria-label="Utilização de ${escapeHTML(name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(categoryVisual)}" aria-valuetext="${percentText(categoryPct)} do limite"><i class="${categoryTier}" style="width:${categoryVisual.toFixed(2)}%" data-real-percent="${categoryPct.toFixed(2)}"></i></div><div class="inicio-budget-category-values"><span>${fmt(categorySpent)} de ${fmt(categoryPlanned)}</span>${categoryFlag ? `<span class="inicio-budget-flag ${categoryTier}">${categoryFlag}</span>` : ''}</div></div>`;
    }).join('');
    host.innerHTML = `<div class="inicio-budget-summary"><div class="inicio-budget-percent ${tier}"><strong>${pctText}</strong><small>${statusLabel}</small></div><div class="inicio-budget-track" role="progressbar" aria-label="Utilização geral do orçamento" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(visualPct)}" aria-valuetext="${pctText} do limite"><i class="${tier}" style="width:${visualPct.toFixed(2)}%" data-real-percent="${pct.toFixed(2)}"></i></div><div class="inicio-budget-values"><span><small>Utilizado</small><b>${fmt(spent)}</b></span><span><small>Previsto</small><b>${fmt(planned)}</b></span><span><small>Disponível</small><b class="${rest < 0 ? 'negative' : ''}">${fmt(rest)}</b></span></div></div><div class="inicio-budget-divider"></div><div class="inicio-budget-categories">${categoryHTML}</div><div class="inicio-budget-divider"></div><button type="button" class="inicio-budget-action" data-open-budget>Ver todos os orçamentos<span class="inicio-budget-chevron" aria-hidden="true"></span></button>`;
    host.querySelectorAll('[data-open-budget]').forEach(button => button.addEventListener('click', () => { if (typeof openBudgetModal === 'function') openBudgetModal(); }));
  }

  // closeAllPanels: canônico aqui (UI/modais). Deps globais/DOM: closeFilterChoice/closeCategoryPicker,
  // pendingBillLaunch (25-bills), returnToEntryAfterCategory (10-state), window.closeBillDayPanel.
  window.closeAllPanels = function() {
    closeFilterChoice();
    closeCategoryPicker();
    /* Limpa o estado do painel de lançamento de conta; sem isso, cancelar o
       showConfirm interno de launchBill deixava pendingBillLaunch stale. */
    pendingBillLaunch = null;
    /* Painel "compromissos do dia" é um .modal-overlay dinâmico (#bill-day-panel).
       Sem removê-lo aqui, um Escape (handler global em keydown) escondia só o
       .panel.open interno e mantinha o overlay escuro preso na tela — deadlock
       com botão × inacessível, exigindo reload. closeBillDayPanel remove o overlay. */
    window.closeBillDayPanel?.();
    const overlay = document.getElementById('modalOverlay');
    overlay.classList.remove('open');
    document.querySelectorAll('.panel.open, .panel').forEach(p => p.classList.remove('open'));
    returnToEntryAfterCategory = false;

    /* Restaura o foco ao gatilho original somente se ele ainda pertence ao
       documento e continua visível/habilitado. Em logout/teardown, elementos
       removidos ou ocultos não recebem foco. */
    const returnFocus = window.__a11yModalReturnFocus;
    window.__a11yModalReturnFocus = null;
    const authOverlay = document.getElementById('authOverlay');
    const authenticatedUiVisible = !authOverlay || authOverlay.classList.contains('hidden');
    if (authenticatedUiVisible && returnFocus && returnFocus.isConnected && !returnFocus.disabled
      && returnFocus.getClientRects().length > 0
      && !returnFocus.closest('[hidden], [aria-hidden="true"], [inert]')
      && getComputedStyle(returnFocus).visibility !== 'hidden') {
      try { returnFocus.focus({ preventScroll: true }); }
      catch { try { returnFocus.focus(); } catch (_) {} }
    }
  };

  // Fechamento global por clique no backdrop (extraído de 99-init.js)
  document.getElementById('modalOverlay')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeAllPanels();
  });

  function initSingleActionGuard() {
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-single-action="1"]');
      if (!btn) return;
      const now = Date.now();
      const lockedUntil = Number(btn.dataset.actionLockedUntil || 0);
      if (now < lockedUntil) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      btn.dataset.actionLockedUntil = String(now + 1200);
      btn.classList.add('single-action-locked');
      setTimeout(() => {
        if (Number(btn.dataset.actionLockedUntil || 0) <= Date.now()) {
          btn.classList.remove('single-action-locked');
        }
      }, 1250);
    }, true);
  }
  window.initSingleActionGuard = initSingleActionGuard;

  function initViewsListeners() {
    const catChartBreakpoint = window.matchMedia('(max-width: 680px)');
    if (typeof catChartBreakpoint.addEventListener === 'function') {
      catChartBreakpoint.addEventListener('change', () => { if (catChartInstances.out || catChartInstances.in) renderCategorySummary(); });
    } else if (typeof catChartBreakpoint.addListener === 'function') {
      catChartBreakpoint.addListener(() => { if (catChartInstances.out || catChartInstances.in) renderCategorySummary(); });
    }
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || !currentUser) return;
      refreshFinancialIndicators();
    });
  }
  window.initViewsListeners = initViewsListeners;

  function initSearchNotifUI() {
    document.getElementById('btnNotifications')?.addEventListener('click', openNotifications);
    document.getElementById('btnUniversalSearch')?.addEventListener('click', openUniversalSearch);
    document.getElementById('btnOpenMenuPage')?.addEventListener('click', () => window.switchTab('menu'));
    document.querySelector('[data-close-search]')?.addEventListener('click', closeUniversalSearch);
    document.getElementById('universalSearchInput')?.addEventListener('input', event => renderUniversalSearchResults(event.target.value || ''));
    document.getElementById('universalSearchOverlay')?.addEventListener('click', event => { if (event.target.id === 'universalSearchOverlay') closeUniversalSearch(); });
    document.getElementById('universalSearchResults')?.addEventListener('click', event => {
      const item = event.target.closest('[data-search-kind]');
      if (item) universalSearchGo(item.dataset.searchKind, item.dataset.searchId);
    });
    document.querySelector('[data-close-notifications]')?.addEventListener('click', closeNotifications);
    document.getElementById('notificationOverlay')?.addEventListener('click', event => { if (event.target.id === 'notificationOverlay') closeNotifications(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') { closeNotifications(); closeUniversalSearch(); } });
  }
  window.initSearchNotifUI = initSearchNotifUI;

  function initFilterUI() {
    const btnOpenFilters = document.getElementById('btnOpenFilters');
    if (btnOpenFilters) btnOpenFilters.onclick = () => { closeFilterChoice(); openModal('panelFiltros'); };
    document.getElementById('filterBankTrigger').onclick = () => openFilterChoice('bank');
    document.getElementById('filterCategoryTrigger').onclick = () => openFilterChoice('category');
    document.getElementById('filterChoiceClose').onclick = closeFilterChoice;
    document.getElementById('filterChoiceConfirm').onclick = closeFilterChoice;
    document.getElementById('filterChoiceSearch').addEventListener('input', event => { filterChoiceSearchTerm = event.target.value || ''; renderFilterChoiceList(); });
    document.getElementById('fCategoriaTrigger').onclick = () => openCategoryPicker();
    document.getElementById('catPickerClose').onclick = closeCategoryPicker;
    document.getElementById('catPickerSearch').addEventListener('input', event => { catPickerSearchTerm = event.target.value || ''; renderCatPickerList(); });
    document.getElementById('btnApplyFilters').onclick = () => { closeFilterChoice(); refreshFilteredViews(); closeAllPanels(); };

    document.getElementById('btnClearFilters').onclick = () => {
      document.getElementById('filterFlow').value = '';
      document.getElementById('filterDateStart').value = '';
      document.getElementById('filterDateEnd').value = '';
      clearSelectedFilterValues('filterBank');
      clearSelectedFilterValues('filterCategory');
      document.getElementById('filterText').value = '';
      refreshFilterChoiceSummaries();
      if (activeFilterChoice) renderFilterChoiceList();
      refreshFilteredViews();
    };
  }
  window.initFilterUI = initFilterUI;
