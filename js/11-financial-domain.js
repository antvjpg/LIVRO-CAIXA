/* LIVRO-CAIXA · js/11-financial-domain.js — domínio financeiro (app.js: 586-641). Separação por responsabilidade; conteúdo preservado. */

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
  let BUDGET_ALERT_STORAGE_KEY;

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

  let BACKUP_SCHEMA_VERSION;

  let SESSION_IDLE_MS;
 // 30 minutos de inatividade
  let sessionIdleTimer;

  let sessionLastActivity;

  let sessionSecurityStarted;
