/* LIVRO-CAIXA · js/20-filters.js — filtros/período do dashboard (estado + range). */

  let DASH_FILTERS_KEY = 'livrocaixa_dashboard_filters_v1';
  let DASH_SCHEMA_VERSION = 1;
  let DASH_DAYS_PER_MONTH = 30.4375;
  let DASH_PERIODS = {
    '7d':  { label: '7 dias', days: 7, bucket: 'day' },
    '15d': { label: '15 dias', days: 15, bucket: 'chunk' },
    '30d': { label: '30 dias', days: 30, bucket: 'chunk' },
    '3m':  { label: '3 meses', months: 3, bucket: 'month' },
    '6m':  { label: '6 meses', months: 6, bucket: 'month' },
    '1y':  { label: '1 ano',   months: 12, bucket: 'month' }
  };
  let dashFilters = { period: '30d', account: '', compare: true, customStart: '', customEnd: '' };

  function dashLoadFilters() {
    try {
      const saved = JSON.parse(localStorage.getItem(DASH_FILTERS_KEY) || 'null');
      if (saved && (DASH_PERIODS[saved.period] || saved.period === 'custom')) {
        dashFilters = {
          period: saved.period,
          account: typeof saved.account === 'string' ? saved.account : '',
          compare: saved.compare !== false,
          customStart: typeof saved.customStart === 'string' ? saved.customStart : '',
          customEnd: typeof saved.customEnd === 'string' ? saved.customEnd : ''
        };
      }
    } catch (err) {
      dashFilters = { period: '30d', account: '', compare: true, customStart: '', customEnd: '' };
    }
  }

  function dashSaveFilters() {
    try {
      localStorage.setItem(DASH_FILTERS_KEY, JSON.stringify(dashFilters));
    } catch (err) {
      /* armazenamento indisponível — filtros valem só para a sessão */
    }
  }

  window.applyCustomPeriod = function() {
    const start = document.getElementById('customPeriodStart')?.value;
    const end = document.getElementById('customPeriodEnd')?.value;

    if (!start || !end) {
      alert('Selecione data de início e fim');
      return;
    }

    if (new Date(start) > new Date(end)) {
      alert('Data de início deve ser anterior à data de fim');
      return;
    }

    dashFilters.period = 'custom';
    dashFilters.customStart = start;
    dashFilters.customEnd = end;
    dashSaveFilters();
    closeAllPanels();
    renderDashboardViews();
  };

  function dashPreset() {
    if (dashFilters.period === 'custom') {
      const start = dashParseISO(dashFilters.customStart);
      const end = dashParseISO(dashFilters.customEnd);
      if (start && end) {
        const days = Math.max(1, Math.ceil((end - start) / 86400000) + 1);
        return {
          label: 'Personalizado',
          days,
          bucket: days <= 14 ? 'day' : days <= 45 ? 'chunk' : 'month',
          custom: true
        };
      }
      return DASH_PERIODS['30d'];
    }
    return DASH_PERIODS[dashFilters.period] || DASH_PERIODS['30d'];
  }

  /* Período atual e período anterior com a mesma duração efetiva. */
  function dashRange(previous) {
    const cfg = dashPreset();
    const today = dashParseISO(todayISO());
    if (!today) return { start: '', end: '' };

    let currentStart;
    let currentEnd;

    if (cfg.custom && dashFilters.customStart && dashFilters.customEnd) {
      currentStart = dashParseISO(dashFilters.customStart);
      currentEnd = dashParseISO(dashFilters.customEnd);
      if (!currentStart || !currentEnd || currentEnd < currentStart) return { start: '', end: '' };
    } else if (cfg.days) {
      currentEnd = new Date(today);
      currentStart = new Date(today);
      currentStart.setDate(currentStart.getDate() - (cfg.days - 1));
    } else {
      currentStart = new Date(today.getFullYear(), today.getMonth() - (cfg.months - 1), 1);
      currentEnd = today;
    }

    if (!previous) {
      return { start: dashToISO(currentStart), end: dashToISO(currentEnd) };
    }

    const days = Math.max(1, Math.round((currentEnd - currentStart) / 86400000) + 1);
    const previousEnd = new Date(currentStart);
    previousEnd.setDate(previousEnd.getDate() - 1);
    const previousStart = new Date(previousEnd);
    previousStart.setDate(previousStart.getDate() - (days - 1));
    return { start: dashToISO(previousStart), end: dashToISO(previousEnd) };
  }
