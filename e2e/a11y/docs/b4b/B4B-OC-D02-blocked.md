# B4B-OC-D02 — BLOCKED

`B4B-OC-D02-path-diff.csv` **NOT PRODUCED**.

Required per-line D02 comparison cannot be produced without raw J1 `CODE-A02R-J1-rule-check-matrix.csv`, raw F `CODE-A02R-F-axe-core-4.14.1-rules-technical.csv`, and official axe-core `v4.14.1` checkout `c3f48c6357ceafa6677492091adbf89a72cad527`. Current `/B4B-OC-RECOVER` contains seven recovered report/map artifacts, not raw J1/F or official checkout. No fake rows, no synthetic lists, no substitute data. Historical `15 check IDs + 6 after generic` vs recovered `15 shared + 10 after`, and historical `16 after references` vs recovered `10`, remain `EM CONFLITO`/`BLOCKED`, not `PASS`.

Actual local rename is separate and verified statically: `e2e/accessibility` -> `e2e/a11y`; `accessibility` contract key is **not** renamed. Historical `e2e/accessibility` references in old Notion/reports remain historical; current `git grep` finds no `e2e/accessibility` or `e2e/accessibility/` path in repo. No `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`.
