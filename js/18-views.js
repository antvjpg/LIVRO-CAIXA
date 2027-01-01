/* LIVRO-CAIXA · js/18-views.js — filtros, ledger, resumo de categorias e inits de UI. */

  // Patrimônio/sparkline/saldos/breakdown: extraído para js/42-bal.js

  function placePeriodSelector(selector) {
    const bar = document.getElementById('universalPeriodBar');
    if (!bar) return;
    const target = selector ? document.querySelector(selector) : null;
    if (target && bar.parentElement !== target) target.appendChild(bar);
    bar.classList.toggle('section-hidden', !target);
  }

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

  // Config/perfil/FCM/indicadores: extraído para js/41-cfg.js
  // PIN local/biometria/overlay: extraído para js/34-pin.js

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
