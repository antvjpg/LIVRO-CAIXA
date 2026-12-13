# C.O.D.E. PERF — Alpha-01

> **Estado:** registro da primeira entrega do módulo PERF (Alpha-01), em 12/12/2026.
> **Uso:** histórico do que foi entregue, validado e excluído nesta etapa.
> **Precedência:** quando este texto divergir do código atual de `e2e/a11y/performance/` ou da página Notion C.O.D.E. PERF, prevalecem o código e a página.

Registro da primeira entrega do contrato de performance, em 12/12/2026.

## Escopo entregue

Esqueleto de contrato + shape de performance + fake adapter + testes Node,
conforme o roadmap Alpha da página Notion C.O.D.E. PERF:

- `caller.cjs` com `runPerfAlpha01`.
- Core com validação, lifecycle, preservação de evidência parcial e erros
  sanitizados; `executionStatus` derivado apenas das regras do contrato.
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
- **`thresholds`** são validados no request, mas consumidos pelo adapter ou
  pelo relatório, nunca pelo Core: o Core não classifica rápido/lento e os
  thresholds não entram no record.

## Validação executada

```
node --check em todos os .cjs de e2e/a11y/performance/   → PASS (fail-closed, ver relatório da auditoria)
node --test e2e/a11y/performance/tests/                  → PASS (contagem é snapshot; consulte a execução mais recente)
```

Runtime real de navegador: **NOT RUN** neste Alpha (nenhum adapter CDP).

## Limitações e riscos

- Números de performance reais ainda não existem; nenhum resultado deste
  módulo deve ser lido como aprovação de velocidade.
- O gate mínimo não substitui a matriz completa de classificação/destino; é
  uma etapa segura até o registro da policy de performance.
- A página inicial `e2e/a11y/performance/performance.md` permanece onde está;
  o módulo formal é `e2e/a11y/performance/`, conforme a página Notion C.O.D.E. PERF.

## Próximos passos

1. Adapter CDP real reutilizando `e2e/cdp/` (Performance, Tracing, rAF,
   `matchMedia`).
2. Workflow de CI isolado (sintaxe + testes de contrato).
3. Registro da policy de performance, se aprovado.
4. Integração opcional no relatório do C.O.D.E.
