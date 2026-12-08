# Inventário de downloads — auditoria de extensões OpenCode

**Data da obtenção:** 2026-12-07
**Método:** `git clone --depth 1 --no-tags` para os repositórios; cópia integral das Skills do Chrome DevTools MCP para diretório separado.
**Restrições:** nenhum pacote foi instalado; nenhum script, hook, servidor ou código baixado foi executado; nenhuma configuração foi alterada.
**Raiz local:** `docs/auditorias/recursos-opencode/`

## Inventário consolidado

| Nome | Categoria | Repositório | Branch | Commit | Versão | Data | Último commit | Licença | Dependências principais | Runtime | Requisitos | Download | Integridade | Situação |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Playwright CLI | Ferramenta CDP | https://github.com/microsoft/playwright-cli | main | 57a222af808cdabefb76413a8f4f10f8562e4ca2 | 0.1.25 | 2026-12-07 | 2026-12-07T14:20:41-08:00 | Apache-2.0 | playwright, playwright-core | Node | Node >=20; navegador Playwright ou endpoint CDP | cdp/playwright-cli/ | SHA-256 package.json: `885d03334c4da8dcc0c725d247691da717c1c32a80bc694b060a5a2cf81cf31d` | Obtido |
| Chrome DevTools MCP | MCP/CDP | https://github.com/ChromeDevTools/chrome-devtools-mcp | main | f5ca95af0bbf0a909f0d5a142c591f598399d58a | 1.15.0 | 2026-12-07 | 2026-12-07T08:16:36-08:00 | Apache-2.0 | Sem dependencies de runtime; dev inclui puppeteer, MCP SDK, zod | Node | Node ^20.19.0 ou ^22.12.0 ou >=23; Chrome stable atual | cdp/chrome-devtools-mcp/ | SHA-256 package.json: `a96d4118bbf9dfd7b6295a0c68bf823d3e555e9b724d594cc50255ca95ec7ef9` | Obtido |
| Chrome DevTools Skills | Skill | Derivado de https://github.com/ChromeDevTools/chrome-devtools-mcp | n/a | n/a | n/a | 2026-12-07 | Mesmo commit do chrome-devtools-mcp | Apache-2.0 herdada do repo de origem; sem LICENSE próprio no diretório copiado | Nenhuma | Markdown | Nenhum | cdp/chrome-devtools-skills/ | 8 hashes de SKILL.md no Apêndice A | Obtido por cópia integral |
| different-ai/opencode-browser | Plugin/CDP | https://github.com/different-ai/opencode-browser | main | 2a2b10494f5fed33bc51732c6af53729d17f5b00 | 1.0.0 | 2026-12-07 | 2026-05-14T17:30:18-07:00 | MIT declarada no package.json; LICENSE ausente | ws | Node/OpenCode | Peer @opencode-ai/plugin `*`; Chrome/Chromium com endpoint CDP | cdp/different-ai-opencode-browser/ | SHA-256 package.json: `6ac69e144b8b614d5dcad9b7b03f8c4faa94f9ad4133fbcb78152b0e200e3976` | Obtido |
| Mytai OpenCode Browser | MCP/CDP | https://github.com/Mytai20100/opencode-browser | main | 80c71aa44eb4947c8dab87f44b4e6e5e75e69bf7 | Servidor 1.0.0; extensão 0.0.8 | 2026-12-07 | 2026-09-22T21:30:40+07:00 | MIT | @modelcontextprotocol/sdk, ws | Node + extensão Chrome MV3 | Node >=18 no manifesto, README exige 22+; OpenCode >=1.18.31; Chrome com extensões | cdp/mytai-opencode-browser/ | SHA-256 server/package.json: `d2533ab88d0b843513d197531a7bfd13fc7a6eeae0d6c4147f0f6be079735810` | Obtido |
| Playwright MCP | MCP/CDP | https://github.com/microsoft/playwright-mcp | main | 24f972d84083d56f87e95e41cf7dfa617b76f8a0 | 0.0.86 | 2026-12-07 | 2026-12-07T14:20:55-08:00 | Apache-2.0 | playwright, playwright-core | Node | Node >=20; navegador Playwright ou endpoint CDP | cdp/playwright-mcp/ | SHA-256 package.json: `5fbc2c81e0681865bb7b26a9eee9c4c3d243bd3989076cef5c2d176c07670895` | Obtido |
| EnvSitter Guard | Plugin | https://github.com/boxpositron/envsitter-guard | main | f68281ac2188ec73d620d89ccfc24d391da00cfe | 0.1.1 | 2026-12-07 | 2026-10-29T23:57:46+01:00 | MIT | @opencode-ai/plugin, envsitter | Node/OpenCode | Node 22+ transitivo via envsitter; OpenCode 1.18.29+ ou 2.x | plugins/envsitter-guard/ | SHA-256 package.json: `00e4d05b4a5ee3192d920bb0747f5aab0fc6ee01cec2cf11595d793147e9f9bf` | Obtido |
| Mighty Reviewer | Plugin | https://github.com/Mightybeast12/mighty-reviewer | main | e80ad79717eb6fcf9a233a851251e00422046874 | 0.21.0 | 2026-12-07 | 2026-11-23T00:30:06Z | MIT | Nenhuma dependência npm | Node; Bun opcional | OpenCode 1.18.29+ ou 2.x; projeto revisado deve ser repo Git | plugins/mighty-reviewer/ | SHA-256 package.json: `8f745c35da8337c3f59409385e926ca9b13b65940d3325bedb658b680997f47d` | Obtido |
| Oh My OpenAgent | Plugin | https://github.com/code-yeongyu/oh-my-openagent | dev | c3bd10a2bf5769f6aeeaeb5863e13334de8ef609 | 5.1.101 | 2026-12-07 | 2026-12-08T01:10:42+09:00 | SUL-1.0 (Sustainable Use License) | @opentui/solid, detect-libc, solid-js, zod; 4 submódulos não inicializados | Bun 1.4.4 no workspace; Node para scripts | OpenCode >=1.4.0; plataformas declaradas macOS/Linux/Windows; sem suporte Termux declarado | plugins/oh-my-openagent/ | SHA-256 package.json: `18d22d058fedb30cd17b0b312c6df4cd243e09111d13cb010d970592047500a0` | Obtido; submódulos não inicializados |
| GitHub MCP Server | MCP | https://github.com/github/github-mcp-server | main | 0f01201313c2858dd127010aa04262747054463c | Não fixada no clone; `${VERSION}` no build | 2026-12-07 | 2026-12-04T14:47:11+01:00 | MIT | MCP Go SDK, go-github, githubv4, cobra/viper, chi | Go | Go 1.27.4 para build; PAT/OAuth/GitHub App | mcps/github-mcp-server/ | SHA-256 go.mod: `c43aea7326f9e9f7fd3c4a506755ffb2e15eed5ff9acae2cd637068ed462ee04` | Obtido |
| Notion MCP Server | MCP | https://github.com/makenotion/notion-mcp-server | main | cf16e5c20bfbfb98ecec1227f210ef0ae3abebe5 | 2.6.1 | 2026-12-07 | 2026-10-29T09:10:19-07:00 | MIT | MCP SDK, axios, express, openapi-client-axios, openapi-schema-validator, zod, yargs | Node | Node/npm; Docker opcional; token Notion | mcps/notion-mcp-server/ | SHA-256 package.json: `3559160f5d806eef0f63ccf47c59ba939c85023c6b345c503317ad57e3c45569` | Obtido |
| Firebase Tools / MCP | MCP | https://github.com/firebase/firebase-tools | main | 18df33712b348308d79cb3b1f95c16da3b1391aa | CLI 15.38.1; MCP 0.3.0 | 2026-12-07 | 2026-12-07T16:57:42-08:00 | MIT | MCP SDK, express, cors, zod, cross-spawn, google-auth-library, gaxios, undici | Node | Node >=20/22/24; credenciais Firebase CLI | mcps/firebase-tools/ | SHA-256 package.json: `870d065b41966cc15c484c52851dd074688fca0da8490d95112834366388ca43` | Obtido |
| Context7 | MCP | https://github.com/upstash/context7 | master | fc8cf8b2331e83072a0562f3a4854ba57a027170 | Monorepo 1.0.0; MCP 4.9.7; server.json 4.0.3 | 2026-12-07 | 2026-12-07T12:58:37+03:00 | MIT | MCP server/node, express, jose, undici, zod, OpenTelemetry | Node | Node >=20.18.1; API key opcional | mcps/context7/ | SHA-256 package.json: `b5d6868c5870982f6c31ad2acb737a610b796ed08645dc59c9b9348e2864a491` | Obtido; Context7 já instalado no ambiente, inspeção apenas comparativa |
| Semgrep MCP | MCP | https://github.com/semgrep/mcp | main | cade782501e611373844696edc2ceef31eb7e1f7 | 0.9.0 | 2026-12-07 | 2025-10-28T15:32:29-07:00 | MIT | mcp 1.12.2, semgrep 1.135.0, OpenTelemetry | Python | Python >=3.10; binário Semgrep; submodule semgrep_interfaces | mcps/semgrep/mcp/ | SHA-256 pyproject.toml: `ecbfbd86df1c468653136b3c1adc6f869724469dc892d9bf7790e74408d3c70e` | Obtido; README declara depreciação e migração para semgrep/semgrep |
| Semgrep principal | Ferramenta | https://github.com/semgrep/semgrep | develop | f769b01a94fbe8cb4f71bc71a6590f37c0596b0a | 1.187.0 | 2026-12-07 | 2026-12-02T16:08:51-06:00 | LGPL-2.1 | Árvore opam OCaml extensa; wrapper Python | OCaml + Python | OCaml 5.4.0; dune 3.20; toolchain opam | mcps/semgrep/semgrep/ | SHA-256 setup.py: `d9823c8875b66f01a566f787244cade8b90c44eb9ff8c8eb1edda854a75ce02a` | Obtido parcial: sparse checkout, arquivos raiz; diretório docs não existe no HEAD |

## Observações obrigatórias

- **Licença different-ai:** `package.json` declara MIT, mas não existe arquivo `LICENSE` no clone. A declaração do manifesto não substitui o texto integral da licença.
- **Oh My OpenAgent:** a licença `SUL-1.0` não é MIT nem Apache-2.0; é uma licença de uso sustentável, não aprovada como open source OSI. O texto integral está em `plugins/oh-my-openagent/LICENSE.md`.
- **Oh My OpenAgent:** `postinstall.mjs` existe e **não foi executado**. Quatro submódulos listados em `.gitmodules` permanecem vazios/não inicializados.
- **Mytai:** o manifesto da extensão declara 0.0.8, enquanto o handshake do código informa 0.0.6. O README alega 165+ ferramentas; a contagem estática encontrou 206 ocorrências `chrome_*`, 203 nomes únicos.
- **Context7:** três versões documentais distintas: monorepo 1.0.0, pacote MCP 4.9.7 e `server.json` 4.0.3.
- **GitHub MCP:** a versão não está fixada no código; `server.json` usa `${VERSION}` injetada no build.
- **Semgrep principal:** o clone é `--filter=blob:none --sparse`. O HEAD não possui diretório `docs/`; foram materializados os arquivos raiz (README, CHANGELOG, LICENSE, COPYRIGHT, setup.py, dune, opam etc.). O servidor MCP em `cli/src/semgrep/mcp/` existe na árvore Git, mas não foi materializado.
- **Chrome DevTools Skills:** não constituem repositório independente; foram copiadas integralmente de `chrome-devtools-mcp/skills` para `chrome-devtools-skills/`.

## Apêndice A — SHA-256 das Skills do Chrome DevTools

```text
e6e1620e4c1d54bef04c3de1bdabb327602b62b7b3db703557865eac84b871b1  a11y-debugging/SKILL.md
91d048273d9ab5c38dfe8dadddbc3732e0048af2e6e781a99408141bfddbf32f  chrome-devtools-cli/SKILL.md
2627b0e638315e26e8a3aab75ff9241aea389efeb96c62d72a1d166143548288  chrome-devtools/SKILL.md
f0f0daa1d75def39492c7430ccd5d98e7ff54ba370f3677147dd3b93b0712e05  cookie-debugging/SKILL.md
d6486b728d7c891ed67280d05880dc396499242b02f3041d9e62c8e83c1ba5f3  debug-optimize-lcp/SKILL.md
7035c1803825cd79a54328f47e229d7ccef80cc291ed9b147a73da64044e337d  inspect-in-devtools/SKILL.md
895127ac55a3f2c4e0ca9be496e84165eee6408637c2bcc5516d69170a8de80e  memory-leak-debugging/SKILL.md
80357d865f9604c12403b9754c1a513d4ee8afcfda84423c7a0e62a246c472f7  troubleshooting/SKILL.md
```
