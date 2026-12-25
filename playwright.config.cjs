/* C.O.D.E. — configuração do Playwright.
   Camada externa de testes: não modifica o aplicativo.
   Execução real: Linux (CI ou máquina do desenvolvedor).
   No Termux/Android o Playwright NÃO roda ("Unsupported platform: android").
   Porém o Chromium headless SIM funciona no Termux:
     chromium-browser --headless=new --no-sandbox --screenshot=out.png URL
     chromium-browser --headless=new --no-sandbox --remote-debugging-port=9222
    Para auditoria visual no Termux, usar CDP direto (ver e2e/livro-caixa/visual/audit-categorias.mjs)
    em vez de Playwright. Para executar o C.O.D.E. localmente com o Chromium do sistema,
    definir CODE_CHROMIUM_PATH e PLAYWRIGHT_BROWSERS_PATH. */
const { defineConfig } = require('@playwright/test');

const PORT = Number(process.env.CODE_PORT || 8000);
const baseURL = process.env.CODE_BASE_URL || `http://127.0.0.1:${PORT}`;
const isCI = !!process.env.CI;
const TIMEZONE = process.env.CODE_TIMEZONE || 'America/Sao_Paulo';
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
  /* CI retrya 1x para absorver instabilidade do runner; local não retrya.
     CODE_RETRIES permite alinhar CI e execução local sem alterar o arquivo. */
  retries: process.env.CODE_RETRIES !== undefined
    ? Number(process.env.CODE_RETRIES)
    : (isCI ? 1 : 0),
  forbidOnly: isCI,
  globalSetup: require.resolve('./e2e/helpers/global-setup.cjs'),
  /* "finally" da run: Firestore + Auth da conta efêmera, sempre. */
  globalTeardown: require.resolve('./e2e/helpers/global-teardown.cjs'),
  reporter: [
    ['list'],
    ['json', { outputFile: 'e2e/.artifacts/raw/results.json' }],
    ['junit', { outputFile: 'e2e/.artifacts/raw/junit.xml', includeProjectInTestName: true }],
    ['html', { outputFolder: 'e2e/.artifacts/html', open: 'never' }],
  ],
  use: {
    baseURL,
    launchOptions: process.env.CODE_CHROMIUM_PATH
      ? { executablePath: process.env.CODE_CHROMIUM_PATH, args: ['--no-sandbox'] }
      : {},
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
    trace: 'off',
    screenshot: 'off',
    video: 'off',
    locale: 'pt-BR',
    timezoneId: TIMEZONE,
  },
  projects: [
    /* 1) provisiona/reusa a sessão QA e grava storageState.
       Sem trace/screenshot/video: o trace do Playwright grava o corpo da
       requisição de login (e-mail+senha), que não pode ir para artefatos. */
    {
      name: 'setup',
      retries: 0,
      testMatch: /livro-caixa\/auth\/qa\.setup\.js$/,
      use: { trace: 'off', screenshot: 'off', video: 'off' },
    },
    /* 2) suítes que consomem a sessão */
    {
      name: 'smoke',
      dependencies: ['setup'],
      testMatch: /livro-caixa\/smoke\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'movimentacoes',
      dependencies: ['setup'],
      testMatch: /livro-caixa\/movimentacoes\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'orcamento',
      dependencies: ['setup'],
      testMatch: /livro-caixa\/orcamento\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      /* Nome do projeto preservado por compatibilidade com scripts existentes.
         A infraestrutura atual vive em e2e/cdp/; C4 permanece como nome histórico da fase. */
      name: 'c4-cdp',
      dependencies: ['setup'],
      retries: 0,
      testMatch: /cdp\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'seguranca',
      dependencies: ['setup'],
      testMatch: /livro-caixa\/seguranca\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'caixinhas',
      dependencies: ['setup'],
      testMatch: /livro-caixa\/caixinhas\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'metas',
      dependencies: ['setup'],
      testMatch: /livro-caixa\/metas\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'categorias',
      dependencies: ['setup'],
      testMatch: /livro-caixa\/categorias\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'investimentos',
      dependencies: ['setup'],
      testMatch: /livro-caixa\/investimentos\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'cartoes',
      dependencies: ['setup'],
      testMatch: /livro-caixa\/cartoes\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'integracao',
      dependencies: ['setup'],
      testMatch: /livro-caixa\/integracao\/.*\.spec\.js$/,
      use: { storageState: STATE },
    },
    {
      name: 'receivables',
      dependencies: ['setup'],
      testMatch: /livro-caixa\/receivables\/.*\.spec\.js$/,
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
