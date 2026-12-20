# RELATÓRIO FINAL — SISTEMA DE TOKENS TIPOGRÁFICOS

> Consolidado conforme `docs/padroes/MODELO-RELATORIO-AUDITORIA.md`. Registra a auditoria, a consolidação em quatro fases e as validações executadas. **Não é aprovação independente:** a validação foi feita pelo mesmo agente que acompanhou as mudanças (`AGENTS.md` §61). As correções das fases 1–4 estão no working tree, não commitadas.

---

## 1. Identificação

- **Auditoria:** Conformidade e consolidação dos tokens tipográficos
- **Data:** 20/12/2026 (`America/Sao_Paulo`)
- **Repositório:** LIVRO-CAIXA
- **Branch:** `feat/app-layout-redesign`
- **Commit-base:** `1849e06d`
- **Commit examinado:** `1849e06d` + working tree (fases 1–4 não commitadas)
- **Responsável pela execução:** agente de código (opencode)
- **Estado do working tree:** 9 arquivos modificados (`index.html`, 6 CSS, `sw.js`, `js/18-render-core.js`); nenhum commit criado
- **Ambiente:** Termux/Android aarch64, Node 26.15.0, Chromium 159.0.8154.58, axe-core 4.14.1

---

## 2. Objetivo e escopo

- **Objetivo:** medir a conformidade tipográfica, reduzir a escala a degraus com significado e aplicar os tokens sem regressões visuais não intencionais.
- **Escopo:** `--font-family-ui`, `--font-size-*`, `--font-weight-*`, `--line-height-*` e `--letter-spacing-*`; consumidores em `style/*.css`, `index.html` e estilos inline gerados por JS.
- **Fora do escopo:** contraste de cor completo, legibilidade por medição visual, auditoria independente.
- **Critérios de aprovação:** nenhuma mudança fora das propriedades tipográficas previstas; nenhuma mudança de tamanho nas fases 3 e 4; resíduos zero dos valores consolidados; smoke no navegador sem exceções.

---

## 3. Metodologia

- Leitura estática com `rg` e contagem de declarações por propriedade.
- Substituições mecânicas somente de valores exatos ou do degrau mais próximo, preservando comentários.
- Captura de estilos computados por elemento (CDP, 390×844, dados sintéticos de investimento) antes e depois de cada fase, com diff por caminho de DOM estável.
- Smoke test no Chromium (carregamento das folhas, contagem de regras, render da carteira, troca de fonte).
- `node --check` para JavaScript e conferência de balanceamento de chaves contra o HEAD.

---

## 4. Inventário de evidências

| ID | Fonte | Finalidade | Verificação |
|---|---|---|---|
| E1 | `style/themes.css` | definição das escalas | leitura direta |
| E2 | `style/*.css`, `index.html`, `js/` | contagens de uso e valores crus | `rg` reproduzível |
| E3 | CDP/Chromium | diff de estilos computados por fase | execução local |
| E4 | axe-core 4.14.1 | contraste e A11Y (aba Investimentos) | 20 varreduras |
| E5 | `node --check`, contagem de chaves | integridade dos arquivos | execução local |

Sem artefato persistido com hash; o diff do working tree é a evidência versionável.

---

## 5. Achados e estado final

### 5.1 Conformidade por categoria (estado final)

| Categoria | Total | Via token | Adoção | Escala |
|---|---:|---:|---:|---|
| `font-size` | 981 | 936 | **95,4%** | 10 degraus (9–27px) |
| `font-weight` | 351 | 350 | **99,7%** | 5 (400–800) |
| `line-height` | 224 | 212 | **94,6%** | 5 (1–1,5) |
| `letter-spacing` | 169 | 163 | **96,4%** | 8 (−0,03 a 0,12em) |
| `font-family` | — | 1 token (+8 por `data-font`) | n/a | 1 |

Total: 29 tokens tipográficos (1 família, 10 tamanhos, 5 pesos, 5 line-heights, 8 letter-spacings), todos definidos uma única vez no `:root` global e nenhum redefinido por tema.

### 5.2 Problema original (auditoria em `775f038e`)

- 5,4% de adoção em `font-size`, ~8% em peso e ~4% em line-height; 12 tokens.
- `body` sem tamanho base (herdava 16px do navegador).
- Valores dominantes sem token (`11px`, peso `800`).
- `--font-size-heading` órfão; bloco `body[data-font]` duplicado; shorthand `font` sobrescrevendo `line-height`.

Os 8 commits posteriores do GitLab expandiram a escala e elevaram a adoção a 90,3% / 99,4% / 92,0% antes desta consolidação.

### 5.3 Ressalvas remanescentes

- **Escala de tamanhos**: 10 degraus com intervalo de 1px na faixa pequena (11/12/13) e salto de 4px até 18; é uma escala de trabalho, não modular.
- **Exceções cruas** (45 declarações de `font-size`): 15 × `0` (layout de ícone), 17 × `clamp()` fluido, e casos isolados (`7px`, `8.5px`, `14.5px`, `26px`, `29px`, `32px`, `34px`, `36px`, `42px`, `inherit`).
- **Letter-spacing em px**: 6 declarações absolutas (`0,3px`, `0,6px`, `0,4px`, `−0,2px`).
- **Line-height**: 9 exceções (`normal`, `inherit`, `0`, `26px`, `27px`, `1,12`).
- **Famílias de glifos hardcoded**: `Georgia`, `Arial` e `"Segoe UI Symbol"` para símbolos (`layout.css:139,141`, `features.css:1025`).
- **Nomenclatura invertida**: `--letter-spacing-compact` (−0,03) é mais negativo que `--letter-spacing-tight` (−0,02). Renomear exigiria migração própria; documentado.

---

## 6. Registro de execução das fases

| Fase | Ação | Substituições | Tokens removidos | Elementos alterados | Maior delta |
|---|---|---:|---:|---:|---|
| 1 | Meios-passos raros (9,5/10,5/11,5/12,5) e 8px consolidados | 46 CSS + 1 JS | 5 | 13 de 1778 | 1px |
| 2 | Faixa 14–28 consolidada em 10 degraus | 156 | 3 | 207 de 1778 | 2px |
| 3 | Pesos 650/750/850/900 e line-heights 10→5 | 130 | 9 | 116 de 1778 | 1,8px (lh); 100 (peso) |
| 4 | Letter-spacing 11→8 | 80 | 3 | 569 de 1778 | 0,9px |
| **Total** | | **412 + 1** | **20** | — | — |

- Fases 3 e 4: **zero** mudanças de tamanho de fonte.
- Fase 4: **zero** mudanças fora de `letter-spacing`.
- Fase 1: apenas mudanças de tamanho nas transições 8→9, 10,5→10, 11,5→11, 12,5→12.

---

## 7. Incidente durante a validação

Na primeira passagem da fase 4, o script de substituição deixou o marcador `$3` literal em 5 declarações, corrompendo o CSS (ex.: `letter-spacing:...!important$3font-variant:...`). O diff de estilos computados detectou o sintoma (elementos do menu deixavam de aplicar `letter-spacing:normal`), as 5 ocorrências foram localizadas em `layout.css:825`, `components.css:779` e `features.css:4362,4429,8482`, corrigidas, e a captura foi repetida. O incidente foi causado pelo instrumento de análise, não pelo produto.

---

## 8. Testes e verificações

| ID | Objetivo | Observado | Status |
|---|---|---|---|
| T-01 | Resíduo zero dos valores consolidados | 0 ocorrências | PASS |
| T-02 | Integridade estrutural do CSS | chaves iguais ao HEAD (exceto o desbalanceamento preexistente de `features.css`) | PASS |
| T-03 | Sintaxe JavaScript | `node --check` sem erro | PASS |
| T-04 | Smoke no Chromium | 6 folhas carregadas (51/115/252/48/2126/206 regras), carteira renderiza 2 cards, troca Roboto/Sora funciona, sem exceções | PASS |
| T-05 | Diff de estilos computados por fase | apenas as propriedades previstas | PASS |
| T-06 | Contraste de texto (axe, 2 telas × 10 temas) | 0 violações, 0 incompletos | PASS (escopo limitado) |
| T-07 | E2E Playwright | indisponível no Termux | NOT RUN |
| T-08 | Contraste não-textual das barras da distribuição | 1,63–2,89:1 em vários temas | FAIL (calculado; achado separado da aba Investimentos) |

---

## 9. Consistência e integridade

- Contagens derivadas de comandos reproduzíveis, não estimadas.
- `style/features.css` mantém um `}` a mais que `{` (2418/2419) desde antes da consolidação; nenhuma alteração da diferença.
- Cache atualizado: `?v=` das folhas em `index.html` e `CACHE_NAME = "livro-caixa-shell-v20-121"`.
- Diff do working tree: 9 arquivos, 382 inserções e 402 deleções.

---

## 10. Limitações

- Sem sessão autenticada e sem dados reais; o diff cobre o DOM estático + carteira sintética.
- A suíte E2E não rodou (plataforma Termux); a validação em CI permanece pendente.
- O smoke confirma carregamento e renderização, não cada tela do produto.
- Não há auditoria independente: a aprovação final depende de verificação por terceiro.

---

## 11. Veredito

**APROVADA COM RESSALVAS.** As quatro propriedades tipográficas estão acima de 94% de adoção por token, as escalas foram reduzidas a 10 tamanhos, 5 pesos, 5 line-heights e 8 letter-spacings, e as Fases 3–4 não alteraram tamanhos. As ressalvas são as exceções cruas documentadas, a nomenclatura de tracking e a ausência de validação E2E independente.

---

## 12. Próximos passos

- Revisar as mudanças do working tree e, se aprovado, commitar as fases 1–4.
- Rodar a suíte E2E no CI.
- Decidir sobre as exceções restantes (`clamp()`, `7px`, tracking em px, famílias de glifos) e sobre a renomeação `tight`/`compact`.
- Corrigir o contraste não-textual da distribuição de investimentos (achado separado).

---

## Preservação

Nenhum commit, push ou deploy foi realizado nesta etapa. Instrumentos temporários de análise permanecem fora do repositório (`usr/tmp/opencode/`).
