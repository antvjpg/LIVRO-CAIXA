# B4B-OC-D05 — BLOCKED

`B4B-OC-D05-evaluate-set-diff.csv` **NOT PRODUCED**.

> **Nota (05/12/2026):** documento histórico. O CSV foi produzido depois: `B4B-OC-D05-evaluate-set-diff.csv`, 167 registros, SHA-256 `53a6188c...`; ver `reconciliacao-atual.md`. O estado `BLOCKED` abaixo é da época.

Known recovered counts are separate denominators and are not sufficient for a complete set-diff: `228` `check_js_found`, `167` map keys, `113` referenced check IDs, `102` official JSON evaluate IDs, `107` map `*-evaluate`, `96` J1 evaluate IDs, `44` official matches, `50` map `*-matches`, `10` after IDs, `121` official checks, `8` unreferenced checks. Recovered `11` map evaluate not referenced by J1 and `8` official checks not referenced are not individual proof that `102` vs `107` differs by five. `B4B-metadata-function-map` imports cannot be executed without official checkout; raw J1/F and official checkout are absent. No fake set-diff; no `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`.
