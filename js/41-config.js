/* LIVRO-CAIXA · js/41-config.js — configurações, perfil cloud, push e indicadores (DOM + estado global). */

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

  let activeFcmToken = null;
  function migrateLegacyFcmToken() {
    try {
      const legacy = localStorage.getItem(FCM_TOKEN_KEY);
      if (legacy) {
        activeFcmToken = legacy;
        localStorage.removeItem(FCM_TOKEN_KEY);
      }
    } catch (err) { console.error(err); }
  }

  function setupPushForegroundHandler() {
    migrateLegacyFcmToken();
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
        const savedToken = activeFcmToken || localStorage.getItem(FCM_TOKEN_KEY);
        if (savedToken && currentUser) await docRef().collection('pushTokens').doc(sanitizePushToken(savedToken)).delete();
        else if (currentUser) {
          const snap = await docRef().collection('pushTokens').get();
          await Promise.all(snap.docs.map(doc => doc.ref.delete()));
        }
        localStorage.removeItem(FCM_TOKEN_KEY);
        activeFcmToken = null;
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
      localStorage.removeItem(FCM_TOKEN_KEY);
      activeFcmToken = token;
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
