/* C.O.D.E. — compatibilidade histórica de ícones legados (emoji → Tabler).
   Executa o fluxo REAL de carregamento do app em Node:
   - carrega os scripts clássicos reais (js/16, js/17, js/19, js/18) num
     contexto vm com stubs mínimos de DOM;
   - injeta o resolvedor REAL (js/domain/icon-system.js, mesmo import dos
     demais oráculos) como LC_ICON, exatamente como o app faz em produção;
   - roda a sequência do loadState(): setStateArray → normalizeGoals →
     normalizeAllGoalStatuses (metas) e setStateArray (categorias);
   - verifica normalização, render (classe Tabler via categoryIconHTML /
     LC_ICON.getIconClass) e não-destruição dos demais campos.
   Não substitui o E2E de leitura real (seed no Firestore + reload), que roda
   no GitHub Actions — ver metas.spec.js/categorias.spec.js. Este oráculo
   prova o pipeline de load/normalização/render com o código do app.
   Execução: node --test e2e/livro-caixa/oracles/legacy-icon-compat.test.mjs
   (também roda no CI via o glob e2e/livro-caixa/oracles/*.test.mjs) */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import * as ICON from '../../../js/domain/icon-system.js';
import { TABLER_TO_UICON_MAP } from '../../../js/data/tabler-icon-catalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..', '..', '..');

const LC_ICON = {
  FALLBACK_ICON: ICON.FALLBACK_ICON,
  isValidTablerIcon: ICON.isValidTablerIcon,
  getLegacyIconMapping: ICON.getLegacyIconMapping,
  resolveIcon: ICON.resolveIcon,
  getIconClass: ICON.getIconClass,
  getIconLabel: ICON.getIconLabel,
  getTablerIconCatalog: ICON.getTablerIconCatalog,
};

function elStub() {
  const fn = function () {};
  return new Proxy(fn, {
    get(_t, k) {
      if (k === Symbol.toPrimitive) return () => '';
      return elStub();
    },
    set() {
      return true;
    },
    apply() {
      return elStub();
    },
  });
}

function createAppContext() {
  const documentStub = new Proxy(
    {
      body: elStub(),
      addEventListener() {},
      getElementById() {
        return elStub();
      },
      querySelector() {
        return elStub();
      },
      querySelectorAll() {
        return [];
      },
      createElement() {
        return elStub();
      },
    },
    {
      get(t, k) {
        return k in t ? t[k] : elStub();
      },
    }
  );
  // NOTA: o estado do app (goals, categories, ...) é declarado com `let` em
  // js/10-state-utils.js — bindings lexicais do contexto, que sombreiam
  // propriedades do sandbox. Por isso estado é lido/escrito via scripts no
  // contexto (state()/init), nunca via propriedades do sandbox.
  const sandbox = {
    console,
    document: documentStub,
    LC_ICON,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  for (const f of [
    'js/10-state-utils.js',
    'js/11-financial-domain.js',
    'js/16-sync-modal-helpers.js',
    'js/17-sync-persistence.js',
    'js/19-goals.js',
    'js/18-render-core.js',
  ]) {
    const code = fs.readFileSync(path.join(ROOT, f), 'utf8');
    new vm.Script(code, { filename: f }).runInContext(ctx);
  }
  new vm.Script(
    `todayISO = () => '2026-11-08';
     banks = []; categories = []; entries = []; investments = []; pockets = [];
     yieldsLog = []; recurringBills = []; receivables = []; budgets = [];
     goals = []; invoiceLaunches = []; cards = []; purchases = [];`,
    { filename: 'harness-init' }
  ).runInContext(ctx);
  // fmt/normalizeMoney são atribuídos no init do app (js/99-init.js) e
  // dependem das funções reais de dinheiro acima. Extrai o texto-fonte
  // real dessas atribuições (sem recopiá-las) para exercitar goalMarkup()
  // sem divergir da produção.
  const initSrc99 = fs.readFileSync(path.join(ROOT, 'js/99-init.js'), 'utf8');
  const normalizeMoneyMatch = /^\s*normalizeMoney = \(n\) => \{[\s\S]*?\};/m.exec(initSrc99);
  const fmtMatch = /^\s*fmt = \(n\) => \{[\s\S]*?\};/m.exec(initSrc99);
  const moneyFormatterMatch = /^\s*MONEY_FORMATTER = new Intl\.NumberFormat\([^\n]*\);/m.exec(initSrc99);
  assert.ok(normalizeMoneyMatch && fmtMatch && moneyFormatterMatch, 'normalizeMoney/fmt/MONEY_FORMATTER não encontrados em js/99-init.js');
  new vm.Script(`${normalizeMoneyMatch[0]}\n${moneyFormatterMatch[0]}\n${fmtMatch[0]}`, { filename: 'money-fmt (js/99-init.js)' }).runInContext(ctx);
  // CATEGORY_ICON_RULES é atribuído no init do app (js/99-init.js); extrai o
  // literal REAL do fonte para cobrir o fallback por nome no render.
  const initSrc = initSrc99;
  const rulesMatch = /CATEGORY_ICON_RULES = (\[[\s\S]*?\]);/.exec(initSrc);
  assert.ok(rulesMatch, 'CATEGORY_ICON_RULES não encontrado em js/99-init.js');
  new vm.Script(`CATEGORY_ICON_RULES = ${rulesMatch[1]};`, { filename: 'category-rules' }).runInContext(ctx);
  const state = (name) => new vm.Script(name, { filename: 'state' }).runInContext(ctx);
  return { sandbox, ctx, state };
}

function clone(v) {
  return JSON.parse(JSON.stringify(v));
}

// Documentos no formato histórico do Firestore (o que doc.data() devolve):
// metas e categorias gravadas antes da migração Tabler guardavam emoji em `icon`.
const GOAL_DOCS = [
  { id: 'hist-heart', name: 'Reserva Saúde', icon: '❤️', targetAmount: 500, status: 'active' },
  { id: 'hist-target', name: 'Meta Antiga', icon: '🎯', targetAmount: 100, status: 'active' },
  { id: 'hist-chart', name: 'Investir', icon: '📈', targetAmount: 1000, status: 'active' },
  { id: 'new-chart', name: 'Meta Nova', icon: 'chart-line', targetAmount: 200, status: 'active' },
  { id: 'new-target-id', name: 'Meta ID', icon: 'target', targetAmount: 200, status: 'active' },
  { id: 'unknown', name: 'Meta X', icon: '🦄', targetAmount: 50, status: 'active' },
  { id: 'no-icon', name: 'Meta Sem Ícone', targetAmount: 50, status: 'active' },
  { id: 'null-icon', name: 'Meta Nula', icon: null, targetAmount: 50, status: 'active' },
  { id: 'blank-icon', name: 'Meta Vazia', icon: '   ', targetAmount: 50, status: 'active' },
];

const EXPECTED_GOAL_ICONS = {
  'hist-heart': 'heart',
  'hist-target': 'target',
  'hist-chart': 'chart-line',
  'new-chart': 'chart-line',
  'new-target-id': 'target',
  unknown: 'star',
  'no-icon': 'target',
  'null-icon': 'target',
  'blank-icon': 'target',
};

test('metas: load real (setStateArray → normalizeGoals → normalizeAllGoalStatuses) converte emojis legados', () => {
  const { sandbox, state } = createAppContext();
  const original = clone(GOAL_DOCS);

  // Sequência exata do loadState() (js/17-sync-persistence.js:65,126,129)
  sandbox.setStateArray('goals', clone(GOAL_DOCS));
  sandbox.normalizeGoals();
  sandbox.normalizeAllGoalStatuses();
  const goals = state('goals');

  for (const goal of goals) {
    const expected = EXPECTED_GOAL_ICONS[goal.id];
    assert.equal(goal.icon, expected, `ícone de ${goal.id}`);
    // Render: goalMarkup resolve via LC_ICON.getIconClass(goal.icon)
    assert.equal(LC_ICON.getIconClass(goal.icon), `fi fi-rr-${TABLER_TO_UICON_MAP[expected]}`, `classe de ${goal.id}`);
  }

  // Não-destruição: valores originais (exceto icon e campos novos com default)
  // permanecem idênticos; nenhum campo original é removido.
  for (const orig of original) {
    const norm = goals.find((g) => g.id === orig.id);
    assert.ok(norm, `documento ${orig.id} preservado`);
    for (const [key, value] of Object.entries(orig)) {
      if (key === 'icon') continue;
      assert.deepEqual(norm[key], value, `${orig.id}.${key} preservado`);
    }
    for (const key of Object.keys(orig)) {
      assert.ok(key in norm, `${orig.id}.${key} não removido`);
    }
  }
  // Conjunto de documentos idêntico (nada adicionado/removido).
  assert.deepEqual(
    new Set(goals.map((g) => g.id)),
    new Set(original.map((g) => g.id)),
    'nenhum documento adicionado ou removido'
  );
});

test('metas: diff de write-back (arrToMap) não destrutivo', () => {
  const { sandbox, state } = createAppContext();
  const original = clone(GOAL_DOCS);
  sandbox.setStateArray('goals', clone(GOAL_DOCS));
  sandbox.normalizeGoals();
  sandbox.normalizeAllGoalStatuses();

  // Mesma comparação JSON de id que o commitDiff usa para decidir escritas.
  const oldMap = sandbox.arrToMap(original);
  const newMap = sandbox.arrToMap(state('goals'));
  assert.deepEqual(new Set(Object.keys(newMap)), new Set(Object.keys(oldMap)), 'mesmos ids');
  for (const id of Object.keys(oldMap)) {
    const before = oldMap[id];
    const after = newMap[id];
    for (const [key, value] of Object.entries(before)) {
      if (key === 'icon') continue;
      assert.deepEqual(after[key], value, `${id}.${key} não alterado no write-back`);
    }
    assert.equal(after.icon, EXPECTED_GOAL_ICONS[id], `${id}.icon convertido`);
  }
});

test('metas: goalMarkup() real renderiza ícones Tabler para valores históricos', () => {
  const { sandbox } = createAppContext();
  assert.equal(typeof sandbox.goalMarkup, 'function', 'goalMarkup real carregado');

  const cases = [
    [{ id: 'm-target', name: 'Meta Antiga', icon: '🎯', targetAmount: 100, status: 'active' }, 'fi fi-rr-bullseye', '🎯'],
    [{ id: 'm-heart', name: 'Reserva Saúde', icon: '❤️', targetAmount: 500, status: 'active' }, 'fi fi-rr-heart', '❤️'],
    [{ id: 'm-chart', name: 'Investir', icon: '📈', targetAmount: 1000, status: 'active' }, 'fi fi-rr-chart-line-up', '📈'],
    [{ id: 'm-new', name: 'Meta Nova', icon: 'chart-line', targetAmount: 200, status: 'active' }, 'fi fi-rr-chart-line-up', null],
    [{ id: 'm-unknown', name: 'Meta X', icon: '🦄', targetAmount: 50, status: 'active' }, 'fi fi-rr-star', '🦄'],
  ];
  for (const [goal, expectedClass, rawEmoji] of cases) {
    const html = sandbox.goalMarkup(clone(goal));
    // HTML produzido pela função real: span do ícone contém o <i> Tabler
    const spanMatch = /<span class="goal-card-icon" aria-hidden="true">(.*?)<\/span>/.exec(html);
    assert.ok(spanMatch, `span do ícone presente para ${goal.id}`);
    assert.match(spanMatch[1], new RegExp(`<i class="${expectedClass.replace(/ /g, '\\s')}" aria-hidden="true"></i>`), `classe Tabler de ${goal.id}`);
    if (rawEmoji) {
      assert.ok(!spanMatch[1].includes(rawEmoji), `emoji bruto não vaza no HTML de ${goal.id}`);
    }
    // Demais partes do card real continuam intactas (sem regressão)
    assert.match(html, new RegExp(`data-goal-id="${goal.id}"`), `card de ${goal.id}`);
    assert.match(html, new RegExp(`<strong>${goal.name}</strong>`), `nome de ${goal.id}`);
  }

  // Integração: após normalizeGoals (load), goalMarkup renderiza a mesma classe
  const { sandbox: sb2, state: state2 } = createAppContext();
  sb2.setStateArray('goals', [{ id: 'm-hist', name: 'Meta Histórica', icon: '🎯', targetAmount: 100, status: 'active' }]);
  sb2.normalizeGoals();
  const normalized = state2('goals').find((g) => g.id === 'm-hist');
  assert.equal(normalized.icon, 'target', 'normalização no load');
  assert.match(sb2.goalMarkup(normalized), /<i class="fi fi-rr-bullseye" aria-hidden="true"><\/i>/, 'render pós-load');
});

const CAT_DOCS = [
  { id: 'c-heart', name: 'Saúde', icon: '❤️' },
  { id: 'c-chart', name: 'Investimento', icon: '📈' },
  { id: 'c-new', name: 'Mercado', icon: 'shopping-cart' },
  { id: 'c-unknown', name: 'Estranho', icon: '🦄' },
  { id: 'c-noicon', name: 'Sem Ícone' },
  { id: 'c-null', name: 'Nulo', icon: null },
];

test('categorias: load preserva o valor armazenado (sem normalização nem write-back)', () => {
  const { sandbox, state } = createAppContext();
  const original = clone(CAT_DOCS);
  sandbox.setStateArray('categories', clone(CAT_DOCS));

  const byId = new Map(state('categories').map((c) => [c.id, c]));
  for (const orig of original) {
    assert.deepEqual(byId.get(orig.id), orig, `categoria ${orig.id} intacta após load`);
  }
});

test('categorias: render resolve emojis legados para classes Tabler', () => {
  const { sandbox, state } = createAppContext();
  sandbox.setStateArray('categories', clone(CAT_DOCS));
  const byId = new Map(state('categories').map((c) => [c.id, c]));

  // categoryIconHTML é o renderizador real (js/18-render-core.js:993-998)
  assert.match(sandbox.categoryIconHTML(byId.get('c-heart')), /<i class="fi fi-rr-heart"/);
  assert.match(sandbox.categoryIconHTML(byId.get('c-chart')), /<i class="fi fi-rr-chart-line-up"/);
  assert.match(sandbox.categoryIconHTML(byId.get('c-new')), /<i class="fi fi-rr-shopping-cart"/);
  assert.match(sandbox.categoryIconHTML(byId.get('c-unknown')), /<i class="fi fi-rr-star"/);
  assert.match(sandbox.categoryIconHTML(byId.get('c-noicon')), /<i class="fi fi-rr-arrow-trend-up"/);
  assert.match(sandbox.categoryIconHTML(byId.get('c-null'), 'out'), /<i class="fi fi-rr-arrow-trend-down"/);
  // Regra por nome (fallback) também passa pelo resolvedor: 'Mercado' → 🍔 → burger.
  assert.match(sandbox.categoryIconHTML({ name: 'Mercado' }), /<i class="fi fi-rr-cheeseburger"/);
});
