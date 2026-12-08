/* C.O.D.E. CDP — validação do app inteiro no Termux.
 *
 * Abre o LIVRO-CAIXA no Chromium real, sem abortar recursos externos, e
 * opcionalmente autentica com a conta QA pela interface real. Registra um
 * relatório sanitizado (sem senha, token ou e-mail completo).
 *
 * Uso:
 *   node e2e/cdp/tools/app-check.mjs [--out dir] [--sem-login] [--manter]
 *
 * Pré-condições: Chromium disponível (PW_CHROMIUM_EXECUTABLE ou Termux).
 * Escopo: SOMENTE QA. Não altera arquivos de produção.
 */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { withPlatform, PLATAFORMA_HOST, resolveChromiumExecutable, launchOptions } = require('../core/browser-launch.cjs');
const { startStaticServer } = require('../core/static-server.cjs');
const { findRepoRoot } = require('../core/repo-root.cjs');
const protocolo = require('../core/cdp-protocol.cjs');
const qa = require('../core/qa-session.cjs');
const { chromium } = withPlatform(PLATAFORMA_HOST, () => require('@playwright/test'));

function arg(nome, fallback) {
  const i = process.argv.indexOf(`--${nome}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const SEM_LOGIN = process.argv.includes('--sem-login');
const MANTER = process.argv.includes('--manter');
const ROOT = findRepoRoot(process.cwd());
const OUT = path.resolve(arg('out', path.join(ROOT, 'e2e', '.artifacts', 'app-check')));
const VIEWPORT = { width: 390, height: 844 };

const relatorio = {
  geradoEm: new Date().toISOString(),
  modo: SEM_LOGIN ? 'anonimo' : 'qa',
  viewport: VIEWPORT,
  url: null,
  prontidao: null,
  auth: null,
  abas: null,
  capturas: [],
  excecoes: [],
  cleanup: null,
  falha: null,
};
const errosDoHarness = [];
let browser = null;
let servidor = null;
let identidade = null;
let criadoPorCodigo = false;

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function capturar(session, nome) {
  const buffer = await protocolo.captureScreenshot(session);
  const arquivo = path.join(OUT, `${nome}.png`);
  fs.writeFileSync(arquivo, buffer);
  relatorio.capturas.push(path.relative(ROOT, arquivo));
}

async function esperarApp(session) {
  for (let i = 0; i < 100; i++) {
    const r = await protocolo.evaluate(session, `(() => ({
      readyState: document.readyState,
      paineis: document.querySelectorAll('.panel').length,
      nav: typeof window.switchTab === 'function',
      abas: document.querySelectorAll('.nav-tab, [data-tab]').length
    }))()`);
    if (!r.error && r.value && r.value.readyState === 'complete' && r.value.paineis >= 20 && r.value.nav) {
      return r.value;
    }
    await dormir(300);
  }
  throw new Error('app não ficou pronto em 30s');
}

async function principal() {
  fs.mkdirSync(OUT, { recursive: true });
  servidor = await startStaticServer({ rootDir: ROOT });
  relatorio.url = servidor.url;

  browser = await chromium.launch(launchOptions(resolveChromiumExecutable()));
  const context = await browser.newContext({ viewport: VIEWPORT, locale: 'pt-BR' });
  const page = await context.newPage();
  const session = await context.newCDPSession(page);

  const excecoes = protocolo.collectEvents(session, 'Runtime.exceptionThrown');
  const consoleEventos = protocolo.collectEvents(session, 'Runtime.consoleAPICalled');
  await session.send('Runtime.enable');
  await session.send('Page.enable');

  await protocolo.navigateAndWait(session, `${servidor.url}/index.html`, { timeoutMs: 60_000 });
  relatorio.prontidao = await esperarApp(session);
  await capturar(session, '01-inicial');

  if (!SEM_LOGIN) {
    identidade = qa.resolveIdentity();
    const resultado = await qa.loginOuCriar(session, identidade);
    criadoPorCodigo = resultado.status === 'ok' && resultado.how === 'signup';
    await qa.limparSenhaDoFormulario(session);
    relatorio.auth = {
      status: resultado.status,
      how: resultado.how || null,
      erro: resultado.error || null,
      email: qa.maskEmail(identidade.email),
      uid: resultado.uid ? `${resultado.uid.slice(0, 6)}***` : null,
    };
    if (resultado.status === 'ok') {
      await dormir(1500);
      await capturar(session, '02-autenticado');
      const abas = await protocolo.evaluate(
        session,
        `JSON.stringify([...document.querySelectorAll('.nav-tab, [data-tab]')]
          .map((el) => el.dataset.tab || el.textContent.trim()).filter(Boolean))`
      );
      relatorio.abas = abas.error ? { erro: abas.error } : JSON.parse(abas.value);
    }
  }

  relatorio.excecoes = excecoes
    .stop()
    .slice(0, 10)
    .map((e) => String(e.exceptionDetails?.exception?.description || e.exceptionDetails?.text || '').slice(0, 200));
  const errosConsole = consoleEventos
    .stop()
    .filter((e) => e.type === 'error')
    .slice(0, 10)
    .map((e) => (e.args || []).map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 200));
  if (errosConsole.length) relatorio.excecoes.push(...errosConsole.map((e) => `console.error: ${e}`));
}

async function limpar() {
  try {
    if (browser) await browser.close();
  } catch (e) {
    errosDoHarness.push(`browser: ${e.message}`);
  }
  try {
    if (servidor) await servidor.close();
  } catch (e) {
    errosDoHarness.push(`servidor: ${e.message}`);
  }
}

principal()
  .catch((e) => {
    relatorio.falha = e.message;
  })
  .then(async () => {
    if (identidade && !MANTER) {
      relatorio.cleanup = await qa.cleanup({ ...identidade, createdByCode: criadoPorCodigo });
    }
    await limpar();
    if (errosDoHarness.length) relatorio.errosDoHarness = errosDoHarness;
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, 'app-check.json'), JSON.stringify(relatorio, null, 2));
    console.log(
      '[app-check]',
      JSON.stringify({
        auth: relatorio.auth,
        cleanup: relatorio.cleanup,
        falha: relatorio.falha,
        relatorio: path.relative(ROOT, path.join(OUT, 'app-check.json')),
      })
    );
    process.exit(relatorio.falha ? 1 : 0);
  });
