#!/bin/bash
# LIVRO-CAIXA · e2e/livro-caixa/smoke/cdp-smoke.sh
# Smoke test via Chromium headless + CDP
# Roda em: bash e2e/livro-caixa/smoke/cdp-smoke.sh

set -e

CHROMIUM="chromium-browser"
DEBUG_PORT=9223
HTTP_PORT=8081
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
# Perfil temporário por execução: nada de estado residual entre runs.
PROFILE_DIR="$(mktemp -d "${TMPDIR:-/tmp}/chromium-profile-smoke.XXXXXX")"
SERVER_PID=""
CHROMIUM_PID=""

cleanup() {
  [ -n "$SERVER_PID" ] && kill "$SERVER_PID" 2>/dev/null || true
  [ -n "$CHROMIUM_PID" ] && kill "$CHROMIUM_PID" 2>/dev/null || true
  # O headless deixa filhos (zygote/network/crashpad) que sobrevivem ao pai;
  # mata apenas os processos deste perfil (escopo, não pkill amplo) e espera.
  if command -v pkill >/dev/null 2>&1 && [ -n "$PROFILE_DIR" ]; then
    pkill -f -- "--user-data-dir=${PROFILE_DIR}/?" 2>/dev/null || true
    for _ in $(seq 1 20); do
      pgrep -f -- "--user-data-dir=${PROFILE_DIR}/?" >/dev/null 2>&1 || break
      sleep 0.25
    done
  fi
  rm -rf "$PROFILE_DIR" 2>/dev/null || true
}
trap cleanup EXIT

# Sem pkill amplo: se as portas estiverem ocupadas, falha explícita e visível.
if curl -s -o /dev/null "http://127.0.0.1:${HTTP_PORT}/" 2>/dev/null; then
  echo "[smoke] porta HTTP ${HTTP_PORT} já em uso; encerre o processo anterior." >&2
  exit 2
fi
if curl -s "http://127.0.0.1:${DEBUG_PORT}/json/version" 2>/dev/null | grep -q .; then
  echo "[smoke] porta CDP ${DEBUG_PORT} já em uso; encerre o processo anterior." >&2
  exit 2
fi

# Iniciar servidor HTTP em background (dentro deste script)
node -e "
const { createServer } = require('http');
const fs = require('fs');
const path = require('path');
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost:${HTTP_PORT}');
  let filePath = path.join('${ROOT}', url.pathname === '/' ? 'index.html' : url.pathname.slice(1));
  try {
    await fs.promises.stat(filePath);
    res.writeHead(200, { 'Content-Type': url.pathname.endsWith('.js') ? 'application/javascript' : 'text/html' });
    fs.createReadStream(filePath).pipe(res);
  } catch(e) { res.writeHead(404); res.end('not found'); }
});
server.listen(${HTTP_PORT}, '127.0.0.1', () => {});
" > /dev/null 2>&1 &
SERVER_PID=$!

# Aguardar servidor
SERVER_OK=0
for i in $(seq 1 20); do
  if curl -s -o /dev/null "http://127.0.0.1:${HTTP_PORT}/index.html" 2>/dev/null; then
    SERVER_OK=1
    break
  fi
  sleep 0.5
done
[ "$SERVER_OK" = 1 ] || { echo "[smoke] servidor HTTP não respondeu em ${HTTP_PORT}." >&2; exit 3; }

# Iniciar Chromium em background
$CHROMIUM --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage \
  --no-first-run --no-default-browser-check \
  --remote-debugging-port=${DEBUG_PORT} \
  --user-data-dir="${PROFILE_DIR}" \
  "http://127.0.0.1:${HTTP_PORT}/index.html" \
  > /dev/null 2>&1 &
CHROMIUM_PID=$!

# Aguardar CDP
CDP_OK=0
for i in $(seq 1 60); do
  if curl -s "http://127.0.0.1:${DEBUG_PORT}/json/list" 2>/dev/null | grep -q "index.html"; then
    CDP_OK=1
    break
  fi
  sleep 0.5
done
[ "$CDP_OK" = 1 ] || { echo "[smoke] CDP não respondeu em ${DEBUG_PORT}." >&2; exit 4; }

# Rodar teste CDP via Node.js
# `|| RESULTADO=$?` captura o exit code antes de um eventual abort do set -e;
# a limpeza fica a cargo do trap.
RESULTADO=0
NODE_PATH="$ROOT/node_modules" node -e "
const CDP = require('chrome-remote-interface');
const DEBUG_PORT = ${DEBUG_PORT};

async function evalInPage(Runtime, expression) {
  const { result, exceptionDetails } = await Runtime.evaluate({ expression, returnByValue: true, awaitPromise: true });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text || 'erro');
  return result.value;
}

(async () => {
  const client = await CDP({ port: DEBUG_PORT });
  const { Runtime } = client;
  await Runtime.enable();
  await new Promise(r => setTimeout(r, 6000));

  // Lista alinhada às APIs existentes hoje: js/domain/simple-log.js e
  // js/domain/audit-trail.js. Não verifica o estado "oculto" do authOverlay:
  // sem sessão no perfil temporário o overlay fica visível por projeto, então
  // apenas a consistência entre overlay e sessão é verificada.
  const checks = [
    ['origem carregada', () => evalInPage(Runtime, '!!window.location.origin')],
    ['authOverlay presente', () => evalInPage(Runtime, '!!document.getElementById(\"authOverlay\")')],
    ['authOverlay consistente com sessão', () => evalInPage(Runtime, '(() => { const o = document.getElementById(\"authOverlay\"); if (!o) return false; const temSessao = window.currentUser != null; return o.classList.contains(\"hidden\") === temSessao; })()')],
    ['autenticação resolvida', () => evalInPage(Runtime, 'window.authResolved === true')],
    ['view Menu presente', () => evalInPage(Runtime, '!!document.getElementById("viewMenu")')],
    ['cinco destinos da navegação', () => evalInPage(Runtime, 'document.querySelectorAll(".mobile-bottom-nav [data-destination]").length === 5')],
    ['simpleLog exposto com API', () => evalInPage(Runtime, '(() => { const s = window.simpleLog; return !!s && [\"adicionarEvento\",\"renderizar\",\"limpar\",\"copiar\",\"obterEventos\"].every(f => typeof s[f] === \"function\"); })()')],
    ['logEvent exposto', () => evalInPage(Runtime, 'typeof window.logEvent === \"function\"')],
    ['simpleLogRender exposto', () => evalInPage(Runtime, 'typeof window.simpleLogRender === \"function\"')],
    ['simpleLogLimpar exposto', () => evalInPage(Runtime, 'typeof window.simpleLogLimpar === \"function\"')],
    ['simpleLogCopiar exposto', () => evalInPage(Runtime, 'typeof window.simpleLogCopiar === \"function\"')],
    ['beginLogOperation exposto', () => evalInPage(Runtime, 'typeof window.beginLogOperation === \"function\"')],
    ['operationDuration exposto', () => evalInPage(Runtime, 'typeof window.operationDuration === \"function\"')],
    ['recordAuditEvent exposto', () => evalInPage(Runtime, 'typeof window.recordAuditEvent === \"function\"')],
    ['getAuditTrailPage exposto', () => evalInPage(Runtime, 'typeof window.getAuditTrailPage === \"function\"')],
  ];

  let failures = [];
  console.log('[smoke] verificações...');
  for (const [nome, fn] of checks) {
    try {
      const resultado = await fn();
      const ok = resultado === true || (typeof resultado === 'string' && resultado.length > 0) || (typeof resultado === 'number' && resultado > 0);
      if (!ok) failures.push('verificação falhou: ' + nome + ' (resultado: ' + JSON.stringify(resultado) + ')');
      else console.log('  ✅ ' + nome);
    } catch (err) {
      failures.push('exceção em ' + nome + ': ' + err.message);
    }
  }

  await Runtime.evaluate({ expression: 'window.__smokeErrors=[];const _e=console.error;console.error=function(...a){window.__smokeErrors.push(a.map(String).join(\" \"));_e.apply(console,a);}', returnByValue: true });
  await new Promise(r => setTimeout(r, 2000));
  const erros = await evalInPage(Runtime, 'window.__smokeErrors||[]');
  if (Array.isArray(erros) && erros.length > 0) failures.push(erros.length + ' erros no console: ' + JSON.stringify(erros.slice(0,5)));
  else console.log('  ✅ sem erros no console');

  console.log('\n========================================');
  console.log('[smoke] RESULTADO');
  console.log('========================================');
  if (failures.length === 0) {
    console.log('[smoke] ✅ SUCESSO — app carrega sem erros críticos');
    process.exit(0);
  } else {
    console.log('[smoke] ❌ FALHA — ' + failures.length + ' problema(s):');
    for (const f of failures) console.log('  - ' + f);
    process.exit(1);
  }
})();
" || RESULTADO=$?

# O trap cleanup cuida de servidor, Chromium e perfil temporário.
exit $RESULTADO
