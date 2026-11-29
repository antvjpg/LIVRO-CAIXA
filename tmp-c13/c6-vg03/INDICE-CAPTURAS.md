# C6-VISAOGERAL-03 — Índice de capturas reais

**Objeto:** composição visual de Visão Geral (`#viewDashboard`) e Dashboard (`#viewDash`).
**Referência:** branch `feat/app-layout-redesign` · HEAD `1cfce142ea4416e0d5940a39078d1857117bf17e`.
**Data:** 2026-11-29.
**Método:** Chromium headless via CDP (`chrome-remote-interface`), reaproveitando a metodologia existente em `e2e/visual/c3/captura-head.mjs`.
**Escopo:** somente leitura da aplicação; nenhum arquivo de código, teste ou configuração foi alterado.
**C.O.D.E.:** não executado.

## 1. Conjunto capturado

| # | Arquivo | Tela | Viewport | Tema | Modo |
|---:|---|---|---|---|---|
| 1 | `capturas/01-mobile-oliva-claro-visao-geral.png` | Visão Geral | 390×844 @2x | Oliva | claro |
| 2 | `capturas/02-mobile-oliva-claro-dashboard.png` | Dashboard | 390×844 @2x | Oliva | claro |
| 3 | `capturas/03-mobile-oliva-escuro-visao-geral.png` | Visão Geral | 390×844 @2x | Oliva | escuro |
| 4 | `capturas/04-mobile-oliva-escuro-dashboard.png` | Dashboard | 390×844 @2x | Oliva | escuro |
| 5 | `capturas/05-desktop-oliva-claro-visao-geral.png` | Visão Geral | 1440×900 | Oliva | claro |
| 6 | `capturas/06-desktop-oliva-claro-dashboard.png` | Dashboard | 1440×900 | Oliva | claro |
| 7 | `capturas/07-desktop-oliva-escuro-visao-geral.png` | Visão Geral | 1440×900 | Oliva | escuro |
| 8 | `capturas/08-desktop-oliva-escuro-dashboard.png` | Dashboard | 1440×900 | Oliva | escuro |

Manifesto com SHA-256, bytes, paleta, navegação e estado: [`manifest.json`](manifest.json).

## 2. Condições da captura

- Servidor local: `http://127.0.0.1:8000/index.html`.
- Chromium: `--headless=new`, `--no-sandbox`, `--remote-debugging-port=9222`.
- Temas aplicados pelas funções reais `applyLightTheme('1', false)` e `applyDarkTheme('1', false)`.
- Navegação real por `window.switchTab('dashboard')` e `window.switchTab('dash')`.
- Auth overlay, drawer e seletor de tema ocultados apenas em runtime.
- Dados financeiros sintéticos injetados em memória para produzir densidade representativa; nenhum dado real ou persistido foi usado.
- O manifesto registra `fixture sintetica em memoria` em cada captura.
- Todas as capturas passaram nas verificações de view ativa, dataset, modo e paleta.

## 3. Observações iniciais nas capturas mobile claras

Estas observações são leitura das capturas reais, não conclusão final de aprovação:

1. **VG03-07 confirmado visualmente:** a barra de filtros ocupa uma superfície alta no topo; rótulos como `PERÍODO`, `CONTA` e `COMPARAR COM PERÍODO ANTERIOR` usam caixa alta e tamanho pequeno, com seis controles em sequência.
2. **VG03-04 confirmado visualmente:** a Visão Geral concentra saúde, quatro métricas, projeção, gráfico, categorias, orçamentos, compromissos e avisos em uma única superfície longa, com conteúdo além da primeira dobra.
3. **VG03-01/VG03-02 confirmados visualmente:** no Dashboard, textos auxiliares e rótulos de métricas são pequenos; os quatro KPIs do Resumo usam superfícies com contorno forte e peso visual semelhante.
4. **VG03-03 confirmado visualmente:** seções e painéis internos repetem borda, fundo e raio, aumentando a sensação de cards dentro de cards.
5. O indicador da barra inferior permanece em “Livro-Caixa” quando `dashboard` ou `dash` está ativo; isso é comportamento conhecido da navegação e não foi alterado.

## 4. Limitações

- Apenas o tema Oliva foi capturado; a auditoria final pode exigir os dez temas se tokens globais forem alterados.
- As capturas são de viewport, não de página inteira; a rolagem foi mantida no topo para comparar hierarquia inicial.
- Dados sintéticos representam densidade, não o histórico financeiro real de um usuário.
- As imagens de referência genéricas citadas no diagnóstico preliminar não foram usadas como evidência.

## 5. Estado

Nenhuma alteração funcional foi feita. Nenhum bug foi corrigido. As capturas servem apenas para separar problemas comprovados de preferências estilo.
