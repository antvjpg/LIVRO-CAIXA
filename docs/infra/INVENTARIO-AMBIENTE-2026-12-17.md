# Inventário do ambiente de desenvolvimento

> **Snapshot histórico (não revalidado):** coleta de 17/12/2026. O estado atual do repositório mudou após esta data (ex.: branch ativa `feat/app-layout-redesign` em 27/12/2026; workflows/arquivos podem ter mudado). Preservado como registro do ambiente observado; para estado corrente, conferir o código/workflows locais.

**Data da coleta:** 17/12/2026  
**Local:** Termux/Android, `aarch64`  
**Repositório:** `/data/data/com.termux/files/home/LIVRO-CAIXA`  
**Branch:** `feat/code-accessibility`  
**HEAD na coleta:** `26654bdb642c38204853db0618556a084661ff01`

Este documento registra o estado observado do ambiente. Ele não é uma lista eterna: versões, pacotes e recursos podem mudar.

## 1. Plataforma e recursos

| Item | Valor observado |
|---|---|
| Sistema | Android 17, SDK 37 |
| Dispositivo | `SM-A366E` |
| Kernel | Linux `6.6.118-android15-8-34442516-user-abA366EXXUCDZIF-4k` |
| Arquitetura | `aarch64` |
| CPUs | 8 |
| Memória RAM | 7,2 GiB total; ~2,4 GiB disponíveis na coleta |
| Swap | 4,0 GiB total; 2,7 GiB usados |
| Armazenamento | 222 GB; 164 GB usados; 58 GB livres |
| Usuário | `u0_a486` |
| Root/sudo | Sem root; `sudo` ausente |
| `$PREFIX` | `/data/data/com.termux/files/usr` |
| `$HOME` | `/data/data/com.termux/files/home` |
| `DISPLAY` | Vazio na coleta |
| Ambiente gráfico | `Xvfb`, `openbox` e `xdotool` instalados; execução atual headless |

## 2. Runtimes e linguagens

| Ferramenta | Versão |
|---|---|
| Node.js | `26.15.0` |
| npm | `12.2.3` |
| pnpm | `12.29.0` |
| Python | `3.14.10` |
| Bash | `5.3.20` |
| Rust | `1.100.1` |
| Cargo | `1.100.1` |
| Clang | `21.1.8` |
| GNU Make | `4.4.1` |
| Git | `2.56.1` |

Ausentes na coleta: `go`, `java`, `sqlite3`.

## 3. Ferramentas de desenvolvimento e validação

| Ferramenta | Versão / função |
|---|---|
| actionlint | `1.7.12` — análise de workflows GitHub Actions |
| ShellCheck | `0.12.0` — análise de scripts shell |
| shfmt | Formatação de shell |
| ripgrep | `16.0.0` |
| fd | `10.5.2` |
| fzf | Seleção interativa |
| bat | `0.27.0` |
| jq | `1.8.2` |
| GitHub CLI | `2.107.0` |
| OpenSSH | `10.6p2` |
| OpenSSL | `4.1.1` |
| curl / wget / httpie | Acesso HTTP |
| ffmpeg | `9.1` |
| pandoc | `3.14` |
| hyperfine | `2.0.0` |
| strace / lsof / tree | Diagnóstico e inspeção |

## 4. Navegador e automação

| Item | Valor |
|---|---|
| Navegador | Chromium `159.0.8154.58` |
| Automação | Chrome DevTools Protocol (CDP) |
| CDP local | Porta `9222` quando um Chromium é iniciado |
| Cliente CDP | `chrome-remote-interface` |
| Framework de teste | `@playwright/test` |
| Emulação de mídia | `Emulation.setEmulatedMedia` |
| Emulação de viewport | `Emulation.setDeviceMetricsOverride` |
| Coleta de animações | `document.getAnimations()`, eventos de transição/animação, `onProgress`/`onComplete` do Chart.js |

O Playwright é usado para lançamento do Chromium e sessões CDP; no Android/Termux não há execução interativa com interface gráfica.

## 5. Repositório

| Item | Valor |
|---|---|
| Branch | `feat/code-accessibility` |
| HEAD | `26654bdb642c38204853db0618556a084661ff01` |
| Remoto GitHub | `origin` → `git@github.com:antvjpg/LIVRO-CAIXA.git` |
| Remoto GitLab | `gitlab` → `git@gitlab.com:antvjpg/LIVRO-CAIXA.git` |
| Arquivos rastreados | 2.582 |
| Arquivos totais sem `.git` | 34.252 |
| Tamanho do diretório | ~1,4 GB |

### Workflows GitHub Actions

`a11y.yml` (inclui o job `rm-audit`), `c4-r26.yml`, `code-e2e.yml`, `eol-check.yml`, `firestore.yml`, `model-failed-alert.yml`, `pages.yml`, `retention.yml`, `worker.yml`.

### Scripts npm relevantes

`code:test`, `code:test:headed`, `code:c4-cdp`, `code:smoke`, `code:movimentacoes`, `code:orcamento`, `code:metas`, `code:investimentos`, `code:report`, `code:oracles`, `code:reset`, `code:cleanup`, `code:list`, `code:serve`, `code:report:strict`, `code:security`, `code:syntax`, `code:a11y`, `code:perf`, `code:v20`, `code:v20-02`.

## 6. Pacotes Termux

- **368 pacotes instalados** no total.
- **122 pacotes com instalação explícita.**

Principais grupos explícitos:

- **Base:** `apt`, `bash`, `ca-certificates`, `command-not-found`, `coreutils`, `dash`, `debianutils`, `dialog`, `diffutils`, `dpkg`, `findutils`, `grep`, `gzip`, `less`, `pkg-config`, `procps`, `sed`, `tar`, `termux-core`, `termux-exec`, `termux-keyring`, `termux-licenses`, `termux-tools`, `util-linux`.
- **Rede:** `curl`, `dnsutils`, `inetutils`, `iproute2`, `net-tools`, `openssl`, `resolv-conf`, `traceroute`, `wget`, `libcurl`, `libgnutls`, `libnghttp2`, `libnghttp3`, `libssh2`, `libunbound`.
- **Desenvolvimento:** `clang`, `git`, `gh`, `make`, `nodejs`, `npm`, `pnpm`, `python`, `rust`, `shellcheck`, `shfmt`, `strace`, `pkg-config`, `patchelf`, `termux-elf-cleaner`.
- **Navegador / UI:** `chromium`, `freetype`, `openbox`, `pango`, `x11-repo`, `xclip`, `xdotool`, `xorg-server-xvfb`, `tur-repo`.
- **Mídia / documentos:** `ffmpeg`, `libvips`, `libjpeg-turbo`, `libpng`, `pandoc`.
- **Utilitários:** `bat`, `bzip2`, `dos2unix`, `ed`, `fd`, `fzf`, `gawk`, `git-delta`, `htop`, `httpie`, `hyperfine`, `jq`, `lsof`, `nano`, `ncdu`, `ncurses`, `patch`, `psmisc`, `pv`, `rclone`, `ripgrep-all`, `tree`, `unzip`, `xxhash`, `xz-utils`, `zstd`.

A lista completa pode ser regenerada com:

```bash
pkg list-installed
```

## 7. Integrações disponíveis ao agente

### Servidores MCP

- **Context7** — documentação atualizada de bibliotecas.
- **GitHub** — repositórios, issues, pull requests, releases e código.
- **GitLab** — projetos, merge requests, pipelines, issues e work items.
- **Notion** — páginas, databases, busca e memória.
- **Vercel** — projetos, deployments, domínios, flags, sandboxes, logs e configuração.

### Skills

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

## 8. Comandos usados na coleta

```bash
uname -a
getprop ro.build.version.release
getprop ro.build.version.sdk
getprop ro.product.model
node --version
npm --version
python3 --version
git --version
bash --version
actionlint --version
shellcheck --version
chromium-browser --version
pkg list-installed
git rev-parse HEAD
git remote -v
git ls-files
find . -path ./.git -prune -o -type f -print
du -sh .
nproc
free -h
df -h
id
```

## 9. Limitações deste inventário

- Valores de variáveis de ambiente, credenciais, tokens e chaves não foram registrados.
- A lista integral de pacotes Termux não foi transcrita; foi resumida por grupos e contagem.
- Pacotes globais npm, pacotes Python de terceiros, aplicativos Android do sistema e perfis de navegador não foram enumerados.
- O ambiente pode mudar após novas instalações ou atualizações.
- A correção dos achados do actionlint está documentada separadamente em `docs/infra/ACTIONLINT-CORRECOES-2026-12-17.md`.
