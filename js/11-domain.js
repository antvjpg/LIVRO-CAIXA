/* LIVRO-CAIXA · js/11-domain.js — domínio financeiro (app.js: 586-641). Separação por responsabilidade; conteúdo preservado. */

  /* [JS 04] DOMÍNIO FINANCEIRO / CÁLCULOS / NORMALIZAÇÕES */
  function getFinancialCycleStartDay() {
    const stored = Number(localStorage.getItem(FINANCIAL_CYCLE_STORAGE_KEY));
    return (stored >= 1 && stored <= 28) ? stored : 1;
  }
  function setFinancialCycleStartDay(day) {
    const safe = Math.min(28, Math.max(1, Number(day) || 1));
    localStorage.setItem(FINANCIAL_CYCLE_STORAGE_KEY, String(safe));
    return safe;
  }
  function financialCycleKeyForDate(dateStr) {
    const startDay = getFinancialCycleStartDay();
    const d = new Date((dateStr || todayISO()) + 'T00:00:00');
    const cycleMonthIndex = d.getDate() >= startDay ? d.getMonth() : d.getMonth() - 1;
    const cd = new Date(d.getFullYear(), cycleMonthIndex, 1);
    return `${cd.getFullYear()}-${String(cd.getMonth() + 1).padStart(2, '0')}`;
  }
  function financialCycleRangeForKey(cycleKey) {
    const startDay = getFinancialCycleStartDay();
    const [y, m] = cycleKey.split('-').map(Number);
    const start = new Date(y, m - 1, startDay);
    const end = new Date(y, m, startDay - 1);
    const toISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { start: toISO(start), end: toISO(end) };
  }
  function currentFinancialCycleKey() { return financialCycleKeyForDate(todayISO()); }

  function activePeriodRange() {
    if (viewPeriod.mode === 'all') return { start: null, end: null };
    return { start: `${viewPeriod.month}-01`, end: monthEndDate(viewPeriod.month) };
  }
  function periodLabel() {
    if (viewPeriod.mode === 'all') return 'Todos / Todo o histórico';
    const [year, month] = viewPeriod.month.split('-').map(Number);
    const name = new Date(year, month - 1, 1).toLocaleDateString('pt-BR', { month:'long' });
    return `${name.charAt(0).toUpperCase()}${name.slice(1)}/${year}`;
  }
  function periodMatchesDate(date) {
    if (viewPeriod.mode === 'all') return true;
    const value = String(date || '');
    const range = activePeriodRange();
    return value >= range.start && value <= range.end;
  }
  function periodMatchesMovement(y) {
    return periodMatchesDate(y?.date);
  }

  let BUDGET_ALERT_STORAGE_KEY = 'livrocaixa_budget_alerts_shown';

  function getShownBudgetAlerts() {
    try { return JSON.parse(localStorage.getItem(BUDGET_ALERT_STORAGE_KEY) || '{}'); } catch (err) { return {}; }
  }
  function markBudgetAlertShown(key) {
    const shown = getShownBudgetAlerts();
    shown[key] = true;
    try { localStorage.setItem(BUDGET_ALERT_STORAGE_KEY, JSON.stringify(shown)); } catch (err) {}
  }


  // Segurança: os dados financeiros podem conter texto fornecido pelo usuário.
  // Nunca interpolamos texto bruto em HTML.
  function escapeHTML(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* Agrupamento visual por instituição — camada derivada apenas, sem
     persistência. A instituição é metadado de custódia/origem/plataforma no
     investimento; o agrupamento serve só à apresentação. */
  function normalizeInstitutionKey(value) {
    const normalized = String(value ?? '').trim().toLowerCase();
    return normalized || 'sem-instituicao';
  }

  function groupInvestmentsByInstitution(investments) {
    const list = Array.isArray(investments) ? investments : [];
    const groups = [];
    const byKey = new Map();
    list.forEach(inv => {
      const raw = inv?.institution;
      const key = normalizeInstitutionKey(raw);
      const label = String(raw ?? '').trim() || 'Sem instituição';
      let group = byKey.get(key);
      if (!group) {
        group = { key, label, investments: [] };
        byKey.set(key, group);
        groups.push(group);
      }
      group.investments.push(inv);
    });
    return groups.map(group => ({
      key: group.key,
      label: group.label,
      investments: group.investments
    }));
  }

  function bankBalance(bankId) {
    const bank = banks.find(b => b.id === bankId);
    const initial = bank ? (bank.initial || 0) : 0;
    return entries.filter(e => e.bank === bankId).reduce((sum, e) => sum + (e.type === 'in' ? e.amount : -e.amount), initial);
  }

  function totalBankBalance() {
    return banks.reduce((sum, b) => sum + bankBalance(b.id), 0);
  }

  let SATS_PER_BTC = 100000000;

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

  function movementDelta(y) {
    const amount = Number(y.amount) || 0;
    return (y.kind === 'resgate' ? -1 : 1) * amount;
  }
  function fixedIncomeMovementTotal(item) {
    return yieldsLog
      .filter(y => y.targetType === 'invest' && y.targetId === item.id)
      .reduce((sum, y) => sum + movementDelta(y), 0);
  }
  function fixedIncomeInitialValue(item) {
    if (Number.isFinite(Number(item.initialValue))) return Number(item.initialValue);
    // Compatibilidade: registros antigos usavam item.value como saldo acumulado.
    return Number(item.value || 0) - fixedIncomeMovementTotal(item);
  }
  function fixedIncomeCurrentValue(item) {
    return Math.max(0, fixedIncomeInitialValue(item) + fixedIncomeMovementTotal(item));
  }
  function syncDerivedInvestmentValue(item) {
    if (item && item.type === 'Renda Fixa') item.value = fixedIncomeCurrentValue(item);
    return item;
  }

  function balanceAtDate(bankId, cutoff, sourceEntries = entries) {
    const bank = banks.find(item => item.id === bankId);
    return Number(bank?.initial || 0) + sourceEntries.filter(entry => entry.bank === bankId && String(entry.date || '') <= cutoff).reduce((sum, entry) => sum + (entry.type === 'in' ? Number(entry.amount || 0) : -Number(entry.amount || 0)), 0);
  }
  function pocketBalanceAtDate(pocket, cutoff, sourceYields = yieldsLog) {
    const initial = Number(pocket?.initial ?? pocket?.value ?? 0) || 0;
    return initial + sourceYields.filter(item => item.targetType === 'pocket' && item.targetId === pocket.id && String(item.dateEnd || item.date || '') <= cutoff).reduce((sum, item) => sum + (item.kind === 'resgate' ? -1 : 1) * Number(item.amount || 0), 0);
  }
  function investmentValueAtDate(inv, cutoff, sourceYields = yieldsLog) {
    if (inv.type === 'Renda Fixa') return Math.max(0, fixedIncomeInitialValue(inv) + sourceYields.filter(item => item.targetType === 'invest' && item.targetId === inv.id && String(item.dateEnd || item.date || '') <= cutoff).reduce((sum, item) => sum + movementDelta(item), 0));
    if (isCryptoType(inv.type)) {
      const units = cryptoInitialUnits(inv) + sourceYields.filter(item => item.targetType === 'invest' && item.targetId === inv.id && String(item.dateEnd || item.date || '') <= cutoff).reduce((sum, item) => sum + (item.kind === 'resgate' ? -1 : 1) * Number(item.units || 0), 0);
      const points = Array.isArray(inv.priceHistory) ? inv.priceHistory.filter(item => String(item.date || '') <= cutoff).sort((a, b) => String(a.date || '').localeCompare(String(b.date || ''))) : [];
      const price = Number(points.at(-1)?.price || inv.price || 0);
      return Math.max(0, cryptoValueFromUnits(inv.type, units, price));
    }
    return Math.max(0, Number(inv.value ?? 0));
  }

  function dashPatrimonyAt(cutoff) {
    if (!cutoff) return 0;
    const banksAt = banks.reduce((sum, bank) => sum + balanceAtDate(bank.id, cutoff), 0);
    const pocketsAt = pockets.reduce((sum, pocket) => sum + pocketBalanceAtDate(pocket, cutoff), 0);
    const investmentsAt = investments.reduce((sum, inv) => sum + investmentValueAtDate(inv, cutoff), 0);
    return banksAt + pocketsAt + investmentsAt;
  }

  function dashPatrimonyParts(cutoff) {
    return {
      banks: banks.reduce((sum, bank) => sum + balanceAtDate(bank.id, cutoff), 0),
      pockets: pockets.reduce((sum, pocket) => sum + pocketBalanceAtDate(pocket, cutoff), 0),
      investments: investments.reduce((sum, inv) => sum + investmentValueAtDate(inv, cutoff), 0)
    };
  }

  function totalInvestBalance() {
    return investments.reduce((sum, i) => {
      if (i.type === 'Renda Fixa') return sum + fixedIncomeCurrentValue(i);
      let v = Number(i.value);
      if (!(v >= 0) || (v === 0 && isCryptoType(i.type) && cryptoCurrentUnits(i) > 0 && Number(i.price) > 0)) {
        v = cryptoValueFromUnits(i.type, cryptoCurrentUnits(i), i.price || 0);
      }
      return sum + (Number(v) || 0);
    }, 0);
  }

  function pocketMovementTotal(pocketId, excludeId = null) {
    return yieldsLog
      .filter(y => y.targetType === 'pocket' && y.targetId === pocketId && y.id !== excludeId)
      .reduce((sum, y) => sum + (y.kind === 'resgate' ? -1 : 1) * (Number(y.amount) || 0), 0);
  }

  function pocketCurrentBalance(pocket) {
    const initial = Number(pocket.initial ?? pocket.value ?? 0) || 0;
    return initial + pocketMovementTotal(pocket.id);
  }

  function normalizePockets() {
    pockets.forEach(p => {
      if (p.initial == null) {
        const currentStored = Number(p.value) || 0;
        const movementTotal = pocketMovementTotal(p.id);
        p.initial = currentStored - movementTotal;
      }
      if ('value' in p) delete p.value;
    });
  }

  function totalPocketBalance() {
    return pockets.reduce((sum, p) => sum + pocketCurrentBalance(p), 0);
  }

  function dashboardMonthSeries(count = 6) {
    const entriesByMonth = new Map();
    const entriesByBank = new Map();
    for (const entry of entries) {
      const month = String(entry.date || '').slice(0, 7);
      if (month) (entriesByMonth.get(month) || entriesByMonth.set(month, []).get(month)).push(entry);
      if (entry.bank) (entriesByBank.get(entry.bank) || entriesByBank.set(entry.bank, []).get(entry.bank)).push(entry);
    }
    const yieldsByTarget = new Map();
    for (const item of yieldsLog) {
      const key = `${item.targetType}:${item.targetId}`;
      (yieldsByTarget.get(key) || yieldsByTarget.set(key, []).get(key)).push(item);
    }
    return Array.from({ length: count }, (_, index) => {
      const offset = index - count + 1;
      const month = monthKeyOffset(offset);
      const cutoff = monthEndDate(month);
      const monthEntries = entriesByMonth.get(month) || [];
      const income = monthEntries.filter(entry => entry.type === 'in' && String(entry.date || '').startsWith(month)).reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
      const expense = monthEntries.filter(entry => entry.type === 'out' && String(entry.date || '').startsWith(month)).reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
      const banksAt = banks.reduce((sum, bank) => sum + balanceAtDate(bank.id, cutoff, entriesByBank.get(bank.id) || []), 0);
      const pocketsAt = pockets.reduce((sum, pocket) => sum + pocketBalanceAtDate(pocket, cutoff, yieldsByTarget.get(`pocket:${pocket.id}`) || []), 0);
      const investmentsAt = investments.reduce((sum, inv) => sum + investmentValueAtDate(inv, cutoff, yieldsByTarget.get(`invest:${inv.id}`) || []), 0);
      return { month, label: new Date(`${month}-01T00:00:00`).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), income, expense, net: income - expense, patrimony: banksAt + pocketsAt + investmentsAt };
    });
  }

  function normalizeGoals() {
    const validStatuses = new Set(['active', 'completed', 'paused', 'cancelled']);

    goals.forEach(goal => {
      if (!goal || typeof goal !== 'object') return;

      if (!goal.id) {
        goal.id = 'goal' + Date.now() + Math.random().toString(36).slice(2, 7);
      }

      if (goal.name == null) goal.name = '';
      goal.name = String(goal.name).slice(0, 200);

      if (goal.icon == null || !String(goal.icon).trim()) goal.icon = 'target';
      else {
        // Converte emojis legados via resolvedor central; preservar IDs Tabler válidos
        const resolved = typeof LC_ICON !== 'undefined' ? LC_ICON.resolveIcon(String(goal.icon)) : String(goal.icon);
        // Se o resolvedor retornou 'target' (ou fallback), mantém; senão, usa o valor resolvido
        goal.icon = resolved === 'target' || !resolved ? 'target' : resolved;
      }

      if (goal.targetAmount == null) {
        goal.targetAmount = 0;
      } else {
        const target = Number(goal.targetAmount);
        goal.targetAmount = Number.isFinite(target) ? Math.max(0, target) : 0;
      }

      if (!goal.startDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(goal.startDate))) {
        const created = String(goal.createdAt || '');
        goal.startDate = /^\d{4}-\d{2}-\d{2}/.test(created)
          ? created.slice(0, 10)
          : todayISO();
      }

      if (!Object.prototype.hasOwnProperty.call(goal, 'caixinhaId') || !goal.caixinhaId) {
        goal.caixinhaId = null;
      } else {
        goal.caixinhaId = String(goal.caixinhaId);
      }

      if (!goal.sourceType) {
        goal.sourceType = goal.caixinhaId ? 'pocket' : null;
      }
      if (!goal.sourceId) {
        goal.sourceId = goal.caixinhaId || null;
      }
      if (goal.sourceType && !['bank', 'pocket', 'invest'].includes(goal.sourceType)) {
        goal.sourceType = null;
        goal.sourceId = null;
      }
      if (goal.sourceId != null) goal.sourceId = String(goal.sourceId);

      if (!validStatuses.has(goal.status)) {
        goal.status = 'active';
      }

      if (goal.deadline == null || !/^\d{4}-\d{2}-\d{2}$/.test(String(goal.deadline))) goal.deadline = '';
      if (goal.desc == null) goal.desc = '';
      else goal.desc = String(goal.desc).slice(0, 500);

      if (!goal.createdAt) goal.createdAt = todayISO();
      if (!goal.updatedAt) goal.updatedAt = goal.createdAt;
    });
  }

  function goalCurrentAmount(goal) {
    if (!goal) return null;

    const sourceType = goal.sourceType || (goal.caixinhaId ? 'pocket' : null);
    const sourceId = goal.sourceId || goal.caixinhaId || null;

    if (sourceType === 'bank' && sourceId) {
      const bank = banks.find(b => b.id === sourceId);
      return bank ? bankBalance(sourceId) : null;
    }

    if (sourceType === 'pocket' && sourceId) {
      const pocket = pockets.find(p => p.id === sourceId);
      return pocket ? pocketCurrentBalance(pocket) : null;
    }

    if (sourceType === 'invest' && sourceId) {
      const investment = investments.find(i => i.id === sourceId);
      return investment ? investmentValueAtDate(investment, todayISO()) : null;
    }

    if (Object.prototype.hasOwnProperty.call(goal, 'currentAmount')) {
      const legacyCurrent = Number(goal.currentAmount);
      return Number.isFinite(legacyCurrent) ? Math.max(0, legacyCurrent) : null;
    }

    return null;
  }

  function netFlowForMonth(monthKey) {
    return entries.filter(entry => String(entry.date || '').startsWith(monthKey)).reduce((sum, entry) => sum + (entry.type === 'in' ? Number(entry.amount || 0) : -Number(entry.amount || 0)), 0);
  }

  function monthlyFlowInsight() {
    const current = netFlowForMonth(monthKeyOffset(0));
    const previous = netFlowForMonth(monthKeyOffset(-1));
    if (current === 0 && previous === 0) return { kind:'neutral', value:'Sem comparativo mensal', detail:'Registre lançamentos em meses diferentes' };
    if (previous === 0) return { kind: current >= 0 ? 'positive' : 'negative', value:fmt(current), detail:'Fluxo líquido no mês atual' };
    const delta = ((current - previous) / Math.abs(previous)) * 100;
    const arrow = delta >= 0 ? '↑' : '↓';
    return { kind:delta >= 0 ? 'positive' : 'negative', value:`${arrow} ${Math.abs(delta).toFixed(1).replace('.', ',')}%`, detail:'em relação ao fluxo do mês anterior' };
  }

  function percentOfTotal(value, total) {
    if (!Number.isFinite(total) || total <= 0) return null;
    return Math.max(0, value / total * 100);
  }

  // Score de saúde financeira (puro; usado pelo dashboard)
  function dashClampPct(value, target) {
    if (!Number.isFinite(value) || !Number.isFinite(target) || target <= 0) return null;
    return Math.max(0, Math.min(100, (value / target) * 100));
  }
  function dashFinanceScore(parts) {
    const valid = (parts || []).filter(value => Number.isFinite(value));
    if (!valid.length) return null;
    const score = Math.round(valid.reduce((sum, value) => sum + value, 0) / valid.length);
    return {
      value: score,
      label: score >= 70 ? 'Saudável' : score >= 40 ? 'Regular' : 'Atenção',
      tone: score >= 70 ? 'positive' : score >= 40 ? 'neutral' : 'warning',
      components: valid.length
    };
  }
  function dashScoreComponents(flow, fixedExpenses, committed, patrimony, patrimonyStart, overdueCount) {
    const parts = [];
    if (flow && flow.income > 0) {
      parts.push(dashClampPct((flow.net / flow.income) * 100, 20));
      if (Number.isFinite(fixedExpenses)) {
        parts.push(dashClampPct(60 - (fixedExpenses / flow.income) * 100, 60));
      }
    }
    if (Number.isFinite(committed) && patrimony > 0) {
      parts.push(dashClampPct(50 - (committed / patrimony) * 100, 50));
    }
    if (Number.isFinite(patrimonyStart) && patrimonyStart > 0 && patrimony > 0) {
      const growth = ((patrimony - patrimonyStart) / patrimonyStart) * 100;
      parts.push(dashClampPct(growth + 10, 20));
    }
    if (Number.isFinite(overdueCount) && (flow.income > 0 || patrimony > 0)) {
      parts.push(Math.max(0, 100 - overdueCount * 30));
    }
    return parts;
  }

  function financialIcon(kind) {
    const icons = {
      wallet: '<i class="fi fi-rr-wallet" aria-hidden="true"></i>',
      bank: '<i class="fi fi-rr-building" aria-hidden="true"></i>',
      box: '<i class="fi fi-rr-box" aria-hidden="true"></i>',
      growth: '<i class="fi fi-rr-chart-line-up" aria-hidden="true"></i>'
    };
    return icons[kind] || icons.wallet;
  }

