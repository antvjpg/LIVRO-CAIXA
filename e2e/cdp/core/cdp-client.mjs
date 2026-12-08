/* C.O.D.E. CDP — cliente standalone (chrome-remote-interface) para os scripts
 * visuais. O protocolo compartilhado vive em cdp-protocol.cjs; este módulo só
 * conecta, resolve porta/URL e grava evidências em disco.
 *
 * Configuração sem valores fixos no código:
 *   porta CDP: --port <n> > CDP_PORT > 9222
 *   app servido: --url <base> > APP_URL > http://127.0.0.1:8000
 *
 * Escopo: SOMENTE QA. Não altera arquivos de produção.
 */
import CDP from 'chrome-remote-interface';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const protocolo = require('./cdp-protocol.cjs');

function arg(nome, argv) {
  const i = argv.indexOf(`--${nome}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : null;
}

export function cdpPort(argv = process.argv, env = process.env) {
  const valor = arg('port', argv) || env.CDP_PORT || '9222';
  const porta = Number(valor);
  if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
    throw new Error(`porta CDP inválida: ${valor}`);
  }
  return porta;
}

export function appBaseUrl(argv = process.argv, env = process.env) {
  const url = arg('url', argv) || env.APP_URL || 'http://127.0.0.1:8000';
  return String(url).replace(/\/+$/, '');
}

export async function connectCdp({ port = cdpPort() } = {}) {
  return CDP({ port });
}

export function evalJs(session, expression, options) {
  return protocolo.evaluate(session, expression, options);
}

export async function screenshotTo(session, outDir, name, clip) {
  const buffer = await protocolo.captureScreenshot(session, { clip });
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, name + '.png');
  fs.writeFileSync(file, buffer);
  console.log('  shot:', file);
  return file;
}

export function startScreencast(session, options) {
  return protocolo.startScreencast(session, options);
}
