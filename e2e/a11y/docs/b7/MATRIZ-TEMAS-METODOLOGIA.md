# Matriz de temas A11Y — metodologia

> Complemento da B7. Aplica os 10 temas (5 claros + 5 escuros) às varreduras de acessibilidade e registra o resultado por tema sem convertê-lo em aprovação.

## 1. Objetivo

Verificar contraste de cores em cada tema suportado, já que a auditoria padrão da B7 usa apenas o tema salvo na sessão. A matriz é diagnóstica: violações são achados, não falhas operacionais.

## 2. Escopo

- **Temas:** `claro-1..5` (`data-light-theme`) e `escuro-1..5` (`data-dark-theme` + classe `dark-mode`), definidos em `e2e/a11y/runtime/theme-matrix.cjs`.
- **Estados:** 9 abas de `ABAS` + `menu`, no viewport **1280**.
- **Regra axe:** `wcag143` (contraste de texto), via `CONTRAST_RULE_TAGS`. A varredura completa com todas as tags continua sendo a da matriz responsiva padrão.
- **Execução:** `e2e/livro-caixa/smoke/a11y-runtime.spec.js` (Playwright, CI ubuntu).

## 3. Como o tema é aplicado

`applyTheme(page, tema)` executa no contexto da página:

```js
document.body.classList.toggle('dark-mode', dark);
document.body.dataset.lightTheme = id;
document.body.dataset.darkTheme = id;
```

Em seguida aguarda `document.getAnimations()` não ter animações em execução, para o axe não medir um estado intermediário de transição. Ao final, `restoreTheme()` devolve a configuração original.

## 4. Coleta e evidência

- Cada estado usa `requestAutenticado(page, rótulo, CONTRAST_RULE_TAGS)` e o adaptador axe com as mesmas tags.
- A chave do resumo é `tema:<tema>:<aba>@1280`.
- Artefato: `e2e/.artifacts/a11y/authenticated/matriz-temas-a11y.json`, com `schema: code-a11y-theme-matrix/1.0`, `summary` (por tema/aba) e `scans` individuais.
- `summarizeThemeScans()` agrega contagens e lista os estados com violação.

## 5. Classificação

- `ACHADO`: pelo menos uma violação no estado/tema.
- `SEM_VIOLACAO_OBSERVADA`: nenhuma violação observada; **nunca** é `PASS` ou `CONFORME`.

O vocabulário segue a política A11Y do projeto: ausência de violação não prova conformidade.

## 6. Limitações

- Sem sessão carregada no ambiente local, muitos estados ficam vazios; a matriz cobre o que estiver renderizado.
- axe avalia contraste de texto; contraste de ícones/formas (WCAG 1.4.11) exige medição complementar.
- Apenas o viewport 1280 é coberto pela matriz de temas.
- Cores dinâmicas por categoria podem variar conforme os dados.

## 7. Reprodução local (Termux)

Playwright não roda no Termux. A ferramenta `e2e/a11y/tools/theme-contrast-cdp.cjs` reproduz a matriz via Chromium + CDP:

```bash
python3 -m http.server 8000 --bind 127.0.0.1 &
chromium-browser --headless=new --no-sandbox --disable-gpu --remote-debugging-port=9222 &
node e2e/a11y/tools/theme-contrast-cdp.cjs --url http://127.0.0.1:8000/index.html --out e2e/.artifacts/a11y/temas-local.json
```

A ferramenta é diagnóstica e não substitui a execução oficial no CI.

## 8. Manutenção

- Para adicionar um tema, inclua-o em `THEMES` (`theme-matrix.cjs`) e no seletor correspondente do app; o teste unitário exige 10 chaves únicas e 5 claros + 5 escuros.
- Mudanças na regra ou no viewport devem alterar `CONTRAST_RULE_TAGS`/`THEME_SCAN_VIEWPORT`, refletindo no artefato e na documentação.
