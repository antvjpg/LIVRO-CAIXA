/* C.O.D.E. CDP — Sugere correções de contraste para modais.
 *
 * Dado um par fg/bg que falha em alguma simulação de daltonismo,
 * esta ferramenta sugere valores alternativos que aprovam em todos
 * os 4 tipos (protanopia, deuteranopia, tritanopia, achromatopsia).
 *
 * Lógica: busca cores na mesma "família" (mesma matiz/tono) mas com
 * luminosidade ajustada para passar nas matrizes de transformação.
 */
import fs from 'fs';
import path from 'path';
import { simulateColor, contrastRatio, TIPOS, relativeLuminance } from '../core/vision-deficiency.cjs';

const SUGESTAO_LIMITES = {
  text: 4.5,
  ui: 3,
};

/* Busca uma cor alternativa na mesma família (mesma matiz aproximada)
 * mas com luminosidade ajustada para passar em todas as simulações.
 * Retorna null se não encontrar após 36 tentativas (6 níveis × 6 ângulos). */
function buscarCorAlternativa(fgOriginal, bg) {
  const limite = SUGESTAO_LIMITES.text;

  // Tentar ajustar luminosidade em passos de 0.1 de 0.2 a 0.8
  for (let luminosidade = 0.2; luminosidade <= 0.8; luminosidade += 0.1) {
    const novoFg = ajustarLuminosidade(fgOriginal, luminosidade);
    const base = contrastRatio(novoFg, bg);

    // Verificar se passa em TODAS as simulações
    let passaTodos = true;
    const simulacoes = {};
    for (const tipo of TIPOS) {
      const fgSim = simulateColor(novoFg, tipo);
      const simul = contrastRatio(fgSim, bg);
      simulacoes[tipo] = simul.toFixed(2);
      if (simul < limite) {
        passaTodos = false;
      }
    }

    if (passaTodos && base >= limite) {
      return { novoFg, base: base.toFixed(2), simulacoes };
    }
  }
  return null;
}

/* Ajusta a luminosidade de uma cor mantendo a matiz aproximadamente.
 * Converte RGB -> HSV -> ajusta V -> RGB. Valores são limitados a 0-255. */
function ajustarLuminosidade(cor, luminosidadeAlvo) {
  // RGB 0-255 -> [0,1]
  const [r, g, b] = cor.map(v => Math.max(0, Math.min(1, v / 255)));

  // RGB -> HSV
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h, s, v = max;

  // Hue
  if (delta === 0) h = 0;
  else if (max === r) h = ((g - b) / delta) % 6;
  else if (max === g) h = (b - r) / delta + 2;
  else h = (r - g) / delta + 4;
  h = h < 0 ? h + 6 : h;
  const hNorm = Math.round((h / 6) * 60) / 360; // 0-1

  // Saturation
  s = max === 0 ? 0 : delta / (1 - Math.abs(2 * v - 1));

  // Ajustar Value (clamp 0-1)
  v = Math.max(0, Math.min(1, luminosidadeAlvo));

  // HSV -> RGB
  const i = Math.floor(hNorm * 6);
  const f = (hNorm * 6) - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);

  let r2, g2, b2;
  switch (i % 6) {
    case 0: r2 = v; g2 = t; b2 = p; break;
    case 1: r2 = q; g2 = v; b2 = p; break;
    case 2: r2 = p; g2 = v; b2 = t; break;
    case 3: r2 = p; g2 = q; b2 = v; break;
    case 4: r2 = t; g2 = p; b2 = v; break;
    case 5: r2 = v; g2 = p; b2 = q; break;
  }

  // Limitar a 0-255 e retornar
  return [
    Math.round(Math.max(0, Math.min(255, r2 * 255))),
    Math.round(Math.max(0, Math.min(255, g2 * 255))),
    Math.round(Math.max(0, Math.min(255, b2 * 255))),
  ];
}

/* Função principal: recebe label, fg, bg e sugere correção */
function sugerirCorrigir(label, fg, bg) {
  const baseOriginal = contrastRatio(fg, bg);
  const limite = SUGESTAO_LIMITES.text;

  // Verificar base original
  const basePassa = baseOriginal >= limite;

  // Verificar simulações
  const simulacoesOriginais = {};
  let temRegressao = false;
  for (const tipo of TIPOS) {
    const fgSim = simulateColor(fg, tipo);
    const simul = contrastRatio(fgSim, bg);
    simulacoesOriginais[tipo] = simul.toFixed(2);
    if (baseOriginal >= limite && simul < limite) temRegressao = true;
  }

  if (!basePassa || !temRegressao) {
    return {
      label,
      status: basePassa && temRegressao ? 'JA_PASSE_SOMA_REGRESSAO' : basePassa ? 'JA_PASSE' : 'FALHA_BASE',
      baseOriginal: baseOriginal.toFixed(2),
      simulacoes: simulacoesOriginais,
      mensagem: basePassa && temRegressao
        ? 'Contraste base passa, mas falha em simulação de daltonismo. Sugerindo correcao...'
        : (basePassa ? 'Aprova em base, verifique simulações' : 'Falha no contraste base'),
    };
  }

  // Tentar encontrar cor alternativa
  const sugestao = buscarCorAlternativa(fg, bg);

  if (sugestao) {
    const { novoFg, base: baseNovo, simulacoes: simulacoesNovo } = sugestao;
    const msg = 'Cor alternativa encontrada que passa em todos os tipos de daltonismo.\n';
    const antes = '  Antes: rgb(' + fg[0] + ',' + fg[1] + ',' + fg[2] + ')';
    const depois = '  Depois: rgb(' + novoFg[0] + ',' + novoFg[1] + ',' + novoFg[2] + ')';
    return {
      label,
      status: 'SUGERIR_CORRECAO',
      baseOriginal: baseOriginal.toFixed(2),
      simulacoesOriginais,
      baseNovo: baseNovo,
      novoFg: `rgb(${novoFg[0]},${novoFg[1]},${novoFg[2]})`,
      simulacoesNovo,
      mensagem: msg + antes + '\\n' + depois,
    };
  }

  return {
    label,
    status: 'SEM_SUGESTAO',
    baseOriginal: baseOriginal.toFixed(2),
    simulacoesOriginais,
    mensagem: 'Nao foi possivel encontrar cor alternativa com 36 tentativas.',
  };
}

/* Demonstração com exemplos reais do app */
const amostras = [
  // Elemento que falha na medição anterior - vermelho perigo
  { label: 'texto vermelho perigo', fg: [211, 47, 47], bg: [255, 255, 255] },
  // Verde sucesso
  { label: 'texto verde sucesso', fg: [0, 150, 0], bg: [255, 255, 255] },
  // Cinza #777
  { label: 'texto cinza #777', fg: [119, 119, 119], bg: [255, 255, 255] },
];

console.log('=== Sugestões de correção de contraste ===\n');

for (const amostra of amostras) {
  const resultado = sugerirCorrigir(amostra.label, amostra.fg, amostra.bg);
  console.log('Elemento: ' + resultado.label);
  console.log('  Status: ' + resultado.status);

  if (resultado.status === 'SUGERIR_CORRECAO') {
    console.log('  Base original: ' + resultado.baseOriginal);
    console.log('  Simulações originais: ' + Object.entries(resultado.simulacoesOriginais)
      .map(([k, v]) => k + '=' + v).join(', '));
    console.log('  Base sugerida: ' + resultado.baseNovo);
    console.log('  Nova cor RGB: ' + resultado.novoFg);
    console.log('  Simulações novas: ' + Object.entries(resultado.simulacoesNovo)
      .map(([k, v]) => k + '=' + v).join(', '));
    console.log('  ' + resultado.mensagem + '\n');
  } else {
    console.log('  ' + resultado.mensagem + '\n');
  }
}