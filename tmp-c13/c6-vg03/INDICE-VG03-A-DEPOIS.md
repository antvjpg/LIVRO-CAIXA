# VG03-A — Índice das capturas pós-implementação

**Objeto:** Visão Geral (`#viewDashboard`) após VG03-A.
**Referência:** branch `feat/app-layout-redesign` · HEAD `2133653a0af885db8dd31d4d7761dbff9f6193f6` · 29/11/2026.
**Baseline:** `tmp-c13/c6-vg03/capturas-rolagem/` e `manifest-rolagem.json`, gerados em `d2a7705da14092ac9dd6389e52402e42715c8662`.
**Método:** Chromium headless + CDP (`chrome-remote-interface`), mesma fixture sintética, mesmas paletas/viewports e rolagem real via `window.scrollTo`.
**Manifesto:** `manifest-vg03-a-depois.json`.

## 1. Matriz

| # | Arquivo | Viewport | Tema | Posição | scrollY / máx. |
|---:|---|---|---|---|---|
| 1 | `capturas-vg03-a-depois/01-mobile-oliva-claro-visao-geral-topo.png` | 390×844 @2x | Oliva claro | topo | 0 / 1187 |
| 2 | `capturas-vg03-a-depois/02-mobile-oliva-claro-visao-geral-meio.png` | 390×844 @2x | Oliva claro | meio | 593 / 1187 |
| 3 | `capturas-vg03-a-depois/03-mobile-oliva-claro-visao-geral-fundo.png` | 390×844 @2x | Oliva claro | fundo | 1187 / 1187 |
| 4 | `capturas-vg03-a-depois/04-mobile-oliva-escuro-visao-geral-topo.png` | 390×844 @2x | Oliva escuro | topo | 0 / 1187 |
| 5 | `capturas-vg03-a-depois/05-mobile-oliva-escuro-visao-geral-meio.png` | 390×844 @2x | Oliva escuro | meio | 593 / 1187 |
| 6 | `capturas-vg03-a-depois/06-mobile-oliva-escuro-visao-geral-fundo.png` | 390×844 @2x | Oliva escuro | fundo | 1187 / 1187 |
| 7 | `capturas-vg03-a-depois/07-desktop-oliva-claro-visao-geral-topo.png` | 1440×900 | Oliva claro | topo | 0 / 975 |
| 8 | `capturas-vg03-a-depois/08-desktop-oliva-claro-visao-geral-meio.png` | 1440×900 | Oliva claro | meio | 487 / 975 |
| 9 | `capturas-vg03-a-depois/09-desktop-oliva-claro-visao-geral-fundo.png` | 1440×900 | Oliva claro | fundo | 975 / 975 |
| 10 | `capturas-vg03-a-depois/10-desktop-oliva-escuro-visao-geral-topo.png` | 1440×900 | Oliva escuro | topo | 0 / 975 |
| 11 | `capturas-vg03-a-depois/11-desktop-oliva-escuro-visao-geral-meio.png` | 1440×900 | Oliva escuro | meio | 487 / 975 |
| 12 | `capturas-vg03-a-depois/12-desktop-oliva-escuro-visao-geral-fundo.png` | 1440×900 | Oliva escuro | fundo | 975 / 975 |

## 2. Verificações

- 12/12 capturas com `#viewDashboard` ativo e `data-tab="dashboard"`.
- 12/12 com paleta Oliva correta, modo claro/escuro correto e fixture aplicada.
- 12/12 com `authOverlay`, `panelThemePicker` e `appDrawerOverlay` ocultos.
- 0 falhas registradas no manifesto.
- 0 erros de console/exceções via CDP.
- 12/12 hashes SHA-256 reconferidos em disco.
- Nenhuma captura do Dashboard analítico foi incluída.

## 3. Comparação com o baseline

| Aspecto | Antes | Depois |
|---|---|---|
| maxScroll mobile | 1239 px | 1187 px |
| maxScroll desktop | 997 px | 975 px |
| Filtro mobile (estilo computado) | `padding:11px 12px`, `margin-bottom:16px`, `gap:11px` | `padding:9px 10px`, `margin-bottom:10px`, `gap:8px 10px` |
| Label “Conta” | abaixo do rótulo, em linha própria | mesma linha do `select` |
| Saúde/métricas | 12px/9px | 13px/10px via tokens |
| Divisórias | tracejadas em várias transições | uma transição sólida antes de compromissos |
| Próximo pagamento | card centralizado com sombra | apoio à esquerda, sem sombra, `--paper` |

## 4. Observações por posição

- **Topo mobile:** filtros mais compactos; Saúde Financeira e métricas com maior destaque; nenhum controle perdido.
- **Meio mobile:** gráfico e orçamentos com menos repetição de divisórias; textos auxiliares mantidos em token `--font-size-caption`.
- **Fundo mobile:** compromissos e avisos permanecem distintos; próximo pagamento alinhado ao acompanhamento sem deixar de ser um host independente.
- **Desktop:** mesma hierarquia, com menos altura total e sem alteração de largura/estrutura.
- **Oliva escuro:** superfícies de apoio e contraste visual preservados; nenhuma cor fixa introduzida.

## 5. Estado

- Nenhuma alteração em `#viewDash`, `#viewInicio`, FAB, JS ou lógica financeira.
- VG03-A não foi marcado como aprovado; aguarda auditoria independente.
- Relatório detalhado: `docs/auditorias/c6-visaogeral/C6-VISAOGERAL-03-VG03-A-IMPLEMENTACAO.md`.
