/* LIVRO-CAIXA · js/17-sync.js — carga, persistência e sincronização (app.js: 1685-2405). Separação por responsabilidade; conteúdo preservado. */

  let lcPersistChain = Promise.resolve();

  // Mapa canônico de acesso ao estado (evita drift entre get/set)
  const STATE_ACCESS = {
    banks:          { get: () => banks,          set: (arr) => { banks = arr.filter(bk => bk.id !== 'geral' && String(bk.name || '').toLowerCase() !== 'geral'); } },
    categories:     { get: () => categories,     set: (arr) => { categories = [...(arr || [])].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR')); } },
    entries:        { get: () => entries,        set: (arr) => { entries = arr; } },
    investments:    { get: () => investments,    set: (arr) => { investments = sortDisplayOrder(arr); } },
    pockets:        { get: () => pockets,        set: (arr) => { pockets = sortDisplayOrder(arr); } },
    yieldsLog:      { get: () => yieldsLog,      set: (arr) => { yieldsLog = arr; } },
    recurringBills: { get: () => recurringBills, set: (arr) => { recurringBills = arr; } },
    receivables:    { get: () => receivables,    set: (arr) => { receivables = arr; } },
    budgets:        { get: () => budgets,        set: (arr) => { budgets = arr; } },
    goals:          { get: () => goals,          set: (arr) => { goals = arr; } },
    invoiceLaunches:{ get: () => invoiceLaunches,set: (arr) => { invoiceLaunches = arr; } },
    cards:          { get: () => cards,          set: (arr) => { cards = arr; } },
    purchases:      { get: () => purchases,      set: (arr) => { purchases = arr; } }
  };

  function getStateArray(name) {
    const a = STATE_ACCESS[name];
    return a ? a.get() : undefined;
  }

  function setStateArray(name, arr) {
    const a = STATE_ACCESS[name];
    if (a) a.set(arr);
  }

  function resetRealtimeListeners() {
    realtimeUnsubscribers.forEach(unsub => unsub());
    realtimeUnsubscribers = [];
  }

  function isStaleLoad(loadUserUid, thisLoadGeneration) {
    return thisLoadGeneration !== loadGeneration || currentUser?.uid !== loadUserUid;
  }

  function restoreLastTabIfNeeded() {
    if (lastTabRestored) return;
    lastTabRestored = true;
    try {
      const savedTab = (typeof getLastTab === 'function') ? getLastTab() : sessionStorage.getItem(LAST_TAB_STORAGE_KEY);
      if (savedTab && TAB_NAMES.includes(savedTab) && savedTab !== currentTab && typeof window.switchTab === 'function') {
        window.switchTab(savedTab);
      }
      const savedProfile = (typeof getLastProfileSection === 'function') ? getLastProfileSection() : sessionStorage.getItem('livrocaixa_last_profile_section');
      if ((document.body.dataset.tab || currentTab) === 'menu' && savedProfile && typeof window.openMenuProfile === 'function') {
        window.openMenuProfile(savedProfile);
      }
    } catch (e) {}
  }

  async function migrateLegacyDocIfEmpty(hasSubData, loadUserUid, thisLoadGeneration, syncOverlayText, defaultCats) {
    if (hasSubData) return { changed: false, aborted: false };
    // Migração automática do formato antigo (documento único) para subcoleções
    const oldSnap = await docRef().get();
    if (isStaleLoad(loadUserUid, thisLoadGeneration)) return { changed: false, aborted: true };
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
    return { changed: true, aborted: false };
  }

  function normalizeLoadedCollections(defaultCats) {
    let changed = false;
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
    return changed;
  }

  let listenerRenderTimer = null;
  let listenerRenderContext = null;
  function cancelScheduledListenerRender() {
    if (listenerRenderTimer !== null) clearTimeout(listenerRenderTimer);
    listenerRenderTimer = null;
    listenerRenderContext = null;
  }
  // Agrupa rajadas de onSnapshot (13 coleções) em um único render, sem alterar a persistência.
  function scheduleListenerRender(loadUserUid, thisLoadGeneration) {
    listenerRenderContext = { loadUserUid, thisLoadGeneration };
    if (listenerRenderTimer !== null) return;
    listenerRenderTimer = setTimeout(() => {
      listenerRenderTimer = null;
      const ctx = listenerRenderContext;
      listenerRenderContext = null;
      if (!ctx || isStaleLoad(ctx.loadUserUid, ctx.thisLoadGeneration)) return;
      try { render(); } catch (err) { console.error(err); }
    }, 40);
  }

  function bindCollectionListeners(loadUserUid, thisLoadGeneration, colecaoStats) {
    const LOAD_TIMEOUT_MS = 15000;
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('loadState timeout: Firestore não respondeu')), LOAD_TIMEOUT_MS);
    });
    const listeners = COLLECTIONS.map(name => new Promise((resolve, reject) => {
      let resolved = false;
      const coletaStart = performance.now();
      const unsub = colRef(name).onSnapshot(snap => {
        if (isStaleLoad(loadUserUid, thisLoadGeneration)) {
          if (!resolved) { resolved = true; resolve(); }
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
           muda em memória mas a tela fica obsoleta. Durante o carregamento
           inicial, o render único do finally evita flicker. */
        if (firstLoadDone) scheduleListenerRender(loadUserUid, thisLoadGeneration);
        /* Marca como resolvido no caminho de sucesso: sem isso o guard do
           buffer acima (resolved && pendingSaveCount > 0) nunca ativa e os
           snapshots chegariam ao estado no meio de um save. */
        resolved = true;
        resolve();
      }, err => {
        if (!resolved) { resolved = true; reject(err); } else { console.error(err); }
      });
      realtimeUnsubscribers.push(unsub);
    }));
    return Promise.race([timeoutPromise, Promise.all(listeners)]);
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

    cancelScheduledListenerRender();
    resetRealtimeListeners();
    try {
      await bindCollectionListeners(loadUserUid, thisLoadGeneration, colecaoStats);
      if (isStaleLoad(loadUserUid, thisLoadGeneration)) return;

      COLLECTIONS.forEach(name => {
        if (Object.keys(lastSynced[name]).length === 0 && getStateArray(name).length > 0) {
          lastSynced[name] = arrToMap(getStateArray(name));
        }
      });

      const hasSubData = COLLECTIONS.some(name => getStateArray(name).length > 0);
      const legacy = await migrateLegacyDocIfEmpty(hasSubData, loadUserUid, thisLoadGeneration, syncOverlayText, defaultCats);
      if (legacy.aborted) return;
      const changed = normalizeLoadedCollections(defaultCats) || legacy.changed;

      if (changed) {
        if (isStaleLoad(loadUserUid, thisLoadGeneration)) return;
        await persistNow(operacao);
      }

      if (isStaleLoad(loadUserUid, thisLoadGeneration)) return;
      await loadProfileSettingsFromCloud();
      if (isStaleLoad(loadUserUid, thisLoadGeneration)) return;

      /* Indicadores públicos (BCB/Tesouro): só semeia a tela com o que já
         estava persistido; a busca fresca acontece depois, sem atrasar a
         sincronização das coleções. */
      await loadFinancialIndicatorsFromCloud();
      if (isStaleLoad(loadUserUid, thisLoadGeneration)) return;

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
      resetRealtimeListeners();
      console.error(err);
      window.logEvent('ERROR', 'Firebase', 'Falha ao carregar dados da nuvem', err.message || String(err), null, window.operationDuration(operacao));
      alert('Erro ao carregar dados. O aplicativo pode estar offline.');
    } finally {
      if (currentUser?.uid === loadUserUid) {
        restoreLastTabIfNeeded();
        if (syncOverlay) syncOverlay.classList.add('hidden');
        document.body.classList.remove('is-data-loading');
        render();
        markValueRefresh();
      }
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

  // API pública de persistência (save* preserva semântica por domínio; persiste diff completo)
  function persistAll(operation = null) { return persistNow(operation); }
  function saveBanks(operation = null) { return persistAll(operation); }
  function saveCategories(operation = null) { return persistAll(operation); }
  function saveEntries(operation = null) { return persistAll(operation); }
  function saveInvestments(operation = null) { return persistAll(operation); }
