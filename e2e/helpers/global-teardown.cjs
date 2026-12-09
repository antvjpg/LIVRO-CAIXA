/* C.O.D.E. — global teardown (FASE 7): o "finally" da run.
   Executa SEMPRE (testes passaram, falharam ou ficaram BLOCKED), no processo
   principal, depois de todos os workers. Nunca lança exceção: uma falha aqui
   vira CLEANUP_WARNING no resumo e no relatório.
   B6/Q10: a sessão do navegador (qa-session.json) é credencial e é descartada
   ao final, com verificação.
   B6/Q8: aplica a retenção aprovada aos artefatos locais gerados. */
'use strict';

const fs = require('fs');
const path = require('path');
const { runCleanup } = require('./cleanup.cjs');
const { config } = require('./env.cjs');
const { applyRetention } = require('./retention.cjs');

const RAIZES_COM_RETENCAO = ['e2e/.artifacts', 'e2e/reports'];
/* Estado operacional do cache seletivo: não é evidência e não expira aqui. */
const IGNORAR_RETENCAO = ['last-run.json', 'last-run-meta.json'];

function descartarSessao() {
  if (!fs.existsSync(config.statePath)) return 'AUSENTE';
  fs.unlinkSync(config.statePath);
  return fs.existsSync(config.statePath) ? 'FALHA' : 'PASS';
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
  for (const raiz of RAIZES_COM_RETENCAO) {
    const r = applyRetention(path.join(config.root, raiz), { ignorar: IGNORAR_RETENCAO });
    console.log(`[C.O.D.E.] retenção ${raiz}: expirados=${r.expirados} apagados=${r.apagados} falhas=${r.falhas.length}`);
    if (!r.ok) registrarAviso(`teardown: retenção com falhas em ${raiz}`);
  }
};
