# C.O.D.E. A11Y — Performance

> **Nota:** esta pasta (`e2e/a11y/perf/`) é a casa do módulo formal de
> performance do C.O.D.E., fonte vigente do contrato PERF (consulte
> `docs/architecture.md`). Nada aqui substitui a documentação de
> `docs/b6/registro-correcoes.md`, que segue vigente para o estado do A11Y.

## Estado atual

> Página inicial de registro de performance do módulo A11Y. Nenhuma medição foi executada ainda; não há `PASS` de performance.

- Última atualização: 12/12/2026.
- Runtime axe/Playwright/Chromium: `NOT RUN` no Termux (incompatibilidade de plataforma); possível apenas em CI.
- Nenhum número desta página substitui `docs/b6/registro-correcoes.md`, que segue como fonte vigente de contagem e estado.

## Objetivo

Registrar, com evidência, o custo operacional do módulo A11Y:

- tempo de execução dos testes unitários (`node --test e2e/a11y/tests/*.test.cjs`);
- tempo de execução do axe por página quando houver runtime real (CI);
- tamanho dos artefatos gerados e do diretório de artefatos;
- consumo de memória durante execuções longas;
- tempo de renderização do relatório derivado (`core/render-report.cjs`).

## Escopo e exclusões

- Escopo: o próprio módulo `e2e/a11y` (Core, Caller, adapters, runtime, testes).
- Fora de escopo: performance do app LIVRO-CAIXA em produção. Esta página não mede nem aprova o app.

## Regras de medição

1. Toda medição deve indicar ambiente, comando exato, data e resultado bruto.
2. Medição não executada é `NOT RUN`; nunca vira `PASS`.
3. "Sem violações" não é aprovação e "rápido" não é aprovação de performance.
4. Comparações exigem o mesmo ambiente, o mesmo comando e o mesmo conjunto de entrada.
5. Resultado esperado nunca é registrado como resultado observado.

## Métricas e como medir

### Testes unitários

```sh
time node --test e2e/a11y/tests/*.test.cjs
```

### Tamanho dos artefatos

```sh
du -sh e2e/a11y
du -sh e2e/a11y/docs
```

### Runtime axe (somente CI, com Chromium real)

```sh
time node e2e/a11y/runtime/run-axe.cjs
```

Resultado no Termux: `NOT RUN` (plataforma sem X11/Playwright).

## Baseline

| Data | Ambiente | Métrica | Valor | Estado |
|---|---|---|---|---|
| — | — | — | — | NOT RUN |

## Limitações conhecidas

- No Termux não há display gráfico nem Playwright; medições de runtime axe ficam `BLOCKED`/`NOT RUN`.
- Comparações entre execuções locais e CI não são válidas sem normalização de ambiente.
- Contagens de testes são snapshots datados: consulte `docs/README.md` e o registro de correções.

## Referências

- `e2e/a11y/docs/README.md`
- `e2e/a11y/docs/architecture.md`
- `e2e/a11y/docs/b6/registro-correcoes.md`
- `e2e/a11y/docs/b7/estado-e-pendencias-2026-12-11.md`


## Retificação vigente — escopo PERF dentro de A11Y (15/12/2026)

PERF é subdomínio da extensão C.O.D.E. A11Y, organizado em `e2e/a11y/perf/`. Esta separação de diretórios e módulos não significa contrato paralelo fora da extensão nem uma oitava fase B.

- Estado: **PARCIAL / EM REVISÃO**; não há PASS global de PERF ou A11Y.
- O lifecycle `core/lifecycle.cjs` permanece testado isoladamente e não está conectado/importado pelo Core PERF atual.
- Pipeline GitLab #34 (`3204586125`, SHA `a0527f3f`) executou somente `a11y-contract` e `worker-tests`; não executou runtime A11Y nem CODE E2E. Não usar esse resultado como evidência de runtime PERF.
- A medição de performance do app LIVRO-CAIXA (componentes, animações e velocidade geral) exige cenário, ambiente, métricas e evidência reproduzíveis; os testes de contrato do módulo não equivalem a essa medição.
- Referência de estado integrada: `e2e/a11y/docs/README.md` e `e2e/a11y/docs/b6/RASTREABILIDADE.md`.
