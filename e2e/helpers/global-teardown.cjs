/* C.O.D.E. — global teardown (FASE 7): o "finally" da run.
   Executa SEMPRE (testes passaram, falharam ou ficaram BLOCKED), no processo
   principal, depois de todos os workers. Nunca lança exceção: uma falha aqui
   vira CLEANUP_WARNING no resumo e no relatório.
   B6/Q10: a sessão do navegador (qa-session.json) é credencial e é descartada
   ao final, com verificação.
   B6/Q8: aplica a retenção aprovada aos artefatos locais gerados. */
'use strict';

const path = require('path');
const fs = require('fs');
const { runCleanup } = require('./cleanup.cjs');
const { config } = require('./env.cjs');
const { applyRetention, checkRetentionLimits, listarArquivos, OPERATIONAL_STATE_FILES } = require('./retention.cjs');
const { discardSessionFile } = require('./session-state.cjs');

const SECRET_PATH = path.join(config.root, 'e2e', '.state', 'qa-secret.json');

function discardSecretHandoff() {
  try {
    if (fs.existsSync(SECRET_PATH)) {
      fs.unlinkSync(SECRET_PATH);
      return fs.existsSync(SECRET_PATH) ? 'FALHA' : 'DESCARTADO';
    }
    return 'AUSENTE';
  } catch {
    return 'FALHA';
  }
}

function storageStateTemSessao(statePath) {
  try {
    if (!fs.existsSync(statePath)) return false;
    const st = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    const cookies = Array.isArray(st.cookies) ? st.cookies.length : 0;
    const origins = Array.isArray(st.origins) ? st.origins.length : 0;
    return (cookies + origins) > 0;
  } catch {
    return false;
  }
}

const RAIZES_COM_RETENCAO = ['e2e/.artifacts', 'e2e/reports'];

function teardownArtifacts({ root = config.root, agora = Date.now() } = {}) {
  const resultados = [];
  const avisos = [];
  for (const raiz of RAIZES_COM_RETENCAO) {
    const r = applyRetention(path.join(root, raiz), { ignorar: OPERATIONAL_STATE_FILES, agora });
    resultados.push({ raiz, ...r });
    if (!r.ok) avisos.push(`teardown: retenção com falhas em ${raiz}`);
  }
  const limites = checkRetentionLimits(
    RAIZES_COM_RETENCAO.flatMap((raiz) => listarArquivos(path.join(root, raiz)))
  );
  if (!limites.ok) {
    const mb = (n) => (Number(n) / (1024 * 1024)).toFixed(1) + ' MB';
    const detalhe = `total=${mb(limites.totalBytes)} limite=${mb(limites.maxRunBytes)}` +
      (limites.oversized.length ? `; ${limites.oversized.length} arquivo(s) > ${mb(limites.maxArtifactBytes)}: ` + limites.oversized.slice(0, 3).join(', ') : '');
    avisos.push(`teardown: limite de retenção excedido (${detalhe})`);
    console.log(`[C.O.D.E.] retenção acima do limite: ${detalhe}`);
  }
  return Object.freeze({ resultados: Object.freeze(resultados), limites, avisos: Object.freeze(avisos) });
}

function descartarSessao() {
  return discardSessionFile(config.statePath);
}

function registrarAviso(mensagem) {
  try {
    const identity = require('./identity.cjs');
    const prev = identity.readSummary() || {};
    identity.writeSummary({
      ...prev,
      severity: prev.severity || 'CLEANUP_WARNING',
      notes: [...(prev.notes || []), mensagem],
      finishedAt: new Date().toISOString(),
    });
  } catch {
    /* nada mais a fazer — o aviso já foi impresso */
  }
}

module.exports = async () => {
  const phase = String(process.env.CODE_PHASE || 'full').trim().toLowerCase();
  if (phase === 'setup') {
    /* Fase setup: conta/sessão devem sobreviver para a fase tests. Mas se o
       setup falhou (storageState vazio), limpa a conta para não órfã. */
    if (storageStateTemSessao(config.statePath)) {
      console.log('[C.O.D.E.] teardown fase setup — sessão criada; cleanup diferido para fase tests/full.');
      return;
    }
    console.warn('[C.O.D.E.] teardown fase setup — sessão ausente (setup falhou); executando cleanup da conta efêmera.');
    try {
      await runCleanup({ log: (m) => console.log(m) });
    } catch (err) {
      console.warn(`[C.O.D.E.] cleanup de setup falho não concluído: ${err.message}`);
      registrarAviso(`teardown(setup): ${err.message}`);
    }
    try {
      const seg = discardSecretHandoff();
      console.log(`[C.O.D.E.] descarte do handoff QA (setup falho): ${seg}`);
      if (seg === 'FALHA') registrarAviso('teardown(setup): qa-secret.json não foi descartado');
    } catch (err) {
      registrarAviso(`teardown(setup): descarte do handoff falhou: ${err.message}`);
    }
    try {
      const estado = descartarSessao();
      console.log(`[C.O.D.E.] descarte da sessão (setup falho): ${estado}`);
      if (estado === 'FALHA') registrarAviso('teardown(setup): qa-session.json não foi descartado');
    } catch (err) {
      registrarAviso(`teardown(setup): descarte da sessão falhou: ${err.message}`);
    }
    return;
  }

  try {
    await runCleanup({ log: (m) => console.log(m) });
  } catch (err) {
    console.warn(`[C.O.D.E.] cleanup final não concluído: ${err.message}`);
    registrarAviso(`teardown: ${err.message}`);
  }
  try {
    const estado = descartarSessao();
    console.log(`[C.O.D.E.] descarte da sessão do navegador (qa-session.json): ${estado}`);
    if (estado === 'FALHA') registrarAviso('teardown: qa-session.json não foi descartado');
  } catch (err) {
    console.warn(`[C.O.D.E.] falha ao descartar a sessão do navegador: ${err.message}`);
    registrarAviso(`teardown: descarte da sessão falhou: ${err.message}`);
  }
  try {
    const seg = discardSecretHandoff();
    console.log(`[C.O.D.E.] descarte do handoff QA (qa-secret.json): ${seg}`);
    if (seg === 'FALHA') registrarAviso('teardown: qa-secret.json não foi descartado');
  } catch (err) {
    console.warn(`[C.O.D.E.] falha ao descartar handoff QA: ${err.message}`);
    registrarAviso(`teardown: descarte do handoff QA falhou: ${err.message}`);
  }
  const artefatos = teardownArtifacts();
  for (const r of artefatos.resultados) {
    console.log(`[C.O.D.E.] retenção ${r.raiz}: expirados=${r.expirados} apagados=${r.apagados} falhas=${r.falhas.length}`);
  }
  for (const aviso of artefatos.avisos) {
    console.warn(`[C.O.D.E.] ${aviso}`);
    registrarAviso(aviso);
  }
};

module.exports.teardownArtifacts = teardownArtifacts;
module.exports.isPreflightBlocked = require('./cleanup.cjs').isPreflightBlocked;
