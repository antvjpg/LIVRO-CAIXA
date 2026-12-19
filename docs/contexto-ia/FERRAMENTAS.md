# Ferramentas do ambiente

Resumo operacional. O inventário completo e datado está em `../infra/INVENTARIO-AMBIENTE-2026-12-17.md`.

## Plataforma

| Item | Valor |
|---|---|
| Ambiente | Termux/Android, `aarch64` |
| Shell | Bash 5.3 |
| Node.js | 26.15 |
| Python | 3.14 |
| Git | 2.56 |
| Navegador | Chromium headless |
| Sem root/sudo | Sim |

## Desenvolvimento

- Node.js, npm, pnpm.
- Python 3, Bash, Rust/Cargo, Clang, Make.
- ripgrep, fd, fzf, bat, jq.
- GitHub CLI, OpenSSH, curl, wget, httpie.

## Navegador e automação

- Chromium headless.
- Chrome DevTools Protocol (CDP), normalmente na porta `9222`.
- `chrome-remote-interface`.
- `@playwright/test` para lançamento e sessões CDP em CI/Linux. No Termux/Android o Playwright não é suportado: usar Chromium headless + CDP.
- `Emulation.setEmulatedMedia` para `prefers-reduced-motion`.
- `document.getAnimations()`, `getComputedStyle`, eventos de transição/animação e callbacks `onProgress`/`onComplete` do Chart.js.

## Validação

- `node --check`.
- `node --test`.
- ShellCheck.
- actionlint.
- PyYAML.
- `git diff --check`.
- Scripts de consistência de tabelas Markdown.

## Serviços

- Firebase Authentication.
- Firestore e API REST para reset/cleanup QA.
- Vercel para deployments, aliases e links compartilháveis do preview.
- GitHub Actions como runner principal.
- GitLab CI para pipelines manuais/legados.

## Integrações do agente

### MCPs disponíveis

- Context7
- GitHub
- GitLab
- Notion
- Vercel

### Skills disponíveis

- `anti-ai-ui-review`
- `auditoria`
- `customize-opencode`
- `deploy-to-vercel`
- `performance`
- `ponytail`
- `reverse-engineer-anything`
- `vercel-cli-with-tokens`
- `vercel-composition-patterns`
- `vercel-optimize`
- `vercel-react-best-practices`
- `vercel-react-native-skills`
- `vercel-react-view-transitions`
- `web-design-guidelines`
- `writing-guidelines`

## Segredos

Nunca registrar valores de credenciais, tokens, cookies, chaves ou dados financeiros reais em documentos, logs ou artefatos.
