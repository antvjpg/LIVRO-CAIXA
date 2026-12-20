# RELATÓRIO TÉCNICO DE AUDITORIA — TOKENS TIPOGRÁFICOS

> Documento preparado conforme `docs/padroes/MODELO-RELATORIO-AUDITORIA.md`. Registra a auditoria de conformidade tipográfica e o lote de correções de tokens aplicado em seguida. Não representa aprovação independente: a validação foi executada pelo próprio agente que implementou as mudanças (`AGENTS.md` §61).

---

## 1. Identificação

- **Auditoria:** Conformidade tipográfica e aplicação do sistema de tokens
- **Data:** 20/12/2026 11:08 (`America/Sao_Paulo`)
- **Repositório:** LIVRO-CAIXA
- **Branch:** `feat/app-layout-redesign`
- **Commit-base:** `775f038e`
- **Commit examinado:** `775f038e` (auditoria) + working tree com correções não commitadas
- **Responsável pela execução:** agente de código (opencode)
- **Estado do working tree:** 10 arquivos modificados, nenhum commit criado
- **Ambiente:** Termux/Android aarch64, Node 26.15.0, Chromium 159.0.8154.58, axe-core 4.14.1

---

## 2. Objetivo e escopo

- **Objetivo:** verificar a conformidade dos tokens tipográficos globais, identificar regras que os sobrescrevem e aplicar a escala existente aos valores exatos, sem alterar a aparência.
- **Escopo:**
  - `--font-family-ui`, `--font-size-*`, `--font-weight-*`, `--line-height-*` definidos em `style/themes.css`;
  - consumidores em `style/base.css`, `style/components.css`, `style/dashboard-chat.css`, `style/features.css`, `style/layout.css`, `index.html` e estilos inline gerados por JavaScript;
  - sobrescritas por `body[data-font]`, shorthand `font`, `rem` e `!important`.
- **Fora do escopo:** contraste de cor completo, legibilidade por medição visual, consolidação visual da escala (mudaria a aparência), auditoria independente.
- **Critérios de aprovação:** nenhuma mudança visual; tokens definidos e efetivamente consumidos; valores migráveis sem resíduo; validação no navegador sem exceções.

---

## 3. Metodologia

- **Estratégia:** leitura estática com `rg`, contagem de declarações, comparação com o HEAD e execução controlada no navegador.
- **Ferramentas:** `rg`, `git diff`, `node --check`, Chromium headless via CDP (`chrome-remote-interface`), axe-core 4.14.1, cálculo de contraste WCAG.
- **Arquivos examinados:** os 6 CSS de `style/`, `index.html`, `sw.js`, `js/18-render-core.js`, `js/24-automation-render.js`, `js/10-state-utils.js`, `js/13-backup.js`, `js/17-sync-persistence.js`, `js/29-invest-movements.js`, `js/99-init.js`.
- **Procedimentos:**
  1. inventário dos tokens e de seus consumidores;
  2. contagem de valores crus por propriedade;
  3. substituição mecânica apenas de valores exatamente iguais aos tokens, com preservação de comentários;
  4. conferência de contagens, balanceamento de chaves e sintaxe;
  5. smoke test no Chromium com dados sintéticos de investimento;
  6. medição do impacto da base tipográfica do `body`.
- **Limitações metodológicas:** sem sessão autenticada; dados sintéticos; suíte Playwright indisponível no Termux.

---

## 4. Inventário de evidências

| ID | Arquivo/fonte | Finalidade | Origem | Integridade | Verificação |
|---|---|---|---|---|---|
| E1 | `style/themes.css` | definição dos tokens | commit `775f038e` | Git | leitura direta |
| E2 | `style/*.css`, `index.html` | contagem de declarações | working tree | Git diff | `rg` reproduzível |
| E3 | CDP/Chromium | comportamento computado | execução local | N/A | smoke test |
| E4 | axe-core 4.14.1 | contraste e A11Y da aba Investimentos | execução local | N/A | 20 varreduras |
| E5 | Cálculo WCAG | contraste não-textual da distribuição | script local | N/A | fórmula de luminância |

Sem artefato persistido com hash nesta auditoria; as evidências são comandos reproduzíveis e o diff do working tree.

---

## 5. Achados

### F-01 — `body` sem tamanho base (NÃO CONFORME)

- **Gravidade:** MÉDIA · **Confiança:** ALTA
- **Localização:** `style/base.css:31-41`
- **Problema observado:** `body` definia família, mas não `font-size`; o texto herdava 16px do navegador, fora da escala.
- **Causa-raiz:** o token `--font-size-body` não era aplicado na raiz textual.
- **Impacto:** 4 elementos de texto herdavam 16px em vez de 13px.
- **Correção aplicada:** `font-size:var(--font-size-body)`.
- **Critério de encerramento:** elementos herdando 16px = 0.

### F-02 — Baixa adoção dos tokens de tamanho (NÃO CONFORME)

- **Gravidade:** MÉDIA · **Confiança:** ALTA
- **Localização:** todos os CSS.
- **Problema observado:** 973 declarações de `font-size`; apenas 53 (5,4%) usavam `var(--font-size-*)`.
- **Correção aplicada:** 1.052 substituições exatas no total (lotes de 554, 281 e 217) + 3 estilos inline em JS.

### F-03/F-04 — Valores dominantes sem token

- **Gravidade:** MÉDIA · **Confiança:** ALTA
- **Problema observado:** `11px` (146) e `font-weight:800` (126) eram os valores mais usados e não existiam na escala.
- **Correção aplicada:** `--font-size-label:11px` e `--font-weight-extrabold:800`.

### F-05 — `--font-size-heading` órfão

- **Gravidade:** INFORMATIVA · **Confiança:** ALTA
- **Problema observado:** `--font-size-heading:27px` tem 0 consumidores.
- **Estado:** não corrigido; remover ou reutilizar é decisão de design.

### F-06 — Bloco `body[data-font]` duplicado

- **Gravidade:** BAIXA · **Confiança:** ALTA
- **Localização:** `style/features.css` (antes 727-734 e 762-769).
- **Correção aplicada:** segunda cópia removida; a primeira permanece e o seletor continua funcional (validado no CDP com Roboto e Sora).

### F-07 — Shorthand `font` sobrescrevendo `line-height`

- **Gravidade:** BAIXA · **Confiança:** ALTA
- **Localização:** `.menu-profile-back` (antes `style/features.css:8276`).
- **Correção aplicada:** propriedades explícitas com `line-height:normal` para preservar o comportamento.

### F-08 — `line-height` quase sem tokens

- **Gravidade:** MÉDIA · **Confiança:** ALTA
- **Problema observado:** adoção inicial de 4%; 70 usos de `1`.
- **Correção aplicada:** tokens `none` (1), `snug` (1.25), `normal` (1.35), `relaxed` (1.45).

### F-09/F-10/F-11 — Itens remanescentes (não corrigidos)

- **F-09:** `letter-spacing` sem tokens; 14 valores distintos e notação duplicada (`.05em` × `0.05em`).
- **F-10:** cauda longa de tamanhos (`14px` 47, `20px` 35, `15px` 34, `8px` 28, `22px` 21, `16px` 21, `17px` 18) sem papel semântico definido.
- **F-11:** pesos `750` (20), `650` (12), `850` (5), `900` (3) fora da escala; 2 usos de `rem`; `--font-size-heading` órfão.
- **Motivo:** exigem decisão de design; tokenizar cada valor arbitrário não é uma escala.

---

## 6. Testes e verificações

| ID | Objetivo | Procedimento | Esperado | Observado | Status |
|---|---|---|---|---|---|
| T-01 | Resíduo zero dos valores migrados | `rg` por valor cru após a migração | 0 ocorrências | 0 | PASS |
| T-02 | Integridade estrutural do CSS | contagem de `{`/`}` vs HEAD | mesma contagem | igual em todos, exceto `features.css` (−8 pares, já desbalanceado no HEAD) | PASS |
| T-03 | Sintaxe JavaScript | `node --check` em `18-render-core.js` e `24-automation-render.js` | sem erro | sem erro | PASS |
| T-04 | Smoke no navegador | CDP 390×844, render de investimentos sintéticos | folhas carregadas, sem exceção, seletor de fonte ativo | 9 folhas; `features.css` 2126 regras; 2 cards; Roboto/Sora aplicados | PASS |
| T-05 | Impacto do `font-size` do `body` | CDP, contagem por tamanho computado | apenas herdeiros mudam | 16px: 4 → 0; 13px: 52 → 56 | PASS |
| T-06 | Contraste de texto | axe-core, 2 telas × 10 temas | sem violação | 0 violações, 0 incompletos | PASS (escopo limitado) |
| T-07 | E2E de investimentos | Playwright | execução | indisponível no Termux | NOT RUN |
| T-08 | Contraste não-textual das barras | cálculo WCAG contra `--paper-2` | ≥ 3:1 | 1,63–2,89:1 em vários temas | FAIL |

---

## 7. Consistência e integridade

- **Contagens:** adoção final medida por comando, não estimada: `font-size` 669/975 (68,6%), `font-weight` 308/350 (88,0%), `line-height` 147/222 (66,2%).
- **Divergências:** `style/features.css` possui um `}` a mais que `{` tanto no HEAD quanto no estado atual (2426/2427 → 2418/2419); a diferença é preexistente e não foi introduzida pelas correções.
- **Hashes:** N/A (nenhum artefato persistido).
- **Manifestos:** N/A.
- **Logs:** N/A.
- **Verificações independentes:** N/A. As verificações foram executadas pelo mesmo agente que implementou as mudanças.

---

## 8. Limitações e incertezas

- **Itens não verificados:** todos os estados autenticados com dados reais; telas dinâmicas não presentes no DOM estático.
- **Testes bloqueados:** E2E Playwright (`BLOCKED` por plataforma).
- **Testes não executados:** T-07.
- **Incertezas:** contagens estáticas incluem regras de estados ocultos e modais; o contraste não-textual é calculado, não medido por ferramenta.
- **Dependências externas:** nenhuma para os testes executados.

---

## 9. Veredito

- **Veredito da auditoria (estado em `775f038e`):** REPROVADA.
- **Estado após as correções:** parcialmente corrigido, com ressalvas. A conformidade subiu de 5,4% para 68,6% (`font-size`), de ~8% para 88,0% (`font-weight`) e de ~4% para 66,2% (`line-height`), sem mudança visual observada.
- **Fundamentação:** a escala ainda não cobre a cauda longa, `letter-spacing` não tem tokens e `--font-size-heading` segue órfão.
- **Critérios atendidos:** migração exata sem resíduo; base do `body` corrigida; sobrescritas estruturais removidas; smoke sem exceções.
- **Critérios não atendidos:** conformidade plena; validação E2E; contraste não-textual.
- **Condições para nova avaliação:** definir a escala final, corrigir F-09/F-10/F-11 e rodar a suíte E2E no CI.

---

## 10. Próximos passos

- **Correções necessárias:** decisão de escala para a cauda longa; tokens de `letter-spacing`; remoção ou uso de `--font-size-heading`; correção do contraste das barras da distribuição (INV-02 da auditoria de Investimentos).
- **Evidências adicionais:** execução E2E no CI; revisão visual em 320/390/1280 e nos 10 temas.
- **Próxima etapa autorizada:** revisão pelo usuário e, se aprovado, commit das 10 alterações pendentes (`index.html`, 6 CSS, `sw.js`, 2 JS).

---

## Preservação

Nenhum commit, push ou deploy foi realizado. O working tree contém 10 arquivos modificados e este relatório como arquivo novo não rastreado. Instrumentos temporários de análise foram mantidos fora do repositório (`usr/tmp/opencode/`).


---

## 11. Reavaliação após correções — 20/12/2026

**Commits de correção:** `a7f6e37c` e `0fe49a02` (branch `feat/app-layout-redesign`).

### Itens 1–6

- **1. HTML:** os quatro estilos tipográficos literais identificados no HTML foram transferidos para classes CSS. Os estilos inline restantes já utilizam tokens ou controlam propriedades não tipográficas.
- **2. JavaScript dinâmico:** toast e modal de confirmação passaram a usar classes CSS; não restaram declarações tipográficas inline nesses componentes.
- **3. CSS:** valores recorrentes de tamanho, peso, entrelinha e espaçamento entre letras foram migrados para tokens com valores numéricos equivalentes. Valores únicos, escalas fluidas (`clamp()`) e tamanhos de ícones/símbolos foram preservados quando não havia ganho claro em criar outro token. A migração não declara resíduo zero para toda declaração numérica.
- **4. Chart.js:** os tamanhos de ticks consultam os tokens CSS em runtime por `getTypographyTokenSize()`, com fallback numérico para resiliência. A escala móvel de 8px foi preservada com token próprio.
- **5. Letter-spacing:** criada uma escala semântica para os valores recorrentes. Valores especiais e raros permanecem literais por decisão de preservação visual.
- **6. Token `--font-size-heading`:** a revisão do código encontrou um consumidor em `style/components.css` (título de destaque); o token foi mantido e validado, corrigindo a conclusão incorreta do inventário anterior.

### Revisão estática

- Classes HTML/JS e seletores CSS foram conferidos no diff.
- Os tokens novos mantêm os mesmos valores numéricos dos estilos que substituem; não foi intencionada alteração visual.
- As declarações inline de tipografia dos componentes dinâmicos foram removidas.
- Os valores numéricos não recorrentes, regras fluidas e tamanhos de glifos continuam sendo exceções documentadas, não violações automaticamente convertidas.

### Limitações de validação

- A revisão foi estática, baseada no diff e no consumo dos tokens.
- Playwright/E2E e inspeção visual em navegador não foram executados nesta etapa.
- O teste de contraste não-textual das barras da distribuição continua fora deste lote; permanece como pendência da auditoria de contraste, não como bloqueio da migração de tokens.
- Esta revisão não substitui uma revisão independente por outro agente.

**Estado:** itens 1, 2, 4, 5 e 6 concluídos; item 3 concluído para valores recorrentes e semanticamente agrupáveis, com exceções preservadas. A validação visual/E2E permanece pendente.


---

## 12. Auditoria complementar dos gráficos — 20/12/2026

A inspeção posterior aos itens 1–6 identificou configurações Chart.js que não estavam cobertas pela primeira migração:

- `js/20-dashboard.js`: gráficos do Início ainda definiam tamanhos 10/11 diretamente e passavam `var(--font-family-ui)` como string literal para o canvas.
- `js/21-ai-features.js`: gráfico do calculador de juros compostos mantinha tamanhos 10/11 fixos e não recebia a família tipográfica selecionada.
- `js/18-render-core.js`: os tamanhos já consultavam tokens, mas as fontes dos ticks não explicitavam a família da UI.

### Correções aplicadas

- Os tamanhos dos ticks e legendas passaram a ler `--font-size-caption` e `--font-size-label`.
- Os pesos configurados nos gráficos do Início passaram a ler `--font-weight-medium` e `--font-weight-semibold`.
- A família tipográfica é obtida por `getComputedStyle(document.body).fontFamily`, que retorna a família efetiva em vez de transmitir a expressão CSS `var(...)` ao Chart.js.
- As configurações dos gráficos centrais, do Início e do calculador de juros compostos agora seguem a preferência global da aplicação.

### Revisão estática complementar

- Busca por tamanhos literais de 8, 9, 10, 11, 12, 14 e 16 nas configurações Chart.js consultadas não retornou ocorrências.
- Nenhuma alteração de dados, séries, cores, dimensões ou lógica de cálculo dos gráficos foi intencionada.
- A validação de sintaxe e execução em navegador será confirmada pelo pipeline da branch.

**Estado:** correção de família e escala tipográfica nos gráficos aplicada; validação automatizada ainda em execução.
