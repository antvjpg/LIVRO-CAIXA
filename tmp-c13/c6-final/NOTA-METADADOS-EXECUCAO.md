# Nota sobre metadados da run consolidada do C.O.D.E.

Esta nota preserva os metadados originais gerados pelo C.O.D.E. e registra apenas o que foi possível reconstruir sem inventar valores.

## Metadados gerados (não alterados)

`tmp-c13/c6-final/last-run-meta.json` registra:

```json
{
  "mode": "UNKNOWN",
  "branch": "unknown",
  "sha": "unknown",
  "runId": "unknown",
  "date": "2026-11-28",
  "pass": 83,
  "fail": 0,
  "blocked": 0,
  "skipped": 0,
  "flaky": 0
}
```

`tmp-c13/c6-final/CODE-relatorio-2026-11-28.md` registra:

- início: `2026-11-28 21:05:26 UTC`;
- fim: `2026-11-28 21:30:26 UTC`;
- duração: `25m00s`;
- run mascarada: `local-…e86c`;
- identidade QA: efêmera, criada e excluída;
- limpeza Firestore: 17 documentos;
- `PASS=83 FAIL=0 BLOCKED=0 SKIPPED=0 FLAKY=0`.

## Contexto reconstruído do Git

Fatos observados:

- HEAD durante a preparação e no início da execução: `805ba5d` (`docs(c6): corrige SHAs e foco no relatorio C6-09`), commit de `2026-11-28T16:45:27-03:00`.
- As correções de infraestrutura/teste necessárias para a run foram aplicadas na árvore de trabalho após esse commit.
- Essas correções foram publicadas em `84ede85` (`fix(c6): executa CODE e corrige testes da Inicio`), commit de `2026-11-28T21:01:45-03:00` (`2026-11-29T00:01:45Z`).
- O fim da run (`21:30:26 UTC`) ocorreu antes da publicação de `84ede85` (`00:01:45Z` de 29/11).

## Conclusão sobre o SHA executado

Não é possível afirmar, com metadado gerado pelo C.O.D.E., que a run foi executada exatamente sobre o commit `84ede85`. O que se pode afirmar com evidência:

- a run foi executada sobre o estado de trabalho baseado em `805ba5d` + correções de teste/infraestrutura não commitadas naquele instante;
- esse mesmo conjunto de correções foi posteriormente publicado como `84ede85`;
- nenhuma alteração funcional de produção foi feita entre a execução e o commit.

Portanto, o resultado `83/83 PASS` é válido para o conteúdo publicado em `84ede85`, mas o SHA exato da árvore executada permanece **não registrado pelo harness** e não foi inventado nesta nota.
