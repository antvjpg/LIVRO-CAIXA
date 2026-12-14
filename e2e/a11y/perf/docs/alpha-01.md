# C.O.D.E. PERF — Alpha-01

> **Estado:** registro da primeira entrega do módulo PERF (Alpha-01), em 12/12/2026.
> **Uso:** histórico do que foi entregue, validado e excluído nesta etapa.
> **Precedência:** quando este texto divergir do código atual de `e2e/a11y/perf/` ou da página Notion C.O.D.E. PERF, prevalecem o código e a página.

Registro da primeira entrega do contrato de performance, em 12/12/2026.

## Escopo entregue

Esqueleto de contrato + shape de performance + fake adapter + testes Node,
conforme o roadmap Alpha da página Notion C.O.D.E. PERF:

- `caller.cjs` com `runPerfAlpha01`.
- Core com validação, preservação de evidência parcial e erros sanitizados;
  `executionStatus` derivado apenas das regras do contrato. `core/lifecycle.cjs`
  existe como máquina de estados, mas **não está conectada ao Core atual**.
- Contrato de request com allowlist de campos, capability `fake`/`cdp`,
  `performanceScope` (`dimensions`, `targets`, `thresholds`) e configuração de
  `reducedMotion`/`sampleIntervalMs`.
- Record canônico minimizado (`toPerfRecord`) com manifesto de minimização
  não enumerável e exportação fail-closed.
- Gate mínimo de publicação (sanitização, identidade do artefato, reviewer e
  owner independentes, validade temporal, digest).
- `adapters/fake-adapter.cjs` para testes sem navegador.
- Testes `node --test` cobrindo caller, Core, request, versões, lifecycle e
  record.

## Exclusões (não entregues no Alpha-01)

- **Adapter CDP real** (`cdp`) e instrumentação em memória no navegador.
  Consequência de cobertura: nenhuma dimensão do shape foi exercitada em
  runtime real; todas as métricas de navegador permanecem `NOT RUN`.
  (Atualização 12/12/2026: o adapter foi implementado depois desta entrega em
  `adapters/cdp-perf-adapter.cjs`; consulte `docs/cdp-adapter.md`.)
- **Policy de performance** no vocabulário compartilhado
  (`e2e/helpers/policy-vocabulary.cjs`): a allowlist de capability do PERF é
  local ao módulo (`fake`, `cdp`) até aprovação do proprietário. Por isso o gate
  do Alpha-01 não aplica a matriz de classificação do A11Y; aceita apenas os
  destinos `memory-only` e `local-private`.
- **Workflow de CI próprio**: os comandos abaixo já são compatíveis com CI.
- Integração no relatório `CODE-relatorio-*.md`.

Observações do contrato:

- **Memória** é dimensão aceita no `performanceScope` (`memory`) e o shape
  admite o campo opcional `performance.memory`; é uma extensão aditiva
  (`CHANGE_CLASSIFICATION` `optional_field` → `additive`) e não foi coletada
  por nenhum adapter ainda.
- **`thresholds`** são validados no request; desde 13/12/2026 o adapter os
  avalia descritivamente em `performance.meta.thresholds` (`limit`, `observed`,
  `available`, `exceeded`) via `core/thresholds.cjs`. Não classificam PASS/FAIL
  e não alteram `executionStatus`.

## Estado vigente (13/12/2026)

O que mudou desde o registro original (histórico preservado acima):

- A suíte `e2e/a11y/perf/tests/*.test.cjs` executa na CI no workflow C.O.D.E.
  A11Y (job de contrato, sem browser) via `npm run code:perf`.
- `performanceScope.targets` restringe as abas interagidas e alvo não resolvido é recusado; `target.kind: 'route'` é recusado no contrato até existir resolução de `reference`.
- INP distingue `exact`/`approximate`/`unavailable`; buffers de observação registram truncamento; o runner diferencia completed/incomplete/rejected/failed por exit code (0/2/3/1).
- `core/lifecycle.cjs` segue sem conexão com o Core.
- Detalhes em `docs/cdp-adapter.md` ("Estado vigente").

## Validação executada

```
node --check em todos os .cjs de e2e/a11y/perf/   → PASS (fail-closed, ver relatório da auditoria)
node --test e2e/a11y/perf/tests/                  → PASS (contagem é snapshot; consulte a execução mais recente)
```

Runtime real de navegador: **NOT RUN** neste Alpha (nenhum adapter CDP).

## Limitações e riscos

- Números de performance reais ainda não existem; nenhum resultado deste
  módulo deve ser lido como aprovação de velocidade.
- O gate mínimo não substitui a matriz completa de classificação/destino; é
  uma etapa segura até o registro da policy de performance.
- A página inicial `e2e/a11y/perf/performance.md` permanece onde está;
  o módulo formal é `e2e/a11y/perf/`, conforme a página Notion C.O.D.E. PERF.

## Próximos passos

1. Adapter CDP real reutilizando `e2e/cdp/` (Performance, Tracing, rAF,
   `matchMedia`).
2. Workflow de CI isolado (sintaxe + testes de contrato).
3. Registro da policy de performance, se aprovado.
4. Integração opcional no relatório do C.O.D.E.


## Validação estrutural do lifecycle (P05, 13/12/2026)

`assertLifecycle` valida o objeto completo antes de qualquer leitura de `history`/`cancellation`: estado próprio conhecido, histórico como cadeia coerente a partir de `received`, entradas com `from`/`to`/`reason`, transições permitidas pela tabela e término no estado atual; `cancellation` só `null` ou objeto com booleanos consistentes e `interruption` (`null` quando pendente, `NOT VERIFIED` quando confirmada). Getters/Proxy hostis e propriedades herdadas são recusados como `invalid_lifecycle`. O módulo continua isolado do Core.


## Validação estrutural estrita (complementar, 13/12/2026)

`assertLifecycle` também rejeita propriedades extras/simbólicas, protótipos personalizados, classes/`Date`, accessors e estruturas de array inválidas nos três níveis; inspeciona descritores sem invocar getters/setters, converte traps reflexivos de Proxy em `invalid_lifecycle` e devolve snapshot imutável. `history` só aceita entradas com `reason` `null`/string. Limitação: um Proxy transparente que exponha exatamente o shape permitido é aceito pelo shape observável; JS não oferece detecção universal confiável de Proxy. O lifecycle continua isolado do Core.
