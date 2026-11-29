# C6-VISAOGERAL-03 — Índice das capturas de rolagem

**Objeto:** conteúdo abaixo da primeira dobra em Visão Geral (`#viewDashboard`) e Dashboard (`#viewDash`).
**Referência:** branch `feat/app-layout-redesign` · HEAD `d2a7705da14092ac9dd6389e52402e42715c8662` · 29/11/2026.
**Método:** Chromium headless com CDP (`chrome-remote-interface`), reaproveitando o fluxo da coleta anterior e o posicionamento por rolagem real do coletor `e2e/visual/c3/captura-head.mjs`.
**C.O.D.E.:** não executado.
**Código da aplicação:** não alterado.

## 1. Matriz capturada

| # | Arquivo | Tela | Viewport | Tema | Posição | scrollY / máx. |
|---:|---|---|---|---|---|---|
| 1 | `capturas-rolagem/01-mobile-oliva-claro-visao-geral-topo.png` | Visão Geral | 390×844 @2x | Oliva claro | topo | 0 / 1239 |
| 2 | `capturas-rolagem/02-mobile-oliva-claro-visao-geral-meio.png` | Visão Geral | 390×844 @2x | Oliva claro | meio | 619 / 1239 |
| 3 | `capturas-rolagem/03-mobile-oliva-claro-visao-geral-fundo.png` | Visão Geral | 390×844 @2x | Oliva claro | fundo | 1239 / 1239 |
| 4 | `capturas-rolagem/04-mobile-oliva-claro-dashboard-topo.png` | Dashboard | 390×844 @2x | Oliva claro | topo | 0 / 3572 |
| 5 | `capturas-rolagem/05-mobile-oliva-claro-dashboard-meio.png` | Dashboard | 390×844 @2x | Oliva claro | meio | 1786 / 3572 |
| 6 | `capturas-rolagem/06-mobile-oliva-claro-dashboard-fundo.png` | Dashboard | 390×844 @2x | Oliva claro | fundo | 3572 / 3572 |
| 7 | `capturas-rolagem/07-mobile-oliva-escuro-visao-geral-topo.png` | Visão Geral | 390×844 @2x | Oliva escuro | topo | 0 / 1239 |
| 8 | `capturas-rolagem/08-mobile-oliva-escuro-visao-geral-meio.png` | Visão Geral | 390×844 @2x | Oliva escuro | meio | 619 / 1239 |
| 9 | `capturas-rolagem/09-mobile-oliva-escuro-visao-geral-fundo.png` | Visão Geral | 390×844 @2x | Oliva escuro | fundo | 1239 / 1239 |
| 10 | `capturas-rolagem/10-mobile-oliva-escuro-dashboard-topo.png` | Dashboard | 390×844 @2x | Oliva escuro | topo | 0 / 3572 |
| 11 | `capturas-rolagem/11-mobile-oliva-escuro-dashboard-meio.png` | Dashboard | 390×844 @2x | Oliva escuro | meio | 1786 / 3572 |
| 12 | `capturas-rolagem/12-mobile-oliva-escuro-dashboard-fundo.png` | Dashboard | 390×844 @2x | Oliva escuro | fundo | 3572 / 3572 |
| 13 | `capturas-rolagem/13-desktop-oliva-claro-visao-geral-topo.png` | Visão Geral | 1440×900 | Oliva claro | topo | 0 / 997 |
| 14 | `capturas-rolagem/14-desktop-oliva-claro-visao-geral-meio.png` | Visão Geral | 1440×900 | Oliva claro | meio | 498 / 997 |
| 15 | `capturas-rolagem/15-desktop-oliva-claro-visao-geral-fundo.png` | Visão Geral | 1440×900 | Oliva claro | fundo | 997 / 997 |
| 16 | `capturas-rolagem/16-desktop-oliva-claro-dashboard-topo.png` | Dashboard | 1440×900 | Oliva claro | topo | 0 / 2304 |
| 17 | `capturas-rolagem/17-desktop-oliva-claro-dashboard-meio.png` | Dashboard | 1440×900 | Oliva claro | meio | 1152 / 2304 |
| 18 | `capturas-rolagem/18-desktop-oliva-claro-dashboard-fundo.png` | Dashboard | 1440×900 | Oliva claro | fundo | 2304 / 2304 |
| 19 | `capturas-rolagem/19-desktop-oliva-escuro-visao-geral-topo.png` | Visão Geral | 1440×900 | Oliva escuro | topo | 0 / 997 |
| 20 | `capturas-rolagem/20-desktop-oliva-escuro-visao-geral-meio.png` | Visão Geral | 1440×900 | Oliva escuro | meio | 498 / 997 |
| 21 | `capturas-rolagem/21-desktop-oliva-escuro-visao-geral-fundo.png` | Visão Geral | 1440×900 | Oliva escuro | fundo | 997 / 997 |
| 22 | `capturas-rolagem/22-desktop-oliva-escuro-dashboard-topo.png` | Dashboard | 1440×900 | Oliva escuro | topo | 0 / 2304 |
| 23 | `capturas-rolagem/23-desktop-oliva-escuro-dashboard-meio.png` | Dashboard | 1440×900 | Oliva escuro | meio | 1152 / 2304 |
| 24 | `capturas-rolagem/24-desktop-oliva-escuro-dashboard-fundo.png` | Dashboard | 1440×900 | Oliva escuro | fundo | 2304 / 2304 |

Manifesto: [`manifest-rolagem.json`](manifest-rolagem.json).

## 2. Condições e verificações

- 24/24 capturas com view correta, dataset correto, paleta correta e fixture aplicada.
- 24/24 capturas com autenticação, drawer e seletor de tema ocultos em runtime.
- 0 erros de console/exceções registrados via CDP.
- Todas as posições foram obtidas por `window.scrollTo`, não por recorte de imagem.
- Nenhuma posição intermediária precisou ser marcada como inválida; todos os contextos tinham conteúdo distinto entre topo, meio e fundo.
- A fixture sintética é idêntica à da coleta anterior: 3 bancos, 4 categorias, 7 lançamentos e 2 orçamentos, todos em memória.
- Nenhum dado real ou persistido foi usado.

## 3. Observações por tela

### Visão Geral

- **Topo:** filtros, cabeçalho, saúde e quatro métricas ocupam a primeira dobra; a hierarquia é legível, mas a barra de filtros consome bastante espaço vertical em mobile.
- **Meio:** gráfico de entradas por categoria e orçamentos surgem como blocos separados por linhas tracejadas dentro da mesma superfície longa.
- **Fundo:** próximos compromissos, avisos e o card separado de próximo pagamento aparecem depois de mais divisórias. O card de próximo pagamento permanece fora da superfície principal, reforçando VG03-05.
- Em mobile, a navegação inferior fica intencionalmente oculta durante a rolagem; o FAB permanece visível na Visão Geral e pode sobrepor a região inferior em alguns estados.
- Em desktop, a mesma sequência aparece em uma largura maior, sem fundo visual tão denso, mas com a mesma repetição de divisórias e blocos.

### Dashboard

- **Topo:** resumo com quatro métricas e superfícies internas com contorno forte; textos auxiliares pequenos confirmam VG03-01/VG03-02.
- **Meio:** seções encadeadas com painéis internos e conjuntos de métricas; repetição de bordas, fundos e raios confirma VG03-03.
- **Fundo:** comparativo mês a mês aparece como seção 07, com painel interno e três novos blocos de métricas; a hierarquia permanece, mas a densidade de superfícies é alta.
- A rolagem total é maior no mobile (3572 px) do que no desktop (2304 px), indicando necessidade de atenção à densidade em telas estreitas.
- A navegação inferior não aparece no Dashboard; o FAB também não foi observado nessa view nas capturas de fundo.

## 4. Classificação das observações

### Defeitos ou condições reproduzíveis

- Barra de filtros alta em mobile.
- Muitos textos auxiliares pequenos.
- Repetição de superfícies internas e divisórias.
- Card de próximo pagamento separado da Visão Geral.
- Comportamento fixo/oculto da navegação inferior e do FAB durante a rolagem.

### Limitações do ambiente

- Fixture sintética não cobre cartões, faturas, metas ou contas recorrentes preenchidas; alguns estados vazios aparecem por isso.
- Apenas o tema Oliva foi coletado.
- Capturas são de viewport, não de página inteira.
- Contraste WCAG não foi medido; apenas a aparência e a paleta declarada foram verificadas.

### Preferências estéticas ainda não decididas

- Tamanho ideal do gráfico de rosca.
- Quantidade aceitável de rolagem.
- Se a separação do próximo pagamento deve ser mantida ou integrada.
- Se o comparativo mês a mês deve usar menos superfícies internas.

## 5. Estado

Nenhuma correção foi aplicada. Nenhum commit foi criado. As capturas anteriores em `tmp-c13/c6-vg03/capturas/` foram preservadas.
