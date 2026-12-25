'use strict';

/* C05 de integração: anexo de texto ilegível bloqueia a geração do relatório.
 *
 * Executa o gerador REAL (e2e/reports/generate-report.cjs) numa cópia
 * temporária da árvore e2e/, sem alterar nada no repositório. O corpo do
 * anexo é base64 válido, mas decodifica para UTF-8 inválido com NUL: o
 * gerador deve falhar fechado em vez de publicar o bruto. */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const E2E = path.join(__dirname, '..');

function prepararArvore(bodyBase64) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'code-report-'));
  const base = path.join(tmp, 'e2e');
  fs.mkdirSync(path.join(base, 'reports'), { recursive: true });
  fs.mkdirSync(path.join(base, 'helpers'), { recursive: true });
  fs.mkdirSync(path.join(base, 'a11y', 'core'), { recursive: true });
  // O gerador consome helpers/api.cjs (API pública): a fixture copia o
  // conjunto não-teste de helpers em vez de enumerar módulos internos,
  // para acompanhar a API sem quebrar a cada novo módulo exposto.
  for (const nome of fs.readdirSync(path.join(E2E, 'helpers'))) {
    if (nome.endsWith('.cjs') && !nome.endsWith('.test.cjs')) {
      fs.copyFileSync(path.join(E2E, 'helpers', nome), path.join(base, 'helpers', nome));
    }
  }
  for (const nome of ['shared.cjs', 'classification.cjs']) {
    fs.copyFileSync(path.join(E2E, 'a11y', 'core', nome), path.join(base, 'a11y', 'core', nome));
  }
  for (const nome of ['generate-report.cjs', 'classify-results.cjs']) {
    fs.copyFileSync(path.join(E2E, 'reports', nome), path.join(base, 'reports', nome));
  }
  const results = {
    suites: [{
      specs: [{
        tests: [{
          results: [{
            attachments: [{ name: 'console', contentType: 'application/json', body: bodyBase64 }],
          }],
        }],
      }],
    }],
  };
  fs.writeFileSync(path.join(base, 'reports', 'results.json'), JSON.stringify(results));
  return tmp;
}

test('anexo de texto ilegível bloqueia a geração (fail-closed)', () => {
  const bytesInvalidos = Buffer.from([0xff, 0xfe, 0x00, 0x41, 0xff, 0xfe, 0x00, 0x41, 0xff, 0xfe, 0x00, 0x41]);
  const tmp = prepararArvore(bytesInvalidos.toString('base64'));
  try {
    const r = spawnSync(process.execPath, [path.join(tmp, 'e2e', 'reports', 'generate-report.cjs')], {
      encoding: 'utf8',
    });
    assert.notEqual(r.status, 0, 'gerador deveria falhar com anexo ilegível');
    assert.match(String(r.stderr), /anexo de texto ilegivel|anexo de texto ilegível/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('suítes aninhadas: anexos de texto são decodificados recursivamente e locais são minimizados', () => {
  const tmp = prepararArvore(Buffer.from('ok').toString('base64'));
  try {
    const resultsPath = path.join(tmp, 'e2e', 'reports', 'results.json');
    const results = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));
    results.suites = [{
      title: 'password=simple-secret',
      specs: [],
      suites: [{
        title: 'nested',
        specs: [{
          title: 'spec',
          file: '/home/alice/simple-secret.spec.js',
          tests: [{
            results: [{
              attachments: [{
                name: 'password=simple-secret',
                path: '/home/alice/simple-secret',
                contentType: 'application/json',
                body: Buffer.from(JSON.stringify({ requestId: 'req_0123456789abcdefabcd' })).toString('base64'),
              }, {
                name: 'curto',
                contentType: 'application/json',
                body: Buffer.from(JSON.stringify({ requestId: 'req_fedcba9876543210fedc' })).toString('base64'),
              }, {
                name: 'imagem',
                contentType: 'image/png',
                body: Buffer.from([1, 2, 3]).toString('base64'),
              }],
            }],
          }],
        }],
        suites: [],
      }],
    }];
    fs.writeFileSync(resultsPath, JSON.stringify(results));
    const r = spawnSync(process.execPath, [path.join(tmp, 'e2e', 'reports', 'generate-report.cjs')], { encoding: 'utf8' });
    assert.equal(r.status, 0, String(r.stderr));
    const after = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));
    const suite = after.suites[0].suites[0];
    const attachment = suite.specs[0].tests[0].results[0].attachments[0];
    const shortAttachment = suite.specs[0].tests[0].results[0].attachments[1];
    assert.equal(attachment.body, JSON.stringify({ requestId: 'req_0123456789abcdefabcd' }));
    assert.equal(attachment.bodyFormat, 'text');
    assert.equal(shortAttachment.body, JSON.stringify({ requestId: 'req_fedcba9876543210fedc' }));
    assert.equal(shortAttachment.bodyFormat, 'text');
    assert.equal(suite.specs[0].tests[0].results[0].attachments.length, 2);
    assert.equal(suite.specs[0].tests[0].results[0].attachments[2], undefined);
    assert.equal(attachment.name.includes('simple-secret'), false);
    assert.equal(attachment.path, '[REDACTED]');
    assert.equal(suite.specs[0].file, '[REDACTED]');
    assert.equal(after.suites[0].title.includes('simple-secret'), false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

/* C01/C07 de integração: o consumidor REAL da política central é o pipeline do
   relatório (artifact-policy → sanitizeForDestination). Um segredo aninhado num
   anexo precisa ser recusado pela política e nunca chegar ao derivado. */
test('C01/C07: anexo com segredo é recusado pela política central e não sobrevive ao relatório', () => {
  const canary = 'CANARY-C01-SECRET';
  const tmp = prepararArvore(Buffer.from(JSON.stringify({ accessibility: { meta: { sessionToken: canary } } })).toString('base64'));
  try {
    const resultsPath = path.join(tmp, 'e2e', 'reports', 'results.json');
    const r = spawnSync(process.execPath, [path.join(tmp, 'e2e', 'reports', 'generate-report.cjs')], { encoding: 'utf8' });
    assert.equal(r.status, 0, String(r.stderr));
    assert.match(String(r.stderr), /anexos recusados pela política: 1/);
    const after = fs.readFileSync(resultsPath, 'utf8');
    assert.equal(after.includes(canary), false, 'segredo não pode sobreviver ao relatório derivado');
    const parsed = JSON.parse(after);
    assert.equal(parsed.suites[0].specs[0].tests[0].results[0].attachments.length, 0, 'anexo recusado deve ser removido');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('BLOCKED operacional do setup interrompe dependências e permanece BLOCKED no relatório', () => {
  const tmp = prepararArvore(Buffer.from('ok').toString('base64'));
  try {
    const resultsPath = path.join(tmp, 'e2e', 'reports', 'results.json');
    const results = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));
    results.suites[0].specs[0].tests[0].status = 'unexpected';
    results.suites[0].specs[0].tests[0].results[0].status = 'failed';
    results.suites[0].specs[0].tests[0].results[0].error = {
      message: 'Error: BLOCKED: provedor de Autenticação indisponível — AUTH_UNAVAILABLE',
    };
    fs.writeFileSync(resultsPath, JSON.stringify(results));
    const r = spawnSync(process.execPath, [
      path.join(tmp, 'e2e', 'reports', 'generate-report.cjs'), '--strict',
    ], { encoding: 'utf8' });
    assert.equal(r.status, 1, 'BLOCKED deve reprovar o modo strict');
    const reportPath = path.join(tmp, 'e2e', 'reports',
      `CODE-relatorio-${new Date().toISOString().slice(0, 10)}.md`);
    const generated = fs.readFileSync(reportPath, 'utf8');
    assert.match(generated, /BLOCKED \(não escondidos\)/);
    assert.match(generated, /provedor de Autenticação indisponível/);
    assert.match(String(r.stdout), /BLOCKED=1/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
