# Como usar o CDP para medir contraste em modais do LIVRO-CAIXA

## Visão geral

Este documento descreve como medir o contraste de cores em modais/painéis do aplicativo LIVRO-CAIXA usando o Chrome DevTools Protocol (CDP). A infraestrutura está em `e2e/cdp/`.

## Arquivos criados

### 1. `e2e/cdp/tests/modal-contrast.test.cjs`
**12 testes unitários** (sem navegador) que validam:
- `contrastRatio(fg, bg)` - razão de contraste WCAG
- `relativeLuminance(rgb)` - luminosidade relativa 0-1
- `simulateColor(rgb, type)` - simulação de daltonismo (4 tipos)
- `auditPairs(pairs)` - auditoria base + regressões de simulação

**Executar:**
```bash
node --test e2e/cdp/tests/modal-contrast.test.cjs
```

### 2. `e2e/cdp/tools/modal-contrast-check.mjs`
**Ferramenta CDP completa** que:
- Conecta ao Chromium via CDP (porta 9222)
- Percorre todas as abas do app
- Coleta cores de elementos `.panel`, `.modal`, `[role="dialog"]`
- Calcula razão de contraste base e simula 4 tipos de deficiência visual
- Coleta tokens semânticos (`--success`, `--danger`, `--accent`, etc.)
- Captura screenshots com emulação de visão deficiente
- Gera `e2e/.artifacts/modal-contrast/modal-contrast.json` e screenshots PNG

**Executar (requer infraestrutura):**
```bash
# 1. Iniciar servidor de app
npm run code:serve

# 2. Iniciar Chromium com CDP
chromium-browser --remote-debugging-port=9222 --no-sandbox --disable-dev-shm-usage ...

# 3. Executar ferramenta
node e2e/cdp/tools/modal-contrast-check.mjs --url http://127.0.0.1:8000
```

## Funcionamento interno

### Como coleta as cores

O script avalia JavaScript no navegador para:

1. **Encontrar modais**: `document.querySelectorAll('.panel, .modal, [role="dialog"]')`
2. **Ler estilos computados**: `getComputedStyle(el).color` e `getComputedStyle(el).backgroundColor`
3. **Extrair valores RGB**: regex `/rgba?\(([^)]+)\)/` para parsear `rgba(255, 128, 64)` ou `rgb(255, 128, 64)`
4. **Classificar tipo**: `text` se for SPAN/P/DIV com texto; `ui` caso contrário
5. **Coletar tokens**: `document.createElement('div').style.color = 'var(--sucesso)'`

### Cálculo de contraste

```javascript
// Razão de contraste WCAG
function contrastRatio(fg, bg) {
  const luminance = (rgb) => {
    const srgbToLinear = v => v / 255 <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    const [r, g, b] = rgb.map(srgbToLinear);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const la = luminance(fg);
  const lb = luminance(bg);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}
```

### Simulação de deficiência visual

Matrizes de transformação de cores para:
- **Protanopia**: dificuldade em distinguir vermelho do verde
- **Deuteranopia**: mesma coisa, variante diferente
- **Tritanopia**: dificuldade em distinguir azul do amarelo
- **Achromatopsia**: cegueira total de cores (preto e branco)

### Output gerado

Arquivo `modal-contrast.json`:
```json
{
  "schema": "code-cdp-modal-contrast/1.0",
  "generatedAt": "2026-12-23T...",
  "url": "http://127.0.0.1:8000",
  "viewport": { "width": 390, "height": 844 },
  "summary": {
    "status": "ATENCAO",
    "passed": 42,
    "total": 58,
    "attentionTabs": ["contas", "invest"]
  },
  "results": [
    {
      "label": "panel-invest .balance-card.total .balance-symbol",
      "kind": "text",
      "base": 3.21,
      "limite": 4.5,
      "simulacoes": {
        "protanopia": 2.84,
        "deuteranopia": 3.11,
        "tritanopia": 3.18,
        "achromatopsia": 2.97
      },
      "regressoes": ["protanopia", "achromatopsia"],
      "status": "ATENCAO"
    }
    // ... mais pares
  ],
  "screenshots": [
    "e2e/.artifacts/modal-contrast/visao-none.png",
    "e2e/.artifacts/modal-contrast/visao-protanopia.png",
    "e2e/.artifacts/modal-contrast/visao-deuteranopia.png",
    "e2e/.artifacts/modal-contrast/visao-tritanopia.png",
    "e2e/.artifacts/modal-contrast/visao-achromatopsia.png"
  ]
}
```

## Integração com a infraestrutura existente

A ferramenta reutiliza componentes já presentes no projeto:

| Módulo | Função |
|---|---|
| `cdp-protocol.cjs` | `send(method, params)`, `on/off(event, listener)` |
| `cdp-client.mjs` | `connectCdp()`, `evalJs()`, `navigateAndWait()`, `screenshotTo()` |
| `vision-deficiency.cjs` | `contrastRatio()`, `simulateColor()`, `auditPairs()` |
| `app-check.mjs` | Pattern for launching Chromium + CDP in Termux |

## Requisitos de execução

- **App servido** em `http://127.0.0.1:8000` (`npm run code:serve`)
- **Chromium** com `--remote-debugging-port=9222`
- **Node.js >= 20** (para ESM imports `import`)
- Variáveis de ambiente opcionais:
  - `CDP_PORT` (padrão: `9222`)
  - `APP_URL` (padrão: `http://127.0.0.1:8000`)
  - `ARTIFACTS_DIR` (padrão: `e2e/.artifacts`)

## Exemplos de saída

### Cenário: Contraste adequado
```
panel-início .logo-text: base=7.56, limite=4.5, status=PASS
  simulações: protanopia=7.56, deuteranopia=7.56, tritanopia=7.56, achromatopsia=7.56
```

### Cenário: Contraste insuficiente
```
panel-contas .saldo-geral .valor: base=2.14, limite=4.5, status=ATENCAO
  simulações: protanopia=1.89, deuteranopia=2.03, tritanopia=2.11, achromatopsia=1.95
  regressões: protanopia, deuteranopia, achromatopsia
```

### Capturas de tela

As screenshots mostram o mesmo modal com filtros de deficiência visual aplicados, permitindo revisão humana sobre como cores aparecem para usuários com diferentes tipos de daltonismo.

## Referências no repositório

- `e2e/cdp/core/vision-deficiency.cjs` - Lógica pura de contraste e simulação
- `e2e/cdp/core/visual-comfort.cjs` - Métricas de tipografia/legibilidade (linha-height, cobertura, etc.)
- `e2e/cdp/tools/vision-deficiency-check.mjs` - Tool similar para análise de cores globais
- `e2e/cdp/tools/visual-comfort-check.mjs` - Tool de conforto visual completo
- `e2e/livro-caixa/visual/audit-modais.cjs` - Auditoria visual de estrutura de modais (layout)