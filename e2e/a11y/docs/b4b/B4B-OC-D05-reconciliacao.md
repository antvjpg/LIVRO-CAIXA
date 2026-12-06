# B4B-OC-D05 — reconciliação de conjuntos

## Escopo e estado

- Baseline: `feat/code-accessibility`, `b3d0e0b975262bb92acc40764277dfb2c6b14237`.
- Fontes: `B4B-metadata-function-map` (cópia recuperada, hash conferente ao manifesto), `B4B-reconciliation-report.md`, `B4B-OC-D05-blocked.md`.
- Estado: `PARCIAL` / `BLOQUEADO`. `B4B-OC-D05-evaluate-set-diff.csv` **NÃO PRODUZIDO**. Nome histórico `B4B-OC-evaluate-set-diff.csv` preservado, sem renomeação.

> **Nota (05/12/2026):** estado histórico. O CSV foi produzido (167 registros, SHA-256 `53a6188c...`); ver `reconciliacao-atual.md`.

## 1. Denominadores separados

| Universo | Valor | Origem | Estado |
|---|---|---|---|
| Soma `check_js_found` no F | `228` | F original (histórico) | `NÃO VERIFICADO` agora |
| Chaves do mapa | `167` | mapa recuperado | **verificado**: `107+10+50` |
| IDs de check referenciados | `113` | J1 | `PARCIAL` |
| `evaluate` distintos nos JSONs oficiais | `102` | checkout oficial (histórico) | `NÃO VERIFICADO` agora |
| `*-evaluate` no mapa | `107` | mapa recuperado | **verificado** |
| `evaluate_ref` distintos no J1 | `96` | J1 | `PARCIAL` |
| `matches` oficiais | `44` | checkout oficial (histórico) | `NÃO VERIFICADO` agora |
| `*-matches` no mapa | `50` | mapa recuperado | **verificado** |
| `after` IDs | `10` | J1 + mapa | **verificado** no mapa |
| Checks oficiais | `121` | checkout oficial (histórico) | `NÃO VERIFICADO` agora |
| Checks oficiais sem regra | `8` | relatório recuperado | `PARCIAL` |

`228` não é `167`, nem `113`, nem `107`: são universos distintos (referências/localizações JS, chaves do mapa, checks referenciados).

## 2. Aritmética verificável

- `167 = 107 + 10 + 50` — **verificado** diretamente no mapa recuperado.
- `107 − 11 = 96` — consistente com o J1 recuperado **se** valerem (a) a lista de 11 evaluate do mapa não referenciados pelo J1 e (b) “evaluate_ref sem implementação no mapa: 0”. É `INFERIDO`, não prova. Não demonstrar `96` a partir de `107−11` sem essas premissas.
- `50 − 44 = 6` — consistente com as 6 chaves `matches` do mapa não usadas como `matches` oficial. `INFERIDO`.
- `107 − 102 = 5` — **NÃO explicado**. Os 11 evaluate não referenciados pelo J1 não são, por si só, prova da diferença de 5.

## 3. Listas do mapa recuperado (verificadas)

`evaluate` (107):

```text
abstractrole-evaluate, accesskeys-evaluate, alt-space-value-evaluate, aria-allowed-attr-elm-evaluate, aria-allowed-attr-evaluate, aria-allowed-role-evaluate, aria-busy-evaluate, aria-conditional-attr-evaluate, aria-conditional-checkbox-attr-evaluate, aria-conditional-radio-attr-evaluate, aria-conditional-row-attr-evaluate, aria-errormessage-evaluate, aria-hidden-body-evaluate, aria-label-evaluate, aria-labelledby-evaluate, aria-level-evaluate, aria-no-deprecated-attr-evaluate, aria-prohibited-attr-evaluate, aria-required-attr-evaluate, aria-required-children-evaluate, aria-required-parent-evaluate, aria-roledescription-evaluate, aria-unsupported-attr-evaluate, aria-valid-attr-evaluate, aria-valid-attr-value-evaluate, attr-non-space-content-evaluate, autocomplete-appropriate-evaluate, autocomplete-valid-evaluate, avoid-inline-spacing-evaluate, braille-label-equivalent-evaluate, braille-roledescription-equivalent-evaluate, caption-evaluate, caption-faked-evaluate, color-contrast-evaluate, css-orientation-lock-evaluate, deprecatedrole-evaluate, dlitem-evaluate, doc-has-title-evaluate, duplicate-id-evaluate, duplicate-img-label-evaluate, exists-evaluate, explicit-evaluate, fallbackrole-evaluate, focusable-content-evaluate, focusable-disabled-evaluate, focusable-element-evaluate, focusable-modal-open-evaluate, focusable-no-name-evaluate, focusable-not-tabbable-evaluate, frame-focusable-content-evaluate, frame-tested-evaluate, has-alt-evaluate, has-descendant-evaluate, has-global-aria-attribute-evaluate, has-lang-evaluate, has-text-content-evaluate, has-widget-role-evaluate, heading-order-evaluate, help-same-as-label-evaluate, hidden-content-evaluate, hidden-explicit-label-evaluate, html5-scope-evaluate, identical-links-same-purpose-evaluate, implicit-evaluate, inline-style-property-evaluate, internal-link-present-evaluate, invalid-children-evaluate, invalidrole-evaluate, is-element-focusable-evaluate, is-on-screen-evaluate, label-content-name-mismatch-evaluate, landmark-is-top-level-evaluate, landmark-is-unique-evaluate, link-in-text-block-evaluate, link-in-text-block-style-evaluate, listitem-evaluate, matches-definition-evaluate, meta-refresh-evaluate, meta-viewport-scale-evaluate, multiple-label-evaluate, no-autoplay-audio-evaluate, no-focusable-content-evaluate, no-implicit-explicit-label-evaluate, non-empty-if-present-evaluate, only-dlitems-evaluate, only-listitems-evaluate, p-as-heading-evaluate, page-no-duplicate-evaluate, presentational-role-evaluate, region-evaluate, same-caption-summary-evaluate, scope-value-evaluate, skip-link-evaluate, structured-dlitems-evaluate, svg-non-empty-title-evaluate, tabindex-evaluate, target-offset-evaluate, target-size-evaluate, td-has-header-evaluate, td-headers-attr-evaluate, th-has-data-cells-evaluate, title-only-evaluate, unique-frame-title-evaluate, unsupportedrole-evaluate, valid-lang-evaluate, valid-scrollable-semantics-evaluate, xml-lang-mismatch-evaluate
```

`matches` (50):

```text
aria-allowed-attr-matches, aria-allowed-role-matches, aria-has-attr-matches, aria-hidden-focus-matches, aria-required-children-matches, aria-required-parent-matches, autocomplete-matches, avoid-inline-spacing-matches, bypass-matches, color-contrast-matches, data-table-large-matches, data-table-matches, duplicate-id-active-matches, duplicate-id-aria-matches, duplicate-id-misc-matches, frame-focusable-content-matches, frame-title-has-text-matches, has-implicit-chromium-role-matches, heading-matches, html-namespace-matches, identical-links-same-purpose-matches, inserted-into-focus-order-matches, is-initiator-matches, is-visible-matches, is-visible-on-screen-matches, label-content-name-mismatch-matches, label-matches, landmark-has-body-context-matches, landmark-unique-matches, layout-table-matches, link-in-text-block-matches, nested-interactive-matches, no-autoplay-audio-matches, no-empty-role-matches, no-explicit-name-required-matches, no-naming-method-matches, no-negative-tabindex-matches, no-role-matches, not-html-matches, object-is-loaded-matches, p-as-heading-matches, presentation-role-conflict-matches, scrollable-region-focusable-matches, skip-link-matches, summary-interactive-matches, svg-namespace-matches, table-or-grid-role-matches, widget-not-inline-matches, window-is-top-matches, xml-lang-mismatch-matches
```

`after` (10): `accesskeys-after`, `duplicate-id-after`, `frame-tested-after`, `has-descendant-after`, `heading-order-after`, `identical-links-same-purpose-after`, `landmark-is-unique-after`, `page-no-duplicate-after`, `region-after`, `unique-frame-title-after`.

`matches` não é check ID; `evaluate` e `after` são implementações de check.

## 4. Listas recuperadas do relatório (não reverificadas)

- `11` evaluate no mapa não referenciados pelo J1: `aria-busy-evaluate`, `aria-conditional-checkbox-attr-evaluate`, `aria-conditional-radio-attr-evaluate`, `aria-conditional-row-attr-evaluate`, `autocomplete-appropriate-evaluate`, `avoid-inline-spacing-evaluate`, `fallbackrole-evaluate`, `help-same-as-label-evaluate`, `matches-definition-evaluate`, `only-dlitems-evaluate`, `only-listitems-evaluate`. Todas existem no mapa (verificado).
- `8` checks oficiais sem regra: `aria-busy`, `autocomplete-appropriate`, `avoid-inline-spacing`, `error-occurred`, `fallbackrole`, `help-same-as-label`, `role-none`, `role-presentation`.
- `6` matches do mapa não oficiais: `is-visible-matches`, `is-visible-on-screen-matches`, `layout-table-matches`, `not-html-matches`, `presentation-role-conflict-matches`, `window-is-top-matches`.

Observação: `5` dos `8` checks sem regra aparecem também na lista de evaluate não referenciados (`aria-busy`, `autocomplete-appropriate`, `avoid-inline-spacing`, `fallbackrole`, `help-same-as-label`). Isso é sobreposição de nomes, não explicação da diferença `102 × 107`.

## 5. O que falta

1. Lista oficial dos `102` evaluate (checkout oficial ou F original).
2. Lista dos `96` evaluate_ref do J1 (J1 original).
3. Lista oficial dos `44` matches.
4. Diff individual `102 × 107` com origem, versão e correspondência.

## 6. Estado

`PARCIAL` / `BLOQUEADO`. Nenhum diff sintético foi criado a partir de totais; nenhuma conversão `not-applicable→PASS`, `unknown→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral` ou `PASS`.

## 7. Atualização com fontes originais recuperadas (05/12/2026)

Fontes: J1 e F originais (hashes conferentes), mapa recuperado e checkout oficial `v4.14.1` validado pelo blob do gerador.

### `evaluate`: 102 oficiais × 107 no mapa — RESOLVIDO

- Todo `evaluate` oficial (`102`) está no mapa; não há oficial ausente.
- `5` implementações existem somente no mapa: `aria-conditional-checkbox-attr-evaluate`, `aria-conditional-radio-attr-evaluate`, `aria-conditional-row-attr-evaluate`, `only-dlitems-evaluate`, `only-listitems-evaluate`.
- `102 + 5 = 107`.

### `matches`: 44 oficiais × 50 no mapa

- Todo `matches` oficial (`44`) está no mapa; `6` só no mapa: `is-visible-matches`, `is-visible-on-screen-matches`, `layout-table-matches`, `not-html-matches`, `presentation-role-conflict-matches`, `window-is-top-matches`.
- `44 + 6 = 50`.

### `after`: 10 oficiais = 10 no mapa

- Nenhuma diferença nos dois sentidos.

### Os 11 evaluate do mapa não referenciados pelo J1

- `5` são exatamente os `5` que não são oficiais;
- `6` são oficiais, mas nenhuma regra do J1 os referencia: `aria-busy-evaluate`, `autocomplete-appropriate-evaluate`, `avoid-inline-spacing-evaluate`, `fallbackrole-evaluate`, `help-same-as-label-evaluate`, `matches-definition-evaluate`.
- Portanto os `11` não explicavam os `5` porque a diferença `102 × 107` é outra: `5` implementações extras no mapa.

### Outras contagens

- F `check_evaluate_refs`: `205` entradas, `96` distintos; igual ao J1 (`205` distintos por regra, `96` distintos).
- `228` é a soma de `check_js_found` por regra no F; não é contagem de implementações únicas (`167` no mapa) nem de checks referenciados (`113`).
- `B4B-OC-D05-evaluate-set-diff.csv` definitivo ainda não foi criado; os dados para produzi-lo agora existem.

## 8. CSV definitivo produzido (05/12/2026)

- **`B4B-OC-D05-evaluate-set-diff.csv`** criado: `167` linhas (`107 evaluate + 10 after + 50 matches`), `element_id` único; SHA-256 `53a6188c37057c73eb18a3f2e8641f323f328a4f5b51d897bca799252a6e5b47`.
- Classificação: `156 AMBOS/RESOLVIDO`, `11 SOMENTE_MAPA/EXPLICADO_MAP_ONLY`, `0 SOMENTE_OFICIAL`.
- Os 11 somente no mapa: 5 evaluate (`aria-conditional-checkbox-attr-evaluate`, `aria-conditional-radio-attr-evaluate`, `aria-conditional-row-attr-evaluate`, `only-dlitems-evaluate`, `only-listitems-evaluate`) e 6 matches (`is-visible-matches`, `is-visible-on-screen-matches`, `layout-table-matches`, `not-html-matches`, `presentation-role-conflict-matches`, `window-is-top-matches`).
- Nome histórico `B4B-OC-evaluate-set-diff.csv` refere-se ao mesmo artefato sob a nomenclatura antiga; nenhum arquivo duplicado foi criado.
- Fonte de versão em cada linha: `axe-core 4.14.1; v4.14.1; c3f48c6357ceafa6677492091adbf89a72cad527`.
