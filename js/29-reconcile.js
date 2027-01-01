/* LIVRO-CAIXA · js/29-reconcile.js — investimentos e movimentos (app.js: 12813-13397). Separação por responsabilidade; conteúdo preservado. */


  function updateInvestmentMainValue() {
    const type = document.getElementById('iTipo').value;
    if (!isCryptoType(type)) return;
    const rawInitial = parseFloat(document.getElementById('iUnidades').value) || 0;
    const initialUnits = isBitcoinType(type) ? Math.round(rawInitial) : rawInitial;
    const item = editingInvestId ? investments.find(x => x.id === editingInvestId) : null;
    const movementTotal = item ? cryptoMovementTotal(item) : 0;
    const finalUnits = Math.max(0, initialUnits + movementTotal);
    const finalInput = document.getElementById('iUnidadesAtual');
    if (finalInput) finalInput.value = isBitcoinType(type) ? Math.round(finalUnits) : finalUnits;
    const price = readMoneyInput('iCotacao');
    setMoneyInput('iValor', finalUnits > 0 && price > 0 ? cryptoValueFromUnits(type, finalUnits, price) : 0);
  }

  function openNewPocketModal() {
    editingPocketId = null;
    document.getElementById('pNome').value = '';
    document.getElementById('pObjetivo').value = '';
    setMoneyInput('pMetaValor', 0);
    renderBankSelects();
    document.getElementById('pBancoOrigem').value = '';
    setMoneyInput('pInicial', 0);
    setMoneyInput('pAtual', 0);
    document.getElementById('panelPocketTitle').innerHTML = 'Nova Caixinha <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>';
    document.getElementById('pSalvar').textContent = 'Salvar Caixinha';
    openModal('panelPocket');
  }

  /* Conciliação com a corretora: compara a quantidade informada pela corretora
     com o saldo derivado das movimentações e grava UM lançamento de ajuste.
     Não altera cotação, priceHistory nem lastQuoteAt — preço é dado do ativo. */
  let cryptoReconcileTarget;
  let reconcileOpenedState = null;
  let reconcileTriggerElement = null;

  function reconcileCurrentValue(item) {
    if (item.type === 'Renda Fixa') return fixedIncomeCurrentValue(item);
    return Number(item.value) || 0;
  }
  function cryptoReconcileNumbers() {
    const item = investments.find(x => x.id === cryptoReconcileTarget);
    if (!item) return null;
    const raw = parseFloat(document.getElementById('crSaldoReal').value);
    if (!isCryptoType(item.type)) {
      const current = reconcileCurrentValue(item);
      if (!isFinite(raw) || raw < 0) return { item, current, informed: null, diff: null };
      const informed = Number(raw.toFixed(2));
      return { item, current, informed, diff: Number((informed - current).toFixed(2)) };
    }
    const current = cryptoCurrentUnits(item);
    if (!isFinite(raw) || raw < 0) return { item, current, informed: null, diff: null };
    const informed = isBitcoinType(item.type) ? Math.round(raw) : Number(raw.toFixed(8));
    return { item, current, informed, diff: Number((informed - current).toFixed(8)) };
  }
  function updateCryptoReconcilePreview() {
    const box = document.getElementById('crPreview');
    const ctx = cryptoReconcileNumbers();
    if (!ctx || !box) return;
    const { item, current, informed, diff } = ctx;
    const show = isCryptoType(item.type) ? (value) => formatCryptoUnits(item.type, value, item.name) : (value) => fmt(value);
    if (informed == null) {
      box.textContent = `Saldo atual: ${show(current)}`;
      return;
    }
    if (diff === 0) {
      box.innerHTML = `Saldo atual: <b>${show(current)}</b><br>Sem diferença — nada a conciliar.`;
      return;
    }
    const kind = diff > 0 ? 'rendimento' : 'resgate';
    box.innerHTML = `Saldo atual: <b>${show(current)}</b><br>`
      + `Saldo informado: <b>${show(informed)}</b><br>`
      + `Diferença: <b>${diff > 0 ? '+' : '−'}${show(Math.abs(diff))}</b> → ${movementKindLabel(kind)}`;
  }

  let pendingPricePoint;


  function upsertPriceHistory(inv, point) {
    if (!inv) return;
    if (!Array.isArray(inv.priceHistory)) inv.priceHistory = [];
    const date = String(point.date || todayISO());
    const index = inv.priceHistory.findIndex(item => item && item.date === date);
    const normalized = { ...point, date };
    if (index >= 0) inv.priceHistory[index] = { ...inv.priceHistory[index], ...normalized };
    else inv.priceHistory.push(normalized);
    inv.priceHistory.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  }

  async function persistInvestmentQuote(inv, quote, source='manual', operation = null) {
    if (!inv || !isCryptoType(inv.type) || !(Number(quote)>0)) return false;
    const units = cryptoCurrentUnits(inv);
    inv.price = Number(quote);
    inv.value = cryptoValueFromUnits(inv.type, units, inv.price);
    inv.lastQuoteAt = new Date().toISOString();
    inv.quoteSource = source === 'api' ? 'api' : 'manual';
    upsertPriceHistory(inv, { date: todayISO(), price: inv.price, units, value: inv.value, source });
    await saveInvestments(operation);
    return true;
  }

  async function fetchCoinMatch(nameQuery) {
    const searchRes = await fetch('https://api.coingecko.com/api/v3/search?query=' + encodeURIComponent(nameQuery));
    if (!searchRes.ok) throw new Error(`CoinGecko search HTTP ${searchRes.status}`);
    const searchData = await searchRes.json();
    return searchData.coins && searchData.coins[0];
  }

  async function fetchCoinPriceBRL(coinId) {
    const priceRes = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=' + coinId + '&vs_currencies=brl');
    if (!priceRes.ok) throw new Error(`CoinGecko price HTTP ${priceRes.status}`);
    const priceData = await priceRes.json();
    return priceData[coinId] && priceData[coinId].brl;
  }

  let sleep = (ms) => new Promise(res => setTimeout(res, ms));


  let QUOTE_STALE_MS = 6 * 60 * 60 * 1000;
 // 6h — saldo usa última cotação salva até então
  function investmentQuoteIsStale(inv) {
    if (!inv || !isCryptoType(inv.type) || cryptoCurrentUnits(inv) <= 0) return false;
    const ts = Date.parse(inv.lastQuoteAt || '');
    return !Number.isFinite(ts) || Date.now() - ts >= QUOTE_STALE_MS;
  }
  async function refreshStaleInvestmentQuotes() {
    if (!currentUser) return;
    const stale = investments.filter(investmentQuoteIsStale);
    if (!stale.length) return;
    try { await updateAllInvestmentPrices({ auto:true, requestedCandidates:stale }); } catch (err) { }
  }


  function applyCachedQuotesToInvestments() {
    try {
      const raw = localStorage.getItem('lc_last_quotes');
      if (!raw) return;
      const snap = JSON.parse(raw);
      if (!snap || !Array.isArray(snap.items)) return;
      const byId = Object.fromEntries(snap.items.map(x => [x.id, x]));
      investments.forEach(inv => {
        if (!isCryptoType(inv.type)) return;
        const c = byId[inv.id];
        if (!c) return;
        const remoteTs = Date.parse(inv.lastQuoteAt || '') || 0;
        const cacheTs = Date.parse(c.lastQuoteAt || '') || 0;
        // usa cache se não tem cotação remota ou se cache é mais recente
        if (!inv.lastQuoteAt || cacheTs >= remoteTs) {
          if (Number(c.price) > 0) inv.price = Number(c.price);
          if (Number(c.value) >= 0) inv.value = Number(c.value);
          if (c.lastQuoteAt) inv.lastQuoteAt = c.lastQuoteAt;
          if (c.quoteSource) inv.quoteSource = c.quoteSource;
          if (c.coinGeckoId) inv.coinGeckoId = c.coinGeckoId;
        }
      });
    } catch (_) {}
  }

  async function updateAllInvestmentPrices({ auto = false, requestedCandidates = null } = {}) {
    const statusEl = document.getElementById('updateAllStatus');
    const btn = document.getElementById('btnUpdateAllPrices');
    const candidates = Array.isArray(requestedCandidates) ? requestedCandidates : investments.filter(inv => isCryptoType(inv.type) && cryptoCurrentUnits(inv) > 0);
    if (candidates.length === 0) {
      if (statusEl) statusEl.textContent = 'Nenhum ativo com unidades cadastradas para atualizar automaticamente (ativos sem "unidades/tokens" precisam ser editados manualmente).';
      return;
    }
    if (btn) btn.disabled = true;
    const icon = btn ? btn.querySelector('.quote-refresh-icon') : null;
    if (icon) icon.classList.add('is-spinning');
    let updated = 0, failed = [];
    for (let i = 0; i < candidates.length; i++) {
      const inv = candidates[i];
      if (statusEl) statusEl.textContent = `Atualizando ${i + 1}/${candidates.length}: ${escapeHTML(inv.name)}...`;
      try {
        const coin = inv.coinGeckoId ? { id: inv.coinGeckoId, symbol: inv.name } : await fetchCoinMatch(inv.name);
        if (!coin) { failed.push(inv.name); continue; }
        const price = await fetchCoinPriceBRL(coin.id);
        if (!(Number(price) > 0)) { failed.push(inv.name); continue; }
        inv.price = Number(price);
        const currentUnits = cryptoCurrentUnits(inv);
        inv.value = cryptoValueFromUnits(inv.type, currentUnits, price);
        inv.lastQuoteAt = new Date().toISOString();
        inv.quoteSource = 'api';
        inv.coinGeckoId = coin.id;
        upsertPriceHistory(inv, { date: todayISO(), price, units: currentUnits, value: inv.value, source: 'api' });
        updated++;
      } catch (err) {
        console.error(err);
        failed.push(inv.name);
      }
      if (i < candidates.length - 1) await sleep(1200); // evita limite de requisições da API
    }
    if (updated > 0) {
      try {
        const quoteSnap = investments.filter(i => isCryptoType(i.type)).map(i => ({
          id: i.id, price: i.price, value: i.value, lastQuoteAt: i.lastQuoteAt, quoteSource: i.quoteSource, coinGeckoId: i.coinGeckoId
        }));
        localStorage.setItem('lc_last_quotes', JSON.stringify({ at: Date.now(), items: quoteSnap }));
      } catch (_) {}
      await persistAll();
    }
    render();
    if (btn) btn.disabled = false;
    if (icon) icon.classList.remove('is-spinning');
    if (statusEl) statusEl.textContent = `${updated} de ${candidates.length} cotação(ões) atualizada(s).` +
      (failed.length ? ` Não encontrados: ${failed.join(', ')}.` : '');
  }

  // Conciliação de caixinha (extraído de 99-init.js; usa globais/DOM no momento do clique)
  let pocketReconcileTarget = null;
  let pocketReconcileOpenedState = null;
  let pocketReconcileTriggerElement = null;

  function pocketReconcileNumbers() {
    const item = pockets.find(x => x.id === pocketReconcileTarget);
    if (!item) return null;
    const raw = parseFloat(document.getElementById('pxSaldoReal').value);
    const current = pocketCurrentBalance(item);
    if (!isFinite(raw) || raw < 0) return { item, current, informed: null, diff: null };
    const informed = Number(raw.toFixed(2));
    return { item, current, informed, diff: Number((informed - current).toFixed(2)) };
  }

  function updatePocketReconcilePreview() {
    const box = document.getElementById('pxPreview');
    const ctx = pocketReconcileNumbers();
    if (!ctx || !box) return;
    const { current, informed, diff } = ctx;
    if (informed == null) { box.textContent = `Saldo atual: ${fmt(current)}`; return; }
    if (diff === 0) { box.innerHTML = `Saldo atual: <b>${fmt(current)}</b><br>Sem diferença — nada a conciliar.`; return; }
    const kind = diff > 0 ? 'rendimento' : 'resgate';
    box.innerHTML = `Saldo atual: <b>${fmt(current)}</b><br>`
      + `Saldo informado: <b>${fmt(informed)}</b><br>`
      + `Diferença: <b>${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))}</b> → ${movementKindLabel(kind)}`;
  }

  window.openPocketReconcileModal = function(id) {
    const item = pockets.find(x => x.id === id);
    if (!item) return;
    pocketReconcileTarget = item.id;
    pocketReconcileOpenedState = { balance: pocketCurrentBalance(item) };
    pocketReconcileTriggerElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.getElementById('panelPocketReconcileTitle').innerHTML = `Conciliar — ${escapeHTML(item.name)} <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>`;
    document.getElementById('panelPocketReconcileHint').textContent =
      `Informe o saldo total que consta na instituição. A diferença em relação ao saldo atual (${fmt(pocketCurrentBalance(item))}) vira um lançamento de ajuste.`;
    const input = document.getElementById('pxSaldoReal');
    input.value = '';
    updatePocketReconcilePreview();
    openModal('panelPocketReconcile');
    setTimeout(() => input.focus(), 80);
  };
  document.getElementById('pxSaldoReal')?.addEventListener('input', updatePocketReconcilePreview);
  document.getElementById('pxConfirmar').onclick = async () => {
    const button = document.getElementById('pxConfirmar');
    const preview = document.getElementById('pxPreview');
    if (button.disabled) return;
    const ctx = pocketReconcileNumbers();
    if (!ctx) return;
    const { item, current, informed, diff } = ctx;
    const fail = (message) => {
      if (preview) preview.textContent = message;
      else alert(message);
    };
    if (informed == null) { fail('Informe um saldo válido.'); return; }
    if (diff === 0) { fail('O saldo informado já confere com o saldo atual.'); return; }
    if (pocketReconcileOpenedState && pocketReconcileOpenedState.balance !== current) {
      fail('Esta caixinha mudou desde a abertura do painel. Feche e abra a conciliação novamente.');
      return;
    }
    const kind = diff > 0 ? 'rendimento' : 'resgate';
    const ratio = current > 0 ? Math.abs(diff) / current : Infinity;
    const confirmed = window.confirm(
      `Aplicar ajuste de conciliação?\n\nCaixinha: ${item.name}\n`
      + `Saldo atual: ${fmt(current)}\nSaldo informado: ${fmt(informed)}\n`
      + `Diferença: ${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))} → ${movementKindLabel(kind)}`
      + (ratio > 1 ? '\n\nAtenção: a diferença supera 100% do saldo atual.' : '')
    );
    if (!confirmed) return;

    const beforeLength = yieldsLog.length;
    const reconciliation = { previous: current, informed, diff, at: new Date().toISOString() };
    button.disabled = true;
    try {
      yieldsLog.push({
        id: 'imv' + Date.now() + Math.random().toString(36).slice(2, 7),
        targetType: 'pocket',
        targetId: item.id,
        kind,
        date: todayISO(),
        dateEnd: todayISO(),
        amount: Math.abs(diff),
        desc: 'Ajuste de conciliação',
        isReconciliationAdjustment: true,
        reconciliation
      });
      render();
      await persistAll();
    } catch (err) {
      yieldsLog.length = beforeLength;
      render();
      fail('Não foi possível salvar o ajuste; a alteração foi desfeita. Tente novamente.');
      console.error(err);
      return;
    } finally {
      button.disabled = false;
    }
    pocketReconcileTarget = null;
    pocketReconcileOpenedState = null;
    closeAllPanels();
    if (pocketReconcileTriggerElement && pocketReconcileTriggerElement.isConnected) pocketReconcileTriggerElement.focus();
  };

  // Salvar movimento de caixinha (extraído de 99-init.js)
  document.getElementById('pmSalvar').onclick = async () => {
    if (!pocketMovementTarget) return;
    const item = pockets.find(x => x.id === pocketMovementTarget.id);
    if (!item) return;
    const date = document.getElementById('pmData').value || todayISO();
    const dateEnd = date;
    const amount = readMoneyInput('pmValor');
    const desc = document.getElementById('pmDesc').value.trim();
    const kind = pocketMovementTarget.kind;
    if (!isFinite(amount) || amount <= 0) { alert('Informe um valor válido.'); return; }

    const delta = kind === 'resgate' ? -amount : amount;
    const baseBalance = pocketCurrentBalance(item) - (pocketMovementEditingId ? movementDelta(yieldsLog.find(y => y.id === pocketMovementEditingId) || {}) : 0);
    if (baseBalance + delta < 0) { alert('O resgate não pode ser maior que o saldo disponível.'); return; }
    if (pocketMovementEditingId) {
      const old = yieldsLog.find(x => x.id === pocketMovementEditingId);
      if (old) {
        old.date = date;
        old.dateEnd = dateEnd;
        old.amount = amount;
        old.desc = desc;
        old.kind = kind;
      }
      pocketMovementEditingId = null;
    } else {
      yieldsLog.push({
        id: 'pmv' + Date.now() + Math.random().toString(36).slice(2, 7),
        targetType: 'pocket',
        targetId: item.id,
        kind,
        date,
        dateEnd,
        amount,
        desc
      });
    }

    try {
      await persistAll();
      simpleLog?.info?.('pocket.movement', 'Movimento de caixinha registrado.', { natureza: kind });
    } catch (err) {
      console.error(err);
      simpleLog?.error?.('pocket.movement', 'Falha ao salvar movimento de caixinha.', err, { natureza: kind });
    }
    pocketMovementTarget = null;
    closeAllPanels();
    render();
  };

  // Modal/wiring de movimento de caixinha (extraído de 99-init.js)
  window.openPocketMovementModal = function(kind, id) {
    const item = pockets.find(x => x.id === id);
    if (!item) return;
    pocketMovementTarget = { kind: ['aporte','resgate','rendimento'].includes(kind) ? kind : 'aporte', id };
    pocketMovementEditingId = null;
    document.getElementById('pmData').value = todayISO();
    setMoneyInput('pmValor', 0);
    document.getElementById('pmDesc').value = '';
    updatePocketMovementUI();
    openModal('panelPocketMovement');
  };

  document.getElementById('pmAporte').onclick = () => setPocketMovementMode('aporte');
  document.getElementById('pmResgate').onclick = () => setPocketMovementMode('resgate');
  document.getElementById('pmRendimento').onclick = () => setPocketMovementMode('rendimento');

  // Edição/exclusão de movimentação (extraído de 99-init.js)
  window.editYield = function(yieldId) {
    const y = yieldsLog.find(x => x.id === yieldId);
    if (!y) return;
    if (y.targetType === 'invest') return loadInvestmentMovementForEdit(y);
    if (y.targetType === 'pocket') return loadPocketMovementForEdit(y);
  };

  window.deleteYield = function(yieldId) {
    const y = yieldsLog.find(x => x.id === yieldId);
    if (!y) return;
    if (!confirm('Deseja excluir este registro de movimentação? O saldo será ajustado automaticamente.')) return;
    const list = y.targetType === 'invest' ? investments : pockets;
    const item = list.find(x => x.id === y.targetId);
    if (item) {
      const isCrypto = y.targetType === 'invest' && isCryptoType(item.type) && y.units != null;
      if (isCrypto) {
        const latestPrice = item.priceHistory && item.priceHistory.length ? Number(item.priceHistory[item.priceHistory.length - 1].price) : Number(y.price || 0);
        syncDerivedCryptoValue(item, latestPrice);
        item.price = latestPrice || item.price || null;
      } else if (y.targetType === 'invest') {
        item.value = Math.max(0, (item.value || 0) - movementDelta(y));
      }
    }
    yieldsLog = yieldsLog.filter(x => x.id !== yieldId);
    if (item && y.targetType === 'invest' && item.type === 'Renda Fixa') syncDerivedInvestmentValue(item);
    persistAll();
    render();
  };

  // imSalvar (movimento de investimento) — extraído de 99-init.js
  document.getElementById('imSalvar').onclick = async () => {
    if (!investmentMovementTarget) return;
    const item = investments.find(x => x.id === investmentMovementTarget.id);
    if (!item) return;

    const date = document.getElementById('imData').value || todayISO();
    const desc = document.getElementById('imDesc').value.trim();
    const kind = investmentMovementTarget.kind;
    const dateEnd = date;
    const isCrypto = isCryptoType(item.type);

    let units = null;
    let price = null;
    let amount = readMoneyInput('imValor');

    if (isCrypto) {
      units = parseFloat(document.getElementById('imQuantidade').value);
      if (isBitcoinType(item.type) && isFinite(units)) units = Math.round(units);
      else if (isFinite(units)) units = Number(units.toFixed(8));
      price = readMoneyInput('imCotacao');
      if (!isFinite(units) || units <= 0) { alert('Informe uma quantidade válida.'); return; }
      if (!isFinite(price) || price <= 0) { alert('Informe uma cotação válida ou use o botão de cotação para buscá-la.'); return; }
      if (kind === 'resgate') {
        const available = cryptoCurrentUnits(item, investmentMovementEditingId);
        if (units > available + 1e-12) { alert(`O resgate não pode ser maior que o saldo disponível (${formatCryptoUnits(item.type, available, item.name)}).`); return; }
      }
      amount = cryptoValueFromUnits(item.type, units, price);
      setMoneyInput('imValor', amount);
    } else {
      if (!isFinite(amount) || amount <= 0) { alert('Informe um valor válido.'); return; }
      if (kind === 'resgate') {
        const old = investmentMovementEditingId ? yieldsLog.find(x => x.id === investmentMovementEditingId) : null;
        const available = (item.value || 0) + (old && old.kind === 'resgate' ? (old.amount || 0) : 0);
        if (amount > available + 1e-9) { alert(`O resgate não pode ser maior que o saldo atual (${fmt(available)}).`); return; }
      }
    }

    if (investmentMovementEditingId) {
      const old = yieldsLog.find(x => x.id === investmentMovementEditingId);
      if (old) {
        if (!isCrypto) {
          item.value = Math.max(0, (item.value || 0) - movementDelta(old));
          item.value += (kind === 'resgate' ? -amount : amount);
        }
        old.date = date;
        old.dateEnd = dateEnd;
        old.units = units;
        old.price = price;
        old.amount = amount;
        old.desc = desc;
        old.kind = kind;
        if (item.type === 'Renda Fixa') syncDerivedInvestmentValue(item);
      }
      investmentMovementEditingId = null;
    } else {
      if (!isCrypto) {
        item.value = (item.value || 0) + (kind === 'resgate' ? -amount : amount);
        if (item.value < 0) { alert('O resgate não pode ser maior que o saldo atual.'); item.value -= (kind === 'resgate' ? -amount : amount); return; }
      }
      yieldsLog.push({
        id: 'imv' + Date.now() + Math.random().toString(36).slice(2, 7),
        targetType: 'invest',
        targetId: item.id,
        kind,
        date,
        dateEnd,
        units,
        price,
        amount,
        desc
      });
      if (item.type === 'Renda Fixa') syncDerivedInvestmentValue(item);
    }
    if (isCrypto) {
      syncDerivedCryptoValue(item, price);
      item.price = price;
      item.lastQuoteAt = new Date().toISOString();
      if (!item.priceHistory) item.priceHistory = [];
      const latest = item.priceHistory[item.priceHistory.length - 1];
      const pointDate = dateEnd;
      if (!latest || latest.date !== pointDate) {
        item.priceHistory.push({ date: pointDate, price, units: item.units, value: item.value });
      } else {
        latest.price = price;
        latest.units = item.units;
        latest.value = item.value;
      }
    }

    render();
    try {
      await persistAll();
      simpleLog?.info?.('investment.movement', 'Movimento de investimento registrado.', { tipo: isCrypto ? 'cripto' : (item.type || 'investimento'), natureza: kind });
      investmentMovementTarget = null;
      closeAllPanels();
    } catch (err) {
      console.error(err);
      simpleLog?.error?.('investment.movement', 'Falha ao salvar movimento de investimento.', err, { natureza: kind });
    } finally {
      render();
    }
  };

  window.openCryptoReconcileModal = function(id) {
    const item = investments.find(x => x.id === id);
    if (!item) return;
    cryptoReconcileTarget = item.id;
    reconcileOpenedState = {
      value: Number(item.value || 0),
      units: Number(item.units || 0),
      hadUnits: Object.prototype.hasOwnProperty.call(item, 'units'),
    };
    reconcileTriggerElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const isBtc = isBitcoinType(item.type);
    const isCrypto = isCryptoType(item.type);
    document.getElementById('panelCryptoReconcileTitle').innerHTML = `Conciliar — ${escapeHTML(item.alias || item.name)} <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>`;
    const input = document.getElementById('crSaldoReal');
    if (isCrypto) {
      document.getElementById('panelCryptoReconcileHint').textContent =
        `Informe a quantidade total que consta na corretora. A diferença em relação ao saldo atual (${formatCryptoUnits(item.type, cryptoCurrentUnits(item), item.name)}) vira um lançamento de ajuste.`;
      document.getElementById('crSaldoRealLabel').textContent = isBtc ? 'Saldo na corretora (SAT)' : 'Saldo na corretora (quantidade)';
      input.step = isBtc ? '1' : '0.00000001';
      input.placeholder = 'Ex: 11.95432727';
    } else {
      document.getElementById('panelCryptoReconcileHint').textContent =
        `Informe o saldo atual desta posição. A diferença em relação ao valor exibido (${fmt(reconcileCurrentValue(item))}) vira um lançamento de ajuste.`;
      document.getElementById('crSaldoRealLabel').textContent = 'Saldo atual na instituição (R$)';
      input.step = '0.01';
      input.placeholder = 'Ex: 1234.56';
    }
    input.value = '';
    updateCryptoReconcilePreview();
    openModal('panelCryptoReconcile');
    setTimeout(() => input.focus(), 80);
  };
  document.getElementById('crSaldoReal')?.addEventListener('input', updateCryptoReconcilePreview);
  document.getElementById('crConfirmar').onclick = async () => {
    const button = document.getElementById('crConfirmar');
    const preview = document.getElementById('crPreview');
    if (button.disabled) return;
    const ctx = cryptoReconcileNumbers();
    if (!ctx) return;
    const { item, current, informed, diff } = ctx;
    const isCrypto = isCryptoType(item.type);
    const show = isCrypto ? (value) => formatCryptoUnits(item.type, value, item.name) : (value) => fmt(value);
    const fail = (message) => {
      if (preview) preview.textContent = message;
      else alert(message);
    };
    if (informed == null) { fail(isCrypto ? 'Informe um saldo válido na corretora.' : 'Informe um saldo válido.'); return; }
    if (diff === 0) { fail('O saldo informado já confere com o saldo atual.'); return; }
    if (reconcileOpenedState && (
      reconcileOpenedState.value !== Number(item.value || 0)
      || reconcileOpenedState.units !== Number(item.units || 0)
      || reconcileOpenedState.hadUnits !== Object.prototype.hasOwnProperty.call(item, 'units')
    )) {
      fail('Este ativo mudou desde a abertura do painel. Feche e abra a conciliação novamente.');
      return;
    }
    if (isCrypto && !(Number(item.price) > 0)) {
      fail('A cotação deste ativo é zero ou inválida. Atualize a cotação antes de conciliar.');
      return;
    }
    const kind = diff > 0 ? 'rendimento' : 'resgate';
    const ratio = current > 0 ? Math.abs(diff) / current : Infinity;
    const stale = isCrypto && investmentQuoteIsStale(item);
    const warning = [
      stale ? 'A cotação está desatualizada; o valor do ajuste usa a última cotação salva.' : '',
      ratio > 1 ? 'A diferença supera 100% do saldo atual.' : '',
    ].filter(Boolean).join('\n');
    const confirmed = window.confirm(
      `Aplicar ajuste de conciliação?\n\nAtivo: ${item.alias || item.name}\n`
      + `Saldo atual: ${show(current)}\nSaldo informado: ${show(informed)}\n`
      + `Diferença: ${diff > 0 ? '+' : '−'}${show(Math.abs(diff))} → ${movementKindLabel(kind)}`
      + (warning ? `\n\nAtenção: ${warning}` : '')
    );
    if (!confirmed) return;

    const before = {
      value: item.value,
      units: item.units,
      hadUnits: Object.prototype.hasOwnProperty.call(item, 'units'),
      lastReconciliation: item.lastReconciliation,
      hadLastReconciliation: Object.prototype.hasOwnProperty.call(item, 'lastReconciliation'),
      length: yieldsLog.length,
    };
    const reconciliation = {
      previous: current,
      informed,
      diff,
      priceAt: isCrypto ? Number(item.price) || 0 : null,
      at: new Date().toISOString(),
    };
    button.disabled = true;
    try {
      if (isCrypto) {
        const units = Math.abs(diff);
        const price = Number(item.price) || 0;
        yieldsLog.push({
          id: 'imv' + Date.now() + Math.random().toString(36).slice(2, 7),
          targetType: 'invest',
          targetId: item.id,
          kind,
          date: todayISO(),
          dateEnd: todayISO(),
          units,
          price,
          amount: cryptoValueFromUnits(item.type, units, price),
          desc: 'Ajuste de conciliação com a corretora',
          isReconciliationAdjustment: true,
          reconciliation
        });
        syncDerivedCryptoValue(item);
      } else if (item.type === 'Renda Fixa') {
        yieldsLog.push({
          id: 'imv' + Date.now() + Math.random().toString(36).slice(2, 7),
          targetType: 'invest',
          targetId: item.id,
          kind,
          date: todayISO(),
          dateEnd: todayISO(),
          units: null,
          price: null,
          amount: Math.abs(diff),
          desc: 'Ajuste de conciliação',
          isReconciliationAdjustment: true,
          reconciliation
        });
        syncDerivedInvestmentValue(item);
      } else {
        const previousMovements = yieldsLog
          .filter(y => y.targetType === 'invest' && y.targetId === item.id)
          .reduce((sum, y) => sum + movementDelta(y), 0);
        item.value = informed;
        item.lastReconciliation = reconciliation;
        if (Math.abs(previousMovements) >= 0.005) {
          yieldsLog.push({
            id: 'imv' + Date.now() + Math.random().toString(36).slice(2, 7),
            targetType: 'invest',
            targetId: item.id,
            kind: previousMovements > 0 ? 'resgate' : 'rendimento',
            date: todayISO(),
            dateEnd: todayISO(),
            units: null,
            price: null,
            amount: Math.abs(previousMovements),
            desc: 'Ajuste de conciliação',
            isReconciliationAdjustment: true,
            reconciliation
          });
        }
      }
      render();
      await persistAll();
    } catch (err) {
      yieldsLog.length = before.length;
      item.value = before.value;
      if (before.hadUnits) item.units = before.units;
      else delete item.units;
      if (before.hadLastReconciliation) item.lastReconciliation = before.lastReconciliation;
      else delete item.lastReconciliation;
      render();
      fail('Não foi possível salvar o ajuste; a alteração foi desfeita. Tente novamente.');
      console.error(err);
      return;
    } finally {
      button.disabled = false;
    }
    cryptoReconcileTarget = null;
    reconcileOpenedState = null;
    closeAllPanels();
    if (reconcileTriggerElement && reconcileTriggerElement.isConnected) reconcileTriggerElement.focus();
  };

  const btnUpdateAllPrices = document.getElementById('btnUpdateAllPrices');
  if (btnUpdateAllPrices) btnUpdateAllPrices.onclick = () => updateAllInvestmentPrices({ auto: false });


  // ---- Movimento de investimento (modal/wiring) extraído de 99-init.js ----
  window.openInvestmentMovementModal = function(kind, id) {
    const item = investments.find(x => x.id === id);
    if (!item) return;
    investmentMovementTarget = { kind: ['aporte','resgate','rendimento'].includes(kind) ? kind : 'aporte', id };
    investmentMovementEditingId = null;
    setInvestmentMovementDefaults();
    updateInvestmentMovementUI();
    openModal('panelInvestMovement');
    const focusFieldId = isCryptoType(item.type) ? 'imQuantidade' : 'imValor';
    setTimeout(() => document.getElementById(focusFieldId)?.focus(), 80);
  };
  document.getElementById('imAporte').onclick = () => { if (investmentMovementTarget) { investmentMovementTarget.kind = 'aporte'; updateInvestmentMovementUI(); } };
  document.getElementById('imResgate').onclick = () => { if (investmentMovementTarget) { investmentMovementTarget.kind = 'resgate'; updateInvestmentMovementUI(); } };
  document.getElementById('imRendimento').onclick = () => { if (investmentMovementTarget) { investmentMovementTarget.kind = 'rendimento'; updateInvestmentMovementUI(); } };
  // openPocketMovementModal/wiring: extraído para js/29-reconcile.js
    document.getElementById('imQuantidade').addEventListener('input', updateInvestmentMovementValue);
  document.getElementById('imCotacao').addEventListener('input', updateInvestmentMovementValue);
  document.getElementById('imFetchPrice').onclick = fetchInvestmentMovementPrice;

  // ---- Exclusões investimento/caixinha (extraído de 99-init.js) ----
  window.deleteInvest = function(id) {
    if (confirm('Deseja excluir este registro de investimento?')) {
      const invest = investments.find(i => i.id === id);
      const relatedYields = yieldsLog.filter(y => y.targetType === 'invest' && y.targetId === id).length;
      investments = investments.filter(i => i.id !== id);
      yieldsLog = yieldsLog.filter(y => !(y.targetType === 'invest' && y.targetId === id));
      saveInvestments().then(() => {
        console.log('Investimento excluído.');
        window.logEvent('INFO', 'Investimentos', 'Excluir investimento', 'Investimento excluído.', { 
          id: id, 
          nome: invest?.name,
          tipo: invest?.type,
          instituicao: invest?.institution,
          quantidade: invest?.quantity,
          precoMedio: invest?.avgPrice,
          rendimentosRemovidos: relatedYields
        });
      }).catch(err => console.error(err));
      render();
    }
  };
window.deletePocket = function(id) {
    if (confirm('Deseja excluir esta caixinha e todo o histórico de movimentações dela?')) {
      const yieldIdsToDelete = yieldsLog
        .filter(y => y.targetType === 'pocket' && y.targetId === id)
        .map(y => y.id);

      pockets = pockets.filter(p => p.id !== id);
      const affectedGoals = goals.filter(goal => goal.caixinhaId === id);
      goals = goals.map(goal =>
        goal.caixinhaId === id
          ? { ...goal, caixinhaId: null, caixinhaDetached: true, updatedAt: new Date().toISOString() }
          : goal
      );

      yieldsLog = yieldsLog.filter(y => !(y.targetType === 'pocket' && y.targetId === id));

      if (yieldIdsToDelete.length > 0) {
        const batch = db.batch();
        const userDocRef = db.collection('livrocaixa').doc(currentUser.uid);
        yieldIdsToDelete.forEach(yid => {
          batch.delete(userDocRef.collection('yieldsLog').doc(yid));
        });
        batch.commit().catch(err => console.error(err));
      }

      if (affectedGoals.length) {
        alert(`${affectedGoals.length} Meta(s) mantida(s). O vínculo com a Caixinha excluída foi removido; nenhum dinheiro foi transferido.`);
      }
      persistAll().then(() => {
        console.log('Caixinha excluída.');
        window.logEvent('INFO', 'Caixinhas', 'Excluir caixinha', 'Caixinha excluída.', { 
          id: id, 
          nome: pockets.find(p => p.id === id)?.name,
          objetivo: pockets.find(p => p.id === id)?.goal,
          saldo: pockets.find(p => p.id === id)?.balance,
          rendimentosRemovidos: yieldIdsToDelete.length,
          metasAfetadas: affectedGoals.length
        });
      }).catch(err => console.error(err));
      render();
    }
  };

