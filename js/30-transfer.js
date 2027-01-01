/* LIVRO-CAIXA · js/30-transfer.js — transferência e comprovantes (app.js: 13523-14134). Separação por responsabilidade; conteúdo preservado. */


  // P3.5.10 — Entrada de comprovante para transferência.
let transferReceiptReaderState;


function clearTransferReceiptReaderState() {
  transferReceiptReaderState = null;

  const input = document.getElementById('transferReceiptFile');
  const status = document.getElementById('transferReceiptFileStatus');

  if (input) input.value = '';

  if (status) {
    status.textContent = '';
    status.style.display = 'none';
  }
}

function setTransferReceiptFileStatus(message, isError = false, showRetry = false) {
  const status = document.getElementById('transferReceiptFileStatus');
  if (!status) return;

  status.textContent = message;
  status.style.display = message ? 'block' : 'none';
  status.style.opacity = isError ? '1' : '.8';

  if (showRetry && transferReceiptReaderState?.file) {
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Tentar novamente';
    retry.style.marginLeft = '8px';
    // retry.onclick = () => runTransferReceiptAIAnalysis(); // Função removida com a IA
    status.appendChild(retry);
  }
}

function parseTransferReceiptAIResult(responseText) {
  const cleaned = String(responseText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed;

  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(
      'A IA retornou um resultado de transferência que não está em JSON válido.'
    );
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(
      'A IA retornou uma estrutura de transferência inválida.'
    );
  }

  const allowedTypes = new Set([
    'transferencia',
    'desconhecido'
  ]);

  const allowedConfidence = new Set([
    'alta',
    'media',
    'baixa'
  ]);

  const normalizeText = normalizeReceiptText;
  const normalizeDate = normalizeReceiptDate;
  const normalizeValue = normalizeReceiptValue;
  const data =
    parsed.data == null
      ? null
      : String(parsed.data).trim() || null;

  const bancoOrigem = normalizeText(parsed.banco_origem);
  const bancoDestino = normalizeText(parsed.banco_destino);
  const descricao = normalizeText(parsed.descricao);
  const observacoes = normalizeText(parsed.observacoes);

  const valor =
    parsed.valor == null || parsed.valor === ''
      ? null
      : Number(parsed.valor);

  if (valor !== null && (!Number.isFinite(valor) || valor < 0)) {
    throw new Error(
      'A IA retornou um valor de transferência inválido.'
    );
  }

  const tipo = allowedTypes.has(parsed.tipo)
    ? parsed.tipo
    : 'desconhecido';

  const confianca = allowedConfidence.has(parsed.confianca)
    ? parsed.confianca
    : 'baixa';

  return {
    data,
    bancoOrigem,
    bancoDestino,
    valor,
    descricao,
    tipo,
    confianca,
    observacoes
  };
}

function normalizeTransferReceiptAIData(aiData) {
  if (
    !aiData ||
    typeof aiData !== 'object' ||
    Array.isArray(aiData)
  ) {
    throw new Error(
      'Os dados do comprovante de transferência são inválidos.'
    );
  }

  const normalizeText = normalizeReceiptText;
  const normalizeDate = normalizeReceiptDate;
  const normalizeValue = normalizeReceiptValue;
  const data = normalizeDate(aiData.data);
  const bancoOrigem = normalizeText(aiData.bancoOrigem);
  const bancoDestino = normalizeText(aiData.bancoDestino);
  const valor = normalizeValue(aiData.valor);
  const descricao = normalizeText(aiData.descricao);
  const observacoes = normalizeText(aiData.observacoes);

  const missingFields = [];

  if (!data) missingFields.push('data');
  if (!bancoOrigem) missingFields.push('banco_origem');
  if (!bancoDestino) missingFields.push('banco_destino');
  if (valor === null) missingFields.push('valor');

  const warnings = [];

  if (!data && aiData.data != null) {
    warnings.push(
      'A data identificada não pôde ser validada.'
    );
  }

  if (!bancoOrigem) {
    warnings.push(
      'A origem da transferência não foi identificada com segurança.'
    );
  }

  if (!bancoDestino) {
    warnings.push(
      'O destino da transferência não foi identificado com segurança.'
    );
  }

  if (valor === null && aiData.valor != null) {
    warnings.push(
      'O valor identificado não pôde ser validado.'
    );
  }

  if (aiData.tipo !== 'transferencia') {
    warnings.push(
      'A IA não confirmou com segurança que o comprovante representa uma transferência.'
    );
  }

  if (aiData.confianca === 'baixa') {
    warnings.push(
      'A leitura do comprovante possui baixa confiança.'
    );
  }

  return {
    data,
    bancoOrigem,
    bancoDestino,
    valor,
    descricao,
    observacoes,
    missingFields,
    warnings,
    isValid: missingFields.length === 0
  };
}

function matchTransferReceiptTarget(rawTarget) {
  const raw = String(rawTarget || '').trim();

  if (!raw) {
    return {
      raw: '',
      id: '',
      name: '',
      confidence: 0
    };
  }

  const token = normalizeImportToken(raw);

  if (!token) {
    return {
      raw,
      id: '',
      name: '',
      confidence: 0
    };
  }

  const exact = (banks || []).find(bank =>
    normalizeImportToken(bank.name) === token
  );

  if (exact) {
    return {
      raw,
      id: exact.id,
      name: exact.name,
      confidence: 1
    };
  }

  const partial = (banks || [])
    .map(bank => ({
      bank,
      key: normalizeImportToken(bank.name)
    }))
    .filter(item =>
      item.key &&
      (
        item.key.includes(token) ||
        token.includes(item.key) ||
        token.split(' ').some(part =>
          part.length > 3 &&
          item.key.split(' ').includes(part)
        )
      )
    )
    .sort((a, b) => b.key.length - a.key.length)[0];

  if (partial) {
    return {
      raw,
      id: partial.bank.id,
      name: partial.bank.name,
      confidence: 0.7
    };
  }

  return {
    raw,
    id: '',
    name: '',
    confidence: 0
  };
}

function classifyTransferReceiptTargetMatch(match) {
  if (!match?.id) {
    return {
      status: 'not_found',
      label: 'Conta não encontrada',
      requiresConfirmation: true
    };
  }

  if (match.confidence >= 1) {
    return {
      status: 'exact',
      label: 'Correspondência exata',
      requiresConfirmation: false
    };
  }

  return {
    status: 'partial',
    label: 'Correspondência parcial',
    requiresConfirmation: true
  };
}

function resolveTransferReceiptTargets() {
  const data = transferReceiptReaderState?.normalizedData;

  if (!data) {
    return {
      origin: null,
      destination: null
    };
  }

  const origin = matchTransferReceiptTarget(data.bancoOrigem);
  const destination = matchTransferReceiptTarget(data.bancoDestino);

  return {
    origin: {
      match: origin,
      status: classifyTransferReceiptTargetMatch(origin)
    },
    destination: {
      match: destination,
      status: classifyTransferReceiptTargetMatch(destination)
    }
  };
}

function applyTransferReceiptToForm() {
  const data = transferReceiptReaderState?.normalizedData;
  const targets = transferReceiptReaderState?.targets;

  if (!data) {
    setTransferReceiptFileStatus(
      'Não há dados normalizados do comprovante para preencher a transferência.',
      true
    );
    return false;
  }

  const dateInput = document.getElementById('tData');
  const deSelect = document.getElementById('tDe');
  const paraSelect = document.getElementById('tPara');

  if (dateInput) {
    dateInput.value = data.data || '';
  }

  if (deSelect) {
    const originId = targets?.origin?.match?.id || '';

    deSelect.value = (
      originId &&
      banks.some(bank => bank.id === originId)
    )
      ? originId
      : '';
  }

  if (paraSelect) {
    const destinationId = targets?.destination?.match?.id || '';

    paraSelect.value = (
      destinationId &&
      banks.some(bank => bank.id === destinationId)
    )
      ? destinationId
      : '';
  }

  if (data.valor !== null) {
    setMoneyInput('tValor', data.valor);
  } else {
    setMoneyInput('tValor', '');
  }

  const descriptionParts = [];

  if (data.descricao) {
    descriptionParts.push(data.descricao);
  }

  if (data.observacoes) {
    descriptionParts.push(data.observacoes);
  }

  const descInput = document.getElementById('tDesc');

  if (descInput) {
    descInput.value = descriptionParts.join(' · ');
  }

  const warnings = [...(data.warnings || [])];

  if (targets?.origin?.status?.status === 'not_found') {
    warnings.push(
      'A conta de origem identificada pela IA não foi encontrada nas contas cadastradas.'
    );
  } else if (targets?.origin?.status?.status === 'partial') {
    warnings.push(
      'A conta de origem foi encontrada por correspondência parcial. Revise antes de transferir.'
    );
  }

  if (targets?.destination?.status?.status === 'not_found') {
    warnings.push(
      'A conta de destino identificada pela IA não foi encontrada nas contas cadastradas.'
    );
  } else if (targets?.destination?.status?.status === 'partial') {
    warnings.push(
      'A conta de destino foi encontrada por correspondência parcial. Revise antes de transferir.'
    );
  }

  if (!data.data) {
    warnings.push(
      'A data não foi identificada. Informe a data antes de transferir.'
    );
  }

  if (data.valor === null) {
    warnings.push(
      'O valor não foi identificado. Informe o valor antes de transferir.'
    );
  }

  const warningText = warnings.length
    ? ` · Atenção: ${warnings.join(' ')}`
    : '';

  setTransferReceiptFileStatus(
    warnings.length
      ? `Comprovante aplicado ao formulário. Revise os dados antes de transferir.${warningText}`
      : 'Comprovante aplicado ao formulário. Revise os dados antes de transferir.',
    warnings.length > 0
  );

  return true;
}

// ---- Seleção de comprovante de transferência (extraído de 99-init.js) ----
transferReceiptReaderState = null;


const TRANSFER_RECEIPT_MAX_SIZE = 15 * 1024 * 1024;
const TRANSFER_RECEIPT_ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf'
]);

document.getElementById('transferReceiptFile').addEventListener('change', (ev) => {
  const file = ev.target.files?.[0];
  if (!file) return;

  if (!TRANSFER_RECEIPT_ALLOWED_TYPES.has(file.type)) {
    clearTransferReceiptReaderState();
    setTransferReceiptFileStatus(
      'Formato não suportado. Use JPG, PNG, WEBP ou PDF.',
      true
    );
    alert('Formato de comprovante não suportado. Use JPG, PNG, WEBP ou PDF.');
    return;
  }

  if (file.size <= 0) {
    clearTransferReceiptReaderState();
    setTransferReceiptFileStatus('O arquivo está vazio.', true);
    alert('O arquivo selecionado está vazio.');
    return;
  }

  if (file.size > TRANSFER_RECEIPT_MAX_SIZE) {
    clearTransferReceiptReaderState();
    setTransferReceiptFileStatus(
      'Arquivo muito grande. O limite para comprovantes é de 15 MB.',
      true
    );
    alert('O comprovante é muito grande. O limite é de 15 MB.');
    return;
  }

  transferReceiptReaderState = {
    file,
    name: file.name,
    type: file.type,
    size: file.size
  };

  const sizeMB = (file.size / (1024 * 1024)).toFixed(2);

  setTransferReceiptFileStatus(
    `Comprovante selecionado: ${file.name} · ${sizeMB} MB. Pronto para análise.`
  );

});

// ---- Salvar transferência (extraído de 99-init.js) ----
document.getElementById('tSalvar').onclick = async () => {
    const dateInput = document.getElementById('tData').value;

    if (transferReceiptReaderState?.aiStatus === 'completed' && !dateInput) {
      alert('A data do comprovante não foi identificada. Informe a data antes de transferir.');
      return;
    }

    const date = dateInput || todayISO();
    const deId = document.getElementById('tDe').value;
    const paraId = document.getElementById('tPara').value;
    const valor = readMoneyInput('tValor');
    const desc = document.getElementById('tDesc').value.trim();

    if (deId === paraId) {
      alert('Escolha contas diferentes para origem e destino.');
      return;
    }
    if (isNaN(valor) || valor <= 0) {
      alert('Informe um valor válido.');
      return;
    }

    if (transferReceiptReaderState?.aiStatus === 'completed') {
      if (!deId || !paraId) {
        alert('A origem e o destino do comprovante precisam ser identificados ou selecionados antes de transferir.');
        return;
      }

      if (transferReceiptReaderState?.normalizedData?.valor === null) {
        alert('O valor do comprovante não foi identificado. Informe o valor antes de transferir.');
        return;
      }
    }

    const deBank = banks.find(b => b.id === deId);
    const dePocket = pockets.find(p => p.id === deId);
    const deInvest = investments.find(i => i.id === deId);
    const paraBank = banks.find(b => b.id === paraId);
    const paraPocket = pockets.find(p => p.id === paraId);
    const paraInvest = investments.find(i => i.id === paraId);
    let transCat = findCategoryByName('Transferência');
    const extraDesc = desc ? ` (${desc})` : '';
    const deName = deBank ? deBank.name : (dePocket ? dePocket.name + ' (Caixinha)' : (deInvest ? deInvest.name + ' (Investimento)' : ''));
    const paraName = paraBank ? paraBank.name : (paraPocket ? paraPocket.name + ' (Caixinha)' : (paraInvest ? paraInvest.name + ' (Investimento)' : ''));
    const investmentValue = inv => inv ? (inv.type === 'Renda Fixa' ? fixedIncomeCurrentValue(inv) : Number(inv.value || 0)) : 0;
    if (deInvest && investmentValue(deInvest) + 1e-9 < valor) { alert('O valor excede o saldo disponível do investimento.'); return; }
    if (deInvest && isCryptoType(deInvest.type) && !(Number(deInvest.price) > 0)) { alert('Defina uma cotação válida no investimento antes de transferir.'); return; }
    if (paraInvest && isCryptoType(paraInvest.type) && !(Number(paraInvest.price) > 0)) { alert('Defina uma cotação válida no investimento antes de transferir.'); return; }
    if (deBank) {
      entries.push({
        id: 'e' + Date.now() + Math.random().toString(36).slice(2, 7),
        date,
        desc: `Transferência para ${paraName}${extraDesc}`,
        bank: deId,
        category: transCat ? transCat.id : (categories[0] ? categories[0].id : ''),
        amount: valor,
        type: 'out'
      });
    } else if (dePocket) {
      yieldsLog.push({
        id: 'pmv' + Date.now() + Math.random().toString(36).slice(2, 7),
        targetType: 'pocket', targetId: dePocket.id, kind: 'resgate',
        date, dateEnd: date, amount: valor,
        desc: `Transferência para ${paraName}${extraDesc}`
      });
    } else if (deInvest) {
      const isCrypto = isCryptoType(deInvest.type);
      const units = isCrypto ? (isBitcoinType(deInvest.type) ? Math.round((valor / Math.max(Number(deInvest.price) || 0, 1e-12)) * SATS_PER_BTC) : (valor / Math.max(Number(deInvest.price) || 0, 1e-12))) : null;
      yieldsLog.push({ id: 'imv' + Date.now() + Math.random().toString(36).slice(2, 7), targetType: 'invest', targetId: deInvest.id, kind: 'resgate', date, dateEnd: date, units, price: deInvest.price || null, amount: valor, desc: `Transferência para ${paraName}${extraDesc}` });
      if (isCrypto) syncDerivedCryptoValue(deInvest, deInvest.price);
      else { deInvest.value = Math.max(0, investmentValue(deInvest) - valor); syncDerivedInvestmentValue(deInvest); }
    }

    if (paraBank) {
      entries.push({
        id: 'e' + (Date.now() + 1) + Math.random().toString(36).slice(2, 7),
        date,
        desc: `Transferência de ${deName}${extraDesc}`,
        bank: paraId,
        category: transCat ? transCat.id : (categories[0] ? categories[0].id : ''),
        amount: valor,
        type: 'in'
      });
    } else if (paraPocket) {
      yieldsLog.push({
        id: 'pmv' + (Date.now() + 1) + Math.random().toString(36).slice(2, 7),
        targetType: 'pocket', targetId: paraPocket.id, kind: 'aporte',
        date, dateEnd: date, amount: valor,
        desc: `Transferência de ${deName}${extraDesc}`
      });
    } else if (paraInvest) {
      const isCrypto = isCryptoType(paraInvest.type);
      const units = isCrypto ? (isBitcoinType(paraInvest.type) ? Math.round((valor / Math.max(Number(paraInvest.price) || 0, 1e-12)) * SATS_PER_BTC) : (valor / Math.max(Number(paraInvest.price) || 0, 1e-12))) : null;
      yieldsLog.push({ id: 'imv' + (Date.now() + 1) + Math.random().toString(36).slice(2, 7), targetType: 'invest', targetId: paraInvest.id, kind: 'aporte', date, dateEnd: date, units, price: paraInvest.price || null, amount: valor, desc: `Transferência de ${deName}${extraDesc}` });
      if (isCrypto) syncDerivedCryptoValue(paraInvest, paraInvest.price);
      else { paraInvest.value = investmentValue(paraInvest) + valor; syncDerivedInvestmentValue(paraInvest); }
    }

    try {
      await persistAll();
      window.logEvent('INFO', 'Transferência', 'Transferência universal', 'Transferência registrada.', { 
        valor: valor, 
        de: deName, 
        para: paraName,
        deTipo: deId?.startsWith('invest-') ? 'invest' : deId?.startsWith('pocket-') ? 'pocket' : 'banco',
        paraTipo: paraId?.startsWith('invest-') ? 'invest' : paraId?.startsWith('pocket-') ? 'pocket' : 'banco',
        deId: deId,
        paraId: paraId,
        desc: document.getElementById('tDesc')?.value || ''
      });
      if (window.recordAuditEvent) {
        window.recordAuditEvent({
          entityType: 'transfer',
          entityId: 't' + Date.now(),
          action: 'Transferência universal',
          result: 'Sucesso',
          details: { valor, de: deName, para: paraName, deTipo: deId?.startsWith('invest-') ? 'invest' : deId?.startsWith('pocket-') ? 'pocket' : 'banco', paraTipo: paraId?.startsWith('invest-') ? 'invest' : paraId?.startsWith('pocket-') ? 'pocket' : 'banco', desc: document.getElementById('tDesc')?.value || '' }
        });
      }
    } catch (err) { console.error(err); }
    populateFilterControls();
    setMoneyInput('tValor', 0);
    document.getElementById('tDesc').value = '';
    closeAllPanels();
    /* Comprovante no chat: mesmo task do closeAllPanels, ANTES do
       microtask do observador que libera o anexo (a proposta passa a
       "confirmed" e o release a preserva). Só age se há proposta de
       transferência pendente — o fluxo manual não tem nenhuma. */
    window.dispatchEvent(new Event('lc-transfer-saved'));
    render();
  };
