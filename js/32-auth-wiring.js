/* LIVRO-CAIXA · js/32-auth-wiring.js — fiação de autenticação final (app.js: 15213-15394). Separação por responsabilidade; conteúdo preservado. */


  function renderUserBar() {
    const bar = document.getElementById('userBar');
    if (!currentUser) { bar.innerHTML = ''; renderProfile(); return; }
    bar.innerHTML = `<span class="sync-dot" id="syncDot"></span> ${escapeHTML(currentUser.email)} <button type="button" id="btnLogout">Sair</button>`;
    document.getElementById('btnLogout').onclick = () => auth.signOut();
    renderProfile();
  }

  function renderProfile() {
    const email = currentUser?.email || 'Sua conta';
    const target = document.getElementById('profileEmail');
    if (target) target.textContent = email;
    const setProfileText = (id, value) => {
      const element = document.getElementById(id);
      if (element) element.textContent = value || '—';
    };
    const formatAccountDate = value => {
      if (!value) return 'Não disponível';
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? 'Não disponível' : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
    };
    const providerIds = [...new Set((currentUser?.providerData || []).map(provider => provider.providerId).filter(Boolean))];
    const providerNames = providerIds.map(id => ({
      'google.com': 'Google', password: 'E-mail e senha', 'facebook.com': 'Facebook',
      'apple.com': 'Apple', 'github.com': 'GitHub', phone: 'Telefone'
    }[id] || id));
    setProfileText('profileDisplayName', currentUser?.displayName || 'Não informado');
    setProfileText('profileAccountEmail', email);
    setProfileText('profileAuthProvider', providerNames.length ? providerNames.join(', ') : 'Não identificado');
    setProfileText('profileCreatedAt', formatAccountDate(currentUser?.metadata?.creationTime));
    setProfileText('profileLastLogin', formatAccountDate(currentUser?.metadata?.lastSignInTime));
    setProfileText('profileNetworkStatus', navigator.onLine ? 'Conectado à internet' : 'Sem conexão com a internet');
    setProfileText('profileLastSync', window.profileLastSyncAt ? formatAccountDate(window.profileLastSyncAt) : 'Aguardando sincronização nesta sessão');
    const hour = new Date().getHours();
    const greeting = hour >= 6 && hour < 12 ? 'Bom dia' : hour >= 12 && hour < 18 ? 'Boa tarde' : 'Boa noite';
    const greetEl = document.getElementById('headerGreeting');
    if (greetEl) greetEl.textContent = greeting;
    const greetNameEl = document.getElementById('headerGreetingName');
    if (greetNameEl) greetNameEl.textContent = (currentUser?.displayName || currentUser?.email || '').trim() || '—';
    const remindersChk = document.getElementById('featureReminders');
    if (remindersChk) remindersChk.checked = featureSettings.reminders;
    const remindersAdvance = document.getElementById('featureReminderAdvanceDays');
    if (remindersAdvance) remindersAdvance.value = featureSettings.reminderAdvanceDays;
    const cycleInput = document.getElementById('inputFinancialCycleDay');
    if (cycleInput) cycleInput.value = getFinancialCycleStartDay();
    renderFeatureProfile();
  }

  function setAuthError(msg, success = false) {
    const el = document.getElementById('authError');
    if (el) {
      el.textContent = msg || '';
      el.classList.toggle('success', Boolean(success));
    }
  }

  function translateAuthError(code) {
    const map = {
      'auth/user-disabled': 'Esta conta está desativada.',
      'auth/invalid-email': 'E-mail inválido.',
      'auth/user-not-found': 'Conta não encontrada. Crie uma conta.',
      'auth/wrong-password': 'Senha incorreta.',
      'auth/invalid-credential': 'E-mail ou senha incorretos.',
      'auth/email-already-in-use': 'Já existe uma conta com esse e-mail.',
      'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
      'auth/too-many-requests': 'Muitas tentativas. Aguarde um pouco e tente de novo.',
      'auth/unauthorized-domain': 'Este domínio não está autorizado no Firebase.',
      'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Tentando redirecionar...',
      'auth/popup-closed-by-user': 'A janela do Google foi fechada.',
      'auth/web-storage-unsupported': 'O navegador bloqueou o armazenamento necessário para o login Google.',
      'auth/operation-not-supported-in-this-environment': 'Este ambiente não permite o login Google por janela.',
      'auth/internal-error': 'O Firebase encontrou um erro interno ao iniciar o login Google.'
    };
    return map[code] || 'Não foi possível concluir. Tente novamente.';
  }

  function updateFabAriaLabel(tab) {
    const fab = document.getElementById('fabAdd');
    if (!fab) return;
    const labels = {
      dashboard: 'Conversar com IA financeira',
      bills: 'Adicionar conta recorrente',
      receivables: 'Adicionar valor a receber',
      invest: 'Adicionar investimento',
      pockets: 'Adicionar caixinha',
      cards: 'Adicionar cartão',
      goals: 'Adicionar meta',
      caixa: 'Adicionar lançamento',
      contas: 'Adicionar lançamento'
    };
    fab.setAttribute('aria-label', labels[tab] || 'Adicionar');
  }

  auth.onAuthStateChanged(user => {
    window.authResolved = true;
    loadGeneration++;
    const hadUser = !!currentUser;
    currentUser = user;
    window.currentUser = currentUser;


    try {
      const overlay = document.getElementById('authOverlay');
      const syncOverlay = document.getElementById('syncOverlay');
      if (user) {
        clearSessionMemory();
        firstLoadDone = false;
        renderBalances();
        if (overlay) overlay.classList.add('hidden');
        renderUserBar();
        startSessionSecurity();
        simpleLog?.info?.('auth.session', hadUser ? 'Sessão trocada de usuário.' : 'Sessão autenticada.', { duracaoMs: 0 });
        loadState().then(() => {
        }).catch(err => {
          console.warn('[INIT] Falha ao carregar dados após autenticação:', err);
          simpleLog?.error?.('auth.session', 'Falha ao carregar dados após autenticação.', err);
        }).finally(() => {
          if (syncOverlay) syncOverlay.classList.add('hidden');
          window.initialisationComplete = true;
          window.initialisationState = 'ready';
          checkLocalPinLock();
        });
      } else {
        window.initialisationComplete = true;
        window.initialisationState = 'ready';
        stopSessionSecurity();
        pinUnlocked = false;
        hidePinOverlay();
        clearPinActivity();
        if (hadUser) simpleLog?.info?.('auth.session', 'Sessão encerrada.');
        realtimeUnsubscribers.forEach(unsub => unsub());
        realtimeUnsubscribers = [];
        lastSynced = { banks: {}, categories: {}, entries: {}, investments: {}, pockets: {}, yieldsLog: {}, recurringBills: {}, receivables: {}, budgets: {}, goals: {}, invoiceLaunches: {}, cards: {}, purchases: {} };
        banks = []; categories = []; entries = []; investments = []; pockets = []; yieldsLog = []; recurringBills = []; receivables = []; budgets = []; goals = []; cards = []; purchases = [];
        clearSessionMemory();
        firstLoadDone = false;
        renderBalances();
        if (syncOverlay) syncOverlay.classList.add('hidden');
        setTimeout(() => {
          if (overlay) overlay.classList.remove('hidden');
        }, 10);
        renderUserBar();
        window.currentUser = null;
      }
    } catch (err) {
      console.error('[INIT] Erro no callback de autenticação:', err);
      document.getElementById('syncOverlay')?.classList.add('hidden');
      if (!currentUser) document.getElementById('authOverlay')?.classList.remove('hidden');
    }
  });


  window.addEventListener('online', () => { if (typeof renderProfile === 'function') renderProfile(); });
  window.addEventListener('offline', () => { if (typeof renderProfile === 'function') renderProfile(); });
