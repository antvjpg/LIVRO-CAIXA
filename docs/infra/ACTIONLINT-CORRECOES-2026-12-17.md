# Correções do Actionlint nos workflows

**Data:** 17/12/2026  
**Escopo:** `.github/workflows/`  
**Branch:** `feat/code-accessibility`

## Ferramentas

| Ferramenta | Versão | Uso |
|---|---|---|
| `actionlint` | 1.7.12 (linux/arm64) | Análise estática de todos os workflows GitHub Actions |
| `ShellCheck` | 0.12.0 | Verificação dos blocos `run:` usada pelo actionlint |
| PyYAML | disponível no ambiente Termux | Validação de sintaxe YAML |
| Node.js | 26.15.0 | `node --check` dos scripts do RM Audit |
| Git | disponível no Termux | Commit, push e reconciliação GitHub/GitLab |

O `actionlint` foi instalado a partir do release oficial `rhysd/actionlint` para `linux_arm64`. O arquivo baixado foi conferido contra o SHA-256 publicado:

```text
325e971b6ba9bfa504672e29be93c24981eeb1c07576d730e9f7c8805afff0c6
```

## Processo

1. O binário oficial foi baixado, verificado por `sha256sum -c` e instalado em `$PREFIX/bin/actionlint`.
2. A versão foi confirmada com `actionlint --version`.
3. Todos os workflows foram analisados com:

```bash
actionlint -color .github/workflows/*.yml
```

4. Os dois problemas abaixo foram reproduzidos.
5. As correções mínimas foram aplicadas.
6. A análise foi repetida e retornou `exit=0`.
7. Os blocos `run:` do job RM Audit (hoje em `a11y.yml`) também foram extraídos e validados com `bash -n` e `shellcheck -s bash`.

## Erros encontrados

### 1. `a11y.yml:105` — SC2064

O actionlint reportou:

```text
shellcheck reported issue in this script: SC2064:warning:3:12:
Use single quotes, otherwise this expands now rather than when signalled
```

Trecho original:

```bash
trap "kill $SERVER" EXIT
```

O `$SERVER` era expandido no momento da definição do trap. Neste caso o PID já estava definido, mas o padrão é frágil se a variável mudar depois.

### 2. `code-e2e.yml:68` — expressão inválida

O actionlint reportou:

```text
property "mode" is not defined in object type {}
```

O workflow usava `github.event.inputs.mode`, mas `workflow_dispatch` não declarava o input `mode`.

## Correções

```diff
- trap "kill $SERVER" EXIT
+ trap 'kill "$SERVER"' EXIT
```

```diff
  workflow_dispatch:
+   inputs:
+     mode:
+       description: 'Modo de execução'
+       required: false
+       default: auto
+       type: choice
+       options:
+         - auto
+         - full
```

## Validação

```bash
actionlint -color .github/workflows/*.yml
# exit=0
```

Nenhum workflow foi executado durante esta correção. O actionlint é uma verificação estática: ele não comprova disponibilidade de segredos, runners, rede ou serviços externos em tempo de execução.
