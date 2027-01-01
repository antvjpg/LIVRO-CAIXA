/* LIVRO-CAIXA · js/20-chart.js — helpers de tema/tipografia para charts do dashboard. */

  function dashChartTypographyToken(name, fallback) {
    return typeof getTypographyTokenSize === 'function' ? getTypographyTokenSize(name, fallback) : fallback;
  }

  function dashChartFontFamily() {
    return typeof getTypographyTokenFamily === 'function' ? getTypographyTokenFamily() : (getComputedStyle(document.body).fontFamily || 'sans-serif');
  }

  function dashChartTheme() {
    const styles = getComputedStyle(document.body);
    const readVar = (name, fallbackValue) => styles.getPropertyValue(name).trim() || fallbackValue;
    const money = value => fmt(value);
    return {
      ink: readVar('--ink', '#1C2B24'),
      inkSoft: readVar('--ink-soft', '#4C5A52'),
      lineColor: readVar('--line', '#D8D2C1'),
      green: readVar('--dash-flow-income', readVar('--color-green', '#3E9B6E')),
      red: readVar('--dash-flow-expense', readVar('--color-red', '#C2553B')),
      gold: readVar('--dash-flow-patrimony', readVar('--color-gold', '#B08D3E')),
      money,
      tick: value => {
        return fmt(Math.round(Number(value) || 0));
      }
    };
  }

  /* Traço tracejado separando a área do gráfico da legenda desenhada dentro
     do canvas (position:'bottom'). Padrão visual já usado nas listas HTML
     (.cat-bars-list). Quando a legenda não existe (mobile/oculta), não faz nada. */
  function dashLegendDividerPlugin(color) {
    return {
      id: 'dashLegendDivider',
      afterDraw(chart) {
        const boxes = chart.legend && chart.legend.legendHitBoxes;
        if (!boxes || !boxes.length) return;
        const first = boxes[0];
        if (!first || !first.height || !first.width) return;
        const { ctx, chartArea } = chart;
        const y = Math.round(first.y - 6) + 0.5;
        if (y <= chartArea.bottom + 2) return;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(chartArea.left, y);
        ctx.lineTo(chartArea.right, y);
        ctx.stroke();
        ctx.restore();
      }
    };
  }
