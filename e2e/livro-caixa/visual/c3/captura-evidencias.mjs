/* C.3.0.2 â Matriz normalizada: validaÃ§Ã£o real da navegaÃ§Ã£o inferior e
   complementaÃ§Ã£o da cobertura mobile com a nav reexibida.
   Uso: node e2e/livro-caixa/visual/c3/captura-evidencias.mjs [tema] [--theme=tema] [--screen=tela]
   Ex.: node e2e/livro-caixa/visual/c3/captura-evidencias.mjs --screen=perfil-rolagem-nav-visivel
   Requer: servidor local em :8000 e Chromium com --remote-debugging-port=9222
   NÃO modifica fonte do app. Apenas manipula DOM em runtime para capturas.
   Cada captura comeÃ§a em estado limpo (recarrega index.html).
   Abrange todos os 10 temas: 5 claros + 5 escuros. */

import { connectCdp, appBaseUrl } from '../../../cdp/core/cdp-client.mjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../..');
const OUT = path.resolve(__dirname, 'evidencias');
const BASE = `${appBaseUrl()}/index.html`;
const HEAD_SHA = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
/* Commit que publicou as 110 evidÃªncias (imagens + manifesto + script). */
const SHA_PUBLICACAO = process.env.CODE_CAPTURE_PUBLICATION_SHA || null;

const VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844, scale: 2, mobile: true },
  { name: 'desktop', width: 1440, height: 900, scale: 1, mobile: false },
];

const THEMES_ALL = [
  /* 5 temas claros â accent/paper = valores computados comprovados por verificar-paletas.mjs */
  { name: 'oliva-claro',    modo: 'claro', temaId: '1', accent: '#5f7a43', paper: '#f7f5ef' },
  { name: 'verde-claro',    modo: 'claro', temaId: '2', accent: '#327957', paper: '#f8f7f2' },
  { name: 'lima-claro',     modo: 'claro', temaId: '3', accent: '#40916c', paper: '#faf9f6' },
  { name: 'terracota-claro',modo: 'claro', temaId: '4', accent: '#c66f50', paper: '#fbf6ef' },
  { name: 'laranja-claro',  modo: 'claro', temaId: '5', accent: '#e85002', paper: '#f9f9f9' },
  /* 5 temas escuros */
  { name: 'oliva-escuro',   modo: 'escuro',temaId: '1', accent: '#9dd08b', paper: '#1a1917' },
  { name: 'verde-escuro',   modo: 'escuro',temaId: '2', accent: '#22c55e', paper: '#121212' },
  { name: 'bege-escuro',    modo: 'escuro',temaId: '3', accent: '#c9a86a', paper: '#0f1712' },
  { name: 'terracota-escuro',modo: 'escuro',temaId: '4', accent: '#d08860', paper: '#141410' },
  { name: 'laranja-escuro', modo: 'escuro',temaId: '5', accent: '#e85002', paper: '#000000' },
];

var cliArgs = process.argv.slice(2);
var temaArg = null;
var screenArg = null;
cliArgs.forEach(function(a) {
  if (a.indexOf('--screen=') === 0) screenArg = a.slice(9);
  else if (a.indexOf('--theme=') === 0) temaArg = a.slice(8);
  else if (a.indexOf('--') !== 0) temaArg = a;
});

const THEMES = temaArg ? THEMES_ALL.filter(function(t) { return t.name === temaArg; }) : THEMES_ALL;

if (temaArg && THEMES.length === 0) {
  console.error('Tema nÃ£o encontrado: ' + temaArg);
  process.exit(1);
}

/* Cada registro representa um estado visual distinto.
   `tela-inicial` Ã© a captura canÃ´nica de `viewCaixa` (ativa por padrÃ£o); nÃ£o hÃ¡
   segundo estado distinto para o mesmo destino `caixa`, entÃ£o nÃ£o se repete.
   A navegaÃ§Ã£o inferior mobile Ã© validada em todas as capturas mobile, nÃ£o como
   tela separada (era idÃªntica a `tela-inicial`). */
const MOBILE_SCREENS = [
  { key: 'tela-inicial',   desc: 'Tela inicial do app (viewCaixa por padrÃ£o)', tab: 'caixa' },
  { key: 'view-inicio',    desc: 'View InÃ­cio', tab: 'inicio' },
  { key: 'view-inicio-rolagem', desc: 'View InÃ­cio â conteÃºdo abaixo da primeira dobra', tab: 'inicio', scroll: 'fundo', navEsperada: 'oculta' },
  { key: 'menu-aberto',  desc: 'Tela Menu', tab: 'menu' },
  { key: 'perfil',         desc: 'Conta e configuraÃ§Ãµes', tab: 'profile' },
  { key: 'perfil-rolagem', desc: 'SeguranÃ§a â conteÃºdo abaixo da primeira dobra', tab: 'profile', scroll: 'fundo', navEsperada: 'oculta' },
  { key: 'perfil-rolagem-nav-visivel', desc: 'AssistÃªncia e integraÃ§Ãµes â conteÃºdo inferior com navegaÃ§Ã£o reexibida', tab: 'profile', scroll: 'revelar-nav', navEsperada: 'visivel' },
];

const DESKTOP_SCREENS = [
  { key: 'tela-inicial',   desc: 'Tela inicial do app (viewCaixa por padrÃ£o)', tab: 'caixa' },
  { key: 'view-inicio',    desc: 'View InÃ­cio', tab: 'inicio' },
  { key: 'menu-aberto',  desc: 'Tela Menu', tab: 'menu' },
  { key: 'perfil',         desc: 'Conta e configuraÃ§Ãµes', tab: 'profile' },
];

if (screenArg) {
  var allScreenKeys = MOBILE_SCREENS.map(function(s) { return s.key; })
    .concat(DESKTOP_SCREENS.map(function(s) { return s.key; }));
  if (allScreenKeys.indexOf(screenArg) === -1) {
    console.error('Tela nÃ£o encontrada: ' + screenArg);
    console.error('Telas disponÃ­veis: ' + allScreenKeys.join(', '));
    process.exit(1);
  }
}

const VIEW_ID_MAP = {
  'caixa': 'viewContas',
  'inicio': 'viewInicio',
  'dashboard': 'viewDashboard',
  'dash': 'viewDash',
  'profile': 'viewMenu',
  'invest': 'viewInvest',
  'pockets': 'viewPockets',
  'menu': 'viewMenu',
};

const manifest = [];
let shotIndex = 0;

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function evalJS(Runtime, expression) {
  const { result, exceptionDetails } = await Runtime.evaluate({
    expression: expression, returnByValue: true, awaitPromise: true,
  });
  if (exceptionDetails) return 'ERR: ' + (exceptionDetails.exception?.description || exceptionDetails.text);
  return result.value;
}

async function screenshot(client, filepath) {
  const { Page } = client;
  const { data } = await Page.captureScreenshot({ format: 'png' });
  fs.writeFileSync(filepath, Buffer.from(data, 'base64'));
  console.log('  shot:', filepath);
}

async function checkOverlayHidden(Runtime, selector) {
  return await evalJS(Runtime,
    '(() => { var el = document.querySelector("' + selector + '"); if (!el) return "nao-existe"; var cs = getComputedStyle(el); var hidden = el.classList.contains("hidden") || el.getAttribute("hidden") !== null || cs.display === "none" || cs.visibility === "hidden"; return hidden ? "oculto" : "visivel"; })()'
  );
}

async function checkBodyMode(Runtime, modo) {
  return await evalJS(Runtime,
    '(() => { var isDark = document.body.classList.contains("dark-mode"); return ((isDark && "' + modo + '" === "escuro") || (!isDark && "' + modo + '" === "claro")) ? "correto" : "incorreto"; })()'
  );
}

async function ensureAuthHidden(Runtime) {
  var res = await evalJS(Runtime,
    '(() => { var ov = document.getElementById("authOverlay"); if (!ov) return "sem-overlay-auth"; if (ov.classList.contains("hidden")) return "auth-ja-oculto"; ov.classList.add("hidden"); return "auth-ocultado-runtime"; })()'
  );
  await sleep(500);
  return res;
}

async function closeDrawerDirect(Runtime) {
  var res = await evalJS(Runtime,
    '(() => { if (typeof window.switchTab !== "function") return "switchTab-indisponivel"; window.switchTab("inicio"); return document.getElementById("viewMenu")?.classList.contains("active") ? "menu-ainda-ativo" : "menu-fechado"; })()'
  );
  await sleep(400);
  return res;
}

async function applyThemeDirect(Runtime, theme) {
  /* ForÃ§a classe dark-mode no body conforme o modo solicitado */
  var modeRes = await evalJS(Runtime,
    '(() => { var queroEscuro = "' + theme.modo + '" === "escuro"; if (queroEscuro) { document.body.classList.add("dark-mode"); } else { document.body.classList.remove("dark-mode"); } return queroEscuro ? "dark-mode-set" : "light-mode-set"; })()'
  );
  await sleep(500);

  /* Chama applyLightTheme / applyDarkTheme global com o temaId e lÃª de volta
     o dataset e as variÃ¡veis CSS computadas (prova real da paleta). */
  var applyFn = theme.modo === 'escuro' ? 'applyDarkTheme' : 'applyLightTheme';
  var applyRes = await evalJS(Runtime,
    '(() => { if (typeof window.' + applyFn + ' !== "function") return { erro: "' + applyFn + '-nao-encontrado" }; window.' + applyFn + '("' + theme.temaId + '", false); var cs = getComputedStyle(document.body); return { chamada: "' + applyFn + '-chamado:' + theme.temaId + '", dataset: "' + theme.modo + '" === "escuro" ? (document.body.dataset.darkTheme || "") : (document.body.dataset.lightTheme || ""), accent: (cs.getPropertyValue("--accent") || "").trim().toLowerCase(), paper: (cs.getPropertyValue("--paper") || "").trim().toLowerCase() }; })()'
  );
  await sleep(500);

  /* Verifica se o modo ficou correto */
  var verifyRes = await checkBodyMode(Runtime, theme.modo);

  /* Paleta: dataset solicitado + accent/paper computados precisam bater */
  var paletaDetalhes = { esperado: { dataset: theme.temaId, accent: theme.accent, paper: theme.paper }, obtido: applyRes };
  var paletaOk = applyRes && !applyRes.erro &&
    applyRes.dataset === theme.temaId &&
    applyRes.accent === theme.accent &&
    applyRes.paper === theme.paper;
  var paleta = paletaOk ? 'correta' : ('incorreta:' + JSON.stringify(paletaDetalhes));

  return { mode: modeRes, apply: applyRes.erro ? applyRes.erro : applyRes.chamada, verify: verifyRes, paleta: paleta, paletaDetalhes: paletaDetalhes };
}

async function navigateDirect(Runtime, tabName) {
  if (tabName === 'profile') {
    var profileRes = await evalJS(Runtime, '(() => { if (typeof window.switchTab !== "function") return "switchTab-indisponivel"; window.switchTab("menu"); document.querySelector("#viewMenu [data-drawer-action=profile]")?.click(); return document.getElementById("viewProfile") && !document.getElementById("viewProfile").hidden ? "conta-aberta" : "conta-nao-aberta"; })()');
    await sleep(400);
    return profileRes;
  }
  var viewId = VIEW_ID_MAP[tabName];
  if (!viewId) return 'tab-nao-mapeado:' + tabName;
  var navRes = await evalJS(Runtime,
    '(() => { var views = document.querySelectorAll(".tab-content"); views.forEach(function(v) { v.classList.remove("active"); }); var targetView = document.getElementById("' + viewId + '"); if (!targetView) return "view-nao-encontrada:' + viewId + '"; targetView.classList.add("active"); var nav = document.querySelector(".mobile-bottom-nav"); if (nav) { nav.querySelectorAll("button").forEach(function(b) { b.classList.toggle("is-active", b.dataset.destination === "' + tabName + '"); }); } document.body.dataset.tab = "' + tabName + '"; return "navegou-para:' + tabName + '"; })()'
  );
  await sleep(500);
  return navRes;
}

async function openDrawerDirect(Runtime) {
  var res = await evalJS(Runtime,
    '(() => { if (typeof window.switchTab !== "function") return "switchTab-indisponivel"; window.switchTab("menu"); return document.getElementById("viewMenu")?.classList.contains("active") ? "menu-dedicado-aberto" : "menu-nao-aberto"; })()'
  );
  await sleep(500);
  return res;
}

async function validateCapture(Runtime, viewport, theme, screenKey) {
  var checks = {};

  var authRaw = await checkOverlayHidden(Runtime, '#authOverlay');
  checks.auth = (authRaw === 'oculto' || authRaw === 'nao-existe') ? 'oculto' : 'visivel';

  var pickerRaw = await checkOverlayHidden(Runtime, '#panelThemePicker');
  checks.themePicker = (pickerRaw === 'oculto' || pickerRaw === 'nao-existe') ? 'oculto' : 'visivel';

  var menuRaw = await checkViewActiveById(Runtime, 'viewMenu');
  var isProfileSubview = screenKey === 'perfil' || screenKey.indexOf('perfil-') === 0;
  checks.menuView = menuRaw;
  if (screenKey === 'menu-aberto') {
    checks.menuVisible = menuRaw === 'ativa' ? 'visivel' : 'nao-visivel';
    checks.menu = checks.menuVisible;
  } else if (isProfileSubview) {
    var menuContentRaw = await checkOverlayHidden(Runtime, '#menuMainContent');
    checks.menu = menuContentRaw === 'oculto' ? 'oculto' : 'visivel';
    checks.accountSubview = await checkOverlayHidden(Runtime, '#viewProfile');
    checks.accountContent = await checkOverlayHidden(Runtime, '#viewProfile .profile-shell');
  } else {
    checks.menu = (menuRaw === 'inativa' || menuRaw === 'view-nao-encontrada') ? 'oculto' : 'visivel';
  }

  checks.modoCorreto = await checkBodyMode(Runtime, theme.modo);

  var screenList = viewport.mobile ? MOBILE_SCREENS : DESKTOP_SCREENS;
  var screenCfg = null;
  for (var si = 0; si < screenList.length; si++) {
    if (screenList[si].key === screenKey) { screenCfg = screenList[si]; break; }
  }

  if (viewport.mobile) {
    var navEsperada = 'visivel';
    if (screenCfg && screenCfg.navEsperada) navEsperada = screenCfg.navEsperada;
    else if (screenCfg && screenCfg.scroll === 'fundo') navEsperada = 'oculta';

    var navCheck = await evalJS(Runtime,
      '(() => { var nav = document.querySelector(".mobile-bottom-nav"); if (!nav) return { encontrado: false, estado: "ausente", classeNavHidden: false, cssVisible: false, dentroDoViewport: false, totalDestinos: 0, geometria: null }; var cs = getComputedStyle(nav); var r = nav.getBoundingClientRect(); var vw = window.innerWidth, vh = window.innerHeight; var visW = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)); var visH = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)); var area = r.width * r.height; var ratio = area > 0 ? (visW * visH) / area : 0; var hiddenClass = nav.classList.contains("nav-hidden") || document.body.classList.contains("nav-hidden"); var cssVisible = cs.display !== "none" && cs.visibility !== "hidden" && cs.opacity !== "0"; var dentro = visW > 0 && visH > 0 && ratio >= 0.9; var estado; if (!cssVisible || r.width === 0 || r.height === 0) estado = "ausente"; else if (hiddenClass && !dentro) estado = "oculta-intencional"; else if (!hiddenClass && dentro) estado = "visivel"; else estado = "inesperada"; return { encontrado: true, estado: estado, classeNavHidden: hiddenClass, cssVisible: cssVisible, dentroDoViewport: dentro, totalDestinos: nav.querySelectorAll("button, a").length, geometria: { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom), width: Math.round(r.width), height: Math.round(r.height), visibleWidth: Math.round(visW), visibleHeight: Math.round(visH), areaRatio: Number(ratio.toFixed(3)) }, viewport: { width: vw, height: vh } }; })()'
    );
    checks.navMobileDetalhes = navCheck;
    checks.navMobileEstado = navCheck.estado;
    checks.navEsperada = navEsperada;
    if (navEsperada === 'oculta') {
      checks.navMobileValido = navCheck.estado === 'oculta-intencional' ? 'oculta-por-rolagem' : 'invalido';
    } else {
      checks.navMobileValido = (navCheck.estado === 'visivel' && navCheck.totalDestinos >= 5) ? 'valido' : 'invalido';
    }
  } else {
    checks.navMobileDetalhes = null;
    checks.navMobileEstado = 'nao-aplica';
    checks.navEsperada = 'nao-aplica';
    checks.navMobileValido = 'nao-aplica';
  }

  if (screenKey !== 'menu-aberto') {
    var tabName = null;
    for (var i = 0; i < (viewport.mobile ? MOBILE_SCREENS : DESKTOP_SCREENS).length; i++) {
      var s = (viewport.mobile ? MOBILE_SCREENS : DESKTOP_SCREENS)[i];
      if (s.key === screenKey) { tabName = s.tab; break; }
    }
    var viewId = tabName ? VIEW_ID_MAP[tabName] : null;
    checks.viewActive = viewId ? await checkViewActiveById(Runtime, viewId) : 'nao-verificado';
  }

  checks.rolagem = await evalJS(Runtime,
    '(() => { var se = document.scrollingElement || document.documentElement; return { y: Math.round(window.scrollY), max: Math.round(se.scrollHeight - se.clientHeight) }; })()'
  );

  return checks;
}

async function checkViewActiveById(Runtime, viewId) {
  return await evalJS(Runtime,
    '(() => { var el = document.getElementById("' + viewId + '"); if (!el) return "view-nao-encontrada"; return el.classList.contains("active") ? "ativa" : "inativa"; })()'
  );
}

async function captureScreen(client, Runtime, Page, viewport, theme, screens, screenKey, manifestNovo) {
  var descObj = screens.find(function(s) { return s.key === screenKey; });
  var tag = viewport.name + '-' + theme.name + '-' + screenKey;
  var filepath = path.join(OUT, (++shotIndex) + '-' + tag + '.png');

  /* Navega para a URL do app e recarrega para isolar o estado */
  await Page.navigate({ url: BASE });
  await Page.loadEventFired();
  await sleep(9000);

  /* Oculta auth overlay em runtime */
  var authRes = await ensureAuthHidden(Runtime);

  /* Aplica o tema diretamente via funÃ§Ãµes globais + body class */
  var themeRes = await applyThemeDirect(Runtime, theme);

  /* Navega para a tela desejada via manipulaÃ§Ã£o direta do DOM */
  if (screenKey === 'menu-aberto') {
    var drawerRes = await openDrawerDirect(Runtime);
  } else {
    await navigateDirect(Runtime, screens.find(function(s) { return s.key === screenKey; }).tab);
    await sleep(800);
    if (screenKey === 'perfil-rolagem') await evalJS(Runtime, 'document.querySelector("#viewMenu button[data-profile-section=security]")?.click()');
    if (screenKey === 'perfil-rolagem-nav-visivel') await evalJS(Runtime, 'document.querySelector("#viewMenu button[data-profile-section=intelligence]")?.click()');
  }

  /* NÃ£o hÃ¡ overlay de navegaÃ§Ã£o a fechar; cada captura jÃ¡ navega para a view alvo. */

  /* Posiciona a rolagem:
     - 'fundo': captura complementar abaixo da dobra (nav oculta pelo app);
     - 'revelar-nav': fundo + pequeno movimento para cima para o app reexibir a nav. */
  var rolagemEsperada = 'topo';
  if (descObj && descObj.scroll === 'fundo') rolagemEsperada = 'fundo';
  else if (descObj && descObj.scroll === 'revelar-nav') rolagemEsperada = 'revelar-nav';
  await evalJS(Runtime, '(() => { window.scrollTo(0, 0); return 1; })()');
  if (rolagemEsperada === 'fundo') {
    await evalJS(Runtime,
      '(() => { var se = document.scrollingElement || document.documentElement; window.scrollTo(0, se.scrollHeight); return 1; })()'
    );
    await sleep(700);
  } else if (rolagemEsperada === 'revelar-nav') {
    await evalJS(Runtime,
      '(() => { var se = document.scrollingElement || document.documentElement; window.scrollTo(0, se.scrollHeight); return 1; })()'
    );
    await sleep(600);
    await evalJS(Runtime,
      '(() => { var se = document.scrollingElement || document.documentElement; window.scrollTo(0, Math.max(0, se.scrollHeight - se.clientHeight - 120)); return 1; })()'
    );
    await sleep(800);
  }

  /* Valida antes de gravar */
  var checks = await validateCapture(Runtime, viewport, theme, screenKey);

  var estado = 'capturado';
  var falhas = [];
  if (checks.auth !== 'oculto') falhas.push('auth-visivel');
  if (checks.themePicker !== 'oculto') falhas.push('tema-picker-visivel');
  if (screenKey !== 'menu-aberto' && checks.menu !== 'oculto') falhas.push('menu-page-visivel');
  if (screenKey === 'menu-aberto' && checks.menu !== 'visivel') falhas.push('menu-page-nao-visivel');
  if (screenKey === 'perfil' || screenKey.indexOf('perfil-') === 0) {
    if (checks.accountSubview !== 'visivel') falhas.push('conta-subview-nao-visivel:' + checks.accountSubview);
    if (checks.accountContent !== 'visivel') falhas.push('conteudo-conta-nao-visivel:' + checks.accountContent);
  }
  if (checks.modoCorreto !== 'correto') falhas.push('modo-incorreto');
  if (viewport.mobile) {
    if (checks.navEsperada === 'oculta' && checks.navMobileEstado !== 'oculta-intencional') {
      falhas.push('nav-esperada-oculta:' + checks.navMobileEstado);
    }
    if (checks.navEsperada === 'visivel' && checks.navMobileEstado !== 'visivel') {
      falhas.push('nav-esperada-visivel:' + checks.navMobileEstado + ':' + JSON.stringify(checks.navMobileDetalhes && checks.navMobileDetalhes.geometria));
    }
    if (checks.navMobileValido === 'invalido') {
      falhas.push('nav-mobile-invalido:' + checks.navMobileEstado + ':' + JSON.stringify(checks.navMobileDetalhes));
    }
  }
  if (screenKey !== 'menu-aberto' && checks.viewActive !== 'ativa') falhas.push('view-nao-ativa:' + checks.viewActive);
  if ((rolagemEsperada === 'fundo' || rolagemEsperada === 'revelar-nav') && checks.rolagem.y <= 0) falhas.push('rolagem-nao-efetuada');
  if (themeRes.verify !== 'correto') falhas.push('tema-verificacao-falhou:' + themeRes.verify);
  if (themeRes.apply && themeRes.apply.indexOf('nao-encontrado') !== -1) falhas.push('tema-apply-falhou:' + themeRes.apply);
  if (themeRes.paleta !== 'correta') falhas.push('paleta-incorreta:' + themeRes.paleta);

  if (falhas.length > 0) {
    estado = 'capturado-com-falhas: ' + falhas.join(', ');
  }

  await screenshot(client, filepath);

  manifestNovo.push({
    arquivo: path.basename(filepath),
    viewport: viewport.name,
    resolucao: viewport.width + 'x' + viewport.height,
    tema: theme.name,
    modo: theme.modo,
    tela: screenKey,
    descricao: descObj ? descObj.desc : '',
    estado: estado,
    dataHora: new Date().toISOString(),
    shaHEAD: HEAD_SHA,
    shaPublicacao: SHA_PUBLICACAO,
    rolagem: { posicao: rolagemEsperada, y: checks.rolagem.y, max: checks.rolagem.max },
    navMobile: viewport.mobile ? {
      esperado: checks.navEsperada,
      estado: checks.navMobileEstado,
      classeNavHidden: checks.navMobileDetalhes ? checks.navMobileDetalhes.classeNavHidden : null,
      dentroDoViewport: checks.navMobileDetalhes ? checks.navMobileDetalhes.dentroDoViewport : null,
      geometria: checks.navMobileDetalhes ? checks.navMobileDetalhes.geometria : null,
    } : { esperado: 'nao-aplica', estado: 'nao-aplica' },
    temaValidacao: themeRes,
    paletaVerificada: themeRes.paleta === 'correta' ? 'sim' : 'nao',
    overlaysVerificados: {
      authOculto: checks.auth,
      temaPickerOculto: checks.themePicker,
      menuOculto: screenKey !== 'menu-aberto' ? checks.menu : 'nao-aplica',
      menuVisivel: screenKey === 'menu-aberto' ? checks.menuVisible : 'nao-aplica',
      contaSubview: checks.accountSubview || 'nao-aplica',
      conteudoConta: checks.accountContent || 'nao-aplica',
      modoCorreto: checks.modoCorreto,
      viewActive: screenKey !== 'menu-aberto' ? checks.viewActive : 'nao-aplica',
      navMobileValido: viewport.mobile ? checks.navMobileValido : 'nao-aplica',
    },
    falhas: falhas,
  });

  console.log('  [' + shotIndex + '] ' + screenKey + ' (' + theme.name + '): ' + estado);
  console.log('    auth=' + checks.auth + ', picker=' + checks.themePicker + ', modo=' + checks.modoCorreto + ', view=' + checks.viewActive + ', drawer=' + checks.menu);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });

  var arquivosExistentes = fs.readdirSync(OUT).filter(function(f) { return f.endsWith('.png'); });
  shotIndex = arquivosExistentes.length;

  var manifestPath = path.join(OUT, 'manifest.json');
  var manifestExistente = [];
  try {
    var conteudo = fs.readFileSync(manifestPath, 'utf8');
    manifestExistente = JSON.parse(conteudo);
    if (!Array.isArray(manifestExistente)) manifestExistente = [];
    console.log('Manifest existente carregado: ' + manifestExistente.length + ' entradas');
  } catch (e) {
    manifestExistente = [];
  }

  const client = await connectCdp();
  const { Page, Runtime, Emulation } = client;
  await Page.enable();
  await Runtime.enable();

  var total = 0;
  var manifestNovo = [];

  for (var i = 0; i < VIEWPORTS.length; i++) {
    var vp = VIEWPORTS[i];
    await Emulation.setDeviceMetricsOverride({
      width: vp.width, height: vp.height, deviceScaleFactor: vp.scale, mobile: vp.mobile,
    });
    await sleep(500);

    var screens = vp.mobile ? MOBILE_SCREENS : DESKTOP_SCREENS;
    if (screenArg) screens = screens.filter(function(s) { return s.key === screenArg; });

    for (var j = 0; j < THEMES.length; j++) {
      var theme = THEMES[j];
      for (var k = 0; k < screens.length; k++) {
        var screen = screens[k];
        await captureScreen(client, Runtime, Page, vp, theme, screens, screen.key, manifestNovo);
        total++;
      }
    }
  }

  await client.close();

  var manifestFinal = manifestExistente.concat(manifestNovo);
  fs.writeFileSync(manifestPath, JSON.stringify(manifestFinal, null, 2));
  console.log('\nManifest gravado: ' + manifestPath);
  console.log('Capturas nesta execuÃ§Ã£o: ' + total);
  console.log('Total acumulado: ' + manifestFinal.length);
}

main().catch(function(e) { console.error(e); process.exit(1); });
