# Origens das Skills vendorizadas

**Data do snapshot:** 2026-12-08
**Destino:** `.opencode/skills/`

As Skills abaixo foram copiadas integralmente do ambiente global do OpenCode (`~/.agents/skills/`) para este repositório, preservando seus diretórios e arquivos originais. Elas são carregadas pelo mecanismo nativo de Skills do OpenCode; nada foi instalado em `node_modules`.

## Skills globais vendorizadas

| Skill local | Repositório oficial | Caminho no upstream | Licença |
|---|---|---|---|
| `deploy-to-vercel` | https://github.com/vercel-labs/agent-skills | `skills/deploy-to-vercel` | MIT |
| `vercel-cli-with-tokens` | https://github.com/vercel-labs/agent-skills | `skills/vercel-cli-with-tokens` | MIT |
| `vercel-composition-patterns` | https://github.com/vercel-labs/agent-skills | `skills/composition-patterns` | MIT |
| `vercel-optimize` | https://github.com/vercel-labs/agent-skills | `skills/vercel-optimize` | MIT |
| `vercel-react-best-practices` | https://github.com/vercel-labs/agent-skills | `skills/react-best-practices` | MIT |
| `vercel-react-native-skills` | https://github.com/vercel-labs/agent-skills | `skills/react-native-skills` | MIT |
| `vercel-react-view-transitions` | https://github.com/vercel-labs/agent-skills | `skills/react-view-transitions` | MIT |
| `web-design-guidelines` | https://github.com/vercel-labs/agent-skills | `skills/web-design-guidelines` | MIT |
| `writing-guidelines` | https://github.com/vercel-labs/agent-skills | `skills/writing-guidelines` | MIT |
| `reverse-engineer-anything` | https://github.com/morluto/rea | `.agents/skills/reverse-engineer-anything` | MIT |

A licença MIT das Skills da Vercel é declarada no README de `vercel-labs/agent-skills`. O repositório `morluto/rea` contém o texto MIT com `Copyright (c) 2026 morluto`.

## Skills próprias do LIVRO-CAIXA

Já estavam versionadas em `.opencode/skills/` e não foram alteradas por esta importação:

- `anti-ai-ui-review`
- `auditoria`
- `performance`
- `ponytail`

## Regra de atualização

Antes de atualizar uma Skill vendorizada, comparar com o upstream e registrar a diferença. Não sobrescrever uma versão local sem revisar mudanças, e não tratar a cópia local como aprovação de runtime.

## Licença MIT do REA

```text
MIT License

Copyright (c) 2026 morluto

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
