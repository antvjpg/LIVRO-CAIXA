# Contrato dos núcleos CDP (C.4 / R2.6)

## Regras

1. Núcleos em `cores/<revisão>/` são **evidência congelada**: nunca editar, consolidar ou remover. Cada um é pinado por SHA em `e2e/scripts/run-c4-r26.cjs`.
2. O motor canônico para **novas revisões** é `cores/lib/cdp-engine.cjs`; `cores/atual/c4-v05-b-atual-core.cjs` apenas o reexporta. Correções e capacidades novas entram no `lib` uma única vez.
3. Toda mudança no `lib` exige `node --test e2e/cdp/tests/core-contract.test.cjs`.
4. Cada revisão tem uma responsabilidade própria (delta). A responsabilidade compartilhada é o motor acumulado; a distinta é o delta.

## Responsabilidade por núcleo

| Núcleo | API de sessão | Delta (responsabilidade) |
|---|---:|---|
| `r2-5-6` | 17 | motor CDP base |
| `r2-6` | 17 | resolução de cascata (especificidade/origem/importância) |
| `r2-6-6` | 17 | refino de especificidade para pseudo-elementos |
| `a01` | 17 | canonização de valor + proveniência |
| `a01b` | 17 | resolução estrita de proveniência |
| `aud` | 22 | `ruleSpecificity`, `analyzeSelectorSyntax`, `specificityFromSelector`, `inheritanceProvider`, `cascadeLimitations` |
| `aud-b` | 24 | `normalizeCdpIdentity`, `avaliarLimitacoes` |
| `aud-c` | 26 | `readImportance`, `originRank` |
| `atual`/`lib` | 26 | equivalente ao `aud-c`; base para novas revisões |

## Consumidores (runner)

`CORE` (r2-6) · `CORE_266` (r2-6-6) · `CORE_A01` · `CORE_A01B` (A-02/A-03) · `CORE_R266AUD` · `CORE_R266AUDB` · `CORE_R266AUDC` (AUD-C e D).
