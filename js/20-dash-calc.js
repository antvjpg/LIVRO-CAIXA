/* LIVRO-CAIXA — 20-dash-calc.js: cálculo/modelo do dashboard (derivado de estado) */

  // ---------------------------------------------------------------------------
  // Cálculo / modelo (derivado de estado)
  // ---------------------------------------------------------------------------

  function dashBuildScope(range, account = dashFilters.account) {
    const start = range.start;
    const end = range.end;
    const transferIds = transferCategoryIds();
    const rows = [];

    for (const entry of entries) {
      const date = String(entry.date || '');
      if (date < start || date > end) continue;
      if (account && entry.bank !== account) continue;
      rows.push({ entry, transfer: isTransferEntry(entry, transferIds) });
    }
    return rows;
  }

  function dashFlowOf(rows) {
    let income = 0;
    let expense = 0;
    let transfers = 0;
    for (const row of rows) {
      if (row.transfer) { transfers += 1; continue; }
      const value = Number(row.entry.amount || 0);
      if (row.entry.type === 'in') income += value;
      else if (row.entry.type === 'out') expense += value;
    }
    return { income, expense, net: income - expense, transfers, count: rows.length };
  }

  /* Blocos do gráfico de fluxo: dia (7d), pedaços de 5 dias (30d), mês (6m/1y). */
  function dashBuckets(range) {
    const cfg = dashPreset();
    const out = [];
    const startD = dashParseISO(range.start);
    const endD = dashParseISO(range.end);
    if (!startD || !endD || endD < startD) return out;

    if (cfg.bucket === 'month') {
      let cursor = new Date(startD.getFullYear(), startD.getMonth(), 1);
      let guard = 0;
      while (cursor <= endD && guard < 36) {
        guard += 1;
        const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
        const monthStart = `${key}-01`;
        const monthEnd = monthEndDate(key);
        out.push({
          start: monthStart < range.start ? range.start : monthStart,
          end: monthEnd > range.end ? range.end : monthEnd,
          label: new Date(`${key}-01T00:00:00`).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
          title: formatMonthLabel(key)
        });
        cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
      }
      return out;
    }

    if (cfg.bucket === 'day') {
      const cursor = new Date(startD);
      let guard = 0;
      while (cursor <= endD && guard < 40) {
        guard += 1;
        const iso = dashToISO(cursor);
        out.push({ start: iso, end: iso, label: dashShortDate(iso), title: dashLongDate(iso) });
        cursor.setDate(cursor.getDate() + 1);
      }
      return out;
    }

    const size = Math.max(1, Math.ceil(Number(cfg.days || 30) / 5));
    let cursor = new Date(startD);
    let guard = 0;
    while (cursor <= endD && guard < 40) {
      guard += 1;
      const chunkEnd = new Date(cursor);
      chunkEnd.setDate(chunkEnd.getDate() + size - 1);
      const effectiveEnd = chunkEnd > endD ? endD : chunkEnd;
      const chunkStartISO = dashToISO(cursor);
      const chunkEndISO = dashToISO(effectiveEnd);
      out.push({
        start: chunkStartISO,
        end: chunkEndISO,
        label: dashShortDate(chunkStartISO),
        title: `${dashLongDate(chunkStartISO)} a ${dashLongDate(chunkEndISO)}`
      });
      cursor = new Date(effectiveEnd);
      cursor.setDate(cursor.getDate() + 1);
    }
    return out;
  }


  function dashPercentDelta(current, previous) {
    if (!dashFilters.compare) return null;
    if (!Number.isFinite(previous) || Math.abs(previous) < 0.005) return null;
    const pct = ((current - previous) / Math.abs(previous)) * 100;
    const rounded = Math.abs(pct) < 0.05 ? 0 : pct;
    if (Math.abs(rounded) > 999) return null;
    return {
      pct: rounded,
      up: rounded >= 0,
      text: `${rounded >= 0 ? '+' : ''}${rounded.toFixed(1).replace('.', ',')}%`
    };
  }

  function dashMoneyDelta(current, previous) {
    if (!dashFilters.compare) return null;
    if (!Number.isFinite(previous)) return null;
    const diff = current - previous;
    if (Math.abs(diff) < 0.005) return null;
    return { pct: diff, up: diff >= 0, text: `${diff >= 0 ? '+' : ''}${fmt(diff)}` };
  }

  function dashCategoryRanking(currentRows, previousRows) {
    const current = new Map();
    const previous = new Map();
    let total = 0;

    for (const row of currentRows) {
      if (row.transfer || row.entry.type !== 'out') continue;
      const key = row.entry.category || '__none__';
      const value = Number(row.entry.amount || 0);
      current.set(key, (current.get(key) || 0) + value);
      total += value;
    }
    for (const row of previousRows) {
      if (row.transfer || row.entry.type !== 'out') continue;
      const key = row.entry.category || '__none__';
      previous.set(key, (previous.get(key) || 0) + Number(row.entry.amount || 0));
    }

    const rows = Array.from(current.entries())
      .map(([id, amount]) => {
        const category = id === '__none__' ? null : categories.find(item => item.id === id);
        const base = previous.get(id) || 0;
        let delta = null;
        if (dashFilters.compare) {
          if (base > 0) {
            const pct = ((amount - base) / base) * 100;
            delta = { up: pct >= 0, text: `${pct >= 0 ? '+' : ''}${pct.toFixed(1).replace('.', ',')}%` };
          } else if (amount > 0) {
            delta = { up: null, text: 'novo' };
          }
        }
        return {
          id,
          name: category ? category.name : 'Sem categoria',
          color: categoryColor(category),
          amount,
          share: total > 0 ? (amount / total) * 100 : 0,
          delta
        };
      })
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 8);

    return { rows, total };
  }

  function dashBudgetRows() {
    const cycle = currentFinancialCycleKey();
    const rows = [];
    categories.forEach(category => {
      const budget = budgetFor(category.id);
      if (!budget || !(Number(budget.amount) > 0)) return;
      const planned = Number(budget.amount) || 0;
      const spent = budgetSpent(category.id, cycle);
      rows.push({
        id: category.id,
        name: category.name,
        planned,
        spent,
        rest: planned - spent,
        pct: planned > 0 ? (spent / planned) * 100 : 0
      });
    });
    return { cycle, rows: rows.sort((a, b) => b.pct - a.pct) };
  }

  function dashCardSummary() {
    const adapter = window.LivroCaixaCardAdapter;
    if (!adapter || typeof adapter.isReady !== 'function' || !adapter.isReady()) return null;
    try {
      return adapter.summarize({
        cards,
        purchases,
        invoiceLaunches,
        referenceDate: todayISO(),
        dueDateFor: typeof invoiceDueDateForPeriod === 'function' ? invoiceDueDateForPeriod : null
      });
    } catch (err) {
      return null;
    }
  }

  /* Contas recorrentes pendentes com vencimento entre hoje e o horizonte. */
  function dashUpcomingBills(horizon) {
    const today = todayISO();
    const start = dashParseISO(today);
    const end = dashParseISO(horizon);
    const rows = [];
    if (!start || !end) return rows;

    let cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    let guard = 0;
    while (cursor <= end && guard < 6) {
      guard += 1;
      const year = cursor.getFullYear();
      const month = cursor.getMonth();
      const key = `${year}-${String(month + 1).padStart(2, '0')}`;
      recurringBills
        .filter(bill => billAppliesToMonth(bill, year, month))
        .forEach(bill => {
          if (billGeneratedForMonth(bill, key) || billPaidForMonth(bill, key)) return;
          const due = String(billDueDateForMonth(bill, year, month) || '').slice(0, 10);
          if (!due || due < today || due > horizon) return;
          rows.push({
            id: `bill_${bill.id}_${key}`,
            name: bill.name || 'Conta recorrente',
            amount: Number(bill.amount || 0),
            due
          });
        });
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    }
    return rows.sort((a, b) => a.due.localeCompare(b.due));
  }

  /* Valor das contas recorrentes cujo vencimento cai dentro do período filtrado. */
  function dashFixedExpenses(range) {
    const startD = dashParseISO(range.start);
    const endD = dashParseISO(range.end);
    if (!startD || !endD) return 0;

    const seen = new Set();
    let total = 0;
    let cursor = new Date(startD.getFullYear(), startD.getMonth(), 1);
    let guard = 0;
    while (cursor <= endD && guard < 36) {
      guard += 1;
      const year = cursor.getFullYear();
      const month = cursor.getMonth();
      recurringBills
        .filter(bill => billAppliesToMonth(bill, year, month))
        .forEach(bill => {
          const due = String(billDueDateForMonth(bill, year, month) || '').slice(0, 10);
          if (!due || due < range.start || due > range.end) return;
          const dedupeKey = `${bill.id}_${due}`;
          if (seen.has(dedupeKey)) return;
          seen.add(dedupeKey);
          total += Number(bill.amount || 0);
        });
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    }
    return total;
  }

  function dashObligations(cardSummary) {
    const today = todayISO();
    const horizon = dashShiftDays(today, 30);
    const bills = dashUpcomingBills(horizon);
    const invoices = (cardSummary && Array.isArray(cardSummary.dueDates) ? cardSummary.dueDates : [])
      .map(item => ({
        id: `card_${item.cardId}_${item.periodKey}`,
        name: `Fatura ${item.label || 'cartão'}`,
        amount: Number(item.amount || 0),
        due: String(item.dueDate || '').slice(0, 10)
      }))
      .filter(item => item.due);

    const all = bills.concat(invoices).sort((a, b) => a.due.localeCompare(b.due));
    const buckets = [
      { key: 'overdue', label: 'Vencidas', hint: 'vencidas até hoje', rows: [] },
      { key: 'today', label: 'Vencem hoje', hint: 'vencimento de hoje', rows: [] },
      { key: 'd7', label: 'Próximos 7 dias', hint: 'hoje + 7 dias', rows: [] },
      { key: 'd30', label: 'Próximos 30 dias', hint: 'hoje + 8 a 30 dias', rows: [] },
      { key: 'later', label: 'Após 30 dias', hint: 'faturas com vencimento mais distante', rows: [] }
    ];

    all.forEach(item => {
      let key = 'later';
      if (item.due < today) key = 'overdue';
      else if (item.due === today) key = 'today';
      else if (item.due <= dashShiftDays(today, 7)) key = 'd7';
      else if (item.due <= dashShiftDays(today, 30)) key = 'd30';
      buckets.find(bucket => bucket.key === key).rows.push(item);
    });

    const committedBills = bills.reduce((sum, item) => sum + item.amount, 0);
    return { buckets, committedBills, today, horizon, total: all.length };
  }

  function dashGoalRows() {
    return goals.map(goal => {
      const plan = goalPlanning(goal);
      const target = plan.target;
      const current = plan.current;
      const raw = plan.hasCurrent && target > 0 ? (current / target) * 100 : null;
      return {
        id: goal.id,
        name: goal.name || 'Meta',
        target,
        current,
        hasCurrent: plan.hasCurrent,
        raw,
        pct: raw == null ? 0 : Math.min(100, Math.max(0, raw)),
        overdue: plan.overdue,
        deadline: goal.deadline || null
      };
    });
  }


  function dashHealthMetric(label, value, tone, detail, base, icon) {
    return { label, value, tone, detail: detail || '', base: base || null, icon: icon || '' };
  }

  function dashHealthRows(range, flow, fixedExpenses, patrimony, patrimonyStart, committed) {
    const rows = [];
    const startD = dashParseISO(range.start);
    const endD = dashParseISO(range.end);
    const days = startD && endD ? Math.max(1, Math.round((endD - startD) / 86400000) + 1) : 0;
    const monthlyExpense = days > 0 ? flow.expense / (days / DASH_DAYS_PER_MONTH) : 0;

    rows.push(dashHealthMetric(
      'Taxa de poupança',
      flow.income > 0 ? `${((flow.net / flow.income) * 100).toFixed(1).replace('.', ',')}%` : '—',
      flow.income > 0 && flow.net >= 0 ? 'positive' : flow.income > 0 ? 'negative' : 'neutral',
      'Resultado dividido pelas entradas do período',
      flow.income > 0 ? { label: 'resultado / entradas', value: `${fmt(flow.net)} / ${fmt(flow.income)}` } : null,
      '％'
    ));

    rows.push(dashHealthMetric(
      'Despesas fixas / entradas',
      flow.income > 0 ? `${((fixedExpenses / flow.income) * 100).toFixed(1).replace('.', ',')}%` : '—',
      flow.income > 0 && fixedExpenses / flow.income <= 0.5 ? 'positive' : flow.income > 0 ? 'negative' : 'neutral',
      'Contas recorrentes com vencimento no período',
      { label: 'despesas fixas no período', value: fmt(fixedExpenses) },
      '⟳'
    ));

    rows.push(dashHealthMetric(
      'Comprometimento financeiro',
      patrimony > 0 ? `${((committed / patrimony) * 100).toFixed(1).replace('.', ',')}%` : '—',
      patrimony > 0 && committed / patrimony <= 0.3 ? 'positive' : patrimony > 0 ? 'negative' : 'neutral',
      'Cartões mais contas dos próximos 30 dias sobre o patrimônio',
      { label: 'comprometido', value: fmt(committed) },
      '∑'
    ));

    const growth = patrimonyStart > 0 ? ((patrimony - patrimonyStart) / patrimonyStart) * 100 : null;
    rows.push(dashHealthMetric(
      'Crescimento patrimonial',
      growth == null ? '—' : `${growth >= 0 ? '+' : ''}${growth.toFixed(1).replace('.', ',')}%`,
      growth == null ? 'neutral' : growth >= 0 ? 'positive' : 'negative',
      'Variação do patrimônio entre o início e o fim do período',
      growth == null ? null : { label: 'variação no período', value: fmt(patrimony - patrimonyStart) },
      growth != null && growth < 0 ? '↘' : '↗'
    ));

    rows.push(dashHealthMetric(
      'Reserva financeira',
      monthlyExpense > 0 ? `${(patrimony > 0 ? Math.min(999, patrimony / monthlyExpense) : 0).toFixed(1).replace('.', ',')} meses` : '—',
      monthlyExpense > 0 && patrimony / monthlyExpense >= 3 ? 'positive' : monthlyExpense > 0 ? 'negative' : 'neutral',
      'Patrimônio dividido pela média mensal de saídas do período',
      monthlyExpense > 0 ? { label: 'saída média mensal', value: fmt(monthlyExpense) } : null,
      '🛡'
    ));

    return rows;
  }

  function dashHistoryAvailable(range) {
    const start = range.start;
    if (!start) return false;
    return entries.some(entry => String(entry.date || '') <= start)
      || yieldsLog.some(item => String(item.dateEnd || item.date || '') <= start);
  }


  /* Estimativa do saldo de contas no fim do mês corrente: saldo atual +
     ritmo líquido médio já registrado no mês × dias restantes.
     Considera apenas movimentações com conta bancária (as que alteram o
     saldo exibido) e ignora transferências entre contas. */
  function dashEndOfMonthProjection(balance) {
    const now = new Date();
    const year = now.getFullYear();
    const monthIndex = now.getMonth();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const day = now.getDate();
    const remaining = daysInMonth - day;
    if (remaining < 1 || day < 2 || !Number.isFinite(balance)) return null;
    const scope = dashBuildScope({
      start: dashToISO(new Date(year, monthIndex, 1)),
      end: dashToISO(now)
    });
    let net = 0;
    for (const row of scope) {
      if (row.transfer || !row.entry.bank) continue;
      const value = Number(row.entry.amount || 0);
      net += row.entry.type === 'in' ? value : -value;
    }
    const avgDaily = net / day;
    return {
      value: balance + avgDaily * remaining,
      remaining,
      avgDaily,
      day,
      daysInMonth
    };
  }

  /* Comparativo do mês corrente com o mês anterior (sempre, independente
     do filtro de período do dashboard). Respeta o filtro de conta. */
  function dashMonthComparison() {
    const now = new Date();
    const year = now.getFullYear();
    const monthIndex = now.getMonth();
    const prevDate = new Date(year, monthIndex - 1, 1);
    const currentRange = { start: dashToISO(new Date(year, monthIndex, 1)), end: dashToISO(new Date(year, monthIndex + 1, 0)) };
    const previousRange = { start: dashToISO(prevDate), end: dashToISO(new Date(year, monthIndex, 0)) };
    const currentScope = dashBuildScope(currentRange);
    const previousScope = dashBuildScope(previousRange);
    const current = dashFlowOf(currentScope);
    const previous = dashFlowOf(previousScope);
    const pctChange = (a, b) => {
      if (!Number.isFinite(b) || Math.abs(b) < 0.005) return null;
      return ((a - b) / Math.abs(b)) * 100;
    };
    const outByCategory = scope => {
      const map = new Map();
      for (const row of scope) {
        if (row.transfer || row.entry.type !== 'out') continue;
        const key = row.entry.category || '__none__';
        map.set(key, (map.get(key) || 0) + Number(row.entry.amount || 0));
      }
      return map;
    };
    const currentOut = outByCategory(currentScope);
    const previousOut = outByCategory(previousScope);
    let topCategory = null;
    for (const [id, amount] of currentOut.entries()) {
      const base = previousOut.get(id) || 0;
      const delta = amount - base;
      if (!topCategory || Math.abs(delta) > Math.abs(topCategory.delta)) {
        const category = id === '__none__' ? null : categories.find(item => item.id === id);
        topCategory = { name: category ? category.name : 'Sem categoria', delta, amount, base };
      }
    }
    return {
      currentLabel: formatMonthLabel(`${year}-${String(monthIndex + 1).padStart(2, '0')}`),
      previousLabel: formatMonthLabel(`${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`),
      current,
      previous,
      incomePct: pctChange(current.income, previous.income),
      expensePct: pctChange(current.expense, previous.expense),
      resultPct: pctChange(current.net, previous.net),
      topCategory,
      day: now.getDate(),
      daysInMonth: new Date(year, monthIndex + 1, 0).getDate(),
      hasData: current.count > 0 || previous.count > 0
    };
  }

  // ---------------------------------------------------------------------------
  // Resumo consolidado
  // ---------------------------------------------------------------------------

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

  function buildDashboardSummary(options = {}) {
    const accountOverride = Object.prototype.hasOwnProperty.call(options, 'account');
    let accountFilter = accountOverride ? options.account : dashFilters.account;
    const preset = dashPreset();
    const range = dashRange(false);
    const previousRange = dashRange(true);
    let hasAccount = Boolean(accountFilter);
    let bank = hasAccount ? banks.find(item => item.id === accountFilter) : null;
    if (hasAccount && !bank) {
      accountFilter = '';
      hasAccount = false;
      if (!accountOverride) dashFilters.account = '';
    }

    const scope = dashBuildScope(range, accountFilter);
    const flow = dashFlowOf(scope);
    const previousScope = dashFilters.compare ? dashBuildScope(previousRange, accountFilter) : [];
    const previousFlow = dashFilters.compare ? dashFlowOf(previousScope) : { income: 0, expense: 0, net: 0, transfers: 0, count: 0 };

    const buckets = dashBuckets(range);
    const bucketRows = buckets.map(bucket => {
      const slice = scope.filter(row => row.entry.date >= bucket.start && row.entry.date <= bucket.end);
      const bucketFlow = dashFlowOf(slice);
      return {
        start: bucket.start,
        end: bucket.end,
        label: bucket.label,
        title: bucket.title,
        income: bucketFlow.income,
        expense: bucketFlow.expense,
        net: bucketFlow.net,
        patrimony: dashPatrimonyAt(bucket.end)
      };
    });

    const today = todayISO();
    const patrimony = dashPatrimonyAt(today);
    const patrimonyParts = dashPatrimonyParts(today);
    const patrimonyStart = dashPatrimonyAt(range.start);
    const balanceAvailable = accountFilter ? bankBalance(accountFilter) : totalBankBalance();
    const cardSummary = dashCardSummary();
    const obligations = dashObligations(cardSummary);
    const committedCards = cardSummary ? Number(cardSummary.committed || 0) : 0;
    const committed = committedCards + obligations.committedBills;
    const fixedExpenses = dashFixedExpenses(range);
    const categoriesSummary = dashCategoryRanking(scope, previousScope);
    const budgetsSummary = options.budgetsSummary || dashBudgetRows();
    const historyAvailable = dashHistoryAvailable(range);
    const overdueBucket = (obligations.buckets || []).find(bucket => bucket.key === 'overdue');
    const overdueCount = overdueBucket && Array.isArray(overdueBucket.rows) ? overdueBucket.rows.length : 0;
    const globalFlow = dashFlowOf(dashBuildScope(range, ''));
    const score = dashFinanceScore(dashScoreComponents(globalFlow, fixedExpenses, committed, patrimony, patrimonyStart, overdueCount));
    const projectionEOM = dashEndOfMonthProjection(balanceAvailable);
    const monthComparison = dashMonthComparison();

    return {
      schemaVersion: DASH_SCHEMA_VERSION,
      generatedAt: new Date().toISOString(),
      period: {
        key: dashFilters.period,
        label: preset.label,
        bucket: preset.bucket,
        start: range.start,
        end: range.end,
        text: dashFormatRange(range),
        previous: dashFilters.compare ? previousRange : null,
        previousText: dashFilters.compare ? dashFormatRange(previousRange) : '',
        entries: scope.length
      },
      account: {
        id: accountFilter,
        label: accountFilter && bank ? bank.name : 'Todas as contas'
      },
      compare: dashFilters.compare,
      income: flow.income,
      expense: flow.expense,
      result: flow.net,
      previous: dashFilters.compare
        ? { income: previousFlow.income, expense: previousFlow.expense, result: previousFlow.net }
        : null,
      balanceAvailable,
      patrimony: {
        current: patrimony,
        atStart: patrimonyStart,
        delta: patrimony - patrimonyStart,
        hasHistory: historyAvailable,
        parts: patrimonyParts
      },
      flow: {
        buckets: bucketRows,
        transfers: flow.transfers,
        count: flow.count
      },
      committed: {
        total: committed,
        cards: committedCards,
        bills: obligations.committedBills,
        horizon: obligations.horizon
      },
      categories: categoriesSummary,
      budgets: budgetsSummary,
      obligations,
      cards: cardSummary,
      fixedExpenses,
      goals: dashGoalRows(),
      health: dashHealthRows(range, globalFlow, fixedExpenses, patrimony, patrimonyStart, committed),
      score,
      projectionEOM,
      monthComparison,
      insights: getDashboardAlerts()
    };
  }


  // ---------------------------------------------------------------------------
  // Render: cards do dashboard
  // ---------------------------------------------------------------------------

