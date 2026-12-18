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

/* Diretório de artefatos independente da localização do script:
 * --out <base> > ARTIFACTS_DIR > <cwd>/e2e/.artifacts. */
export function artifactDir(name, argv = process.argv, env = process.env) {
  const base = arg('out', argv) || env.ARTIFACTS_DIR || path.resolve(process.cwd(), 'e2e/.artifacts');
  return path.join(base, name);
}

/* Conecta, executa e fecha sempre (inclusive em erro). */
export async function withCdp(fn, options = {}) {
  if (typeof fn !== 'function') throw new TypeError('withCdp: fn deve ser uma função');
  const client = await connectCdp(options);
  try {
    return await fn(client);
  } finally {
    try {
      await client.close();
    } catch (e) {
      console.warn('[cdp] falha ao fechar cliente:', e.message);
    }
  }
}

export const waitForEvent = protocolo.waitForEvent;
export const collectEvents = protocolo.collectEvents;
export const navigateAndWait = protocolo.navigateAndWait;
export const setViewport = protocolo.setViewport;
export const captureSnapshot = protocolo.captureSnapshot;
export const recordScreencast = protocolo.recordScreencast;
