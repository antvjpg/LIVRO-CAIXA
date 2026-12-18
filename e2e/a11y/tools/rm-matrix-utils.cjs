'use strict';

const LIGHT_THEME_COLORS = { '1': '#F7F5EF', '2': '#F8F7F2', '3': '#FAF9F6', '4': '#FBF6EF', '5': '#F9F9F9' };
const DARK_THEME_COLORS = { '1': '#1A1917', '2': '#121212', '3': '#0F1712', '4': '#141410', '5': '#000000' };

/* Validação pura das linhas da matriz RM Audit. Não abre navegador. */
function validateThemeRow({ mode, palette, snapshot }) {
  const expected = String(palette);
  const dark = String(snapshot?.bodyClass || '').split(/\s+/).includes('dark-mode');
  const expectedColor = (mode === 'dark' ? DARK_THEME_COLORS : LIGHT_THEME_COLORS)[expected];
  if (mode === 'dark') {
    if (!dark) return { ok: false, reason: 'dark-mode ausente' };
    if (String(snapshot?.darkTheme || '') !== expected) {
      return { ok: false, reason: `darkTheme=${snapshot?.darkTheme ?? 'null'} esperado=${expected}` };
    }
  } else {
    if (dark) return { ok: false, reason: 'dark-mode presente no cenário claro' };
    if (String(snapshot?.lightTheme || '') !== expected) {
      return { ok: false, reason: `lightTheme=${snapshot?.lightTheme ?? 'null'} esperado=${expected}` };
    }
  }
  if (String(snapshot?.themeColor || '').toUpperCase() !== String(expectedColor).toUpperCase()) {
    return { ok: false, reason: `themeColor=${snapshot?.themeColor ?? 'null'} esperado=${expectedColor}` };
  }
  return { ok: true, reason: null };
}

module.exports = { validateThemeRow, LIGHT_THEME_COLORS, DARK_THEME_COLORS };
