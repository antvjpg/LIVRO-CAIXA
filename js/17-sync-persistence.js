/* LIVRO-CAIXA · js/17-sync-persistence.js — carga, persistência e sincronização (app.js: 1685-2405). Separação por responsabilidade; conteúdo preservado. */

  let lcPersistChain = Promise.resolve();

  function setStateArray(name, arr) {
    switch (name) {
      case 'banks': banks = arr.filter(bk => bk.id !== 'geral' && bk.name.toLowerCase() !== 'geral'); break;
      case 'categories': categories = [...(arr || [])].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR')); break;
      case 'entries': entries = arr; break;
      case 'investments': investments = sortDisplayOrder(arr); break;
      case 'pockets': pockets = sortDisplayOrder(arr); break;
      case 'yieldsLog': yieldsLog = arr; break;
      case 'recurringBills': recurringBills = arr; break;
      case 'receivables': receivables = arr; break;
      case 'budgets': budgets = arr; break;
      case 'goals': goals = arr; break;
      case 'invoiceLaunches': invoiceLaunches = arr; break;
      case 'cards': cards = arr; break;
      case 'purchases': purchases = arr; break;
    }
  }

  async function loadState() {
    const loadUserUid = currentUser?.uid || null;
    const thisLoadGeneration = ++loadGeneration;
    firstLoadDone = false;
    const defaultCats = ['Alimentação', 'Moradia', 'Transporte', 'Lazer', 'Saúde', 'Salário', 'Renda Extra', 'Transferência', 'Outros'];
    const syncOverlay = document.getElementById('syncOverlay');
    const syncOverlayText = document.getElementById('syncOverlayText');
    document.body.classList.add('is-data-loading');
    if (syncOverlayText) syncOverlayText.textContent = 'Sincronizando seus dados...';
    if (syncOverlay) syncOverlay.classList.remove('hidden');
    const operacao = window.beginLogOperation('Firebase', 'Carregar dados da nuvem');
    const colecaoStats = {}; // nome -> { fromCache: boolean, ms: number }
    window.logEvent('INFO', 'Firebase', 'Carregar dados da nuvem', 'Iniciando leitura das coleções Firestore.', null, null);

    realtimeUnsubscribers.forEach(unsub => unsub());
    realtimeUnsubscribers = [];
    try {
      /* Timeout de segurança: se o Firestore não responder em 15s, rejeita
         para não deixar o usuário preso no carregamento eterno. */
      const LOAD_TIMEOUT_MS = 15000;
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('loadState timeout: Firestore não respondeu')), LOAD_TIMEOUT_MS);
      });
      await Promise.race([
        timeoutPromise,
        Promise.all(COLLECTIONS.map(name => new Promise((resolve, reject) => {
        let resolved = false;
        const coletaStart = performance.now();
        const unsub = colRef(name).onSnapshot(snap => {
          if (thisLoadGeneration !== loadGeneration || currentUser?.uid !== loadUserUid) {
            if (!resolved) {
              resolved = true;
              resolve();
            }
            return;
          }
          const arr = snap.docs.map(d => d.data());
          const coletaMs = Math.round(performance.now() - coletaStart);
          colecaoStats[name] = { fromCache: !!snap.metadata.fromCache, ms: coletaMs };
          if (resolved && pendingSaveCount > 0) {
            snapshotBuffer[name] = { arr, hasPendingWrites: snap.metadata.hasPendingWrites };
            return;
          }
          setStateArray(name, arr);
          if (!snap.metadata.hasPendingWrites) {
            lastSynced[name] = arrToMap(getStateArray(name));
          }
          /* Mudanças externas (outro dispositivo/aba ou escrita direta) após o
             carregamento inicial precisam refletir na UI — sem render(), o estado
             muda em memória mas a tela fica obsoleta (ex.: aviso de movimentação
             legada sem quantidade semeado via SDK). Durante o carregamento
             inicial, o render único do finally evita flicker. */
          if (firstLoadDone) render();
          /* Marca como resolvido no caminho de sucesso: sem isso o guard do
             buffer acima (resolved && pendingSaveCount > 0) nunca ativa e os
             snapshots chegariam ao estado no meio de um save. */
          resolved = true;
          resolve();
        }, err => {
          if (!resolved) { resolved = true; reject(err); } else { console.error(err); }
        });
        realtimeUnsubscribers.push(unsub);
      })))]);

      if (thisLoadGeneration !== loadGeneration || currentUser?.uid !== loadUserUid) return;

      COLLECTIONS.forEach(name => {
        if (Object.keys(lastSynced[name]).length === 0 && getStateArray(name).length > 0) {
          lastSynced[name] = arrToMap(getStateArray(name));
        }
      });

      const hasSubData = COLLECTIONS.some(name => getStateArray(name).length > 0);

      if (!hasSubData) {
        // Migração automática do formato antigo (documento único) para subcoleções
        const oldSnap = await docRef().get();
        if (thisLoadGeneration !== loadGeneration || currentUser?.uid !== loadUserUid) return;
        const data = oldSnap.exists ? oldSnap.data() : {};
        banks = data.banks || [];
        categories = data.categories || [];
        entries = data.entries || [];
        investments = data.investments || [];
        pockets = data.pockets || [];
        yieldsLog = data.yieldsLog || [];
        recurringBills = data.recurringBills || [];
        receivables = data.receivables || [];
        budgets = data.budgets || [];
        goals = data.goals || [];
        invoiceLaunches = data.invoiceLaunches || [];
        cards = data.cards || [];
        purchases = data.purchases || [];
        lastSynced = { banks: {}, categories: {}, entries: {}, investments: {}, pockets: {}, yieldsLog: {}, recurringBills: {}, receivables: {}, budgets: {}, goals: {}, invoiceLaunches: {}, cards: {}, purchases: {} };
        if (data.banks || data.entries) {
          if (syncOverlayText) syncOverlayText.textContent = 'Migrando seus dados para a nova estrutura (só acontece uma vez)...';
        }
      }

      let changed = !hasSubData;
      const orderChanged = ensureDisplayOrder(investments) | ensureDisplayOrder(pockets);
      investments = sortDisplayOrder(investments);
      pockets = sortDisplayOrder(pockets);
      if (orderChanged) changed = true;
      const beforePocketState = JSON.stringify(pockets);
      normalizePockets();
      if (JSON.stringify(pockets) !== beforePocketState) changed = true;

      const beforeGoalState = JSON.stringify(goals);
      normalizeGoals();
      if (JSON.stringify(goals) !== beforeGoalState) changed = true;
      const beforeGoalProgressState = JSON.stringify(goals);
      if (normalizeAllGoalStatuses()) changed = true;
      if (JSON.stringify(goals) !== beforeGoalProgressState) changed = true;

      const filteredBanks = banks.filter(bk => bk.id !== 'geral' && bk.name.toLowerCase() !== 'geral');
      if (filteredBanks.length !== banks.length) changed = true;
      banks = filteredBanks;

      if (categories.length === 0) {
        categories = defaultCats.map(name => ({ id: 'c' + name, name }));
        changed = true;
      }

      if (changed) {
        if (thisLoadGeneration !== loadGeneration || currentUser?.uid !== loadUserUid) return;
        await persistNow(operacao);
      }

      if (thisLoadGeneration !== loadGeneration || currentUser?.uid !== loadUserUid) return;

      await loadProfileSettingsFromCloud();
      if (thisLoadGeneration !== loadGeneration || currentUser?.uid !== loadUserUid) return;

      /* Indicadores públicos (BCB/Tesouro): só semeia a tela com o que já
         estava persistido; a busca fresca acontece depois, sem atrasar a
         sincronização das coleções. */
      await loadFinancialIndicatorsFromCloud();
      if (thisLoadGeneration !== loadGeneration || currentUser?.uid !== loadUserUid) return;

      populateFilterControls(true);
      render();
      if (currentTab === 'profile') renderProfile();
      firstLoadDone = true;
      renderBalances();
      refreshFinancialIndicators();
      const daCache = Object.values(colecaoStats).filter(c => c.fromCache).length;
      if (daCache === 0) {
        window.profileLastSyncAt = new Date().toISOString();
        if (typeof renderProfile === 'function') renderProfile();
      }
      window.logEvent('INFO', 'Firebase', 'Coleções carregadas', 'Dados da nuvem sincronizados com sucesso.', { colecoes: COLLECTIONS.length, daCache, coletaMs: colecaoStats }, window.operationDuration(operacao));
    } catch (err) {
      realtimeUnsubscribers.forEach(unsub => unsub());
      realtimeUnsubscribers = [];
      console.error(err);
      window.logEvent('ERROR', 'Firebase', 'Falha ao carregar dados da nuvem', err.message || String(err), null, window.operationDuration(operacao));
      alert('Erro ao carregar dados. O aplicativo pode estar offline.');
    } finally {
      if (currentUser?.uid === loadUserUid) {
        if (!lastTabRestored) {
          lastTabRestored = true;
          try {
            const savedTab = sessionStorage.getItem(LAST_TAB_STORAGE_KEY);
            if (savedTab && TAB_NAMES.includes(savedTab) && savedTab !== currentTab && typeof window.switchTab === 'function') {
              window.switchTab(savedTab);
            }
            const savedProfile = (typeof getLastProfileSection === 'function') ? getLastProfileSection() : sessionStorage.getItem('livrocaixa_last_profile_section');
            if ((document.body.dataset.tab || currentTab) === 'menu' && savedProfile && typeof window.openMenuProfile === 'function') {
              window.openMenuProfile(savedProfile);
            }
          } catch (e) {}
        }
        if (syncOverlay) syncOverlay.classList.add('hidden');
document.body.classList.remove('is-data-loading');
        render();
        markValueRefresh();
      }
    }
  }

  function getStateArray(name) {
    switch (name) {
      case 'banks': return banks;
      case 'categories': return categories;
      case 'entries': return entries;
      case 'investments': return investments;
      case 'pockets': return pockets;
      case 'yieldsLog': return yieldsLog;
      case 'recurringBills': return recurringBills;
      case 'receivables': return receivables;
      case 'budgets': return budgets;
      case 'goals': return goals;
      case 'invoiceLaunches': return invoiceLaunches;
      case 'cards': return cards;
      case 'purchases': return purchases;
    }
  }

  /* [JS 06] FIREBASE / STORAGE / SINCRONIZAÇÃO / MIGRAÇÕES */
  function flushSnapshotBuffer() {
    const names = Object.keys(snapshotBuffer);
    if (!names.length) return;
    names.forEach(name => {
      const buffered = snapshotBuffer[name];
      setStateArray(name, buffered.arr);
      /* Só marca como sincronizado se o snapshot não tem escrita pendente:
         espelhar um estado otimista em lastSynced faria o próximo diff ignorar
         uma gravação ainda não confirmada pelo servidor. */
      if (!buffered.hasPendingWrites) {
        lastSynced[name] = arrToMap(getStateArray(name));
      }
    });
    snapshotBuffer = {};
    render();
  }

  function setSyncDot(saving) {
    const dot = document.getElementById('syncDot');
    if (dot) dot.classList.toggle('saving', saving);
  }

  function persistNow(operation = null) {
    if (!currentUser) return Promise.resolve();
    clearTimeout(saveTimer);
    setSyncDot(true);
    pendingSaveCount++;
    const startedAt = Date.now();
    const opLabel = operation?.event || operation?.action || operation || 'persist';
    const commit = lcPersistChain.then(() => commitDiff());
    lcPersistChain = commit.catch(() => {});
    return commit
      .then(() => {
        window.profileLastSyncAt = new Date().toISOString();
        setSyncDot(false);
        if (typeof renderProfile === 'function') renderProfile();
        simpleLog?.info?.('sync.save', 'Persistência concluída.', { op: opLabel, duracaoMs: Date.now() - startedAt });
      })
      .catch(err => {
        setSyncDot(false);
        const failed = Array.isArray(err?.failedCollections) ? err.failedCollections.join(',') : undefined;
        simpleLog?.error?.('sync.save', 'Falha ao persistir dados.', err, { op: opLabel, duracaoMs: Date.now() - startedAt, colecoes: failed });
        throw err;
      })
      .finally(() => {
        pendingSaveCount = Math.max(0, pendingSaveCount - 1);
        if (pendingSaveCount === 0) flushSnapshotBuffer();
      });
  }

  async function commitDiff() {
    const saveUserUid = currentUser?.uid || null;
    if (!saveUserUid) return;

    const userDocRef = db.collection('livrocaixa').doc(saveUserUid);
    const current = currentStateSnapshot();
    const failedCollections = [];
    const MAX_BATCH_OPERATIONS = 400;

    for (const name of COLLECTIONS) {
      if (currentUser?.uid !== saveUserUid) return;

      const newMap = arrToMap(current[name]);
      const oldMap = lastSynced[name] || {};
      const operations = [];

      Object.keys(newMap).forEach(id => {
        const newItem = newMap[id];
        const oldItem = oldMap[id];

        if (!oldItem || JSON.stringify(oldItem) !== JSON.stringify(newItem)) {
          operations.push({
            type: 'set',
            ref: userDocRef.collection(name).doc(id),
            data: newItem
          });
        }
      });

      Object.keys(oldMap).forEach(id => {
        if (!newMap[id]) {
          operations.push({
            type: 'delete',
            ref: userDocRef.collection(name).doc(id)
          });
        }
      });

      if (operations.length === 0) continue;

      try {
        for (let i = 0; i < operations.length; i += MAX_BATCH_OPERATIONS) {
          if (currentUser?.uid !== saveUserUid) return;

          const chunk = operations.slice(i, i + MAX_BATCH_OPERATIONS);
          const batch = db.batch();

          chunk.forEach(operation => {
            if (operation.type === 'set') {
              batch.set(operation.ref, operation.data);
            } else {
              batch.delete(operation.ref);
            }
          });

          await batch.commit();
        }

        if (currentUser?.uid !== saveUserUid) return;
        lastSynced[name] = newMap;
      } catch (err) {
        console.error(`Falha ao salvar a coleção "${name}":`, err);
        failedCollections.push(name);
      }
    }

    if (failedCollections.length > 0) {
      const err = new Error(`Falha ao sincronizar: ${failedCollections.join(', ')}`);
      err.failedCollections = failedCollections;
      throw err;
    }
  }

  function persistAll(operation = null) { return persistNow(operation); }
  function saveBanks(operation = null) { return persistAll(operation); }
  function saveCategories(operation = null) { return persistAll(operation); }
  function saveEntries(operation = null) { return persistAll(operation); }
  function saveInvestments(operation = null) { return persistAll(operation); }


  function bankBalance(bankId) {
    const bank = banks.find(b => b.id === bankId);
    const initial = bank ? (bank.initial || 0) : 0;
    return entries.filter(e => e.bank === bankId).reduce((sum, e) => sum + (e.type === 'in' ? e.amount : -e.amount), initial);
  }

  function totalBankBalance() {
    return banks.reduce((sum, b) => sum + bankBalance(b.id), 0);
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

  function totalPocketBalance() {
    return pockets.reduce((sum, p) => sum + pocketCurrentBalance(p), 0);
  }

  let VIEW_PERIOD_KEY;

  let viewPeriod;


  function loadViewPeriod() {
    try {
      const saved = JSON.parse(localStorage.getItem(VIEW_PERIOD_KEY) || 'null');
      if (saved && (saved.mode === 'all' || /^\d{4}-\d{2}$/.test(String(saved.month || '')))) {
        viewPeriod = { mode: saved.mode === 'all' ? 'all' : 'month', month: saved.month || currentMonthYM() };
      }
    } catch (err) { viewPeriod = { mode:'month', month:currentMonthYM() }; }
  }
  function saveViewPeriod() { try { localStorage.setItem(VIEW_PERIOD_KEY, JSON.stringify(viewPeriod)); } catch (err) {} }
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
  function updatePeriodUI() {
    const label = periodLabel();
    const activeTop = document.getElementById('periodActiveLabelTop');
    const input = document.getElementById('periodMonthInput');
    const picker = document.getElementById('btnPeriodPicker');
    if (activeTop) activeTop.textContent = viewPeriod.mode === 'all' ? 'Todo o histórico' : label;
    if (picker) picker.setAttribute('aria-label', viewPeriod.mode === 'all' ? 'Escolher mês (todo o histórico selecionado)' : `Escolher mês: ${label}`);
    if (input) input.value = viewPeriod.mode === 'all' ? '' : viewPeriod.month;
  }
  function setViewPeriod(mode, month = currentMonthYM(), rerender = true) {
    viewPeriod = { mode: mode === 'all' ? 'all' : 'month', month: String(month || currentMonthYM()).slice(0,7) };
    saveViewPeriod(); updatePeriodUI();
    if (rerender) { renderCategorySummary(); renderLedger(); renderInvestments(); renderPocketBalances(); renderPockets(); renderPeriodSummaries(); if (typeof renderContasMovements === 'function' && !document.getElementById('contasMovementsView')?.hidden) renderContasMovements(); }
  }
  function shiftViewPeriod(delta) {
    if (viewPeriod.mode === 'all') return;
    const [year, month] = viewPeriod.month.split('-').map(Number);
    const date = new Date(year, month - 1 + delta, 1);
    setViewPeriod('month', `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`);
  }
  window.shiftViewPeriod = shiftViewPeriod;
  window.setViewPeriod = setViewPeriod;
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

  function monthKeyOffset(offset) {
    const base = new Date();
    base.setDate(1);
    base.setMonth(base.getMonth() + offset);
    return `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}`;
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

  function financialIcon(kind) {
    const icons = {
      wallet: '<i class="fi fi-rr-wallet" aria-hidden="true"></i>',
      bank: '<i class="fi fi-rr-building" aria-hidden="true"></i>',
      box: '<i class="fi fi-rr-box" aria-hidden="true"></i>',
      growth: '<i class="fi fi-rr-chart-line-up" aria-hidden="true"></i>'
    };
    return icons[kind] || icons.wallet;
  }
