/* LIVRO-CAIXA · js/12-auth.js — sessão e autenticação (app.js: 644-701). Separação por responsabilidade; conteúdo preservado. */

  let SESSION_IDLE_MS = 30 * 60 * 1000;
  // 30 minutos de inatividade
  let sessionIdleTimer = null;
  let sessionLastActivity = Date.now();
  let sessionSecurityStarted = false;


  /* [JS 05] AUTENTICAÇÃO / SESSÃO */
  function clearSessionMemory() {
    pendingImport = [];
    editingEntryId = null;
    editingBankId = null;
    editingCategoryId = null;
    editingInvestId = null;
    editingPocketId = null;
    investmentMovementTarget = null;
    investmentMovementEditingId = null;
    editingCardId = null;
    editingPurchaseId = null;
    pocketMovementTarget = null;
    pocketMovementEditingId = null;
    yieldTarget = null;
    editingYieldId = null;
    if (typeof closeAllPanels === 'function') closeAllPanels();
    ['authPass','authEmail'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
  }

  function stopSessionSecurity() {
    if (sessionIdleTimer) {
      clearTimeout(sessionIdleTimer);
      sessionIdleTimer = null;
    }
  }

  function lockSessionForInactivity() {
    stopSessionSecurity();
    if (!currentUser) return;
    simpleLog?.info?.('auth.session', 'Sessão encerrada por inatividade (30 min).');
    setAuthError('Sessão encerrada por 30 minutos de inatividade. Entre novamente para continuar.');
    clearSessionMemory();
    auth.signOut();
  }

  function scheduleSessionTimeout() {
    stopSessionSecurity();
    if (!currentUser) return;
    sessionLastActivity = Date.now();
    sessionIdleTimer = setTimeout(lockSessionForInactivity, SESSION_IDLE_MS);
  }

  function registerSessionActivity() {
    if (!currentUser) return;
    const now = Date.now();
    sessionLastActivity = now;
    if (sessionIdleTimer) {
      clearTimeout(sessionIdleTimer);
      sessionIdleTimer = setTimeout(lockSessionForInactivity, SESSION_IDLE_MS);
    }
  }

  function startSessionSecurity() {
    if (sessionSecurityStarted) return;
    sessionSecurityStarted = true;
    ['pointerdown','keydown','touchstart','click'].forEach(evt => {
      document.addEventListener(evt, registerSessionActivity, { passive: true });
    });
    document.addEventListener('visibilitychange', () => {
      if (!currentUser || document.hidden) return;
      if (Date.now() - sessionLastActivity >= SESSION_IDLE_MS) {
        lockSessionForInactivity();
      } else {
        registerSessionActivity();
      }
    });
    scheduleSessionTimeout();
  }

  function closePinSetupModal() {
    const error = document.getElementById('pinSetupError');
    const input = document.getElementById('pinSetupInput');
    if (error) error.textContent = '';
    if (input) input.value = '';
    if (typeof window.closeAllPanels === 'function') window.closeAllPanels();
    else if (typeof closeAllPanels === 'function') closeAllPanels();
  }

  // PIN/proteção local (UI) — estado promovido de 99-init (fronteira explícita)
  let pinSetupMode = 'create'; // 'create' | 'change'
  let pendingEnableLockOnOpen = false;
  let resetLocalArmed = false;
  let resetLocalTimer = null;

  function openPinSetupModal(mode = 'create') {
    pinSetupMode = mode === 'change' ? 'change' : 'create';
    const title = document.getElementById('pinSetupTitle');
    const hint = document.getElementById('pinSetupHint');
    const input = document.getElementById('pinSetupInput');
    const error = document.getElementById('pinSetupError');
    const saveBtn = document.getElementById('pinSetupSave');
    const isChange = pinSetupMode === 'change';
    if (title) title.childNodes[0].textContent = (isChange ? 'Alterar PIN ' : 'Configurar PIN ');
    if (hint) hint.textContent = isChange
      ? 'Digite um novo PIN local de 4 a 8 dígitos.'
      : 'Crie um PIN local de 4 a 8 dígitos para proteger o acesso neste dispositivo.';
    if (saveBtn) { saveBtn.textContent = isChange ? 'Salvar novo PIN' : 'Salvar PIN'; saveBtn.disabled = false; saveBtn.removeAttribute('aria-busy'); }
    if (input) { input.value = ''; }
    if (error) error.textContent = '';
    if (typeof openModal === 'function') openModal('panelPinSetup');
    setTimeout(() => { try { input?.focus(); } catch {} }, 60);
  }

  function updateProtectionLocalUI(opts = {}) {
    const focusPinSetup = !!opts.focusPinSetup;
    const lockOnOpen = featureSettings.lockOnOpen === true;
    const lockGrace = featureSettings.lockGraceMinutes || 0;
    const hasPin = hasLocalPin();
    const hasBio = hasBiometric();
    const supportsWa = supportsWebAuthn();

// Bloco: Bloqueio do aplicativo — controle real, acessível e único.
    const lockOnInput = document.getElementById('block-lock-on-open');
    if (lockOnInput) {
      lockOnInput.checked = hasPin && lockOnOpen;
      lockOnInput.disabled = false;
    }

// Bloco: PIN de segurança
    const pinStatusEl = document.getElementById('block-pin-status');
    const pinActionsEl = document.getElementById('block-pin-buttons');
    if (pinStatusEl) pinStatusEl.innerHTML = '';
    if (pinActionsEl) pinActionsEl.innerHTML = '';

    if (hasPin) {
      // PIN configurado - Estado B
      if (pinStatusEl) {
        const text = document.createTextNode('PIN configurado');
        pinStatusEl.appendChild(text);
      }
      if (pinActionsEl) {
        const btnChange = document.createElement('button');
        btnChange.className = 'btn-pin primary';
        btnChange.textContent = 'Alterar PIN';
        btnChange.addEventListener('click', () => openPinSetupModal('change'));
        pinActionsEl.appendChild(btnChange);

        const btnRemove = document.createElement('button');
        btnRemove.className = 'btn-pin secondary';
        btnRemove.textContent = 'Remover PIN';
        btnRemove.addEventListener('click', async () => {
          if (!confirm('Remover o PIN também desvincula a biometria deste dispositivo. Deseja continuar?')) return;
          const status = document.getElementById('pinSettingsStatus');
          btnRemove.disabled = true;
          btnRemove.setAttribute('aria-busy', 'true');
          try {
            await removeLocalPin();
            updateProtectionLocalUI();
            if (status) status.textContent = 'PIN removido deste dispositivo.';
          } catch (err) {
            updateProtectionLocalUI();
            if (status) status.textContent = (err && err.message) ? ('PIN removido localmente, mas houve falha ao desvincular biometria no servidor: ' + err.message) : 'PIN removido localmente, mas houve falha ao desvincular biometria no servidor.';
          } finally {
            btnRemove.disabled = false;
            btnRemove.removeAttribute('aria-busy');
          }
        });
        pinActionsEl.appendChild(btnRemove);
      }
    } else {
      // Sem PIN - Estado A
      if (pinStatusEl) {
        const text = document.createTextNode('Configure um PIN antes de vincular a biometria.');
        pinStatusEl.appendChild(text);
      }
      if (pinActionsEl) {
        const btnSetPin = document.createElement('button');
        btnSetPin.className = 'btn-pin primary';
        btnSetPin.textContent = 'Configurar PIN';
        btnSetPin.addEventListener('click', () => openPinSetupModal('create'));
        pinActionsEl.appendChild(btnSetPin);
        if (focusPinSetup) {
          openPinSetupModal('create');
        }
      }
    }

    // Bloco: Biometria
    const bioStatusEl = document.getElementById('block-bio-status');
    if (bioStatusEl) bioStatusEl.innerHTML = '';

    if (hasPin) {
      // PIN configurado
      if (supportsWa && hasBio) {
        // Estado C - Biometria vinculada
        if (bioStatusEl) {
          const indicator = document.createElement('span');
          indicator.textContent = 'Vinculada';
          bioStatusEl.appendChild(indicator);
          const btnUnlink = document.createElement('button');
          btnUnlink.textContent = 'Desvincular biometria';
          btnUnlink.className = 'btn-primary small';
          btnUnlink.addEventListener('click', async () => {
            btnUnlink.disabled = true;
            btnUnlink.setAttribute('aria-busy', 'true');
            try {
              await removeBiometric();
              updateProtectionLocalUI();
              const status = document.getElementById('pinSettingsStatus');
              if (status) status.textContent = 'Biometria desvinculada deste dispositivo.';
            } catch (err) {
              const status = document.getElementById('pinSettingsStatus');
              if (status) status.textContent = (err && err.message) ? err.message : 'Não foi possível desvincular a biometria.';
            } finally {
              btnUnlink.disabled = false;
              btnUnlink.removeAttribute('aria-busy');
            }
          });
          bioStatusEl.appendChild(btnUnlink);
        }
        // Informar que PIN continua disponível
        const pinNote = document.createElement('div');
        pinNote.className = 'block-bio-note';
        pinNote.textContent = 'PIN continua disponível como alternativa';
        bioStatusEl.appendChild(pinNote);
      } else if (hasPin && !supportsWa) {
        // Sem suporte WebAuthn
        if (bioStatusEl) {
          const text = document.createTextNode('Indisponível neste aparelho. O desbloqueio por PIN continua disponível.');
          bioStatusEl.appendChild(text);
        }
      } else {
        // PIN configurado, biometria não vinculada
        if (bioStatusEl) {
          const text = document.createTextNode('Não vinculada');
          bioStatusEl.appendChild(text);
          const btnLink = document.createElement('button');
          btnLink.textContent = 'Vincular biometria';
          btnLink.className = 'btn-primary small';
          btnLink.addEventListener('click', async () => {
            btnLink.disabled = true;
            btnLink.setAttribute('aria-busy', 'true');
            try {
              await registerBiometric();
              updateProtectionLocalUI();
            } catch (err) {
              const status = document.getElementById('pinSettingsStatus');
              if (status) status.textContent = err.message || 'Não foi possível vincular a biometria.';
            } finally {
              btnLink.disabled = false;
              btnLink.removeAttribute('aria-busy');
            }
          });
          bioStatusEl.appendChild(btnLink);
          // J4: confirmar disponibilidade real da plataforma (async, sem bloquear render)
          if (window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable) {
            window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then((available) => {
              if (available === false && bioStatusEl && !hasBiometric()) {
                bioStatusEl.innerHTML = '';
                bioStatusEl.appendChild(document.createTextNode('Indisponível neste aparelho. O desbloqueio por PIN continua disponível.'));
              }
            }).catch(() => {});
          }
        }
      }
    } else {
      // Sem PIN - Estado A
      if (bioStatusEl) {
        const text = document.createTextNode('Configure um PIN antes de vincular a biometria.');
        bioStatusEl.appendChild(text);
      }
    }

    // Intervalo de tolerância: opções estáticas, estado derivado e listener único.
    const autoLockSelect = document.getElementById('block-autolock-select');
    const autoLockStatus = document.getElementById('block-autolock-status');
    if (autoLockSelect) {
      if (!autoLockSelect.dataset.optionsReady) {
        autoLockSelect.innerHTML = '';
        [['0', 'Sem tolerância'], ['1', '1 minuto'], ['5', '5 minutos'], ['10', '10 minutos']].forEach(([value, label]) => {
          const option = document.createElement('option');
          option.value = value;
          option.textContent = label;
          autoLockSelect.appendChild(option);
        });
        autoLockSelect.dataset.optionsReady = 'true';
      }
      autoLockSelect.value = String(lockGrace);
      autoLockSelect.disabled = !hasPin || !lockOnOpen;
      if (autoLockStatus) {
        autoLockStatus.textContent = !hasPin
          ? 'Configure um PIN para ativar o bloqueio.'
          : !lockOnOpen
            ? 'Ative a solicitação de desbloqueio para configurar o intervalo.'
            : lockGrace > 0
              ? 'Novo desbloqueio após ' + lockGrace + ' minuto' + (lockGrace > 1 ? 's' : '') + ' de inatividade.'
              : 'O aplicativo será bloqueado sempre que for aberto ou retomado.';
      }
      if (!autoLockSelect.dataset.changeBound) {
        autoLockSelect.addEventListener('change', () => {
          if (!hasLocalPin() || featureSettings.lockOnOpen !== true) {
            updateProtectionLocalUI();
            return;
          }
          featureSettings = normalizeFeatureSettings({
            ...featureSettings,
            lockGraceMinutes: Number.parseInt(autoLockSelect.value, 10) || 0
          });
          persistFeatureSettings();
          persistProfileSettings().catch(err => console.error(err));
          updateProtectionLocalUI();
        });
        autoLockSelect.dataset.changeBound = 'true';
      }
    }
  }

  function initPinUI() {
    document.getElementById('btnBiometricUnlock')?.addEventListener('click', async () => {
      const error = document.getElementById('pinUnlockError');
      const btn = document.getElementById('btnBiometricUnlock');
      const opId = `bio_unlock_${Date.now()}`;
      trackOperation(opId);
      if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
      try {
        const ok = await unlockWithBiometric();
        if (!ok) { if (error) error.textContent = 'Biometria não concluída. Ative em Perfil → Proteção local ou use o PIN.'; return; }
        if (error) error.textContent = '';
      } catch (err) {
        if (error) error.textContent = 'Biometria cancelada ou falhou. Use o PIN.';
      } finally {
        if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); }
        finishOperation(opId);
      }
    });
    document.getElementById('btnLockNow')?.addEventListener('click', () => { if (!hasLocalPin()) { const status = document.getElementById('pinSettingsStatus'); if (status) status.textContent = 'Ative um PIN antes de bloquear o aplicativo.'; return; } pinUnlocked = false; clearPinActivity(); closeAllPanels(); showPinOverlay(); });

    // Wiring modal PIN setup
    document.getElementById('pinSetupCancel')?.addEventListener('click', () => {
      pendingEnableLockOnOpen = false;
      closePinSetupModal();
      updateProtectionLocalUI();
    });
    document.querySelector('[data-pin-setup-close]')?.addEventListener('click', (e) => {
      e.preventDefault();
      pendingEnableLockOnOpen = false;
      closePinSetupModal();
      updateProtectionLocalUI();
    });
    // Se fechar clicando no backdrop/Escape, não deixar pendência de "ativar ao abrir" armada.
    document.getElementById('modalOverlay')?.addEventListener('click', (e) => {
      if (e.target !== e.currentTarget) return;
      const pinPanel = document.getElementById('panelPinSetup');
      if (pinPanel && pinPanel.classList.contains('open')) pendingEnableLockOnOpen = false;
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const pinPanel = document.getElementById('panelPinSetup');
      if (pinPanel && pinPanel.classList.contains('open')) pendingEnableLockOnOpen = false;
    });
    document.getElementById('pinSetupSave')?.addEventListener('click', async () => {
      const input = document.getElementById('pinSetupInput');
      const error = document.getElementById('pinSetupError');
      const saveBtn = document.getElementById('pinSetupSave');
      const pin = String(input?.value || '').trim();
      if (!/^\d{4,8}$/.test(pin)) {
        if (error) error.textContent = 'PIN deve ter 4 a 8 dígitos numéricos.';
        input?.focus();
        return;
      }
      if (saveBtn) { saveBtn.disabled = true; saveBtn.setAttribute('aria-busy', 'true'); }
      if (error) error.textContent = '';
      try {
        if (pinSetupMode === 'change') {
          await changeLocalPin(pin);
        } else {
          await saveLocalPin(pin);
        }
        const enableLock = pendingEnableLockOnOpen;
        if (enableLock) {
          pendingEnableLockOnOpen = false;
          featureSettings = normalizeFeatureSettings({ ...featureSettings, lockOnOpen: true });
          persistFeatureSettings();
          persistProfileSettings().catch(err => console.error(err));
          render();
        }
        closePinSetupModal();
        updateProtectionLocalUI();
        const status = document.getElementById('pinSettingsStatus');
        if (status) status.textContent = pinSetupMode === 'change'
          ? 'PIN alterado com sucesso.'
          : (enableLock ? 'PIN ativado e bloqueio ao abrir/retornar ligado.' : 'PIN ativado. Você pode vincular a biometria neste aparelho.');
      } catch (err) {
        if (error) error.textContent = err.message || 'Não foi possível salvar o PIN.';
      } finally {
        if (saveBtn) { saveBtn.disabled = false; saveBtn.removeAttribute('aria-busy'); }
      }
    });

    // Controle de bloqueio ao abrir (checkbox presente no HTML).
    document.getElementById('block-lock-on-open')?.addEventListener('change', event => {
      if (event.target.checked && !hasLocalPin()) {
        event.target.checked = false;
        pendingEnableLockOnOpen = true;
        updateProtectionLocalUI({ focusPinSetup: true });
        const status = document.getElementById('pinSettingsStatus');
        if (status) status.textContent = 'Crie um PIN para ativar o bloqueio ao abrir ou retornar.';
        return;
      }
      pendingEnableLockOnOpen = false;
      featureSettings = normalizeFeatureSettings({ ...featureSettings, lockOnOpen: event.target.checked });
      persistFeatureSettings();
      persistProfileSettings().catch(err => console.error(err));
      render();
      updateProtectionLocalUI();
    });

    // Recuperação explícita: remove somente dados locais corrompidos após login válido.
    const resetLocalBtn = document.getElementById('btnResetLocalProtection');
    resetLocalBtn?.addEventListener('click', async () => {
      const status = document.getElementById('pinUnlockError');
      if (!resetLocalArmed) {
        resetLocalArmed = true;
        if (resetLocalBtn) resetLocalBtn.textContent = 'Confirmar redefinição local';
        if (status) status.textContent = 'Isso removerá o PIN e a biometria deste aparelho. O login da conta continua ativo. Toque novamente para confirmar.';
        clearTimeout(resetLocalTimer);
        resetLocalTimer = setTimeout(() => { resetLocalArmed = false; if (resetLocalBtn) resetLocalBtn.textContent = 'Redefinir proteção local'; }, 6000);
        return;
      }
      clearTimeout(resetLocalTimer);
      resetLocalArmed = false;
      if (resetLocalBtn) resetLocalBtn.textContent = 'Redefinir proteção local';
      resetLocalBtn.disabled = true;
      resetLocalBtn.setAttribute('aria-busy', 'true');
      let serverBioError = null;
      try {
        await removeLocalPin();
      } catch (err) {
        serverBioError = err;
      }
      try {
        featureSettings = normalizeFeatureSettings({ ...featureSettings, lockOnOpen: false, lockGraceMinutes: 0 });
        persistFeatureSettings();
        persistProfileSettings().catch(err => console.error(err));
        pinUnlocked = true;
        hidePinOverlay();
        updateProtectionLocalUI();
        if (status) status.textContent = serverBioError ? ('Proteção local removida neste aparelho, mas houve falha ao desvincular biometria no servidor: ' + (serverBioError.message || serverBioError)) : '';
      } finally {
        resetLocalBtn.disabled = false;
        resetLocalBtn.removeAttribute('aria-busy');
      }
    });

    // Unlock/logout/activity (extraído de 99-init, comportamento preservado)
    document.getElementById('btnPinUnlock')?.addEventListener('click', async () => {
      try {
        await attemptPinUnlock({ showIncomplete: true });
      } catch (err) {
        const error = document.getElementById('pinUnlockError');
        if (error) error.textContent = 'Não foi possível validar o PIN.';
        console.error(err);
      }
    });
    let pinAutoUnlockTimer = 0;
    document.getElementById('pinUnlockInput')?.addEventListener('input', (event) => {
      const sanitized = String(event.target.value || '').replace(/\D/g, '').slice(0, 8);
      if (sanitized !== event.target.value) event.target.value = sanitized;
      clearTimeout(pinAutoUnlockTimer);
      pinAutoUnlockTimer = setTimeout(() => {
        attemptPinUnlock({ showIncomplete: false });
      }, 160);
    });
    (function bindPinUnlockKeys() {
      const input = document.getElementById('pinUnlockInput');
      if (!input) return;
      const isSubmitKey = (event) => event.key === 'Enter' || event.key === 'Go' || event.key === 'Send' || event.key === 'Done' || event.key === 'Search' || event.code === 'Enter' || event.keyCode === 13;
      let lastTriggerAt = 0;
      const trigger = (event) => {
        if (!isSubmitKey(event)) return;
        event.preventDefault();
        const now = Date.now();
        if (now - lastTriggerAt < 900) return;
        lastTriggerAt = now;
        document.getElementById('btnPinUnlock')?.click();
      };
      input.addEventListener('keydown', trigger);
      input.addEventListener('keyup', trigger);
    })();
    document.getElementById('btnPinLogout')?.addEventListener('click', () => { simpleLog?.info?.('auth.session', 'Logout solicitado (tela de PIN).'); auth.signOut(); });

    // Atividade/bloqueio por visibilidade (extraído de 99-init)
    document.addEventListener('pointerdown', () => { if (pinUnlocked && typeof markPinActivity === 'function') markPinActivity(); }, { passive: true });
    document.addEventListener('keydown', () => { if (pinUnlocked && typeof markPinActivity === 'function') markPinActivity(); }, { passive: true });
    window.addEventListener('pagehide', () => { if (pinUnlocked && hasLocalPin()) markPinActivity(); persistPinActivity(); });
    setInterval(() => {
      if (!pinUnlocked || !currentUser || !hasLocalPin() || featureSettings.lockOnOpen === false) return;
      const grace = pinGraceMs();
      if (grace > 0 && (!currentUser?.uid || Date.now() - (lastPinActivity?.[currentUser.uid] || 0) >= grace)) lockPinNow();
    }, 20000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') { if (pinUnlocked && hasLocalPin()) markPinActivity(); persistPinActivity(); return; }
      if (!pinUnlocked || !hasLocalPin() || !currentUser || featureSettings.lockOnOpen === false) return;
      const grace = pinGraceMs();
      if (grace > 0 && pinUnlocked && currentUser?.uid && Date.now() - (lastPinActivity?.[currentUser.uid] || 0) < grace) return;
      lockPinNow();
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && currentUser) refreshStaleInvestmentQuotes(); });

    // Executar na inicialização
    updateProtectionLocalUI();
  }
