/* C.O.D.E. — configuração do Playwright.
   Camada externa de testes: não modifica o aplicativo.
   Execução real: Linux (CI ou máquina do desenvolvedor).
   No Termux/Android o Playwright NÃO roda ("Unsupported platform: android").
   Porém o Chromium headless SIM funciona no Termux:
     chromium-browser --headless=new --no-sandbox --screenshot=out.png URL
     chromium-browser --headless=new --no-sandbox --remote-debugging-port=9222
    Para auditoria visual no Termux, usar CDP direto (ver e2e/visual/audit-categorias.mjs)
    em vez de Playwright. Para executar o C.O.D.E. localmente com o Chromium do sistema,
    definir CODE_CHROMIUM_PATH e PLAYWRIGHT_BROWSERS_PATH. */
const { defineConfig } = require('@playwright/test');

const PORT = Number(process.env.CODE_PORT || 8000);
const baseURL = process.env.CODE_BASE_URL || `http://127.0.0.1:${PORT}`;
const isCI = !!process.env.CI;
const STATE = 'e2e/.state/qa-session.json';

module.exports = defineConfig({
  testDir: './e2e',
  outputDir: './e2e/.artifacts/test-results',
  timeout: 90_000,
  expect: { timeout: 20_000 },
  /* Identidade efêmera por run: execução serial para não haver corrida
     entre suítes (mesma conta temporária compartilhada pela run). */
  fullyParallel: false,
  workers: 1,
  retries: isCI ? 1 : 0,
  forbidOnly: isCI,
  globalSetup: require.resolve('./e2e/helpers/global-setup.cjs'),
  /* "finally" da run: Firestore + Auth da conta efêmera, sempre. */
  globalTeardown: require.resolve('./e2e/helpers/global-teardown.cjs'),
  reporter: [
    ['list'],
    ['html', { outputFolder: 'e2e/reports/html', open: 'never' }],
    ['json', { outputFile: 'e2e/reports/results.json' }],
  ],
  use: {
    baseURL,
    launchOptions: process.env.CODE_CHROMIUM_PATH
      ? { executablePath: process.env.CODE_CHROMIUM_PATH, args: ['--no-sandbox'] }
      : {},
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  },
  projects: [
    /* 1) provisiona/reusa a sessão QA e grava storageState.
       Sem trace/screenshot/video: o trace do Playwright grava o corpo da
       requisição de login (e-mail+senha), que não pode ir para artefatos. */
    {
      name: 'setup',
      testMatch: /auth\/qa\.setup\.js$/,
      use: { trace: 'off', screenshot: 'off', video: 'off' },
    },
    /* 2) suítes que consomem a sessão */
    {
      name: 'smoke',
      dependencies: ['setup'],
      testMatch: /smoke\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'movimentacoes',
      dependencies: ['setup'],
      testMatch: /movimentacoes\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'orcamento',
      dependencies: ['setup'],
      testMatch: /orcamento\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'lia',
      dependencies: ['setup'],
      testMatch: /lia\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'c4-cdp',
      dependencies: ['setup'],
      retries: 0,
      testMatch: /c4\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'seguranca',
      dependencies: ['setup'],
      testMatch: /seguranca\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'caixinhas',
      dependencies: ['setup'],
      testMatch: /caixinhas\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'metas',
      dependencies: ['setup'],
      testMatch: /metas\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'categorias',
      dependencies: ['setup'],
      testMatch: /categorias\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'investimentos',
      dependencies: ['setup'],
      testMatch: /investimentos\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
  ],
  webServer: {
    command: `python3 -m http.server ${PORT} --bind 127.0.0.1`,
    url: `http://127.0.0.1:${PORT}/index.html`,
    cwd: __dirname,
    reuseExistingServer: !isCI,
    timeout: 30_000,
  },
});
