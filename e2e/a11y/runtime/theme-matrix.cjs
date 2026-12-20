'use strict';

/* Matriz de temas para as varreduras A11Y: 5 claros + 5 escuros.
 * O aplicativo aplica o tema por data-light-theme/data-dark-theme + dark-mode. */

const THEMES = Object.freeze([
  ...['1', '2', '3', '4', '5'].map((id) => Object.freeze({ key: `claro-${id}`, id, dark: false })),
  ...['1', '2', '3', '4', '5'].map((id) => Object.freeze({ key: `escuro-${id}`, id, dark: true })),
]);

/* Regra e viewport usados na varredura de temas (mantida enxuta de propósito). */
const CONTRAST_RULE_TAGS = Object.freeze(['wcag143']);
const THEME_SCAN_VIEWPORT = 1280;

/* Vocabulário da auditoria: ausência de violação não é PASS. */
function classifyContrast(counts) {
  const violations = Number(counts && counts.violations) || 0;
  return violations > 0 ? 'ACHADO' : 'SEM_VIOLACAO_OBSERVADA';
}

function isValidTheme(theme) {
  return !!theme
    && typeof theme.key === 'string' && theme.key.length > 0
    && typeof theme.id === 'string' && /^[1-5]$/.test(theme.id)
    && typeof theme.dark === 'boolean';
}

function themeStateExpression(theme) {
  if (!isValidTheme(theme)) throw new TypeError('tema inválido');
  return `document.body.classList.toggle('dark-mode', ${theme.dark});`
    + ` document.body.dataset.lightTheme='${theme.id}';`
    + ` document.body.dataset.darkTheme='${theme.id}';`;
}

async function captureTheme(page) {
  if (!page || typeof page.evaluate !== 'function') throw new TypeError('captureTheme: page obrigatória');
  return page.evaluate(() => ({
    dark: document.body.classList.contains('dark-mode'),
    lightTheme: document.body.dataset.lightTheme || null,
    darkTheme: document.body.dataset.darkTheme || null,
  }));
}

async function applyTheme(page, theme) {
  if (!page || typeof page.evaluate !== 'function') throw new TypeError('applyTheme: page obrigatória');
  if (!isValidTheme(theme)) throw new TypeError('applyTheme: tema inválido');
  await page.evaluate(({ id, dark }) => {
    document.body.classList.toggle('dark-mode', dark);
    document.body.dataset.lightTheme = id;
    document.body.dataset.darkTheme = id;
  }, { id: theme.id, dark: theme.dark });
  /* Espera transições finitas do tema para o axe não medir estado intermediário. */
  await page.waitForFunction(
    () => !document.getAnimations().some((animation) => animation.playState === 'running'),
    null,
    { timeout: 3000, polling: 'raf' }
  ).catch(() => {});
}

async function restoreTheme(page, state) {
  if (!page || typeof page.evaluate !== 'function') throw new TypeError('restoreTheme: page obrigatória');
  if (!state) return;
  await page.evaluate(({ dark, lightTheme, darkTheme }) => {
    document.body.classList.toggle('dark-mode', dark);
    if (lightTheme) document.body.dataset.lightTheme = lightTheme;
    if (darkTheme) document.body.dataset.darkTheme = darkTheme;
  }, state);
}

function summarizeThemeScans(entries) {
  if (!Array.isArray(entries)) throw new TypeError('summarizeThemeScans: entradas deve ser array');
  const states = {};
  for (const entry of entries) {
    if (!entry || typeof entry.theme !== 'string' || typeof entry.tab !== 'string') continue;
    if (!states[entry.theme]) states[entry.theme] = {};
    states[entry.theme][entry.tab] = entry.counts || null;
  }
  const withViolations = entries.filter((entry) => (entry.counts?.violations || 0) > 0)
    .map((entry) => `${entry.theme}/${entry.tab}:${entry.counts.violations}`);
  return {
    themes: THEMES.map((theme) => theme.key),
    totalScans: entries.length,
    statesWithViolations: withViolations.length,
    violations: withViolations,
    states,
  };
}

module.exports = {
  THEMES,
  CONTRAST_RULE_TAGS,
  THEME_SCAN_VIEWPORT,
  classifyContrast,
  isValidTheme,
  themeStateExpression,
  captureTheme,
  applyTheme,
  restoreTheme,
  summarizeThemeScans,
};
