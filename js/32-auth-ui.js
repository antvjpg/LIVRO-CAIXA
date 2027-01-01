/* LIVRO-CAIXA · js/32-auth-ui.js — fiação de autenticação final (app.js: 15213-15394). Separação por responsabilidade; conteúdo preservado. */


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

  // Handlers de formulário de login (extraído de js/99-init.js) — init sob demanda
  function initAuthHandlers() {
    const authToggleLink = document.getElementById('authToggleLink');
    const authSubmit = document.getElementById('authSubmit');
    const authPassToggle = document.getElementById('authPassToggle');
    const authGoogle = document.getElementById('authGoogle');
    const authForgotPassword = document.getElementById('authForgotPassword');

    // Se NENHUM elemento de auth existir, a tela de login foi removida
    const authElementsExist = authToggleLink || authSubmit || authPassToggle || authGoogle || authForgotPassword;
    if (!authElementsExist) {
      return; // tela de login antiga removida / ainda não montada
    }

    // Login com e-mail/senha via formulário nativo (melhora heurística do gerenciador de senhas)
    const authForm = document.getElementById('authForm');
    if (authForm) {
      authForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const emailEl = document.getElementById('authEmail');
        const passEl = document.getElementById('authPass');
        const email = emailEl ? emailEl.value.trim() : '';
        const pass = passEl ? passEl.value : '';
        if (!email || !pass) { setAuthError('Preencha e-mail e senha.'); return; }
        setAuthError('');
        const action = isSignupMode
          ? auth.createUserWithEmailAndPassword(email, pass)
          : auth.signInWithEmailAndPassword(email, pass);
        const operacao = window.beginLogOperation('Autenticação', 'Login com e-mail');
        action.then(() => {
          // autenticação concluída com sucesso
          window.logEvent('INFO', 'Autenticação', 'Login com e-mail', 'Usuário autenticado com sucesso.', null, window.operationDuration(operacao));
        }).catch(err => {
          setAuthError(translateAuthError(err.code));
          window.logEvent('ERROR', 'Autenticação', 'Falha no login com e-mail', err.message || String(err), null, window.operationDuration(operacao));
        });
      });
    }

    // Alternar modo de signup (se o link de toggle existir)
    if (authToggleLink) {
      authToggleLink.onclick = () => {
        isSignupMode = !isSignupMode;
        const authTitle = document.getElementById('authTitle');
        const authSubmitBtn = document.getElementById('authSubmit');
        const authToggleWrap = document.getElementById('authToggleWrap');
        const authPassInput = document.getElementById('authPass');
        if (authTitle) authTitle.textContent = isSignupMode ? 'Criar conta' : 'Bem Vindo de volta';
        if (authSubmitBtn) authSubmitBtn.textContent = isSignupMode ? 'Criar conta' : 'Entrar';
        if (authPassInput) authPassInput.setAttribute('autocomplete', isSignupMode ? 'new-password' : 'current-password');
        if (authToggleWrap) {
          authToggleWrap.innerHTML = isSignupMode
            ? 'Já tem conta? <a id="authToggleLinkAlt">Entrar</a>'
            : 'Não tem conta? <a id="authToggleLinkAlt">Criar conta</a>';
          const authToggleLinkAltEl = document.getElementById('authToggleLinkAlt');
          if (authToggleLinkAltEl) authToggleLinkAltEl.onclick = authToggleLink.onclick;
        }
        setAuthError('');
      };
    }

    // Mostrar/esconder senha (se o toggle existir)
    if (authPassToggle) {
      authPassToggle.onclick = () => {
        const input = document.getElementById('authPass');
        const btn = document.getElementById('authPassToggle');
        const eyeOpen = document.getElementById('eyeOpen');
        const eyeClosed = document.getElementById('eyeClosed');
        if (!input || !btn) return;
        const showing = input.type === 'text';
        input.type = showing ? 'password' : 'text';
        if (eyeOpen) eyeOpen.style.display = showing ? 'block' : 'none';
        if (eyeClosed) eyeClosed.style.display = showing ? 'none' : 'block';
        btn.setAttribute('aria-label', showing ? 'Mostrar senha' : 'Ocultar senha');
      };
    }

    // Recuperar senha via e-mail (se o link de recuperação existir)
    if (authForgotPassword) {
      authForgotPassword.onclick = () => {
        const emailEl = document.getElementById('authEmail');
        const email = emailEl ? emailEl.value.trim() : '';

        if (!email) {
          setAuthError('Informe seu e-mail para recuperar a senha.');
          if (emailEl) emailEl.focus();
          return;
        }

        setAuthError('');
        const operacaoForgot = window.beginLogOperation('Autenticação', 'Recuperação de senha');
        auth.sendPasswordResetEmail(email)
          .then(() => {
            setAuthError('Enviamos um link de recuperação para seu e-mail.', true);
            window.logEvent('INFO', 'Autenticação', 'Recuperação de senha', 'E-mail de recuperação enviado.', null, window.operationDuration(operacaoForgot));
          })
          .catch(err => {
            setAuthError(translateAuthError(err.code));
            window.logEvent('ERROR', 'Autenticação', 'Falha na recuperação de senha', err.code || 'unknown', null, window.operationDuration(operacaoForgot));
          });
      };
    }

    // Login com Google (se o botão de Google existir)
    if (authGoogle) {
      authGoogle.onclick = () => {
        setAuthError('');
        const provider = new firebase.auth.GoogleAuthProvider();
        const operacaoGoogle = window.beginLogOperation('Autenticação', 'Login com Google');
        auth.signInWithPopup(provider)
          .then(() => {
            // autenticação Google concluída com sucesso
            window.logEvent('INFO', 'Autenticação', 'Login com Google', 'Usuário autenticado via Google.', null, window.operationDuration(operacaoGoogle));
          })
          .catch(err => {
            setAuthError(translateAuthError(err.code));
            window.logEvent('ERROR', 'Autenticação', 'Falha no login com Google', err.message || String(err), null, window.operationDuration(operacaoGoogle));
          });
      };
    }
  }
  window.initAuthHandlers = initAuthHandlers;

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


  function initAuthGuard() {
    /* Rede de segurança: registrada NO INÍCIO do handler para que qualquer erro
       posterior em inicialização não impeça o registro. Se a sessão não resolver
       em 8s (callback Firebase pendurado ou erro antes do auth), revela o login
       em vez de deixar o loader preso. Se a sessão chegar depois do timeout,
       o fluxo normal esconde o login e segue. */
    window.authResolved = false;
    setTimeout(() => {
      const loginOv = document.getElementById('authOverlay');
      const loaderOv = document.getElementById('syncOverlay');
      const loaderPendente = loaderOv && !loaderOv.classList.contains('hidden');
      if (window.authResolved && !loaderPendente) return;
      if (loaderOv) loaderOv.classList.add('hidden');
      if (loginOv && !window.currentUser) loginOv.classList.remove('hidden');
    }, 8000);
  }
  window.initAuthGuard = initAuthGuard;

  window.addEventListener('online', () => { if (typeof renderProfile === 'function') renderProfile(); });
  window.addEventListener('offline', () => { if (typeof renderProfile === 'function') renderProfile(); });
