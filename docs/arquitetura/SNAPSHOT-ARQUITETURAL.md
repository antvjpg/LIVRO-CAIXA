# Snapshot arquitetural do LIVRO-CAIXA

> Snapshot datado, não contrato permanente. A arquitetura real do repositório tem precedência;
> verifique o estado atual antes de assumir qualquer item. Origem: seção 4 do AGENTS.md
> (movida em 23/12/2026 para reduzir o tamanho do arquivo de instruções).

O projeto é atualmente conhecido como uma aplicação financeira web/PWA denominada:

**LIVRO-CAIXA**

O repositório está hospedado no GitHub e atualmente possui uma arquitetura predominantemente client-side.

A descrição abaixo é um snapshot, não um contrato permanente.

### Estado arquitetural conhecido

O projeto historicamente possui:

- uma aplicação SPA;
- JavaScript vanilla;
- HTML/CSS/JavaScript em arquivos separados (no momento desta documentação: `index.html` é HTML puro, sem JS inline — o JS vive em `js/00-bootstrap.js` … `js/32-auth-wiring.js` + `js/99-init.js` (dispatcher de `DOMContentLoaded`), com `js/legacy/patches.js` (remendos), `js/domain/*` (domínio) e `js/data/` (`emoji-catalog.js`, `tabler-icon-catalog.js`) (dados); o CSS vive em `style/*.css`);
- o antigo `app.js` **não existe mais**: foi dividido em `js/`. Referências a `app.js` em auditorias, READMEs e documentação antiga são **históricas** — localize o arquivo atual antes de confiar nelas;
- Firebase;
- Firestore;
- autenticação por Firebase;
- Service Worker;
- funcionalidades offline/parcialmente offline;
- persistência local;
- módulos de domínio isolados em determinados pontos;
- funcionalidades financeiras como contas, lançamentos, investimentos, caixinhas, metas, cartões, faturas, boletos/contas, valores a receber e orçamentos.

### Ambiente de desenvolvimento (Termux/Android)

O desenvolvimento local roda em Termux/Android. Limitações e capacidades conhecidas:

| Ferramenta | Funciona? | Observação |
|---|---|---|
| `node --check` | ✅ | Validação de sintaxe JS |
| `node --test` | ✅ | Worker tests (`worker/test/*.test.mjs`) |
| Chromium headless | ✅ | `chromium-browser --headless=new --no-sandbox` — screenshots e CDP funcionam |
| CDP (Chrome DevTools Protocol) | ✅ | `--remote-debugging-port=9222` — auditoria visual via `e2e/visual/audit-categorias.mjs` |
| Playwright | ❌ | `Unsupported platform: android` — rodar apenas em CI/máquina Linux |
| X11/GUI | ❌ | Sem display gráfico; usar sempre modo headless |

**Regra:** para auditoria visual ou captura de tela no Termux, usar Chromium headless + CDP, não Playwright. O Playwright só roda em CI ou máquina Linux com display.

### Regra

Antes de assumir que qualquer uma dessas características permanece igual:

**INSPECIONE O REPOSITÓRIO ATUAL.**

O agente deve trabalhar com o estado encontrado no momento da tarefa.

---
