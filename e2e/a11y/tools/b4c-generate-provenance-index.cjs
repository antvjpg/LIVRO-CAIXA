'use strict';

const fs = require('fs');
const path = require('path');

const J1 = process.argv[2];
const D02 = process.argv[3] || path.join('e2e/a11y/docs/b4b/B4B-OC-D02-path-diff.csv');
const OUT = process.argv[4] || path.join('e2e/a11y/docs/b4c/B4C-provenance-index.csv');

if (!J1) {
  process.stderr.write('uso: node e2e/a11y/tools/b4c-generate-provenance-index.cjs <J1.csv> [D02.csv] [saida.csv]\n');
  process.exit(2);
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field);
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
      field = '';
    } else if (c !== '\r') {
      field += c;
    }
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function load(file) {
  const rows = parseCsv(fs.readFileSync(file, 'utf8'));
  const header = rows[0];
  const data = rows.slice(1);
  const col = (name) => {
    const i = header.indexOf(name);
    if (i === -1) throw new Error(`coluna ausente: ${name} em ${file}`);
    return i;
  };
  return { data, col };
}

function keyOf(rec, col) {
  return [rec[col('rule_id')], rec[col('bucket')], rec[col('check_id')]].join('|');
}

const j1 = load(J1);
const d02 = load(D02);

const j1ByKey = new Map();
j1.data.forEach((rec, i) => {
  const k = keyOf(rec, j1.col);
  if (j1ByKey.has(k)) throw new Error(`chave duplicada no J1: ${k}`);
  j1ByKey.set(k, { rec, row: i + 1 });
});
const d02ByKey = new Map();
d02.data.forEach((rec, i) => {
  const k = keyOf(rec, d02.col);
  if (d02ByKey.has(k)) throw new Error(`chave duplicada no D02: ${k}`);
  d02ByKey.set(k, { rec, row: i + 1 });
});
if (j1ByKey.size !== d02ByKey.size) throw new Error(`tamanhos diferentes: J1=${j1ByKey.size} D02=${d02ByKey.size}`);
for (const k of j1ByKey.keys()) if (!d02ByKey.has(k)) throw new Error(`chave do J1 ausente no D02: ${k}`);

const header = [
  'entry_ordinal', 'rule_id', 'bucket', 'check_id',
  'j1_row', 'd02_row',
  'j1_status', 'j1_enabled', 'j1_review_on_fail', 'j1_options',
  'j1_evaluate_ref', 'j1_after_ref',
  'd02_status', 'd02_divergence_kind',
  'check_json_found', 'check_js_found',
  'evaluate_js_real', 'after_js_real',
  'source_version', 'limitation',
];

function esc(v) {
  const s = v == null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const lines = [header.join(',')];
let ordinal = 0;
for (const [k, { rec: j, row: jr }] of j1ByKey) {
  const { rec: d, row: dr } = d02ByKey.get(k);
  ordinal += 1;
  const status = j[j1.col('status')];
  let limitation = '';
  if (status === 'INFERIDO') limitation = 'prova estatica inferida; nao promovida';
  else if (status === 'PARCIAL') limitation = 'cobertura parcial; nao promovida';
  else if (status !== 'CONFIRMADO ESTATICAMENTE') limitation = `status J1 desconhecido: ${status}`;
  const values = [
    ordinal, j[j1.col('rule_id')], j[j1.col('bucket')], j[j1.col('check_id')],
    jr, dr,
    status, j[j1.col('enabled')], j[j1.col('review_on_fail')], j[j1.col('options')],
    j[j1.col('evaluate_ref')], j[j1.col('after_ref')],
    d[d02.col('status')], d[d02.col('divergence_kind')],
    d[d02.col('check_json_found')], d[d02.col('check_js_found')],
    d[d02.col('evaluate_js_real')], d[d02.col('after_js_real')],
    d[d02.col('source_version')], limitation,
  ];
  lines.push(values.map(esc).join(','));
}
fs.writeFileSync(OUT, `${lines.join('\n')}\n`);
process.stdout.write(`rows ${ordinal} -> ${OUT}\n`);
