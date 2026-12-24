'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '../../..');
const SCRIPT = path.join(ROOT, 'e2e/a11y/tools/rm-audit-report.cjs');
const KEYS = ['chartjs','syncSpinner','periodBar','carousel','modalOverlay','quickActionColor','diagPulse','skeletons','toast','dashSlideDown','valueRefresh','matrix','themeToggle'];
const DEFAULTS = Object.fromEntries(KEYS.map((key) => [key, ['modalOverlay','quickActionColor','valueRefresh'].includes(key) ? 'CONFORME' : key === 'matrix' ? 'INCONCLUSIVO' : 'ACHADO']));
const marker = (overrides = {}) => '<!-- RM-AUDIT-STATUS ' + Object.entries({ ...DEFAULTS, ...overrides }).map(([k,v]) => k+'='+v).join(' ') + ' -->';
function run({ statuses = {}, reportPrefix = '', reportSuffix = '', extraMarkers = '', harnessFailure = null } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rm-audit-report-'));
  try {
    const evidencePath = path.join(dir, 'runtime.json');
    const reportPath = path.join(dir, 'report.md');
    fs.writeFileSync(evidencePath, JSON.stringify({ harnessFailure, items: Object.fromEntries(KEYS.map((key) => [key, { status: statuses[key] || DEFAULTS[key] }])) }));
    fs.writeFileSync(reportPath, reportPrefix + marker() + extraMarkers + reportSuffix);
    return spawnSync(process.execPath, [SCRIPT, evidencePath, reportPath], { encoding: 'utf8' });
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

test('confronta apenas marcador canônico e ignora menções históricas conflitantes', () => {
  const result = run({ reportPrefix: 'Histórico antigo: toast **CONFORME**; skeleton **CONFORME**.\n' });
  assert.equal(result.status, 0, result.stderr + result.stdout);
  const data = JSON.parse(result.stdout);
  assert.equal(data.results.find((x) => x.item === 'toast').documented, 'ACHADO');
  assert.equal(data.results.find((x) => x.item === 'skeletons').documented, 'ACHADO');
});

test('detecta divergência mas não bloqueia (achados devem ser documentados, não falhar a run)', () => {
  const result = run({ reportSuffix: '\nRegistro histórico posterior: toast CONFORME.\n', statuses: { toast: 'CONFORME' } });
  assert.equal(result.status, 0, result.stderr + result.stdout);
  const data = JSON.parse(result.stdout);
  const toast = data.results.find((x) => x.item === 'toast');
  assert.equal(toast.ok, false);
  assert.equal(toast.measured, 'CONFORME');
  assert.equal(toast.documented, 'ACHADO');
  assert.equal(data.ok, true);
  assert.deepEqual(data.divergences, [{ item: 'toast', measured: 'CONFORME', documented: 'ACHADO' }]);
  assert.match(result.stderr, /divergência\(s\) medida×documentado \(não bloqueante\)/);
});

test('não aprova marcador ausente ou duplicado', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rm-audit-report-'));
  try {
    const evidencePath = path.join(dir, 'runtime.json');
    const reportPath = path.join(dir, 'report.md');
    fs.writeFileSync(evidencePath, JSON.stringify({ items: Object.fromEntries(KEYS.map((key) => [key, { status: DEFAULTS[key] }])) }));
    fs.writeFileSync(reportPath, 'sem marcador');
    let result = spawnSync(process.execPath, [SCRIPT, evidencePath, reportPath], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    fs.writeFileSync(reportPath, marker() + '\n' + marker());
    result = spawnSync(process.execPath, [SCRIPT, evidencePath, reportPath], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(JSON.parse(result.stdout).contractErrors.join(' '), /exatamente 1 marcador/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('BLOCKED e INCONCLUSIVO permanecem SKIP; AUSENTE é divergência reportada mas não bloqueante', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rm-audit-report-'));
  try {
    const evidencePath = path.join(dir, 'runtime.json');
    const reportPath = path.join(dir, 'report.md');
    const items = Object.fromEntries(KEYS.map((key) => [key, { status: DEFAULTS[key] }]));
    items.toast = { status: 'BLOCKED' };
    items.quickActionColor = { status: 'INCONCLUSIVO' };
    items.skeletons = {};
    fs.writeFileSync(evidencePath, JSON.stringify({ items }));
    fs.writeFileSync(reportPath, marker());
    const result = spawnSync(process.execPath, [SCRIPT, evidencePath, reportPath], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const data = JSON.parse(result.stdout);
    assert.equal(data.results.find((x) => x.item === 'toast').ok, null);
    assert.equal(data.results.find((x) => x.item === 'quickActionColor').ok, null);
    assert.equal(data.results.find((x) => x.item === 'skeletons').ok, false);
    assert.equal(data.ok, true);
    assert.deepEqual(data.divergences, [{ item: 'skeletons', measured: 'AUSENTE', documented: 'ACHADO' }]);
    assert.match(result.stderr, /divergência\(s\) medida×documentado \(não bloqueante\)/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('harnessFailure reprova mesmo com todos os itens coincidentes', () => {
  const result = run({ harnessFailure: 'falha simulada' });
  assert.equal(result.status, 1, result.stderr + result.stdout);
  const data = JSON.parse(result.stdout);
  assert.equal(data.ok, false);
  assert.equal(data.harnessFailure, 'falha simulada');
  assert.match(data.suggestedMarker, /^<!-- RM-AUDIT-STATUS /);
});
