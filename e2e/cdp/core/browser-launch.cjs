'use strict';

/* C.O.D.E. CDP — lançamento do Chromium no Termux/Android.
 *
 * O Playwright aborta com "Unsupported platform: android" ao resolver o cache
 * de navegadores. withPlatform executa um trecho sob 'linux' e restaura
 * process.platform ao final (inclusive em erro ou promise rejeitada).
 * resolveChromiumExecutable aceita PW_CHROMIUM_EXECUTABLE ou o Chromium do
 * sistema no Termux.
 */

const fs = require('fs');

function withPlatform(platform, fn) {
  const original = process.platform;
  const aplicar = (valor) => Object.defineProperty(process, 'platform', { value: valor, configurable: true });
  if (platform !== original) aplicar(platform);
  const restaurar = () => {
    if (platform !== original) aplicar(original);
  };
  let resultado;
  try {
    resultado = fn();
  } catch (e) {
    restaurar();
    throw e;
  }
  if (resultado && typeof resultado.then === 'function') return resultado.finally(restaurar);
  restaurar();
  return resultado;
}

const ANDROID = process.platform === 'android';
const PLATAFORMA_HOST = ANDROID ? 'linux' : process.platform;

function resolveChromiumExecutable(env = process.env) {
  return env.PW_CHROMIUM_EXECUTABLE
    || (ANDROID && fs.existsSync('/data/data/com.termux/files/usr/bin/chromium-browser')
      ? '/data/data/com.termux/files/usr/bin/chromium-browser'
      : null);
}

function launchOptions(executable) {
  return executable
    ? { executablePath: executable, args: ['--no-sandbox', '--disable-dev-shm-usage'] }
    : {};
}

module.exports = {
  withPlatform,
  ANDROID,
  PLATAFORMA_HOST,
  resolveChromiumExecutable,
  launchOptions,
};
