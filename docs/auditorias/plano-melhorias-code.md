> **Recorte histórico:** este documento registra o estado na data original. Afirmações de que o adapter A11Y não existia foram superadas pelo runtime real em `e2e/a11y/adapters/axe-adapter.cjs`; o estado vigente está em `e2e/a11y/docs/b7/` e no registro da B6 no Notion. Conteúdo original preservado.

# Melhorias do C.O.D.E. E2E

**Data:** 2026-12-08  
**Branch:** `feat/code-accessibility`  
**HEAD na análise:** `1a1d7bb2 feat(cdp): share protocol core and parameterize visual scripts`  
**Natureza:** análise e plano; nenhuma alteração funcional foi feita neste documento.

## Estado atual resumido

- Há trabalho CDP/visual não commitado em `e2e/cdp/` e `e2e/livro-caixa/visual/`.
- O cache do CODE está com edição parcial em `.github/workflows/code-e2e.yml`: o SHA foi adicionado ao comentário e ao restore, mas a decisão ainda compara `runId` e a chave de save não está alinhada.
- A estrutura E2E já separa `livro-caixa/`, `cdp/`, `a11y/` e infraestrutura compartilhada.
- O CDP já expõe `Accessibility` e `Log`, mas o A11Y ainda não possui adapter real que consuma esses dados.

## P0 — correção e segurança

| Melhoria | Motivo |
|---|---|
| Concluir ou reverter atomicamente a edição parcial do cache em `.github/workflows/code-e2e.yml` | O arquivo está num estado intermediário e pode induzir a conclusão errada sobre o cache. |
| Reutilizar `--last-failed` somente com mesmo SHA, branch e lockfile | Em commit diferente, os testes que passaram podem ter regredido; pular sua execução esconderia a regressão. |
| Sempre regravar `last-run-meta.json` no final da run | Hoje o metadado restaurado pode permanecer com dados da run anterior. |
| Registrar de verdade `blocked`, `flaky`, `skipped`, `complete` e estado de cleanup no metadado | Hoje esses campos não são preenchidos no save, então as guardas tendem a lê-los como zero. |
| Restringir `worker.yml` a deploy de produção somente em `main` ou environment com aprovação | `workflow_dispatch` pode fazer deploy de produção a partir de qualquer branch. |
| (Histórico/não aplicável no estado atual) Restringir `pages.yml` a `main` ou ambiente protegido e não publicar `path: '.'` | Workflow `pages.yml` foi removido posteriormente (estado observado em 27/12/2026; publicar `path: '.'` era risco). Confirmar configuração atual de publicação antes de criar workflow novo. |
| Fixar versões de ferramentas nos workflows | `npm install -g firebase-tools` e `npx wrangler@4` não são pinados; há risco de supply chain e mudança inesperada. |

## P1 — testes e desempenho

| Melhoria | Motivo |
|---|---|
| Separar job rápido (sintaxe, oráculos, segurança, A11Y de contrato) de job E2E com navegador | Falhas rápidas deixam de esperar instalação do Chromium e suítes completas. |
| Adicionar `concurrency` por branch/run | Evita duas runs disputando estado QA, cache e relatórios. |
| Cachear binários do Playwright/Chromium por versão, se o cache compensar o tamanho | A instalação do Chromium é uma das etapas mais lentas. |
| Corrigir `run-code.cjs` para tratar CLI ausente explicitamente como `127` | Hoje um módulo ausente pode virar exit `1` do Node em vez de comando indisponível. |
| Usar `process.execPath` também para os diagnósticos | Consistência com a invocação direta do Playwright e independência do PATH. |
| Reconciliar projetos Playwright órfãos | `lia` existe em `playwright.config.cjs:80` sem diretório; `cartoes/` e `integracao/` existem sem projeto correspondente. Decidir com evidência, sem apagar por conveniência. |

## P2 — CDP e A11Y

| Melhoria | Motivo |
|---|---|
| Consolidar primeiro o trabalho CDP não commitado | O estado atual já adiciona `Accessibility`, `Log`, protocolo compartilhado e testes; não convém criar outra camada paralela. |
| Conectar `Accessibility.getFullAXTree` ao adapter real do A11Y | O CDP já expõe o dado bruto, mas o A11Y ainda só tem contrato e fake adapter. |
| Expor `Target`, `Network`, `Tracing`, `Performance`, `Memory`, `HeapProfiler` e permissões de forma incremental | São lacunas CDP conhecidas; cada domínio precisa de ownership, testes e limites explícitos. |
| Padronizar `artifactDir` sem depender do `cwd` | `cdp-client.mjs` usa `process.cwd()`; rodar fora da raiz pode gravar artefatos no lugar errado. |
| Adicionar teste de integração real do adapter A11Y apenas em CI/Linux | Playwright não roda no Android; Termux não pode ser declarado suportado sem teste. |
| Reaproveitar do visual apenas browser launch, servidor, abertura de painéis e evidências | As asserções visuais medem geometria, não semântica A11Y. |

## P3 — documentação e higiene

| Melhoria | Motivo |
|---|---|
| Atualizar contagens desatualizadas | `e2e/README.md` cita segurança 89 e wrapper 37; a execução atual deu 94 e 42. O A11Y documenta 110, mas a suíte atual tem 160; oráculos somam 149. |
| Atualizar referências ativas à estrutura E2E | `AGENTS.md`, `.opencode/skills/auditoria/SKILL.md`, `README.md` raiz e `docs/padroes/GUIA-EXECUCAO-CODE-LOCAL-TERMUX.md` ainda citam `e2e/visual`, `e2e/smoke`, `e2e/auth` etc. |
| Adicionar uma retificação única para documentos históricos | Relatórios antigos e manifestos congelados devem manter caminhos antigos; uma nota de migração evita reescrita indiscriminada. |
| Planejar retenção de `tmp-c13` e das capturas visuais | São 135 MB de evidência histórica e centenas de PNGs; devem ser arquivados ou migrados para artefatos/Git LFS em tarefa dedicada. |
| Documentar no `e2e/README.md` o significado de `FULL` vs `LAST-FAILED` | Cache hit não é aprovação total. |
| Remover ou arquivar planos concorrentes não rastreados após consolidação | Há `plano-melhorias-cache-code.md`, `plano-melhorias-visual-e2e.md` e `extracao-helpers-visual-a11y.md`; decidir quais são permanentes. |

## Sequência recomendada

1. Consolidar o trabalho CDP atual.
2. Fechar a correção do cache e adicionar testes de decisão.
3. Proteger `worker`/`pages` contra deploy manual de branch.
4. Atualizar referências e contagens.
5. Só então implementar o adapter A11Y real.

## O que não fazer agora

- Não reutilizar `last-failed` entre commits diferentes.
- Não remover o projeto `lia` sem verificar histórico e consumidores. **Atualização factual (27/12/2026):** a LIA/IA foi removida do produto em nov/2026; confirmar se o projeto/config Playwright ainda existe antes de agir.
- Não publicar o repositório inteiro no GitHub Pages. (Observação 27/12/2026: `pages.yml` removido; confirmar estado atual de publicação.)
- Não apagar evidências históricas sem plano de arquivamento.

## Limitações

As contagens e caminhos acima refletem o momento desta análise. O trabalho concorrente em CDP/visual pode alterar arquivos e nomes depois deste registro.
