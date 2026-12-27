# Conferência — Direção Visual × Design System

> **Artefato histórico (relatório de conferência):** conferência realizada em 29/11/2026 (HEAD `9390038...`). Não revalidado contra o estado atual. Para o estado real do código, conferir o repositório (AGENTS.md §2/§45).

**Objeto:** verificar a compatibilidade entre `DIRECAO-VISUAL-PRINCIPIOS.md` e a documentação/código visuais existentes.
**Data:** 2026-11-29.
**HEAD usado na conferência:** `9390038d47537ae25f89c5c5d654fb5da5621abd`.
**Classificação:** relatório de conferência documental, não auditoria independente.

## 1. Resultado resumido

A direção visual reescrita é compatível com a arquitetura atual como documento conceitual. Ela foi ajustada para descrever tokens, temas, fontes, ícones e critérios concretos. Ainda existem divergências entre o texto conceitual e o estado real do repositório; elas estão listadas abaixo.

Após a revisão independente de `6b57fa4`, o documento central também foi ajustado em três pontos: autoridade da direção vs. código, critério único de validação por temas e separação explícita entre direção visual, Design System e conferência.

Nenhuma dessas divergências foi corrigida no código. A recomendação é tratá-las como decisões de governança visual antes de aprovar a versão final da direção.

## 2. Divergências

| ID | Grau | Divergência | Evidência | Interpretação | Ação recomendada |
|---|---|---|---|---|---|
| D-01 | Alta | A direção original citava apenas verde, oliva, creme e dourado como família cromática. O repositório possui dez temas com Lima, Terracota, Laranja e Bege. | `DOCUMENTACAO_VARIAVEIS_CSS.md:384-410`; `style/themes.css:133-249` | A lista original é uma família de identidade, não um inventário completo de temas. | Manter a redação atual: família de identidade + dez temas validados. |
| D-02 | Resolvida (no recorte de 29/11/2026) | A direção previa Tabler Icons; no recorte, a carga principal observada era Flaticon/Uicons. | `index.html:40-41` (Flaticon/Uicons carregados) | Conferir estado atual antes de ampliar: Flaticon/Uicons seguem carregados no HTML; `js/data/tabler-icon-catalog.js` também é carregado no `index.html` atual — confirmar uso real/legado antes de declarar migração 100% concluída. | Usar Flaticon/Uicons como biblioteca principal e não introduzir segunda biblioteca; confirmar/remover resíduo Tabler só com evidência de uso. |
| D-03 | Alta | `ESPECIFICACAO-VISUAL.md` afirma aprovação pelo usuário em 21/11, mas registra ausência de aprovação por designer/revisor humano. | `ESPECIFICACAO-VISUAL.md:3,78,86` | Aceite do usuário ≠ auditoria independente humana. | Diferenciar explicitamente os dois conceitos no índice e na direção. |
| D-04 | Alta | Baseline visual foi coletado em `cdbcb88`; o HEAD atual é `9390038`. | `ESPECIFICACAO-VISUAL.md:4`; `git rev-parse HEAD` | O baseline é anterior às mudanças C6-VISAOGERAL e à documentação geral. | Não usar o baseline como estado final; recapturar quando houver mudança visual relevante. |
| D-05 | Média | Conceitos “background/surface/overlay” não correspondem exatamente aos nomes dos tokens. | `style/themes.css:41-101` | Mapa: background = `--paper`/`--paper-2`; surface = `--surface*`; overlay = `--overlay-color` + z-index. | Manter o mapa explícito na direção visual. |
| D-06 | Média | `--color-green`, `--color-red` e `--color-gold` são tokens de identidade, mas verde e vermelho também são usados em contextos de estado em muitos componentes legados. | `DOCUMENTACAO_VARIAVEIS_CSS.md:58-72`; `style/themes.css:45-65` | Regra vigente do Design System diz que identidade não deve ser status. | Usar `--success`/`--danger`/`--warning` em código novo; corrigir legados apenas em escopo próprio. |
| D-07 | Média | A escala tipográfica existe, mas a adoção é parcial; valores literais pequenos ainda são comuns. | `DOCUMENTACAO_VARIAVEIS_CSS.md:90-95` | A direção não pode prometer tipografia totalmente tokenizada. | Preservar valores literais funcionais; substituir gradualmente. |
| D-08 | Média | A direção recomenda evitar modais, mas a aplicação possui muitos modais existentes. | `index.html` (múltiplos `modal-overlay`) | É uma meta de design, não descrição do estado atual. | Aplicar apenas em novas soluções ou refatorações com escopo. |
| D-09 | Média | “Cards não devem parecer artificialmente destacados” depende de sombras e superfícies que hoje variam por tema. | `style/themes.css:68-75` | Necessita validação visual por tema, não apenas leitura de token. | Exigir capturas claras/escuras em qualquer mudança de card. |
| D-10 | Baixa | O documento usa “dez temas existentes”; isso confere com o inventário. | `DOCUMENTACAO_VARIAVEIS_CSS.md:14,384-410` | Sem divergência. | Nenhuma. |

## 3. Correções aplicadas na direção visual

Para transformar o texto de vago em descritivo, foram acrescentados:

- ordem real de cascata dos CSS (`index.html:34-39`);
- tabela de tokens estruturais com valores-base;
- lista dos dez temas e valores de accent;
- escala tipográfica real;
- fontes selecionáveis e ícones carregados;
- mapeamento conceitual background/surface/overlay para tokens reais;
- estados visuais com implementação atual;
- regras concretas por componente;
- critérios de aprovação com evidência mínima;
- anti-padrões com forma de detecção.

## 4. Pendências

1. Aprovar ou ajustar a direção visual como referência conceitual.
2. Decidir se a migração Flaticon → Tabler terá escopo próprio.
3. Recapturar o baseline visual em um HEAD atual quando o C6 visual começar.
4. Atualizar `ESPECIFICACAO-VISUAL.md` quando o baseline for substituído.
5. Registrar decisões de exceção por aba.
