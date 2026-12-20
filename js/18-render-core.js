

/* LIVRO-CAIXA · js/18-render-core.js — renderização principal e views (app.js: 2416-4290). Separação por responsabilidade; conteúdo preservado. */

/* Handlers seguros dos grupos de instituição.
   Nunca interpolam o nome da instituição (dado do usuário) em inline-JS ou
   seletores CSS. Recebem o elemento do botão e leem o identificador seguro
   armazenado em data-institution-key (valor escapado no atributo HTML, lido
   de volta via getAttribute). */

function instToggle(btn) {
  const key = btn.getAttribute('data-institution-key') || '';
  toggleInvestmentsInstitutionView(key);
}

function instEdit(btn) {
  const key = btn.getAttribute('data-institution-key') || '';
  editInstitution(btn, key);
}

function editInstitution(btn, key) {
  const article = btn.closest('.institution-card');
  if (!article) { console.error('[instituição] grupo não encontrado', key); return; }
  const h3 = article.querySelector('.institution-card-heading h3');
  const current = h3 ? (h3.textContent || '').trim() : key;
  const raw = prompt('Nova instituição:', current);
  if (raw === null) return;
  const newName = String(raw).trim();
  if (!newName) { alert('Nome não pode ser vazio.'); return; }
  if (newName === current) return;
  if (!Array.isArray(investments)) { console.error('[instituição] coleção não disponível'); return; }
  const matches = investments.filter(inv => inv && normalizeInstitutionKey(inv.institution) === key);
  if (!matches.length) { alert('Nenhum investimento pertencia a essa instituição.'); return; }
  if (!window.confirm('Renomear "' + current + '" para "' + newName + '"?\nIsso alterará ' + matches.length + ' investimento(s) desta instituição.')) return;
  const changed = [];
  for (const inv of investments) {
    if (!inv) continue;
    if (normalizeInstitutionKey(inv.institution) === key) {
      inv.institution = newName;
      changed.push(inv.id);
    }
  }
  window.investments = sortDisplayOrder(investments);
  saveInvestments().then(() => {
    render();
  }).catch(err => { console.error('[instituição] rename persist failed', err); alert('Não foi possível salvar a renomeação. Tente novamente.'); });
}


  /* [JS 08] RENDERIZAÇÃO / VIEWS */
  /* B.1.3.3 — uma instância Chart.js por contexto (Início e strip), para que
     os dois gráficos coexistam sem que um destrua o outro. */
  const patrimonySparklineInstances = { inicio: null, strip: null };
  let investBreakdownChartInstance;

  let PATRIMONY_SPARK_STORAGE_KEY;

  function setInicioEvolutionEmpty(show) {
    const empty = document.getElementById('inicioPatrimonyEvolutionEmpty');
    const box = document.getElementById('patrimonySparkBoxInicio');
    const symbol = document.querySelector('main > .inicio-patrimony-evolution .balance-symbol');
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
    if (tab === 'caixa') return 'strip';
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
  let investTotalExpanded = false;
  let investTotalChartInstance;
  let investTotalActiveSliceIndex = null;
  let investTotalViewMode = 'institution';
  const INVEST_TOTAL_EXPANDED_KEY = 'livro-caixa-invest-total-expanded';
  const INVEST_TOTAL_VIEW_MODE_KEY = 'livro-caixa-invest-total-view-mode';

  function saveInvestTotalExpanded() {
    try {
      localStorage.setItem(INVEST_TOTAL_EXPANDED_KEY, investTotalExpanded ? '1' : '0');
    } catch (_) { /* armazenamento indisponível */ }
  }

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
              x: { display: true, grid: { display: false }, ticks: { color: tickColor, font: { size: 10 } } },
              y: {
                display: true,
                beginAtZero: true,
                grace: '10%',
                border: { display: false },
                grid: { color: gridColor },
                ticks: { color: tickColor, font: { size: 9 }, maxTicksLimit: 4, padding: 6, callback: value => fmt(value) }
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
      ? document.querySelector('main > .inicio-patrimony-evolution .balance-symbol')
      : document.querySelector('#balanceStrip .balance-card.total .balance-symbol');
    const box = context === 'inicio'
      ? document.querySelector('main > .inicio-patrimony-evolution .patrimony-spark-box')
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
      ? document.querySelector('main > .inicio-patrimony-evolution .balance-symbol')
      : document.querySelector('#balanceStrip .balance-card.total .balance-symbol');
    const otherBox = otherContext === 'inicio'
      ? document.querySelector('main > .inicio-patrimony-evolution .patrimony-spark-box')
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

  function toggleInvestTotal() {
    // Alterna entre dois tamanhos de card definidos no CSS (normal 110px / expandido 340px)
    // e mostra/oculta o breakdown de investimentos por instituição abaixo do total.
    investTotalExpanded = !investTotalExpanded;
    saveInvestTotalExpanded();
    const card = document.querySelector('#investBalanceStrip .balance-card.total');
    const symbol = card?.querySelector('.balance-symbol');
    const box = document.getElementById('investTotalBox');
    const btn = document.getElementById('btnExpandInvestTotal');
    if (symbol) {
      symbol.setAttribute('aria-expanded', String(investTotalExpanded));
      symbol.setAttribute('aria-label', investTotalExpanded ? 'Recolher total investido' : 'Expandir total investido');
    }
    if (card) {
      card.classList.toggle('is-expanded', investTotalExpanded);
    }
    if (box) {
      box.classList.toggle('is-collapsed', !investTotalExpanded);
      box.setAttribute('aria-hidden', String(!investTotalExpanded));
      if (investTotalExpanded) {
        renderInvestTotalBox();
      } else {
        if (investTotalChartInstance) {
          try { investTotalChartInstance.destroy(); } catch (_) {}
          investTotalChartInstance = null;
        }
        investTotalActiveSliceIndex = null;
      }
    }
    if (btn) {
      btn.setAttribute('aria-expanded', String(investTotalExpanded));
      btn.textContent = investTotalExpanded ? 'Recolher' : 'Expandir';
    }
  }

  function truncateText(text, maxLength = 28) {
    if (!text) return '';
    const escaped = escapeHTML(text);
    if (escaped.length <= maxLength) return escaped;
    return escaped.slice(0, maxLength - 1) + '…';
  }

  function renderInvestTotalBox() {
    const box = document.getElementById('investTotalBox');
    if (!box) {
      return;
    }
    if (!Array.isArray(investments)) {
      box.innerHTML = '<div style="padding:14px;font-size:12px;color:var(--ink-soft);">Nenhum investimento cadastrado.</div>';
      return;
    }
    if (investments.length === 0) {
      box.innerHTML = '<div style="padding:14px;font-size:12px;color:var(--ink-soft);">Nenhum investimento cadastrado.</div>';
      return;
    }
    const total = totalInvestBalance();
    // Função para calcular valor de um investimento individual
    const investmentValue = (inv) => {
      if (inv.type === 'Renda Fixa') return fixedIncomeCurrentValue(inv);
      let v = Number(inv.value);
      if (!(v >= 0) || (v === 0 && isCryptoType(inv.type) && cryptoCurrentUnits(inv) > 0 && Number(inv.price) > 0)) {
        v = cryptoValueFromUnits(inv.type, cryptoCurrentUnits(inv), inv.price || 0);
      }
      return Number(v) || 0;
    };
    const isAssetView = investTotalViewMode === 'asset';
    // Agrupa por instituição (modo padrão)
    const groups = typeof groupInvestmentsByInstitution === 'function' ? groupInvestmentsByInstitution(investments) : [];
    const groupsWithTotals = groups.map(g => {
      const groupTotal = g.investments.reduce((sum, inv) => sum + investmentValue(inv), 0);
      return { ...g, groupTotal };
    }).sort((a, b) => b.groupTotal - a.groupTotal);
    // Lista de ativos individuais (modo por ativo)
    const assetsWithTotals = investments.map(inv => ({
      ...inv,
      invValue: investmentValue(inv)
    })).filter(inv => inv.invValue > 0).sort((a, b) => b.invValue - a.invValue);
    const maxAssetTotal = assetsWithTotals.reduce((max, a) => Math.max(max, a.invValue), 0);

    if (isAssetView) {
      const visibleAssets = assetsWithTotals.filter(a => {
        const pctNum = total > 0 ? (a.invValue / total) * 100 : 0;
        return pctNum > 0;
      });
      const maxAssetTotal = visibleAssets.reduce((max, a) => Math.max(max, a.invValue), 0);
      const assetRows = visibleAssets.map((a, ai) => {
        const pctNum = total > 0 ? (a.invValue / total) * 100 : 0;
        const barPct = maxAssetTotal > 0 ? (a.invValue / maxAssetTotal) * 100 : 0;
        const pct = pctNum.toFixed(2).replace('.', ',');
        const color = categoryColor({ name: a.institution || a.name || 'Sem instituição' });
        return `<div class="cat-row" style="--category-color:${color};cursor:pointer;" data-index="${ai}">
          <span class="cat-name">${escapeHTML(a.alias || a.name || 'Sem nome')}</span>
          <span class="cat-bar-wrap"><div class="cat-bar" style="width:${barPct}%"></div></span>
          <span class="cat-amt">${fmt(a.invValue)}</span>
          <span class="cat-pct">${pct}%</span>
        </div>`;
      }).join('');
      const html = `<div style="padding-top:24px;">
        <div class="invest-total-chart-card">
          <div class="invest-total-view-toggle" role="group" aria-label="Modo de visualização">
            <button type="button" class="${investTotalViewMode === 'institution' ? 'is-active' : ''}" data-invest-total-view="institution" aria-pressed="${investTotalViewMode === 'institution'}" aria-label="Por instituição" title="Por instituição"><i class="fi fi-rr-building" aria-hidden="true"></i></button>
            <button type="button" class="${investTotalViewMode === 'asset' ? 'is-active' : ''}" data-invest-total-view="asset" aria-pressed="${investTotalViewMode === 'asset'}" aria-label="Por ativo" title="Por ativo"><i class="fi fi-rr-coins" aria-hidden="true"></i></button>
          </div>
          <div class="invest-total-rule"></div>
          <div class="chart-container">
            <canvas id="investTotalChart" role="img" aria-label="Separação de investimentos por ativo" style="width:100%;display:block;"></canvas>
            <div id="investTotalCenterOverlay" class="chart-center-total" aria-hidden="true"><span class="chart-center-total-label">Total</span><strong id="investTotalCenterValue" class="chart-center-total-value">${fmt(total)}</strong></div>
          </div>
          <div class="cat-bars-list">
            <div class="cat-legend-head"><span>Ativo</span><span>Valor</span><span>%</span></div>
            ${assetRows}
          </div>
        </div>
      </div></div>`;
      if (box.innerHTML !== html) box.innerHTML = html;
      box.querySelectorAll('.cat-row').forEach((row, index) => {
        row.addEventListener('click', () => { investTotalToggleSlice(index); });
      });
      box.querySelectorAll('[data-invest-total-view]').forEach(btn => {
        btn.addEventListener('click', () => {
          investTotalViewMode = btn.getAttribute('data-invest-total-view');
          saveInvestTotalViewMode();
          renderInvestTotalBox();
        });
      });
      renderInvestTotalChart(visibleAssets.map(a => ({ label: a.alias || a.name || 'Sem nome', investments: [a], groupTotal: a.invValue })), total);
      return;
    }

    // Modo por instituição (padrão)
    const visibleGroups = groupsWithTotals.filter(g => {
      const pctNum = total > 0 ? (g.groupTotal / total) * 100 : 0;
      return pctNum > 0;
    });
    const maxGroupTotal = visibleGroups.reduce((max, g) => Math.max(max, g.groupTotal), 0);
    const rows = visibleGroups.map((g, gi) => {
      const pctNum = total > 0 ? (g.groupTotal / total) * 100 : 0;
      const barPct = maxGroupTotal > 0 ? (g.groupTotal / maxGroupTotal) * 100 : 0;
      const pct = pctNum.toFixed(2).replace('.', ',');
      const color = categoryColor({ name: g.label });
      return `<div class="cat-row" style="--category-color:${color};cursor:pointer;" data-index="${gi}">
        <span class="cat-name">${escapeHTML(g.label)}</span>
        <span class="cat-bar-wrap"><div class="cat-bar" style="width:${barPct}%"></div></span>
        <span class="cat-amt">${fmt(g.groupTotal)}</span>
        <span class="cat-pct">${pct}%</span>
      </div>`;
    }).join('');
    const html = `<div style="padding-top:24px;">
      <div class="invest-total-chart-card">
        <div class="invest-total-view-toggle" role="group" aria-label="Modo de visualização">
          <button type="button" class="${investTotalViewMode === 'institution' ? 'is-active' : ''}" data-invest-total-view="institution" aria-pressed="${investTotalViewMode === 'institution'}" aria-label="Por instituição" title="Por instituição"><i class="fi fi-rr-building" aria-hidden="true"></i></button>
          <button type="button" class="${investTotalViewMode === 'asset' ? 'is-active' : ''}" data-invest-total-view="asset" aria-pressed="${investTotalViewMode === 'asset'}" aria-label="Por ativo" title="Por ativo"><i class="fi fi-rr-coins" aria-hidden="true"></i></button>
        </div>
        <div class="invest-total-rule"></div>
        <div class="chart-container">
          <canvas id="investTotalChart" role="img" aria-label="Separação de investimentos por instituição" style="width:100%;display:block;"></canvas>
          <div id="investTotalCenterOverlay" class="chart-center-total" aria-hidden="true"><span class="chart-center-total-label">Total</span><strong id="investTotalCenterValue" class="chart-center-total-value">${fmt(total)}</strong></div>
        </div>
        <div class="cat-bars-list">
          <div class="cat-legend-head"><span>Instituição</span><span>Valor</span><span>%</span></div>
          ${rows}
        </div>
      </div>
    </div></div>`;
    if (box.innerHTML !== html) box.innerHTML = html;
    box.querySelectorAll('.cat-row').forEach((row, index) => {
      row.addEventListener('click', () => { investTotalToggleSlice(index); });
    });
    box.querySelectorAll('[data-invest-total-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        investTotalViewMode = btn.getAttribute('data-invest-total-view');
        saveInvestTotalViewMode();
        renderInvestTotalBox();
      });
    });
    renderInvestTotalChart(visibleGroups, total);
  }

  function investTotalToggleSlice(index) {
    investTotalActiveSliceIndex = investTotalActiveSliceIndex === index ? null : index;
    investTotalApplyActiveSlice();
  }

  function investTotalApplyActiveSlice() {
    const valueEl = document.getElementById('investTotalCenterValue');
    if (valueEl) {
      const slice = investTotalActiveSliceIndex !== null ? groupsByIndex[investTotalActiveSliceIndex] : null;
      valueEl.textContent = slice ? fmt(slice.groupTotal) : fmt(totalInvestBalance());
    }
    if (!investTotalChartInstance) return;
    investTotalChartInstance.data.datasets[0].backgroundColor = investTotalBaseColors.map((color, sliceIndex) =>
      (investTotalActiveSliceIndex === null || sliceIndex === investTotalActiveSliceIndex) ? color : investTotalDimSliceColor(color)
    );
    if (investTotalActiveSliceIndex !== null) {
      investTotalChartInstance.data.datasets[0].offset = groupsByIndex.map((_, sliceIndex) => sliceIndex === investTotalActiveSliceIndex ? 6 : 0);
    } else {
      investTotalChartInstance.data.datasets[0].offset = groupsByIndex.map(() => 0);
    }
    investTotalChartInstance.update();
  }

  function investTotalDimSliceColor(color) {
    if (typeof color !== 'string') return color;
    if (/^#[0-9a-fA-F]{6}$/.test(color)) return color + '40';
    const hslMatch = color.match(/^hsl\((.+)\)$/);
    if (hslMatch) return 'hsla(' + hslMatch[1] + ', 0.3)';
    return color;
  }

  let investTotalBaseColors = [];
  let groupsByIndex = [];

  function renderInvestTotalChart(groups, total) {
    if (investTotalChartInstance) {
      try { investTotalChartInstance.destroy(); } catch (_) {}
      investTotalChartInstance = null;
    }
    investTotalActiveSliceIndex = null;
    const canvas = document.getElementById('investTotalChart');
    if (!canvas || !groups.length) return;
    groupsByIndex = groups;
    const labels = groups.map(g => escapeHTML(g.label));
    const rawValues = groups.map(g => {
      const groupTotal = g.investments.reduce((sum, inv) => {
        if (inv.type === 'Renda Fixa') return sum + fixedIncomeCurrentValue(inv);
        let v = Number(inv.value);
        if (!(v >= 0) || (v === 0 && isCryptoType(inv.type) && cryptoCurrentUnits(inv) > 0 && Number(inv.price) > 0)) {
          v = cryptoValueFromUnits(inv.type, cryptoCurrentUnits(inv), inv.price || 0);
        }
        return sum + (Number(v) || 0);
      }, 0);
      return total > 0 ? (groupTotal / total) * 100 : 0;
    });
    // Piso de 2% para fatias pequenas (mesma regra do gráfico de categoria)
    const displayValues = pieSliceDisplayData(groups.map((g, i) => ({ total: rawValues[i] })), total, 2);
    const styles = getComputedStyle(document.body);
    const readVar = (name, fallbackValue) => styles.getPropertyValue(name).trim() || fallbackValue;
    const isDark = document.body.classList.contains('dark-mode');
    const textColor = getComputedStyle(document.body).getPropertyValue('--ink').trim() || (isDark ? '#E3E8E4' : '#1C2B24');
    const borderColor = getComputedStyle(document.body).getPropertyValue('--paper').trim() || (isDark ? '#121915' : '#F7F5EF');
    const isMobileLayout = window.matchMedia('(max-width: 680px)').matches;
    // Usa categoryColor para cores consistentes com o restante do app
    investTotalBaseColors = groups.map(g => categoryColor({ name: g.label }));
    // Overlay de total no centro (mesmo plugin do gráfico de categoria)
    const centerTotalOverlayPlugin = {
      id: 'investTotalCenterOverlay',
      afterDraw: function(chart) {
        const overlay = document.getElementById('investTotalCenterOverlay');
        const area = chart.chartArea;
        if (!overlay || !area) return;
        const width = chart.width || 0;
        const height = chart.height || 0;
        if (!width || !height) return;
        overlay.style.left = (((area.left + area.right) / 2) / width * 100) + '%';
        overlay.style.top = (((area.top + area.bottom) / 2) / height * 100) + '%';
      }
    };
    investTotalChartInstance = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: labels,
      datasets: [{
        label: '% do total',
        data: displayValues,
        backgroundColor: investTotalBaseColors,
        borderColor: borderColor,
        borderWidth: 2,
        borderRadius: 6,
        borderSkipped: false
      }]
      },
      plugins: [centerTotalOverlayPlugin],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: isMobileLayout ? '67%' : '62%',
        onClick: function(event, elements) {
          if (elements.length) investTotalToggleSlice(elements[0].index);
          else if (investTotalActiveSliceIndex !== null) {
            investTotalActiveSliceIndex = null;
            investTotalApplyActiveSlice();
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false }
        }
      }
    });
  }

  function renderInvestBreakdown() {
    if (investBreakdownChartInstance) {
      investBreakdownChartInstance.destroy();
      investBreakdownChartInstance = null;
    }
    const box = document.getElementById('investBreakdownBox');
    if (!box || !Array.isArray(investments)) return;
    const groups = typeof groupInvestmentsByInstitution === 'function' ? groupInvestmentsByInstitution(investments) : [];
    if (!groups.length) {
      box.innerHTML = '<div style="padding:14px;font-size:12px;color:var(--ink-soft);">Nenhum investimento cadastrado.</div>';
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
          x: { ticks: { font: { size: 11 } } }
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

  function renderBalances() {
    const strip = document.getElementById('balanceStrip');
    if (!strip) return;
    const tab = document.body.dataset.tab;
    if (tab !== 'inicio' && tab !== 'caixa') return;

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
    let html = tab === 'inicio' ? '' : totalCardHTML;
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
    strip.innerHTML = html;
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
    const bankSummaryCard = strip.querySelector('.bank-summary-card');
    const openBankPanel = () => openBankManagementPanel();

    // Atualiza card de Patrimônio Total da view Início
    const inicioBalanceCard = document.querySelector('main > .inicio-patrimonio .amount');
    if (inicioBalanceCard) {
      inicioBalanceCard.textContent = totalLabel;
      inicioBalanceCard.className = `amount ${balancesReady && totalPatrimonio < 0 ? 'neg' : ''}`;
    }
    const inicioDeltaSlot = document.querySelector('main > .inicio-patrimonio .inicio-patrimonio-delta-slot');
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
    const inicioBox = document.querySelector('main > .inicio-patrimony-evolution .patrimony-spark-box');
    const inicioSymbol = document.querySelector('main > .inicio-patrimony-evolution .balance-symbol');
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

    // C6-INICIO-04 — listener na seção de evolução da Início: o host é estático
    // e permanece fora da view para manter a nova hierarquia visual.
    if (!window.__patrimonyInicioListenerSetup) {
      const patrimonioHost = document.querySelector('main > .inicio-patrimony-evolution');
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
        window.switchTab('caixa');
        if (typeof window.editEntry === 'function') window.editEntry(id);
        return;
      }
      if (kind === 'bank' || kind === 'category') {
        const selectId = kind === 'bank' ? 'filterBank' : 'filterCategory';
        clearSelectedFilterValues(selectId);
        const select = document.getElementById(selectId);
        if (select) Array.from(select.options).forEach(option => { option.selected = option.value === id; });
        refreshFilterChoiceSummaries();
        window.switchTab('caixa');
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
    const total = totalBankBalance();
    const sortedBanks = [...banks].sort((a, b) => {
      const diff = bankBalance(b.id) - bankBalance(a.id);
      return diff !== 0 ? diff : String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR');
    });
    container.innerHTML = sortedBanks.map(b => {
      const balance = bankBalance(b.id);
      const share = percentOfTotal(balance, total);
      return `<div class="bank-list-item">
        <div class="manage-item-copy"><strong>${escapeHTML(b.name)}</strong><span>Saldo atual</span><span class="bank-share-line">${share == null ? '—' : share.toFixed(1).replace('.', ',') + '% do total'}</span></div>
        <strong class="manage-item-value">${fmt(balance)}</strong>
        <div class="manage-item-actions">
          <button type="button" class="action-btn icon-button edit" onclick="editBank('${b.id}')" aria-label="Editar banco" title="Editar banco"></button>
          <button type="button" class="action-btn icon-button delete" onclick="deleteBank('${b.id}')" aria-label="Excluir banco" title="Excluir banco"></button>
        </div>
      </div>`;
    }).join('');
  }

  let CATEGORY_PALETTE;

  let CATEGORY_ICON_RULES;

  let categoryColorMap;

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

  let normalizeTextKey;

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

  let EMOJI_CATALOG;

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
  let emojiFloatPending;

  let categoryIconTouched;

  let categoryIconSuggested;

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
  function closeEmojiFloat() {
    document.getElementById('emojiFloatOverlay').classList.remove('open');
  }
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
    container.innerHTML = categories.map(c => {
      const subs = Array.isArray(c.subcategories) ? c.subcategories.filter(s => s && s.id) : [];
      const subList = subs.map(s => {
        const subId = s.id || Date.now() + '';
        return `<span class="sub-cat-label" onclick="editSubcategory('${c.id}', '${subId}')" style="cursor:pointer;user-select:none;">${escapeHTML(s.name || '')}<span class="sub-del" title="Excluir" onclick="event.stopPropagation(); removeSubcategory('${c.id}', '${subId}')">×</span></span>`;
      }).join(' ');
      return `
      <div class="cat-list-item">
        <span class="category-dot" style="background:${categoryColor(c)}">${categoryIconHTML(c)}</span>
        <strong class="cat-name">${escapeHTML(c.name)}</strong>
        <div class="cat-actions">
          <button type="button" class="action-btn icon-button tiny add" onclick="openSubcategoryPopover('${c.id}')" aria-label="Adicionar subcategoria" title="Adicionar subcategoria"><i class="fi fi-rr-plus" aria-hidden="true"></i></button>
          <button type="button" class="action-btn icon-button tiny edit" onclick="editCategory('${c.id}')" aria-label="Editar categoria" title="Editar categoria"></button>
          <button type="button" class="action-btn icon-button tiny delete danger" onclick="deleteCategory('${c.id}')" aria-label="Excluir categoria" title="Excluir categoria"></button>
        </div>
      </div>
      <div class="sub-cats-line">${subList}</div>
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
  let SATS_PER_BTC;

  function isCryptoType(type) {
    return type === 'Stablecoin' || type === 'Criptomoeda' || type === 'Bitcoin';
  }
  function isBitcoinType(type) {
    return type === 'Bitcoin';
  }
  // 'units' de Bitcoin é sempre um inteiro de SATS. Nunca converter pra BTC fracionário
  // pra evitar perda de precisão — a conversão só acontece na hora de calcular o valor em BRL.
  function cryptoValueFromUnits(type, units, pricePerUnit) {
    if (!isFinite(units) || !isFinite(pricePerUnit)) return 0;
    if (isBitcoinType(type)) return (units / SATS_PER_BTC) * pricePerUnit;
    return units * pricePerUnit;
  }
  function cryptoMovementTotal(item, excludeId = null) {
    if (!item) return 0;
    const total = yieldsLog
      .filter(y => y.targetType === 'invest' && y.targetId === item.id && y.id !== excludeId && y.units != null)
      .reduce((sum, y) => sum + (y.kind === 'resgate' ? -1 : 1) * (Number(y.units) || 0), 0);
    return Number(total.toFixed(8));
  }
  function cryptoInitialUnits(item) {
    if (Number.isFinite(Number(item?.initialUnits))) return Number(item.initialUnits);
    return Number(item?.units || 0) - cryptoMovementTotal(item);
  }
  function cryptoCurrentUnits(item, excludeId = null) {
    const current = Math.max(0, cryptoInitialUnits(item) + cryptoMovementTotal(item, excludeId));
    return isBitcoinType(item?.type) ? Math.round(current) : Number(current.toFixed(8));
  }
  /* Movimentações legadas/importadas podem não ter 'units'. Elas já ficam de fora
     do saldo (ver filtro de y.units em cryptoMovementTotal) — este contador serve
     para o card avisar, em vez de deixar a divergência silenciosa. */
  function cryptoMissingUnitsCount(item) {
    if (!item) return 0;
    return yieldsLog.filter(y => y.targetType === 'invest' && y.targetId === item.id && y.units == null).length;
  }
  function syncDerivedCryptoValue(item, priceOverride = null) {
    if (!item || !isCryptoType(item.type)) return item;
    item.units = cryptoCurrentUnits(item);
    const price = priceOverride != null && Number(priceOverride) > 0 ? Number(priceOverride) : Number(item.price || 0);
    if (price > 0) item.value = cryptoValueFromUnits(item.type, item.units, price);
    return item;
  }
  function formatCryptoUnits(type, units, assetName = '') {
    const n = Number(units) || 0;
    if (isBitcoinType(type)) return `${Math.round(n).toLocaleString('pt-BR')} SATS`;
    const label = String(assetName || '').trim().toUpperCase();
    return `${n.toLocaleString('pt-BR', { maximumFractionDigits: 8 })}${label ? ` ${escapeHTML(label)}` : ''}`;
  }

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


  let priceChartInstances;


  function renderPriceCharts() {
    // P2.6: gráficos de cotação não são mais exibidos na interface de Investimentos.
    Object.keys(priceChartInstances).forEach(id => {
      try { priceChartInstances[id]?.destroy?.(); } catch (err) {}
      delete priceChartInstances[id];
    });
  }

  /* Dedupe: logInfo/logWarn gravam no Firestore, então cada render não pode
     reemitir o mesmo aviso. Limpa sozinho quando a contagem volta a zero. */
  let unitsWarningLogged;

  const expandedInstitutionKeys = new Set();
  loadInvestInstExpansion();

  function loadInvestInstExpansion() {
    try {
      const keys = JSON.parse(localStorage.getItem('livro-caixa-invest-inst-expanded') || '[]');
      keys.forEach((k) => expandedInstitutionKeys.add(k));
    } catch (_) { /* armazenamento indisponível */ }
  }

  // Helper to check if a group is considered open:
  // - if expandedInstitutionKeys has saved keys, only those groups are open
  // - if expandedInstitutionKeys is empty (fresh session), all groups are open by default
  function isGroupOpen(key) {
    return expandedInstitutionKeys.has(key) || expandedInstitutionKeys.size === 0;
  }

  function toggleInvestmentsInstitutionView(key) {
    const set = expandedInstitutionKeys;
    if (set.has(key)) set.delete(key); else set.add(key);
    renderInvestments();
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

  function buildInvestmentsGroupCardHTML(group, gi) {
    const list = group.investments;
    const isOpen = isGroupOpen(group.key);
    const entries = list.map((inv, idx) => ({ inv, idx }));
    const visibleEntries = isOpen ? entries : entries.slice(0, 1);
    const hiddenCount = Math.max(0, entries.length - visibleEntries.length);
    const firstIdx = entries.length ? entries[0].idx : -1;
    const lastIdx = entries.length ? entries[entries.length - 1].idx : -1;
    const groupTotal = entries.reduce((sum, e) => sum + investmentDisplayValueFor(e.inv), 0);
    const groupYield = investmentsGroupYieldTotal(list);
    const groupBase = groupTotal - groupYield;
    const groupPct = groupBase > 0 ? (groupYield / groupBase) * 100 : null;
    const assetsHtml = visibleEntries.map(entry => {
      const inv = entry.inv;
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
      const assetHtml = [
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
        '        ' + yieldHistoryHTML('invest', inv.id),
                '<div class="asset-card-actions item-action-row">',
        '          <button type="button" class="action-btn asset-open-detail" data-investment-open="' + escapeHTML(String(inv.id)) + '" aria-label="Abrir detalhes do investimento" title="Detalhes"><i class="fi fi-rr-angle-small-right" aria-hidden="true"></i></button>',
        '          <div class="reorder-actions">',
        '            <button type="button" class="action-btn" onclick="moveInvestment(' + "'" + inv.id + "'" + ',-1)" ' + (entry.idx === firstIdx ? 'disabled' : '') + ' aria-label="Mover para cima">↑</button>',
        '            <button type="button" class="action-btn" onclick="moveInvestment(' + "'" + inv.id + "'" + ',1)" ' + (entry.idx === lastIdx ? 'disabled' : '') + ' aria-label="Mover para baixo">↓</button>',
        '          </div>',
        '          <button type="button" class="action-btn icon-button move" onclick="openInvestmentMovementModal(' + "'" + 'aporte' + "'" + ',' + "'" + inv.id + "'" + ')" aria-label="Movimentações"></button>',
        '          <button type="button" class="action-btn reconcile-btn" onclick="openCryptoReconcileModal(' + "'" + inv.id + "'" + ')" aria-label="Conciliar saldo"><i class="fi fi-rr-money-bill-wave" aria-hidden="true"></i></button>',
        '          <button type="button" class="action-btn icon-button edit" onclick="editInvest(' + "'" + inv.id + "'" + ')" aria-label="Editar"></button>',
        '          <button type="button" class="action-btn icon-button delete" onclick="deleteInvest(' + "'" + inv.id + "'" + ')" aria-label="Excluir"></button>',
        '        </div>',
        '      </article>',
        ''
      ].join('\n');
      return assetHtml;
    }).join('');
    const assetsId = 'institution-assets-' + gi;
    const viewAllButton = list.length > 1
      ? '<button type="button" class="institution-view-all" data-institution-key="' + escapeHTML(group.key) + '" onclick="instToggle(this)" aria-expanded="' + (isOpen ? 'true' : 'false') + '" aria-controls="' + assetsId + '">' + (isOpen ? 'Ver menos' : 'Ver investimentos') + '</button>'
      : '';
    const moreBlock = (list.length > 1 && !isOpen) ? '<div class="institution-more"><span>+ ' + hiddenCount + ' outros investimentos</span>' + viewAllButton + '</div>' : (list.length > 1 ? viewAllButton : '');
    return [
      '      <article class="institution-card" data-institution-key="' + escapeHTML(group.key) + '">',
      '        <header class="institution-card-header">',
      '          <div class="institution-card-identity">',
      '            <i class="institution-icon fi fi-rr-bank" aria-hidden="true"></i>',
      '            <div class="institution-card-heading">',
      '              <h3>' + escapeHTML(group.label) + '</h3>',
      '              <span>' + list.length + ' investimentos</span>',
      '            </div>',
      '          </div>',
          (list.length > 1 ? '          <button type="button" class="institution-menu" aria-label="Ver investimentos" title="Ver mais/menos investimentos" aria-expanded="' + (isOpen ? 'true' : 'false') + '" aria-controls="' + assetsId + '" data-institution-key="' + escapeHTML(group.key) + '" onclick="instToggle(this)">\u25bc</button>' : ''),
          '          <button type="button" class="action-btn icon-button edit institution-rename" aria-label="Editar instituição" title="Editar instituição" data-institution-key="' + escapeHTML(group.key) + '" onclick="instEdit(this)"></button>',
      '        </header>',
      '        <div class="institution-summary">',
      '          <strong>' + fmt(groupTotal) + '</strong>',
      '          <div class="institution-summary-metrics">',
      '            <span>' + fmt(groupYield) + '</span>',
      '            <span>' + (groupPct !== null ? groupPct.toFixed(2) + '%' : '—') + '</span>',
      '          </div>',
      '        </div>',
      '        <div class="institution-assets" id="' + assetsId + '">',
      '          ' + assetsHtml,
      '        </div>',
      '        ' + moreBlock,
      '      </article>'
    ].join('\n');
  }



  let activeInvestmentDetailId = null;
  function renderInvestmentDetail(investment) {
    const host = document.getElementById('investDetailView');
    if (!host || !investment) return;
    const balance = investmentDisplayValueFor(investment);
    const moves = yieldsLog.filter(move => move && move.targetType === 'invest' && String(move.targetId) === String(investment.id)).slice().sort((a,b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')) || String(b.id || '').localeCompare(String(a.id || '')));
    const earnings = moves.filter(move => (move.kind || 'rendimento') === 'rendimento' && !move.isReconciliationAdjustment && !/^Ajuste de conciliação/.test(String(move.desc || ''))).reduce((sum,move) => sum + (Number(move.amount) || 0),0);
    const contributed = moves.filter(move => move.kind === 'aporte').reduce((sum,move) => sum + Math.abs(Number(move.amount) || 0),0);
    const withdrawn = moves.filter(move => move.kind === 'resgate').reduce((sum,move) => sum + Math.abs(Number(move.amount) || 0),0);
    const history = moves.length ? moves.map(move => {
      const kind = move.kind || 'rendimento';
      const amount = Number(move.amount) || 0;
      const negative = kind === 'resgate' || amount < 0;
      const label = movementKindLabel(kind);
      const date = investmentWorkspaceDate(move.date || move.createdAt);
      return '<article class="pocket-detail-movement">' +
        '<span class="pocket-movement-mark ' + (negative ? 'is-negative' : '') + '" aria-hidden="true"><i class="fi ' + (negative ? 'fi-rr-arrow-up-right' : 'fi-rr-arrow-down-left') + '"></i></span>' +
        '<span class="pocket-movement-copy"><strong>' + escapeHTML(label) + '</strong><small>' + escapeHTML(move.desc || 'Sem descrição') + ' · ' + escapeHTML(date) + '</small></span>' +
        '<strong class="pocket-movement-amount ' + (negative ? 'is-negative' : 'is-positive') + '">' + (negative ? '−' : '+') + fmt(Math.abs(amount)) + '</strong>' +
        '<span class="pocket-movement-actions"><button type="button" class="action-btn icon-button edit" onclick="editYield(\'' + escapeHTML(String(move.id)) + '\')" aria-label="Editar movimentação" title="Editar"></button><button type="button" class="action-btn icon-button delete" onclick="deleteYield(\'' + escapeHTML(String(move.id)) + '\')" aria-label="Excluir movimentação" title="Excluir"></button></span>' +
      '</article>';
    }).join('') : '<p class="pocket-detail-empty">Nenhuma movimentação registrada neste ativo.</p>';
    const due = investment.dueDate ? investmentWorkspaceDate(investment.dueDate) : 'Não informado';
    host.innerHTML = '<div class="pocket-detail-top"><button type="button" class="pocket-back-button" onclick="closeInvestmentDetail()"><span aria-hidden="true">‹</span> Minha carteira</button><div class="pocket-detail-heading"><span class="pockets-item-icon" aria-hidden="true"><i class="fi fi-rr-chart-histogram"></i></span><div><h3>' + escapeHTML(investment.alias || investment.name || 'Investimento') + '</h3><p>' + escapeHTML([investment.institution,investment.type].filter(Boolean).join(' · ') || 'Instituição não informada') + '</p></div><div class="pocket-detail-manage"><button type="button" class="action-btn icon-button edit" onclick="editInvest(\'' + escapeHTML(String(investment.id)) + '\')" aria-label="Editar investimento"></button><button type="button" class="action-btn icon-button delete" onclick="deleteInvest(\'' + escapeHTML(String(investment.id)) + '\')" aria-label="Excluir investimento"></button></div></div></div>' +
      '<section class="pocket-detail-balance invest-detail-balance"><span>Saldo atual</span><strong>' + fmt(balance) + '</strong><div class="pocket-detail-stats"><div><small>Rendimento acumulado</small><strong>' + fmt(earnings) + '</strong></div><div><small>Vencimento</small><strong>' + due + '</strong></div></div></section>' +
      '<div class="pocket-detail-operations"><div class="pocket-detail-section-head pocket-detail-operations-heading"><h4>Operações</h4><span>Gerenciar investimento</span></div><section class="pocket-detail-actions" aria-label="Operações do investimento"><button type="button" class="pocket-operation-button" onclick="openInvestmentMovementModal(\'aporte\',\'' + escapeHTML(String(investment.id)) + '\')"><i class="fi fi-rr-inbox-in" aria-hidden="true"></i> Aplicar</button><button type="button" class="pocket-operation-button" onclick="openInvestmentMovementModal(\'resgate\',\'' + escapeHTML(String(investment.id)) + '\')"><i class="fi fi-rr-inbox-out" aria-hidden="true"></i> Resgatar</button><button type="button" class="pocket-operation-button" onclick="openInvestmentMovementModal(\'rendimento\',\'' + escapeHTML(String(investment.id)) + '\')"><i class="fi fi-rr-chart-line-up" aria-hidden="true"></i> Rendimento</button><button type="button" class="pocket-operation-button" onclick="openCryptoReconcileModal(\'' + escapeHTML(String(investment.id)) + '\')"><i class="fi fi-rr-refresh" aria-hidden="true"></i> Conciliar</button></section></div>' +
      '<section class="invest-detail-information"><div class="pocket-detail-section-head"><h4>Informações do ativo</h4></div><div class="invest-detail-information-grid"><div><small>Tipo</small><strong>' + escapeHTML(investment.type || 'Não informado') + '</strong></div><div><small>Instituição</small><strong>' + escapeHTML(investment.institution || 'Não informada') + '</strong></div><div><small>Taxa / indexador</small><strong>' + escapeHTML(investment.rate || 'Não informado') + '</strong></div><div><small>Total aportado</small><strong>' + fmt(contributed) + '</strong></div><div><small>Total resgatado</small><strong>' + fmt(withdrawn) + '</strong></div></div></section>' +
      '<section class="pocket-detail-history"><div class="pocket-detail-section-head"><h4>Movimentações</h4><span>' + moves.length + ' registro(s)</span></div><div class="pocket-detail-movement-list">' + history + '</div></section>';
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

  let investmentWorkspaceSection = 'overview';
  let investmentWorkspaceQuery = '';
  let investmentWorkspaceType = 'all';
  let investmentWorkspaceSort = 'value';

  function investmentWorkspaceDate(value) {
    const raw = String(value || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return 'Data não informada';
    return raw.split('-').reverse().join('/');
  }

  function renderInvestmentWorkspaceContent() {
    const yieldTotal = yieldsLog.filter(move => move && move.targetType === 'invest' && (move.kind || 'rendimento') === 'rendimento' && !move.isReconciliationAdjustment && !/^Ajuste de conciliação/.test(String(move.desc || ''))).reduce((sum, move) => sum + (Number(move.amount) || 0), 0);
    const upcoming = investments
      .filter(inv => /^\d{4}-\d{2}-\d{2}$/.test(String(inv.dueDate || '')))
      .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const nextDue = upcoming.find(inv => new Date(String(inv.dueDate) + 'T00:00:00') >= today);
    const metrics = document.getElementById('investWorkspaceMetrics');
    if (metrics) {
      metrics.innerHTML = [
        '<article class="invest-workspace-metric"><span>Rendimentos registrados</span><strong class="' + (yieldTotal >= 0 ? 'positive' : 'negative') + '">' + (yieldTotal > 0 ? '+' : '') + fmt(yieldTotal) + '</strong></article>',
        '<article class="invest-workspace-metric"><span>Instituições</span><strong>' + new Set(investments.map(inv => String(inv.institution || '').trim()).filter(Boolean)).size + '</strong></article>',
        '<article class="invest-workspace-metric"><span>Ativos cadastrados</span><strong>' + investments.length + '</strong></article>',
        '<article class="invest-workspace-metric"><span>Próximo vencimento</span><strong>' + (nextDue ? investmentWorkspaceDate(nextDue.dueDate) : '—') + '</strong></article>'
      ].join('');
    }

    const count = document.getElementById('investPortfolioCount');
    if (count) count.textContent = String(investments.length);
    const resultCount = document.getElementById('investPortfolioResultCount');
    const visibleCount = filteredInvestmentWorkspaceItems().length;
    if (resultCount) resultCount.textContent = visibleCount + (visibleCount === 1 ? ' ativo' : ' ativos');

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

    const search = document.getElementById('investWorkspaceSearch');
    if (search && search.value !== investmentWorkspaceQuery) search.value = investmentWorkspaceQuery;
    const typeSelect = document.getElementById('investWorkspaceType');
    const sortSelect = document.getElementById('investWorkspaceSort');
    if (sortSelect) sortSelect.value = investmentWorkspaceSort;
    if (typeSelect) {
      const selected = investmentWorkspaceType;
      const types = Array.from(new Set(investments.map(inv => String(inv.type || 'Outros')).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR'));
      typeSelect.innerHTML = '<option value="all">Todos os tipos</option>' + types.map(type => '<option value="' + escapeHTML(type) + '">' + escapeHTML(type) + '</option>').join('');
      typeSelect.value = types.includes(selected) ? selected : 'all';
      investmentWorkspaceType = typeSelect.value;
    }

    const activityHost = document.getElementById('investActivityList');
    if (activityHost) {
      const assetNames = new Map(investments.map(inv => [inv.id, inv.alias || inv.name || 'Investimento']));
      const moves = yieldsLog.filter(move => move && move.targetType === 'invest')
        .slice()
        .sort((a, b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')));
      activityHost.innerHTML = moves.length ? moves.map(move => {
        const kind = String(move.kind || 'rendimento');
        const labels = { aporte: 'Aporte', resgate: 'Resgate', rendimento: 'Rendimento' };
        const positive = kind !== 'resgate';
        const amount = Math.abs(Number(move.amount) || 0);
        const name = assetNames.get(move.targetId) || 'Ativo não localizado';
        const date = investmentWorkspaceDate(move.date || move.createdAt);
        return '<article class="invest-activity-row"><span class="invest-activity-symbol ' + (positive ? 'positive' : 'negative') + '"><i class="fi ' + (kind === 'aporte' ? 'fi-rr-arrow-down-left' : kind === 'resgate' ? 'fi-rr-arrow-up-right' : 'fi-rr-chart-line-up') + '" aria-hidden="true"></i></span><span class="invest-activity-copy"><strong>' + (labels[kind] || 'Movimentação') + '</strong><small>' + escapeHTML(name) + (move.desc ? ' · ' + escapeHTML(move.desc) : '') + '</small></span><span class="invest-activity-value"><strong class="' + (positive ? 'positive' : 'negative') + '">' + (positive ? '+' : '−') + fmt(amount) + '</strong><small>' + date + '</small></span></article>';
      }).join('') : '<div class="invest-workspace-empty">Nenhuma atividade registrada para os investimentos.</div>';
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
        const openTarget = event.target.closest('[data-investment-open]');
        if (openTarget) { window.openInvestmentDetail(openTarget.getAttribute('data-investment-open')); return; }
        const target = event.target.closest('[data-invest-view]');
        if (!target) return;
        investmentWorkspaceSection = target.getAttribute('data-invest-view') || 'overview';
        renderInvestments();
      });
      
      search?.addEventListener('input', () => {
        investmentWorkspaceQuery = search.value.trim();
        renderInvestments();
      });
      typeSelect?.addEventListener('change', () => {
        investmentWorkspaceType = typeSelect.value;
        renderInvestments();
      });
      sortSelect?.addEventListener('change', () => {
        investmentWorkspaceSort = sortSelect.value;
        renderInvestments();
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

  function renderInvestments() {
    if (investTotalChartInstance) {
      try { investTotalChartInstance.destroy(); } catch (_) {}
      investTotalChartInstance = null;
    }
    applyCachedQuotesToInvestments();
    const container = document.getElementById('investGrid');
    const summary = document.getElementById('investBalanceStrip');
    const total = totalInvestBalance();
    summary.innerHTML = `<div class="balance-card total"><div class="balance-card-head"><span class="label">Total investido</span><span class="balance-symbol" role="button" tabindex="0" aria-expanded="${investTotalExpanded}" aria-controls="investTotalBox" aria-label="${investTotalExpanded ? 'Recolher total investido' : 'Expandir total investido'}">${financialIcon('growth')}</span></div><span class="amount">${fmt(total)}</span><div class="invest-total-box${investTotalExpanded ? '' : ' is-collapsed'}" id="investTotalBox" aria-hidden="${!investTotalExpanded}"></div></div>`;
    const filteredInvestments = filteredInvestmentWorkspaceItems();
    if (investments.length === 0) {
      container.innerHTML = `<div class="empty" style="grid-column: 1 / -1;">Nenhum ativo ou investimento cadastrado. Use “Novo ativo” para começar sua carteira.</div>`;
    } else if (!filteredInvestments.length) {
      container.innerHTML = '<div class="invest-workspace-empty">Nenhum investimento corresponde à busca ou ao filtro selecionado.</div>';
    } else {
      const groups = groupInvestmentsByInstitution(filteredInvestments);
      container.innerHTML = groups.map((group, gi) => buildInvestmentsGroupCardHTML(group, gi)).join('');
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
    const investTotalSymbol = summary.querySelector('.balance-card.total .balance-symbol');
    const investTotalBtn = document.getElementById('btnExpandInvestTotal');
    const toggle = () => {
      toggleInvestTotal();
      if (investTotalBtn) {
        investTotalBtn.setAttribute('aria-expanded', String(investTotalExpanded));
        investTotalBtn.textContent = investTotalExpanded ? 'Recolher' : 'Expandir';
      }
    };
    if (investTotalSymbol && !investTotalSymbol.dataset.listenerAttached) {
      investTotalSymbol.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
      investTotalSymbol.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle(); } });
      investTotalSymbol.dataset.listenerAttached = '1';
    }
    // O botão do toolbar é estático (não é recriado pelo innerHTML), então seus
    // listeners devem ser anexados apenas uma vez para evitar acumularem e
    // dispararem toggleInvestTotal múltiplas vezes em um único clique.
    if (investTotalBtn && !investTotalBtn.dataset.listenerAttached) {
      investTotalBtn.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
      investTotalBtn.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle(); } });
      investTotalBtn.dataset.listenerAttached = '1';
    }
    if (investTotalExpanded) {
      const card = summary.querySelector('.balance-card.total');
      card?.classList.add('is-expanded');
      renderInvestTotalBox();
    }
  }

  function renderPocketBalances() {
    const strip = document.getElementById('pocketBalanceStrip');
    if (!strip) return;
    const moves = yieldsLog.filter(y => y && y.targetType === 'pocket');
    const total = totalPocketBalance();
    const earnings = moves.filter(y => (y.kind || 'rendimento') === 'rendimento' && !y.isReconciliationAdjustment && !/^Ajuste de conciliação/.test(String(y.desc || ''))).reduce((s,y) => s + (Number(y.amount)||0), 0);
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
      <span class="pockets-metric-label">Rendimento acumulado</span>
      <strong class="pockets-metric-value">${fmt(earnings)}</strong>
    </article>`;
    const count = document.getElementById('pocketCount');
    if (count) count.textContent = `${pockets.length} ${pockets.length === 1 ? 'caixinha' : 'caixinhas'}`;
  }

  let activePocketDetailId = null;

  function renderPockets() {
    const container = document.getElementById('pocketGrid');
    if (!container) return;
    const listView = document.getElementById('pocketListView');
    const detailView = document.getElementById('pocketDetailView');
    const heading = document.getElementById('pocketsHeading');
    const overview = document.getElementById('pocketsOverview');
    const count = document.getElementById('pocketCount');
    if (count) count.textContent = `${pockets.length} ${pockets.length === 1 ? 'caixinha' : 'caixinhas'}`;
    const selected = activePocketDetailId && pockets.find(p => p.id === activePocketDetailId);
    if (selected) {
      document.body.classList.add('pocket-detail-open');
      if (listView) listView.hidden = true;
      if (heading) heading.hidden = true;
      if (overview) overview.hidden = true;
      if (detailView) detailView.hidden = false;
      renderPocketDetail(selected);
      return;
    }
    document.body.classList.remove('pocket-detail-open');
    activePocketDetailId = null;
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
          <button type="button" class="pockets-detail-link" onclick="openPocketDetail('${p.id}')">Ver caixinha <span aria-hidden="true">›</span></button>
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
    const moves = yieldsLog.filter(y => y && y.targetType === 'pocket' && y.targetId === pocket.id).slice().sort((a,b) => String(b.date||'').localeCompare(String(a.date||'')) || String(b.id||'').localeCompare(String(a.id||'')));
    const received = Math.max(0,Number(pocket.initial ?? pocket.value ?? 0)||0) + moves.filter(y => y.kind === 'aporte').reduce((s,y) => s+Math.abs(Number(y.amount)||0),0);
    const earnings = moves.filter(y => (y.kind||'rendimento') === 'rendimento' && !y.isReconciliationAdjustment && !/^Ajuste de conciliação/.test(String(y.desc||''))).reduce((s,y) => s+(Number(y.amount)||0),0);
    const goal = goalAmount > 0 ? `<section class="pocket-detail-goal"><div class="pocket-detail-section-head"><strong>${escapeHTML(pocket.goal||'Objetivo')}</strong><span>${percent.toFixed(0).replace('.',',')}%</span></div><div class="pocket-detail-progress-track" role="progressbar" aria-label="Progresso do objetivo" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent.toFixed(0)}"><i style="width:${percent.toFixed(2)}%"></i></div><div class="pocket-detail-goal-values"><span>${fmt(current)} de ${fmt(goalAmount)}</span><span>Faltam ${fmt(Math.max(0,goalAmount-current))}</span></div></section>` : (pocket.goal ? `<p class="pocket-detail-description">${escapeHTML(pocket.goal)}</p>` : '');
    const history = moves.length ? moves.map(y => {
      const kind=y.kind||'rendimento', amount=Number(y.amount)||0, negative=kind==='resgate'||amount<0;
      const label=kind==='aporte'?'Aporte':kind==='resgate'?'Resgate':'Rendimento';
      const date=String(y.date||'').split('-').reverse().join('/');
      return `<article class="pocket-detail-movement">
        <span class="pocket-movement-mark ${negative?'is-negative':''}" aria-hidden="true"><i class="fi ${negative?'fi-rr-arrow-up-right':'fi-rr-arrow-down-left'}"></i></span>
        <span class="pocket-movement-copy"><strong>${label}</strong><small>${escapeHTML(y.desc||'Sem descrição')} · ${escapeHTML(date||'Sem data')}</small></span>
        <strong class="pocket-movement-amount ${negative?'is-negative':'is-positive'}">${negative?'−':'+'}${fmt(Math.abs(amount))}</strong>
        <span class="pocket-movement-actions"><button type="button" class="action-btn icon-button edit" onclick="editYield('${y.id}')" aria-label="Editar movimentação" title="Editar"></button><button type="button" class="action-btn icon-button delete" onclick="deleteYield('${y.id}')" aria-label="Excluir movimentação" title="Excluir"></button></span>
      </article>`;
    }).join('') : '<p class="pocket-detail-empty">Nenhuma movimentação registrada nesta caixinha.</p>';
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
    <section class="pocket-detail-history"><div class="pocket-detail-section-head"><h4>Movimentações</h4><span>${moves.length} registro(s)</span></div><div class="pocket-detail-movement-list">${history}</div></section>`;
  }

  window.openPocketDetail = function(id) {
    if (!pockets.some(p => p.id === id)) return;
    activePocketDetailId=id;
    renderPockets();
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    document.getElementById('pocketDetailView')?.scrollIntoView({block:'start',behavior});
    document.querySelector('.pocket-back-button')?.focus();
  };
  window.closePocketDetail = function() {
    const id = activePocketDetailId;
    activePocketDetailId=null;
    renderPockets();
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

  let activeFilterChoice;

  let filterChoiceSearchTerm;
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
              font: { size: isMobileLayout ? 8 : 9 },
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

  function renderLedger() {
    const body = document.getElementById('ledgerBody');
    const filtered = getFilteredEntries();

    document.getElementById('ledgerCount').textContent = filtered.length + ' lançamento(s)';

    if (filtered.length === 0) {
      body.innerHTML = `<div class="empty">Nenhum lançamento encontrado para os filtros selecionados.</div>`;
      return;
    }

    const sorted = [...filtered].sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      // Dentro do mesmo dia: ordem de criação, mais recente primeiro (padrão bancário).
      // IDs de lançamento começam com 'e' + timestamp, então a comparação de string já reflete a ordem cronológica.
      return String(b.id || '').localeCompare(String(a.id || ''));
    });

        let html = '';
    sorted.forEach(e => {
      const bank = banks.find(b => b.id === e.bank);
      const cat = categories.find(c => c.id === e.category);
      const dateFmt = e.date.split('-').reverse().join('/');

      // Define as cores e sinais baseado se é entrada (in) ou saída (out)
      const tipoClasse = e.type === 'in' ? 'receita' : 'despesa';
      const sinal = e.type === 'in' ? '+' : '−';

      // Monta o novo Card usando as suas variáveis
      html += `
        <div class="card-lancamento">
          <div class="card-left">
            <div class="card-border-line"><span class="movement-category-icon">${categoryIconHTML(cat, e.type)}</span></div>
            <div class="card-info">
              <span class="card-date">${dateFmt}</span>
              <h3 class="card-title" title="${escapeHTML(e.desc)}" onclick="this.classList.toggle('is-expanded')">${escapeHTML(e.desc)}</h3>
              <span class="card-meta"><span class="card-badge">${bank ? escapeHTML(bank.name) : 'Banco não informado'}</span><span class="card-category" style="--category-color:${categoryColor(cat)}">${cat ? escapeHTML((() => { const sub = e.subcategory && Array.isArray(cat.subcategories) ? cat.subcategories.find(s => s.id === e.subcategory) : null; return sub ? `${cat.name} › ${sub.name}` : cat.name; })()) : 'Sem categoria'}</span></span>
            </div>
          </div>

          <div class="card-right">
            <span class="card-amount ${tipoClasse}">${sinal} ${fmt(Math.abs(e.amount))}</span>
            <div class="card-actions">
              <button type="button" class="action-btn icon-button history" onclick="openEntryHistory('${e.id}')" aria-label="Histórico do lançamento" title="Histórico do lançamento"></button>
              <button type="button" class="action-btn icon-button edit" onclick="editEntry('${e.id}')" aria-label="Editar lançamento" title="Editar lançamento"></button>
              <button type="button" class="action-btn icon-button delete" onclick="deleteEntry('${e.id}')" aria-label="Excluir lançamento" title="Excluir lançamento"></button>
            </div>
          </div>
        </div>
      `;
    });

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
  let FINANCIAL_INDICATORS_DOC_FIELD;

  let financialIndicatorsPersistedJson;

  let financialIndicatorsOwnerUid;

  let financialIndicatorsWarnedNoClient;

  let financialIndicatorsLastError;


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
    const raw = localStorage.getItem(localPinKey());
    if (window.PinProtection && typeof window.PinProtection.classifyPinRecord === 'function') {
      return window.PinProtection.classifyPinRecord(raw);
    }
    // Fallback: mesma lógica, mínima. Mantida para ambientes sem o módulo.
    if (raw === null) return { exists: false, valid: false, error: 'no_record', record: null };
    try {
      const record = JSON.parse(raw);
      if (record === null) return { exists: true, valid: false, error: 'json_null', record: null };
      if (typeof record !== 'object') return { exists: true, valid: false, error: 'json_type_invalid', record: null };
      if (typeof record.hash !== 'string' || record.hash.length !== 64) return { exists: true, valid: false, error: 'hash_missing_or_invalid', record };
      return { exists: true, valid: true, error: null, record };
    } catch (err) {
      return { exists: false, valid: false, error: 'parse_error', record: null };
    }
  }
  async function hashLocalPin(pin) { const bytes = new TextEncoder().encode(String(pin)); const digest = await crypto.subtle.digest('SHA-256', bytes); return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, '0')).join(''); }
  function validLocalPin(pin) { return /^\d{4,8}$/.test(String(pin || '')); }
  async function saveLocalPin(pin) { if (!validLocalPin(pin)) throw new Error('O PIN deve ter entre 4 e 8 dígitos.'); const sessionUid = currentUser?.uid; if (!sessionUid) throw new Error('Faça login antes de ativar a biometria.'); try { const existing = JSON.parse(localStorage.getItem(localPinKey()) || '{}'); if (existing && existing.hash) { throw new Error('Já existe um PIN cadastrado neste dispositivo.'); } const hash = await hashLocalPin(pin); if (!currentUser?.uid || currentUser.uid !== sessionUid) throw new Error('A conta foi alterada durante a operação. Tente novamente.'); localStorage.setItem(localPinKey(), JSON.stringify({ hash, createdAt: new Date().toISOString(), uid: sessionUid })); pinUnlocked = true; markPinActivity(); } catch (err) { throw new Error('Não foi possível salvar o PIN: ' + err.message); } }
  function removeLocalPin() { localStorage.removeItem(localPinKey()); removeBiometric(); pinUnlocked = true; hidePinOverlay(); clearPinActivity(); }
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
  async function registerBiometric() {
    if (!currentUser) throw new Error('Faça login antes de ativar a biometria.');
    if (!hasLocalPin()) throw new Error('Ative um PIN local antes de vincular a biometria.');
    if (!supportsWebAuthn()) throw new Error('Este aparelho/navegador não oferece biometria via WebAuthn.');
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userId = new TextEncoder().encode(String(currentUser.uid || 'user').slice(0, 64));
    const cred = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: 'Livro-Caixa', id: location.hostname },
        user: { id: userId, name: currentUser.email || 'usuario', displayName: currentUser.displayName || 'Livro-Caixa' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
        timeout: 60000,
        attestation: 'none'
      }
    });
    if (!cred) throw new Error('Registro biométrico cancelado.');
    if (!currentUser?.uid) throw new Error('A sessão foi encerrada durante o registro biométrico.');
    const credentialId = bufferToBase64Url(cred.rawId);
    localStorage.setItem(biometricKey(), JSON.stringify({ credentialId, createdAt, uid: currentUser.uid }));
    return true;
  }
  function removeBiometric() {
    localStorage.removeItem(biometricKey());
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
    const rec = getBiometricRecord();
    // NOTE: This function does NOT perform cryptographic verification of the WebAuthn assertion.
    // The assertion returned by navigator.credentials.get() is not validated for signature,
    // challenge, rpIdHash, or public key matching. This is a convenience local flow, not a
    // cryptographically secure authentication boundary. Strong authentication requires server-side
    // validation of the assertion's signature, challenge, and rpIdHash.
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        rpId: location.hostname,
        allowCredentials: [{ type: 'public-key', id: base64UrlToBuffer(rec.credentialId) }],
        userVerification: 'required',
        timeout: 60000
      }
    });
    if (!assertion) return false;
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
    if (!currentUser || !hasLocalPin() || pinUnlocked || biometricAuthInProgress) return;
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
    const bioBtn = document.getElementById('btnBiometricUnlock');
    if (bioBtn) bioBtn.hidden = !(hasBiometric() && supportsWebAuthn());
    if (hasBiometric() && supportsWebAuthn()) {
      setTimeout(tryBiometricUnlockOnShow, 50);
      return;
    }
    setTimeout(() => { document.getElementById('pinUnlockInput')?.focus(); biometricAuthInProgress = false; }, 0);
  }
  function hidePinOverlay() { markPinActivity(); biometricAuthInProgress = false; const overlay = document.getElementById('pinOverlay'); overlay?.classList.add('hidden'); overlay?.setAttribute('aria-hidden', 'true'); document.body.classList.remove('is-pin-locked'); setRestOfAppInert(false); document.removeEventListener('keydown', trapPinFocus, true); restorePinFocus(); }
  async function unlockWithLocalPin(pin) { const sessionUid = currentUser?.uid; const r = getLocalPinRecord(); if (!r.exists || !r.valid) return false; const valid = (await hashLocalPin(pin)) === r.record.hash; if (!currentUser?.uid || currentUser.uid !== sessionUid) return false; if (!valid) return false; pinUnlocked = true; markPinActivity(); hidePinOverlay(); return true; }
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
        // Apenas desbloqueia se lockOnOpen permitir; caso contrário, mantém bloqueado
        if (featureSettings.lockOnOpen === false) {
            pinUnlocked = true;
            clearPinActivity();
        }
        // Se lockOnOpen está true, o app permanece bloqueado até o usuário configurar um PIN
        return;
    }

    // Caso 2: Registro de PIN existe, mas está corrompido ou inválido (hash ausente/errado)
    if (!result.valid) {
        // Registro corrompido: NÃO desbloquear o app.
        // O app permanece bloqueado; o usuário deve reconfigurar o PIN.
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
