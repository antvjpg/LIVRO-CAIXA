'use strict';

/* Harness compartilhado dos testes unitários das revisões AUD (C.4/R2.6).
 *
 * Os testes de AUD, AUD-B, AUD-C e AUD-D repetiam o mesmo `check()` e o mesmo
 * bloco de gravação/verificação de artefato. Este módulo centraliza os dois.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const sha = (value) => crypto.createHash('sha256').update(value).digest('hex');

function createUnitHarness() {
  const testes = [];
  const pendencias = [];

  function check(id, categoria, descricao, executar) {
    pendencias.push(Promise.resolve().then(executar).then((resultado) => {
      testes.push({
        id,
        categoria,
        descricao,
        status: resultado.ok ? 'PASS' : 'FAIL',
        esperado: resultado.esperado,
        observado: resultado.observado,
      });
    }).catch((e) => {
      testes.push({
        id,
        categoria,
        descricao,
        status: 'FAIL',
        esperado: null,
        observado: { erro: e && e.message ? e.message : String(e) },
      });
    }));
  }

  /* Executa os testes pendentes e grava o artefato com hash de integridade.
   * meta: campos extras (core, coreSha256...) após o id. */
  async function concluir({ id, out, meta = {}, label }) {
    await Promise.all(pendencias);
    const resumo = {
      total: testes.length,
      PASS: testes.filter((teste) => teste.status === 'PASS').length,
      FAIL: testes.filter((teste) => teste.status === 'FAIL').length,
    };

    const outIndex = process.argv.findIndex((arg) => arg.startsWith('--out='));
    const OUT = outIndex >= 0 ? path.resolve(process.argv[outIndex].slice('--out='.length)) : out;
    fs.mkdirSync(path.dirname(OUT), { recursive: true });

    const resultado = {
      meta: { id, ...meta, data: new Date().toISOString() },
      testes,
      resumo,
    };
    const semHash = JSON.parse(JSON.stringify(resultado));
    const hash = sha(JSON.stringify(semHash, null, 2));
    resultado.meta.hash = hash;
    resultado.verification = { hashMatches: true, declared: hash, recalculated: hash };
    fs.writeFileSync(OUT, `${JSON.stringify(resultado, null, 2)}\n`);

    const relido = JSON.parse(fs.readFileSync(OUT, 'utf8'));
    const recalculado = JSON.parse(JSON.stringify(relido));
    delete recalculado.meta.hash;
    delete recalculado.verification;
    const h2 = sha(JSON.stringify(recalculado, null, 2));
    relido.verification.hashMatches = h2 === hash;
    relido.verification.recalculated = h2;
    fs.writeFileSync(OUT, `${JSON.stringify(relido, null, 2)}\n`);

    console.log(`${label}: ${resumo.PASS} PASS / ${resumo.FAIL} FAIL`);
    return { resumo, hashMatches: relido.verification.hashMatches, out: OUT };
  }

  return { testes, check, concluir };
}

module.exports = { createUnitHarness, sha };
