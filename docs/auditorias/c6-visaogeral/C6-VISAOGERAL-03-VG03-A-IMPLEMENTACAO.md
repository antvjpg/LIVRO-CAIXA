# C6-VISAOGERAL-03 — VG03-A — Relatório de implementação

> **Nota histórica (2026-11-28/29, recorte C6 Visão Geral):** `Visão Geral`/`#viewDashboard`/`#viewDash` referem-se ao estado da época; confirmar nomenclatura/estrutura atual antes de reutilizar (AGENTS.md §2/§45).

**Identificação da tarefa e da versão-base**

- Tarefa: `C6-VISAOGERAL-03 — VG03-A — Visão Geral: refinamento progressivo da composição`.
- Branch: `feat/app-layout-redesign`.
- HEAD no início e ao final: `2133653a0af885db8dd31d4d7761dbff9f6193f6`.
- Commits de evidência-base: `d2a7705da14092ac9dd6389e52402e42715c8662`, `2133653a0af885db8dd31d4d7761dbff9f6193f6`.
- Data: 29/11/2026.
- Status: implementação local entregue para auditoria independente; sem commit, push, deploy, merge, Notion ou C.O.D.E. consolidado.

**Objetivo, escopo e exclusões**

- Objetivo: refinar a composição da Visão Geral (`#viewDashboard`) por refinamento progressivo, preservando identidade, componentes, organização funcional e regras financeiras.
- Escopo permitido:
  - filtros compartilhados, mas somente no contexto `body[data-tab="dashboard"]`;
  - hierarquia de Saúde Financeira e métricas;
  - agrupamento e divisórias dos blocos existentes;
  - integração visual do próximo pagamento;
  - tipografia, superfícies e espaçamento em `#viewDashboard`.
- Exclusões mantidas:
  - nenhuma alteração em `#viewDash`, no Dashboard analítico ou em filtros exclusivos do Dashboard;
  - nenhuma alteração em `#viewInicio`, em `renderAdvancedDashboard()` compartilhado, em componentes/eventos/lógica da Início;
  - nenhuma alteração em autenticação, Firebase, navegação global, arquitetura ou framework;
  - nenhuma alteração em fórmulas, pesos, limites, classificações, escopo de filtros, saúde, reserva, fluxo, patrimônio ou estados insuficientes;
  - nenhuma alteração no FAB/navegação inferior (VG03-B);
  - nenhum commit, push, merge, release, deploy ou atualização do Notion.

**Inspeção inicial e dependências**

- `git status --short` no início: limpo.
- `git rev-parse HEAD`: `2133653a0af885db8dd31d4d7761dbff9f6193f6`.
- Direção visual lida: `docs/design-system/DIRECAO-VISUAL-PRINCIPIOS.md`.
- Evidências lidas:
  - `docs/auditorias/c6-visaogeral/C6-VISAOGERAL-01-INVENTARIO-FRONTEIRA.md`;
  - `docs/auditorias/c6-visaogeral/C6-VISAOGERAL-02-IMPLEMENTACAO.md`;
  - `tmp-c13/c6-vg03/INDICE-CAPTURAS-ROLAGEM.md`;
  - `tmp-c13/c6-vg03/manifest-rolagem.json`;
  - capturas reais de mobile/desktop, claro/escuro, topo/meio/fundo.
- Implementação inspecionada:
  - `index.html:294-320` — `#dashFilterShell` compartilhado;
  - `index.html:328-331` — `#viewDashboard`, `#advancedDashboard`, `#dashboardNextPayment`;
  - `index.html:482-501` — `#viewInicio`, área protegida;
  - `js/20-dashboard.js:204-235` — próximo pagamento e gravação do host da Início;
  - `js/20-dashboard.js:257` — composição da Visão Geral;
  - `style/dashboard-chat.css:27-159` — barra de filtros;
  - `style/dashboard-chat.css:935-970` — chrome externo do `#dashboardNextPayment`;
  - `style/features.css:877,1024,5182-5200,5602-5615,7652-7660` — estilos base e isolamentos existentes.
- Infraestrutura reutilizada:
  - servidor local `http://127.0.0.1:8000/index.html`;
  - Chromium headless com CDP e `chrome-remote-interface`;
  - fixture sintética idêntica à coleta anterior;
  - coletor temporário fora do repositório, derivado de `/data/data/com.termux/files/usr/tmp/opencode/captura-vg03.mjs`.
- Nenhum harness, dependência ou estrutura paralela foi criada dentro do repositório.

**Inventário curto antes de editar**

| Elemento | Implementação atual | Problema visual comprovado | Ponto de extensão proposto | Risco em outras telas |
|---|---|---|---|---|
| Barra de filtros | `#dashFilterShell .dash-filter-bar`, compartilhada | Ocupação vertical alta no mobile; label “Conta” em linha própria | Override em `body[data-tab="dashboard"]` dentro de `@media(max-width:680px)` | Alto se não escopado; isolado por `data-tab="dashboard"` |
| Saúde Financeira | `.dashboard-health-card` em `#viewDashboard` | `strong` 12px e detalhe 10px; dado principal não priorizado | Override apenas `#viewDashboard .dashboard-health-card ...` | Nenhum direto; classe também existe na Início, mas o seletor é escopado |
| Métricas principais | `.dashboard-metrics small/strong` | Rótulos 9px e valores 12px | Override apenas `#viewDashboard .dashboard-metrics ...` | Nenhum direto |
| Divisórias | `.dashboard-trend`, `.dashboard-flow-chart`, `.dashboard-footnote`, `.dashboard-commitments`, `.dashboard-alerts` | Muitas linhas tracejadas repetidas no mesmo card | Remover divisórias redundantes e manter uma transição antes de compromissos | Nenhum direto com escopo `#viewDashboard` |
| Próximo pagamento | `#dashboardNextPayment .next-pay-inner` | Card externo com sombra e conteúdo centralizado, desconectado do acompanhamento | Override apenas `#viewDashboard #dashboardNextPayment ...` | Nenhum; `#viewInicio` não é selecionado |
| FAB | `#fabAdd` | Fora do bloco VG03-A | Não alterado | Remetido a VG03-B |

**Diagnóstico dos problemas**

- VG03-01 confirmado: no baseline mobile, `maxScroll` da Visão Geral era `1239 px`; a barra de filtros ocupava aproximadamente 235 px CSS na primeira dobra.
- VG03-02 confirmado: Saúde Financeira e métricas usavam tipografia menor que os títulos de bloco e dividiam espaço com textos auxiliares de 9–10 px.
- VG03-05 confirmado: `#dashboardNextPayment` aparecia como superfície separada, centralizada, com sombra e raio próprios.
- VG03-07 confirmado: rótulos de métricas, avisos, compromissos e notas usavam 9–10 px sem consistência com a escala semântica.
- VG03-08 confirmado: tema Oliva claro/escuro mantinha a paleta, mas a repetição de divisórias e superfícies achatava a hierarquia.
- VG03-09 confirmado: mobile e desktop apresentavam a mesma sequência; a rolagem era maior no mobile.
- VG03-06 (FAB) foi observado, mas não tratado neste bloco.

**Implementação e justificativas**

Arquivo alterado: `style/dashboard-chat.css`.

Antes: o arquivo terminava em:

```css
#viewReceivables .bill-status.overdue{
  background:color-mix(in srgb,var(--danger) 12%,var(--surface));
  color:var(--danger);
}
```

Depois: foi acrescentado o bloco abaixo, sem modificar regras anteriores:

```css
#viewDashboard .dashboard-health-card strong{
  font-size:var(--font-size-body);
}
#viewDashboard .dashboard-health-card small{
  font-size:var(--font-size-small);
}
#viewDashboard .dashboard-metrics small{
  font-size:var(--font-size-caption);
}
#viewDashboard .dashboard-metrics strong{
  font-size:var(--font-size-body);
}
#viewDashboard .dashboard-section-heading strong{
  font-size:var(--font-size-body);
}
#viewDashboard .dashboard-commitment-row strong{
  font-size:var(--font-size-small);
}
#viewDashboard .dashboard-section-heading span,
#viewDashboard .dashboard-commitment-row span,
#viewDashboard .dashboard-alert-row strong,
#viewDashboard .dashboard-alert-row small,
#viewDashboard .dashboard-trend-head span,
#viewDashboard .dashboard-explainer,
#viewDashboard .dashboard-footnote{
  font-size:var(--font-size-caption);
}
#viewDashboard .dashboard-trend,
#viewDashboard .dashboard-flow-chart{
  margin-top:16px;
  border-top:0;
}
#viewDashboard .dashboard-footnote{
  margin-top:14px;
  padding-top:0;
  border-top:0;
}
#viewDashboard .dashboard-budgets{
  margin-top:18px;
  padding-top:0;
  border-top:0;
}
#viewDashboard .dashboard-commitments{
  margin-top:20px;
  padding-top:14px;
  border-top:1px solid var(--line);
}
#viewDashboard .dashboard-alerts{
  margin-top:18px;
  padding-top:0;
  border-top:0;
}
#viewDashboard #dashboardNextPayment .next-pay-inner{
  padding:12px 14px;
  border:1px solid var(--line);
  border-radius:var(--radius-md);
  background:var(--paper);
  box-shadow:none;
  text-align:left;
}
@media (max-width:680px){
  body[data-tab="dashboard"] #dashFilterShell #dashFilterBar{
    gap:8px 10px;
    margin-bottom:10px;
    padding:9px 10px;
  }
  body[data-tab="dashboard"] #dashFilterShell .dash-filter-field{
    gap:4px;
  }
  body[data-tab="dashboard"] #dashFilterShell .dash-filter-field:nth-child(2){
    display:grid;
    grid-template-columns:auto minmax(0,1fr);
    align-items:center;
    gap:8px;
    flex:1 1 100%;
  }
  body[data-tab="dashboard"] #dashFilterShell .dash-filter-check{
    font-size:var(--font-size-caption);
  }
  body[data-tab="dashboard"] #dashFilterShell .dash-filter-range{
    font-size:9px;
    padding:4px 8px;
  }
}
```

Justificativas por critério:

- **VG03-01**: padding, margem e gaps da barra reduzidos no mobile; “Conta” passa a compartilhar a linha com o `select`; nenhum controle foi removido ou oculto.
- **VG03-02**: Saúde Financeira, valores das métricas e cabeçalhos de seção passam a usar `--font-size-body` / `--font-size-small`; apoios usam `--font-size-caption`.
- **VG03-05**: o próximo pagamento continua no mesmo host e com os mesmos dados/ações, mas deixa de competir com o card principal: superfície de apoio, sem sombra e alinhamento à esquerda.
- **VG03-07**: textos auxiliares passam a seguir a escala semântica existente.
- **VG03-08**: divisórias tracejadas redundantes removidas; resta uma transição sólida antes de “Próximos compromissos”; nenhuma cor fixa foi introduzida.
- **VG03-09**: componentes mantidos em mobile e desktop; o próprio refinamento reduziu a rolagem total.
- **VG03-10 / VG03-11**: nenhum seletor `#viewInicio`, nenhum JS e nenhum cálculo foram alterados.

**Arquivos alterados, criados e removidos**

- Alterado no repositório:
  - `style/dashboard-chat.css` — 85 linhas acrescentadas; 0 remoções.
- Criados no repositório como evidência:
  - `tmp-c13/c6-vg03/capturas-vg03-a-depois/01..12-*.png`;
  - `tmp-c13/c6-vg03/manifest-vg03-a-depois.json`;
  - `tmp-c13/c6-vg03/INDICE-VG03-A-DEPOIS.md`;
  - `docs/auditorias/c6-visaogeral/C6-VISAOGERAL-03-VG03-A-IMPLEMENTACAO.md`.
- Criados fora do repositório:
  - `/data/data/com.termux/files/usr/tmp/opencode/captura-vg03-a-depois.mjs`;
  - `/data/data/com.termux/files/usr/tmp/opencode/verificar-vg03-a.mjs`;
  - `/data/data/com.termux/files/usr/tmp/opencode/debug-cdp.mjs`.
- Removidos ao final: os três scripts temporários acima e o diretório de perfil Chromium temporário.
- Nenhum arquivo de código, teste, configuração ou documento anterior foi removido.

**Comparação antes/depois**

| Aspecto | Antes | Depois | Evidência |
|---|---|---|---|
| Barra de filtros mobile | `padding:11px 12px`; `margin-bottom:16px`; `gap:11px` | `padding:9px 10px`; `margin-bottom:10px`; `gap:8px 10px` | Estilo computado via CDP em `390×844` |
| Label “Conta” | linha própria | mesma linha do `select` | capturas `01`, `04` |
| `maxScroll` mobile | `1239 px` | `1187 px` | `manifest-rolagem.json` × `manifest-vg03-a-depois.json` |
| `maxScroll` desktop | `997 px` | `975 px` | índices dos manifestos |
| Saúde/métricas | `strong` 12px, `small` 9px | `strong` 13px (`--font-size-body`), `small` 10px (`--font-size-caption`) | estilo computado e capturas |
| Divisórias | tracejadas em projeção, gráfico, nota, orçamentos e avisos | tracejadas mantidas apenas em gráfico/categoria; uma linha sólida antes de compromissos | capturas `02/03`, `08/09` |
| Próximo pagamento | centralizado, `--surface`, sombra, raio 14/18px | alinhado à esquerda, `--paper`, sem sombra, raio `--radius-md` | estilo computado e capturas `03/06/09/12` |
| Dashboard analítico | `padding:11px 12px`, `margin-bottom:16px`, `gap:11px` | inalterado | estilo computado com `data-tab="dash"` |
| Início | conteúdo e hosts preservados | inalterado | 8 testes de Início, incluindo snapshot antes/depois |

**Matriz de critérios**

| ID | Critério | Resultado | Evidência |
|---|---|---|---|
| VG03-01 | Filtros com menor ocupação vertical no mobile, sem perda funcional | PASS | `maxScroll` 1239→1187; 26/26 testes de contexto; nenhum controle oculto |
| VG03-02 | Saúde Financeira e métricas priorizadas | PASS | `font-size` 13px para `strong`; capturas mobile/desktop |
| VG03-05 | Próximo pagamento integrado ao acompanhamento, sem alteração funcional | PASS | mesmo host/HTML/JS; estilo lido à esquerda, sem sombra; capturas de fundo |
| VG03-07 | Textos auxiliares e métricas secundárias legíveis/consistentes | PASS | tokens `--font-size-small`/`--font-size-caption` aplicados |
| VG03-08 | Tema Oliva equilibrado, sem descaracterização | PASS | 12 capturas, 0 falhas de paleta; apenas tokens semânticos |
| VG03-09 | Composição adequada em mobile e desktop | PASS | 12 capturas em `390×844` e `1440×900`, 3 posições cada |
| VG03-10 | Nenhuma regressão visual/funcional na Início | PASS | seletor isolado; 12 testes de Início PASS; snapshot antes/depois no spec de contexto |
| VG03-11 | Integridade financeira preservada | PASS | nenhum JS/fórmula/filtro alterado; 26/26 testes de C6-VISAOGERAL-02 PASS |

VG03-06 (FAB) permanece fora do bloco VG03-A e não foi avaliado como critério deste relatório.

**Testes executados e resultados reais**

| Teste / comando | Estado | Resultado |
|---|---|---|
| `git status --short`, `git rev-parse HEAD`, `git branch --show-current` | PASS | branch correta; HEAD inalterado; apenas `style/dashboard-chat.css` modificado no código |
| `git diff --check` | PASS | sem erros |
| `npm run code:syntax` | PASS | `SINTAXE: OK (0 bloco(s) inline de index.html + 31 arquivo(s) .js)` |
| `node --check js/20-dashboard.js` e 3 specs | PASS | OK |
| `curl http://127.0.0.1:8000/index.html` | PASS | `200` |
| `npm run code:list` | FAIL | `sh: 1: playwright: not found` — limitação de PATH; não impediu os testes via runner direto |
| `node e2e/scripts/run-code.cjs -- --project=smoke e2e/smoke/visao-geral-contexto.spec.js` | PASS | 19/26 observados em `local-980691aa-55e0-4fcf-b804-532f71981897`; 7/7 restantes em `local-e20dfc59-c88e-4b82-8bf7-4e1f11e6e397`; total 26/26, 0 FAIL |
| `node e2e/scripts/run-code.cjs -- --project=smoke e2e/smoke/inicio.spec.js e2e/smoke/inicio-orcamentos.spec.js` | PASS | `local-10ca15c9-a57f-4651-896f-f1f7d2ef9172`; 12/12 |
| Captura CDP pós-implementação | PASS | 12/12; 0 falhas; 0 erros de console; 12/12 hashes conferidos |
| Verificação de estilo computado CDP | PASS | filtros do Dashboard inalterados; Início sem novos seletores; valores registrados acima |

Duas execuções completas do spec de contexto foram interrompidas por timeout do shell antes do resumo final; os 19 primeiros testes foram observados como PASS e os 7 restantes foram executados em separado com resumo `8 passed`. Nenhum teste foi contabilizado como aprovado sem evidência de execução.

**Evidências produzidas**

- `tmp-c13/c6-vg03/capturas-vg03-a-depois/` — 12 PNGs (2 viewports × 2 temas × 3 posições), somente Visão Geral.
- `tmp-c13/c6-vg03/manifest-vg03-a-depois.json` — metadados, SHA-256, paleta, fixture, navegação, overlays, erros, scroll e falhas.
- `tmp-c13/c6-vg03/INDICE-VG03-A-DEPOIS.md` — matriz das capturas e comparação com o baseline.
- Logs de execução C.O.D.E. com runIds citados acima.
- Output da verificação de estilo computado registrado neste relatório.

**Confirmações obrigatórias**

- Início preservada: nenhum seletor `#viewInicio` foi acrescentado; nenhum HTML/JS compartilhado foi alterado; 12 testes de Início PASS.
- Lógica financeira C6-VISAOGERAL-02 preservada: nenhuma fórmula, peso, limite, classificação, filtro, saúde, reserva, fluxo, patrimônio ou origem de indicador foi alterado; 26/26 testes de contexto PASS.
- Dashboard preservado: alteração de filtros escopada por `body[data-tab="dashboard"]`; estilo computado em `data-tab="dash"` permaneceu com `padding:11px 12px`, `margin-bottom:16px`, `gap:11px`.
- VG03-B não iniciado: FAB e navegação inferior não alterados.
- Nenhum commit ou push realizado; HEAD continua `2133653a0af885db8dd31d4d7761dbff9f6193f6`.

**Limitações e riscos**

- Apenas o tema Oliva claro e Oliva escuro foi validado, conforme direção da auditoria; os demais oito temas não foram capturados.
- Fixture sintética em memória; nenhum dado financeiro real ou Firebase real foi usado na captura.
- Capturas são de viewport nas posições topo/meio/fundo, não de página inteira.
- Contraste WCAG não foi medido; apenas aparência, paleta declarada e ausência de erros de console foram verificadas.
- Leitor de tela real não foi testado.
- `npm run code:list` falhou por `playwright: not found` no PATH do Termux; os testes foram executados com `node e2e/scripts/run-code.cjs` e `CODE_CHROMIUM_PATH`.
- A aprovação final depende de auditoria independente; este relatório não declara aprovação.

**Resultado e pendências**

- VG03-A está pronto para auditoria independente, com as limitações acima registradas.
- Pendências: revisão independente do diff e das capturas; decisão sobre VG03-06/FAB no bloco VG03-B; avaliação de temas adicionais se a auditoria independente exigir.
- A C6-VISAOGERAL-03 como um todo **não** está concluída; apenas o estado do VG03-A foi registrado.
