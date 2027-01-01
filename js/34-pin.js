/* LIVRO-CAIXA · js/34-pin.js — PIN local, biometria e overlay de bloqueio. */

  let pinUnlocked;
let biometricAuthInProgress = false;

  let lastPinActivity = {};

  function localPinKey() { return `livrocaixa-local-pin-${currentUser?.uid || 'anonymous'}`; }
  function getLocalPinRecord() {
    let raw;
    try {
      raw = localStorage.getItem(localPinKey());
    } catch (err) {
      return { exists: true, valid: false, error: 'storage_unavailable', record: null };
    }
    if (window.PinProtection && typeof window.PinProtection.classifyPinRecord === 'function') {
      return window.PinProtection.classifyPinRecord(raw);
    }
    // Fallback: mesma lógica, mínima. Mantida para ambientes sem o módulo.
    if (raw === null) return { exists: false, valid: false, error: 'no_record', record: null };
    try {
      const record = JSON.parse(raw);
      if (record === null) return { exists: true, valid: false, error: 'json_null', record: null };
      if (typeof record !== 'object') return { exists: true, valid: false, error: 'json_type_invalid', record: null };
      if (record.version === 2 && record.algorithm === 'PBKDF2-SHA256') {
        const valid = Number.isInteger(record.iterations) && record.iterations >= 100000 && record.iterations <= 2000000
          && typeof record.salt === 'string' && /^[0-9a-f]{32}$/i.test(record.salt)
          && typeof record.hash === 'string' && /^[0-9a-f]{64}$/i.test(record.hash);
        return valid
          ? { exists: true, valid: true, error: null, format: 'pbkdf2', record }
          : { exists: true, valid: false, error: 'pbkdf2_record_invalid', record };
      }
      if (record.version == null && record.algorithm == null && typeof record.hash === 'string' && /^[0-9a-f]{64}$/i.test(record.hash)) {
        return { exists: true, valid: true, error: null, format: 'legacy-sha256', record };
      }
      return { exists: true, valid: false, error: 'hash_missing_or_invalid', record };
    } catch (err) {
      return { exists: true, valid: false, error: 'parse_error', record: null };
    }
  }
  function validLocalPin(pin) { return /^\d{4,8}$/.test(String(pin || '')); }
  async function saveLocalPin(pin) {
    if (!validLocalPin(pin)) throw new Error('O PIN deve ter entre 4 e 8 dígitos.');
    const sessionUid = currentUser?.uid;
    if (!sessionUid) throw new Error('Faça login antes de configurar o PIN.');
    try {
      const existing = getLocalPinRecord();
      if (existing.exists) {
        throw new Error(existing.valid
          ? 'Já existe um PIN cadastrado neste dispositivo. Use Alterar PIN.'
          : 'Existe um registro de PIN inválido. Recupere a proteção local antes de cadastrar outro.');
      }
      const credentials = await window.PinProtection.createPinRecord(pin);
      if (!currentUser?.uid || currentUser.uid !== sessionUid) throw new Error('A conta foi alterada durante a operação. Tente novamente.');
      localStorage.setItem(localPinKey(), JSON.stringify({
        ...credentials,
        createdAt: new Date().toISOString(),
        uid: sessionUid
      }));
      pinUnlocked = true;
      markPinActivity();
    } catch (err) {
      throw new Error('Não foi possível salvar o PIN: ' + err.message);
    }
  }
  async function changeLocalPin(pin) {
    if (!validLocalPin(pin)) throw new Error('O PIN deve ter entre 4 e 8 dígitos.');
    const sessionUid = currentUser?.uid;
    if (!sessionUid) throw new Error('Faça login antes de alterar o PIN.');
    const existing = getLocalPinRecord();
    if (!existing.exists || !existing.valid) throw new Error('Não foi possível confirmar o PIN atual. Redefina a proteção local.');
    const credentials = await window.PinProtection.createPinRecord(pin);
    if (!currentUser?.uid || currentUser.uid !== sessionUid) throw new Error('A conta foi alterada durante a operação. Tente novamente.');
    try {
      localStorage.setItem(localPinKey(), JSON.stringify({
        ...existing.record,
        ...credentials,
        uid: sessionUid,
        updatedAt: new Date().toISOString()
      }));
      pinUnlocked = true;
      markPinActivity();
    } catch (err) {
      throw new Error('Não foi possível alterar o PIN: ' + err.message);
    }
  }
  async function removeLocalPin() {
    localStorage.removeItem(localPinKey());
    try {
      await removeBiometric();
    } finally {
      pinUnlocked = true;
      hidePinOverlay();
      clearPinActivity();
    }
  }
  function hasLocalPin() { const r = getLocalPinRecord(); return r.exists && r.valid; }
  function biometricKey() { return `livrocaixa-webauthn-${currentUser?.uid || 'anonymous'}`; }
function getBiometricRecord() {
  try { 
    const record = JSON.parse(localStorage.getItem(biometricKey()) || 'null');
    // Isolamento por usuário: se o registro pertencer a outro usuário, retornar null
    if (record && record.uid && record.uid !== currentUser?.uid) return null;
    return record; 
  } catch (e) { return null; }
}
function hasBiometric() {
  const rec = getBiometricRecord();
  return Boolean(rec && rec.credentialId && rec.uid === currentUser?.uid);
}
  function bufferToBase64Url(buffer) {
    const bytes = new Uint8Array(buffer);
    let str = '';
    bytes.forEach(b => { str += String.fromCharCode(b); });
    return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }
  function base64UrlToBuffer(value) {
    const pad = '='.repeat((4 - (value.length % 4)) % 4);
    const base64 = (value + pad).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes.buffer;
  }
  function supportsWebAuthn() {
    if (typeof window === 'undefined') return false;
    if (!window.PublicKeyCredential) return false;
    if (typeof navigator.credentials?.create !== 'function') return false;
    // A API WebAuthn (navigator.credentials.create/get) está disponível.
    // A verificação de autenticador de plataforma (isUserVerifyingPlatformAuthenticatorAvailable)
    // retorna uma Promise e nao pode ser usada diretamente em condicao booleana sem async/await.
    // Consumidores que necessitam verificar a disponibilidade do autenticador devem fazer
    // uma chamada assíncrona separada. Esta funcao apenas confirma o suporte basico da API.
    return true;
  }
  async function webauthnIdToken() {
    if (!currentUser || typeof currentUser.getIdToken !== 'function') {
      throw new Error('Sessão inválida. Faça login novamente.');
    }
    return currentUser.getIdToken();
  }

  async function registerBiometric() {
    if (!currentUser) throw new Error('Faça login antes de ativar a biometria.');
    if (!hasLocalPin()) throw new Error('Ative um PIN local antes de vincular a biometria.');
    if (!supportsWebAuthn()) throw new Error('Este aparelho/navegador não oferece biometria via WebAuthn.');
    const client = window.LivroCaixaWebAuthn;
    if (!client || typeof client.register !== 'function' || !client.isConfigured()) {
      throw new Error('Validação biométrica no servidor não está configurada neste ambiente.');
    }
    const sessionUid = currentUser.uid;
    const idToken = await webauthnIdToken();
    const result = await client.register({ idToken });
    if (!currentUser?.uid || currentUser.uid !== sessionUid) throw new Error('A sessão foi encerrada ou alterada durante o registro biométrico.');
    const credentialId = result && result.credentialId;
    if (!credentialId) throw new Error('O servidor não confirmou o cadastro biométrico.');
    try {
      localStorage.setItem(biometricKey(), JSON.stringify({ credentialId, createdAt: new Date().toISOString(), uid: sessionUid, serverValidated: true }));
    } catch (err) {
      throw new Error('Biometria cadastrada no servidor, mas não foi possível salvar o vínculo local: ' + err.message);
    }
    return true;
  }

  async function removeBiometric() {
    const rec = getBiometricRecord();
    const client = window.LivroCaixaWebAuthn;
    let serverError = null;
    if (rec && rec.credentialId && client && typeof client.removeCredential === 'function' && client.isConfigured() && currentUser) {
      try {
        const idToken = await webauthnIdToken();
        await client.removeCredential({ idToken, credentialId: rec.credentialId });
      } catch (err) {
        serverError = err;
      }
    }
    localStorage.removeItem(biometricKey());
    if (serverError) throw serverError;
  }
  function sanitizePinInput(value) {
    return String(value || '').replace(/\D/g, '').slice(0, 8);
  }
  async function attemptPinUnlock({ showIncomplete = false } = {}) {
    const input = document.getElementById('pinUnlockInput');
    const error = document.getElementById('pinUnlockError');
    if (!input) return false;

    const pin = sanitizePinInput(input.value);
    if (pin !== input.value) input.value = pin;
    if (pin.length < 4) {
      if (showIncomplete && error) error.textContent = 'O PIN deve ter entre 4 e 8 dígitos.';
      return false;
    }

    const ok = await unlockWithLocalPin(pin);
    if (ok) {
      input.value = '';
      if (error) error.textContent = '';
      return true;
    }

    if (pin.length >= 8) {
      if (error) error.textContent = 'PIN incorreto.';
      input.value = '';
      input.focus();
    }
    return false;
  }
  async function unlockWithBiometric() {
    if (!currentUser?.uid) return false;
    const sessionUid = currentUser.uid;
    if (!hasBiometric() || !supportsWebAuthn()) return false;
    const client = window.LivroCaixaWebAuthn;
    if (!client || typeof client.authenticate !== 'function' || !client.isConfigured()) {
      throw new Error('Validação biométrica no servidor não está configurada neste ambiente.');
    }
    const idToken = await webauthnIdToken();
    const result = await client.authenticate({ idToken });
    if (!result || result.ok !== true) return false;
    if (!currentUser?.uid || currentUser.uid !== sessionUid) return false;
    pinUnlocked = true;
    hidePinOverlay();
    return true;
  }
  async function tryBiometricUnlockOnShow() {
    const btn = document.getElementById('btnBiometricUnlock');
    const pinInput = document.getElementById('pinUnlockInput');
    const error = document.getElementById('pinUnlockError');

    const canBio = hasBiometric() && supportsWebAuthn();
    if (btn) btn.hidden = !canBio;
    if (!canBio) { pinInput?.focus(); biometricAuthInProgress = false; return; }

    if (error) error.textContent = 'Aguarde a verificação no dispositivo…';
    try {
      const ok = await unlockWithBiometric();
      if (!ok) {
        if (error) error.textContent = 'Falha na verificação. Use o PIN.';
        pinInput?.focus();
      }
    } catch (err) {
      if (error) error.textContent = 'Biometria cancelada ou indisponível. Use o PIN.';
      pinInput?.focus();
    }
    biometricAuthInProgress = false;
  }

  let pinOverlayPreviousFocus = null;

  function setRestOfAppInert(active) {
    const targets = document.querySelectorAll('body > *:not(#pinOverlay):not(script):not(style)');
    targets.forEach(el => {
      if (active) {
        el.setAttribute('inert', '');
        el.setAttribute('aria-hidden', 'true');
      } else {
        el.removeAttribute('inert');
        el.removeAttribute('aria-hidden');
      }
    });
  }

  function trapPinFocus(event) {
    const overlay = document.getElementById('pinOverlay');
    if (!overlay || overlay.classList.contains('hidden')) return;
    if (event.key !== 'Tab') return;
    const focusable = Array.from(overlay.querySelectorAll('button:not([hidden]), input:not([hidden]), [href]')).filter(el => el.offsetParent !== null || el === document.activeElement);
    if (!focusable.length) { event.preventDefault(); return; }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!overlay.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
      return;
    }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function restorePinFocus() {
    const prev = pinOverlayPreviousFocus;
    pinOverlayPreviousFocus = null;
    if (prev && document.contains(prev) && typeof prev.focus === 'function') {
      try { prev.focus(); } catch (err) {}
    }
  }

  function showPinOverlay() {
    if (!currentUser || pinUnlocked || biometricAuthInProgress) return;
    biometricAuthInProgress = true;
    const overlay = document.getElementById('pinOverlay');
    // Guardar o elemento com foco antes de mostrar o modal
    if (document.activeElement && document.activeElement !== document.body && !overlay?.contains(document.activeElement)) {
      pinOverlayPreviousFocus = document.activeElement;
    } else {
      pinOverlayPreviousFocus = null;
    }
    overlay?.classList.remove('hidden');
    overlay?.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-pin-locked');
    setRestOfAppInert(true);
    document.addEventListener('keydown', trapPinFocus, true);
    const pinRecord = getLocalPinRecord();
    const pinInput = document.getElementById('pinUnlockInput');
    const unlockBtn = document.getElementById('btnPinUnlock');
    const resetBtn = document.getElementById('btnResetLocalProtection');
    const pinError = document.getElementById('pinUnlockError');
    const invalidRecord = pinRecord.exists && !pinRecord.valid;
    if (pinInput) pinInput.hidden = invalidRecord;
    if (unlockBtn) unlockBtn.hidden = invalidRecord;
    if (resetBtn) resetBtn.hidden = !invalidRecord;
    if (pinError && invalidRecord) pinError.textContent = 'O registro de proteção local está corrompido ou indisponível. Redefina a proteção para continuar; sua conta continuará protegida pelo login.';
    const bioBtn = document.getElementById('btnBiometricUnlock');
    if (bioBtn) bioBtn.hidden = invalidRecord || !(hasBiometric() && supportsWebAuthn());
    if (invalidRecord) {
      resetBtn?.focus();
      biometricAuthInProgress = false;
      return;
    }
    if (hasBiometric() && supportsWebAuthn()) {
      setTimeout(tryBiometricUnlockOnShow, 50);
      return;
    }
    setTimeout(() => { document.getElementById('pinUnlockInput')?.focus(); biometricAuthInProgress = false; }, 0);
  }
  function hidePinOverlay() {
    markPinActivity();
    biometricAuthInProgress = false;
    const overlay = document.getElementById('pinOverlay');
    overlay?.classList.add('hidden');
    overlay?.setAttribute('aria-hidden', 'true');
    const pinInput = document.getElementById('pinUnlockInput');
    const unlockBtn = document.getElementById('btnPinUnlock');
    const resetBtn = document.getElementById('btnResetLocalProtection');
    if (pinInput) pinInput.hidden = false;
    if (unlockBtn) unlockBtn.hidden = false;
    if (resetBtn) resetBtn.hidden = true;
    document.body.classList.remove('is-pin-locked');
    setRestOfAppInert(false);
    document.removeEventListener('keydown', trapPinFocus, true);
    restorePinFocus();
  }
  async function unlockWithLocalPin(pin) {
    const sessionUid = currentUser?.uid;
    const r = getLocalPinRecord();
    if (!r.exists || !r.valid || !sessionUid) return false;
    const verification = await window.PinProtection.verifyPinRecord(pin, r.record);
    if (!currentUser?.uid || currentUser.uid !== sessionUid) return false;
    if (!verification.valid) return false;
    // Evita desbloqueio/migração com uma cópia antiga se o PIN foi alterado
    // enquanto o PBKDF2 estava sendo calculado.
    const latest = getLocalPinRecord();
    if (!latest.valid || latest.format !== r.format
        || JSON.stringify(latest.record) !== JSON.stringify(r.record)) return false;
    if (verification.needsRehash && verification.upgradedRecord) {
      try {
        localStorage.setItem(localPinKey(), JSON.stringify({
          ...r.record,
          ...verification.upgradedRecord,
          uid: sessionUid,
          migratedAt: new Date().toISOString()
        }));
      } catch (err) {
        // A validação do PIN já foi concluída. Falha de persistência não deve
        // bloquear o usuário; a migração será tentada no próximo desbloqueio.
        console.warn('Não foi possível persistir a migração do PIN legado.', err);
      }
    }
    pinUnlocked = true;
    markPinActivity();
    hidePinOverlay();
    return true;
  }
  function pinGraceMs() { const m = Number(featureSettings.lockGraceMinutes); return Number.isFinite(m) && m > 0 ? Math.round(m) * 60000 : 0; }
  function markPinActivity() { if (currentUser?.uid) lastPinActivity[currentUser.uid] = Date.now(); else lastPinActivity = {} }
  function persistPinActivity() { try { if (pinUnlocked && hasLocalPin() && featureSettings.lockOnOpen !== false) { const stamp = currentUser?.uid && lastPinActivity[currentUser.uid] ? lastPinActivity[currentUser.uid] : Date.now(); sessionStorage.setItem('livrocaixa-pin-grace-' + (currentUser?.uid || 'global'), String(stamp)); } } catch (err) {} }
  function clearPinActivity() { lastPinActivity = {}; try { sessionStorage.removeItem('livrocaixa-pin-grace-' + (currentUser?.uid || 'global')); } catch (err) {} }
  function lockPinNow() { pinUnlocked = false; clearPinActivity(); showPinOverlay(); }
function checkLocalPinLock() {
    // Se ainda não inicializou, não tomar decisões de bloqueio
    if (window.initialisationState === 'loading') {
      // O início do ciclo de vida resolve a inicialização; nao usar setTimeout como garantia
      return;
    }

    const result = getLocalPinRecord();

    // Caso 1: Nenhum registro de PIN existe (PIN não configurado)
    if (!result.exists) {
        // Sem PIN cadastrado não há bloqueio efetivo.
        pinUnlocked = true;
        hidePinOverlay();
        clearPinActivity();
        return;
    }

    // Caso 2: Registro de PIN existe, mas está corrompido ou inválido (hash ausente/errado)
    if (!result.valid) {
        // Registro corrompido/indisponível: manter o app bloqueado e oferecer
        // recuperação explícita da proteção local após autenticação da conta.
        lockPinNow();
        return;
    }

    // Caso 3: PIN válido configurado - verificar grace period
    const grace = pinGraceMs();
    const key = 'livrocaixa-pin-grace-' + (currentUser?.uid || 'global');
    let saved = 0;
    try { saved = Number(sessionStorage.getItem(key)) || 0; } catch (err) {}
    const decision = (window.PinProtection && typeof window.PinProtection.evaluateLock === 'function')
      ? window.PinProtection.evaluateLock({ recordResult: result, lockOnOpen: featureSettings.lockOnOpen, graceMs: grace, lastPinActivity: saved, now: Date.now() })
      : { pinUnlocked: grace > 0 && saved > 0 && Date.now() - saved < grace };
    if (decision.pinUnlocked) {
        pinUnlocked = true;
        lastPinActivity = currentUser?.uid ? { [currentUser.uid]: saved } : {};
        return;
    }
    lockPinNow();
}

