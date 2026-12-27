# DIREÇÃO VISUAL E PRINCÍPIOS DE DESIGN — LIVRO-CAIXA

Documento central de orientação visual e experiência.

- Projeto: LIVRO-CAIXA
- Contexto: C6 — Redesign de Layout
- Status: Versão inicial para validação
- Abrangência: todas as abas, temas e componentes da aplicação
- Data de registro: 2026-11-29
- Base de código observada: `9390038d47537ae25f89c5c5d654fb5da5621abd`
- Documentação relacionada:
  - [`DOCUMENTACAO_VARIAVEIS_CSS.md`](DOCUMENTACAO_VARIAVEIS_CSS.md)
  - [`ESPECIFICACAO-VISUAL.md`](ESPECIFICACAO-VISUAL.md)
  - [`ESPECIFICACAO-NAVEGACAO.md`](../arquitetura/navegacao/ESPECIFICACAO-NAVEGACAO.md)
  - [`GUIA-EXECUCAO-CODE-LOCAL-TERMUX.md`](../padroes/GUIA-EXECUCAO-CODE-LOCAL-TERMUX.md)

> Este documento descreve **como a interface deve se comportar visualmente**. Os valores de tokens, nomes de arquivos e seletores citados são um retrato da implementação observada em `9390038`, usado para rastreabilidade — não são decisões visuais definitivas.
>
> **Autoridade:** o código prevalece como evidência do que está implementado hoje. A direção visual aprovada prevalece como orientação para novas implementações. Divergências devem ser registradas e resolvidas explicitamente; não são decididas automaticamente pelo código.

---

## 1. Propósito e autoridade

### 1.1 O que este documento define

Este documento define:

- a personalidade visual esperada do LIVRO-CAIXA;
- a aparência das superfícies, hierarquia tipográfica, cores e profundidade;
- a forma como as telas devem ser compostas por finalidade;
- os estados visuais obrigatórios dos componentes;
- as regras para os temas claros e escuros;
- os anti-padrões que devem ser evitados;
- as evidências mínimas para aprovar uma mudança visual.

### 1.2 O que este documento não define

Não define:

- valores finais de tokens — esses estão em `DOCUMENTACAO_VARIAVEIS_CSS.md`;
- layout congelado por tela — esse está em `ESPECIFICACAO-VISUAL.md`;
- sequência de execução do C6 — essa pertence ao roadmap;
- requisitos funcionais específicos de cada aba;
- veredito de auditoria visual.

### 1.3 Como ler os valores técnicos

Os valores de tokens, a ordem dos CSS, os nomes de classes e as referências a arquivos aparecem para responder “onde isso está hoje?”. Eles permitem conferir a direção visual contra a implementação, mas não transformam este documento em uma especificação técnica.

- **Direção visual:** o que o produto deve transmitir e quais princípios deve respeitar.
- **Design System:** como esses princípios são implementados em tokens e componentes.
- **Conferência:** o que existe atualmente e onde há divergências (`DIRECAO-VISUAL-CONFERENCIA.md`).

Se um valor citado mudar no código, a direção visual não muda automaticamente. A mudança de valor precisa ser avaliada como decisão de design.

### 1.4 Como usar

Antes de alterar uma tela:

1. Identifique a finalidade da tela e os dados que ela apresenta.
2. Verifique os componentes e tokens já existentes.
3. Aplique as regras deste documento.
4. Registre a evidência visual antes e depois.
5. Compare com o baseline vigente e com os temas aplicáveis conforme a seção 2.3.

Uma exceção precisa de justificativa escrita e aprovação explícita.

---

## 2. Base visual existente

### 2.1 Ordem de cascata

A ordem de carregamento dos CSS no `index.html` (observada em 27/12/2026; conferir `index.html` antes de alterar) é:

1. `style/themes.css`
2. `style/base.css`
3. `style/components.css`
4. `style/layout.css`
5. `style/features.css`
6. `style/period-selector.css`
7. `style/dashboard-chat.css`

Qualquer regra visual nova deve respeitar essa ordem. Não crie um arquivo CSS novo sem necessidade demonstrável.

### 2.2 Tokens estruturais

Os tokens base estão em `style/themes.css` (e são consumidos em `style/*.css`). Não existem `style/tokens.css` nem `style/tokens-typography.css` no estado atual (27/12/2026). Snapshot de referência (`style/themes.css:28-101` no recorte original):

| Função | Tokens | Valor-base observado |
|---|---|---|
| Papel/background | `--paper`, `--paper-2` | `#F8F7F2`, `#F0F0EA` |
| Superfícies | `--surface`, `--surface-raised`, `--surface-accent` | `#FFFEFA`, `#FCFDF9`, `#18382C` |
| Texto | `--ink`, `--ink-soft` | `#19352A`, `#66746B` |
| Identidade | `--accent`, `--accent-to`, `--accent-subtle`, `--color-green`, `--color-red`, `--color-gold` | verde-base `#327957`, ouro `#B89034`, vermelho `#B3432B` |
| Estados | `--success`, `--danger`, `--warning`, `--info` e variantes `-subtle`/`-foreground` | ver `themes.css:53-65` |
| Bordas e sombras | `--line`, `--shadow-color`, `--shadow-sm/md/lg/overlay` | `--line:#E1E1D9` |
| Raios | `--radius-xs` a `--radius-pill` | `8px`, `11px`, `14px`, `15px`, `18px`, `24px`, `999px` |
| Camadas | `--z-modal`, `--z-fab` | `1400`, `1300` |
| Gráfico de fluxo | `--dash-flow-income`, `--dash-flow-expense`, `--dash-flow-patrimony` | `#3E9B6E`, `#C2553B`, `#B08D3E` |
| Tipografia | `--font-family-ui`, `--font-size-*`, `--font-weight-*`, `--line-height-*` | ver `themes.css:29-40` |

Regra: `--color-*` pertence à identidade; `--success`, `--danger`, `--warning` e `--info` pertencem ao significado funcional. `DOCUMENTACAO_VARIAVEIS_CSS.md:62` registra explicitamente que tokens de identidade não devem ser usados como status semântico.

### 2.3 Temas

Existem dez temas: cinco claros e cinco escuros (`DOCUMENTACAO_VARIAVEIS_CSS.md:384-410`; `ESPECIFICACAO-VISUAL.md:18`).

| Modo | IDs | Nomes | Valores de accent observados |
|---|---|---|---|
| Claro | 1–5 | Oliva, Verde, Lima, Terracota, Laranja | `#5F7A43`, `#327957`, `#40916C`, `#C66F50`, `#E85002` |
| Escuro | 1–5 | Oliva, Verde, Bege, Terracota, Laranja | `#9DD08B`, `#22C55E`, `#C9A86A`, `#D08860`, `#E85002` |

O tema escuro 3 é a base de `body.dark-mode`; os demais temas escuros sobrescrevem apenas parte dos tokens (`DOCUMENTACAO_VARIAVEIS_CSS.md:398-410`).

Regra única de validação por temas:

| Tipo de mudança | Temas obrigatórios | Modos |
|---|---|---|
| Componente localizado | temas afetados pelo componente | claro e escuro |
| Tokens globais | dez temas | claro e escuro |
| Tipografia, superfícies ou contraste com impacto transversal | dez temas | claro e escuro |

Não existe atalho automático para “somente claro” ou “somente tema padrão”. Quando a mudança é local, os temas afetados são definidos antes da implementação e registrados no plano de validação.

### 2.4 Tipografia

A família padrão é Plus Jakarta Sans (`style/themes.css:29`). O aplicativo permite troca entre Plus Jakarta Sans, Inter, Roboto, Open Sans, Space Grotesk, Manrope, Outfit e Sora (`style/features.css:727-734`; fontes carregadas em `index.html:18`).

A escala existente é:

- `--font-size-caption`: 10 px;
- `--font-size-small`: 12 px;
- `--font-size-body`: 13 px;
- `--font-size-title`: 18 px;
- `--font-size-heading`: 27 px;
- `--line-height-body`: 1.5;
- `--line-height-tight`: 1.15.

Regra: use os tokens antes de valores literais. Valores literais pequenos já existentes em controles, ícones e dados financeiros podem ser preservados quando representam hierarquia específica (`DOCUMENTACAO_VARIAVEIS_CSS.md:90-95`).

> Nota factual (27/12/2026): tokens/tipografia residem em `style/themes.css` e consumidores em `style/*.css`; não há `style/tokens.css`/`style/tokens-typography.css` no estado atual.

### 2.5 Iconografia

O `index.html` carrega Flaticon/Uicons (regular e solid) via CDN como biblioteca de ícones CSS. `js/data/tabler-icon-catalog.js` também é carregado no `index.html` atual (27/12/2026) — confirmar uso real/legado antes de ampliar ou remover.

Regra: novas implementações usam Flaticon/Uicons (`fi fi-rr-*`/`fi fi-sr-*`); não introduzir uma segunda biblioteca de ícones sem justificativa explícita.

### 2.6 Baseline visual

A especificação visual vigente registra 110 capturas, 10 temas, dois viewports (390×844 e 1440×900), no HEAD `cdbcb88` (`ESPECIFICACAO-VISUAL.md:13-21`). Esse baseline é anterior a várias mudanças da C6 e deve ser tratado como referência de origem, não como estado final.

---

## 3. Personalidade visual aplicada

### 3.1 Imersiva

Na prática, “imersiva” significa:

- o fundo da tela usa `--paper`, não branco puro por padrão;
- o cabeçalho usa a faixa `--header-from` → `--header-to` com `--header-foreground`;
- os cards usam `--surface` e não competem entre si por destaque;
- overlays usam `--overlay-color` e `--shadow-overlay`;
- não há faixas decorativas sem informação.

Não significa esconder navegação, encher a tela de gradientes ou remover cabeçalhos funcionais.

### 3.2 Sofisticada

Na prática, “sofisticada” significa:

- hierarquia construída com `--font-size-*`, `--font-weight-*` e `--ink-soft`;
- superfícies diferenciadas por `--surface`, `--surface-raised` e `--paper-2`;
- profundidade com `--shadow-sm/md/lg`, sem sombra duplicada;
- raios coerentes com a escala de `--radius-*`;
- cores de destaque usadas uma vez por agrupamento, não em todos os elementos.

Não significa adicionar brilho, neon, glassmorphism ou gradients decorativos.

### 3.3 Minimalista

Na prática, “minimalista” significa:

- um card por agrupamento funcional;
- rótulos curtos e valores legíveis;
- ações principais visíveis, ações secundárias agrupadas;
- texto auxiliar apenas quando explica dado, estado ou consequência;
- gráfico apenas quando há informação a comparar.

Não significa remover dados financeiros importantes para deixar a tela “limpa”.

### 3.4 Confiável

Na prática, “confiável” significa:

- valores monetários usam o formatador existente;
- a mesma cor tem o mesmo significado em todas as abas;
- estados de erro, aviso e sucesso usam `--danger`, `--warning` e `--success`;
- disponibilidade e indisponibilidade são explícitas;
- a mudança de tema não muda a interpretação dos dados.

---

## 4. Princípios de composição

### 4.1 Clareza antes de decoração

Toda tela deve responder, em ordem:

1. Onde o usuário está — cabeçalho/navegação.
2. Qual dado é principal — saldo, resultado, patrimônio ou ação da tela.
3. Quais dados complementam — detalhes, listas, histórico.
4. Qual ação é possível — botão principal, filtro, FAB.

 Se um elemento decorativo atrapalha essa leitura, ele deve ser removido.

### 4.2 Hierarquia

A hierarquia deve ser construída com:

- tamanho: `--font-size-title` para títulos de bloco, `--font-size-body` para conteúdo, `--font-size-small`/`caption` para metadados;
- peso: `--font-weight-bold` para valores principais, `--font-weight-semibold` para rótulos, `--font-weight-medium` para apoio;
- cor: `--ink` para informação principal, `--ink-soft` para apoio;
- espaço: agrupar primeiro, separar depois;
- posição: dado principal acima ou à esquerda do complemento.

Não crie hierarquia apenas com caixas, bordas ou sombras.

### 4.3 Cards e agrupamentos

Use uma superfície para:

- um conjunto de valores da mesma finalidade;
- uma lista com cabeçalho e ações;
- um gráfico com título, legenda e estado vazio;
- um formulário com campos relacionados.

Evite:

- card dentro de card;
- um card por número pequeno;
- cards repetidos com o mesmo peso visual;
- superfície que apenas alonga a rolagem.

Quando a informação pertence ao mesmo contexto, ela pode ficar diretamente no background com separação por espaçamento e tipografia.

### 4.4 Cores funcionais

| Finalidade | Token | Exemplo de uso |
|---|---|---|
| Identidade/ação primária | `--accent`, `--accent-subtle`, `--accent-foreground` | botão principal, aba ativa, link |
| Sucesso | `--success`, `--success-subtle` | pagamento confirmado, saldo positivo |
| Atenção | `--warning`, `--warning-subtle` | limite próximo, vencimento próximo |
| Erro | `--danger`, `--danger-subtle` | fatura vencida, validação falha |
| Informação | `--info`, `--info-subtle` | explicação neutra |
| Aumento/fluxo de gráfico | `--dash-flow-income` | barras de entradas |
| Queda/saída de gráfico | `--dash-flow-expense` | barras de saídas |
| Patrimônio em gráfico | `--dash-flow-patrimony` | linha patrimonial |

Nunca use `--color-green` como sinônimo automático de sucesso. Para estado, use `--success`.

### 4.5 Superfícies e profundidade

Camadas conceituais e seus nomes reais:

| Camada | Token/código | Uso |
|---|---|---|
| Background | `--paper`, `--paper-2` | fundo da aba e seções amplas |
| Surface | `--surface`, `--surface-raised` | cards, painéis, listas |
| Overlay | `--overlay-color`, `--shadow-overlay`, `--z-modal`, `--z-fab` | modais, drawer, FAB |

A profundidade deve ser discreta. Use `--shadow-sm` para agrupamentos pequenos, `--shadow-md` para painéis, `--shadow-lg` apenas para elementos que realmente se elevam.

### 4.6 Espaçamento

O espaçamento deve seguir uma progressão perceptível:

- dentro do mesmo rótulo/valor: poucos pixels;
- entre campos de um formulário: espaçamento médio;
- entre blocos funcionais: espaçamento maior;
- entre seções de página: maior ainda.

Sinais de problema:

- cabeçalho com altura maior que o conteúdo;
- título distante do bloco que descreve;
- cards com alturas diferentes sem motivo;
- lista com linhas excessivamente próximas em mobile.

---

## 5. Componentes e estados

### 5.1 Estados obrigatórios

Todo componente interativo deve considerar:

| Estado | Implementação atual comum |
|---|---|
| Normal | estilo padrão do componente |
| Selecionado | `.active`, `.is-active` ou `aria-pressed="true"` |
| Hover | `--hover-soft` |
| Foco | contorno visível; não remover sem substituto |
| Pressionado | mudança leve de cor/transformação, quando existir |
| Desabilitado | `disabled` + aparência atenuada |
| Carregando | `is-data-loading` / overlay de sincronização |
| Vazio | bloco/mensagem explícita, não apenas caixa vazia |
| Erro | `--danger` + texto legível |
| Indisponível | texto “indisponível”/“sem dados suficientes”, sem número fictício |

Estado não pode ser comunicado apenas por cor.

### 5.2 Navegação

A navegação inferior possui cinco destinos (`ESPECIFICACAO-NAVEGACAO.md`): Início, Caixinhas, Livro-Caixa, Investimentos e Menu. O Menu (`#viewMenu`) contém as ações secundárias: dashboard, metas, contas, cartões, recebíveis, bancos, categorias, perfil, LABS e novo LOG.

Regras:

- manter o indicador visual coerente com a view ativa;
- não criar nova barra de navegação paralela;
- `dash` e `dashboard` não são aliases (`ESPECIFICACAO-NAVEGACAO.md:22-27`);
- trocar de tema não pode alterar a navegação.

### 5.3 Gráficos

Um gráfico deve conter:

- título que diga o que está sendo medido;
- período ou contexto;
- legenda com significado das séries;
- estado vazio quando não há dados;
- texto alternativo/ARIA quando aplicável.

Cores devem vir dos tokens de gráfico. Gráfico decorativo, sem comparação ou sem interpretação possível, deve ser removido.

### 5.4 Formulários e ações

- Ações principais usam `--accent`; ações secundárias usam superfície e borda.
- Campos devem ter rótulo visível.
- Erros devem aparecer perto do campo afetado.
- Modal é exceção, não solução padrão.
- Se uma ação puder ser resolvida na própria tela, prefira a tela.

---

## 6. Temas

### 6.1 Regra comum

Todos os temas preservam:

- a mesma hierarquia de informação;
- os mesmos significados de `--success`, `--danger`, `--warning` e `--info`;
- a mesma estrutura de componentes;
- contraste suficiente para leitura;
- estados reconhecíveis.

### 6.2 Tema claro

O tema claro padrão usa `--paper:#F8F7F2`, `--surface:#FFFEFA`, `--ink:#19352A` e `--accent:#327957` (`themes.css:41-80`).

Regras:

- não preencher todos os cards com branco puro;
- usar `--paper-2` para apoio;
- manter `--line` discreto;
- não usar sombra forte para separar blocos.

### 6.3 Tema escuro

O tema escuro base usa `--paper:#0F1712`, `--surface:#16211A`, `--ink:#F3EFE4` e `--accent:#C9A86A` (`themes.css:172-222`).

Regras:

- superfícies devem ser ligeiramente mais claras que o fundo;
- evitar verde neon fora do tema Verde escuro;
- evitar cards luminosos desconectados do fundo;
- manter `--accent-foreground` legível sobre `--accent`.

### 6.4 Validação obrigatória

A validação segue a regra única da seção 2.3:

- **Mudança localizada em um componente:** validar nos temas afetados, sempre em claro e escuro.
- **Mudança em tokens globais:** validar nos dez temas, em claro e escuro.
- **Mudança em tipografia, superfícies ou contraste com impacto transversal:** validar nos dez temas, em claro e escuro.

Em todos os casos, observar também:

- 390×844;
- 1440×900;
- estado normal e estado vazio/indisponível quando aplicável.

A definição dos temas afetados acontece antes da implementação e fica registrada como parte da evidência.

---

## 7. Anti-padrões observáveis

| Anti-padrão | Como detectar | Correção |
|---|---|---|
| Dashboard genérico | Cards iguais, ícones em todos os rótulos, métricas sem contexto | Dar finalidade específica a cada bloco |
| Excesso de superfícies | Card dentro de card; um card por número | Agrupar informações relacionadas |
| Gradiente decorativo | Gradiente fora de header/accent aprovado | Remover ou substituir por cor sólida tokens |
| Neon | `--accent` saturado fora dos temas que o definem | Respeitar o tema e contraste |
| Hierarquia plana | Tudo com mesmo tamanho/peso | Aplicar escala de tipografia |
| Ícone sem função | Ícone repetido apenas para “bonito” | Remover ou usar símbolo com significado |
| Modal desnecessário | Ação simples vira etapa separada | Resolver na própria tela |
| Cor instável | Verde usado às vezes como sucesso, às vezes como erro | Separar identidade de estado |
| Gráfico vazio ou decorativo | Canvas sem dado útil | Estado vazio explicativo ou remoção |
| Texto invisível | `--ink-soft` com baixo contraste | Ajustar par no tema |

---

## 8. Critérios de aprovação

### 8.1 Conceitual

- A finalidade da tela está definida?
- A solução usa padrões existentes?
- A hierarquia permite identificar dado principal e ações?
- Existe algum elemento que não contribui para leitura ou ação?

### 8.2 Visual

- Tokens foram usados em vez de valores avulsos?
- Contrastes foram verificados nos temas claros e escuros?
- Superfícies e sombras são discretas?
- Espaçamentos são consistentes em mobile e desktop?

### 8.3 Funcional

- Estados vazio, carregando, erro e indisponível estão representados?
- A navegação continua previsível?
- Dados financeiros continuam legíveis e com formato consistente?
- A mudança não esconde informação relevante?

### 8.4 Evidência

Aprovação exige, no mínimo:

- captura antes e depois;
- captura em mobile e desktop;
- captura em claro e escuro;
- verificação de pelo menos um estado de erro/vazio;
- verificação de contraste ou registro da limitação;
- diff revisado;
- referência ao tema e viewport avaliados.

Uma captura isolada não basta.

---

## 9. Relação com C6

Antes de cada aba do C6:

1. Ler a especificação funcional da aba.
2. Verificar o renderizador atual e os componentes existentes.
3. Consultar este documento e o Design System.
4. Definir a composição por finalidade.
5. Validar a proposta conceitual.
6. Implementar a menor alteração que resolva o problema.
7. Capturar evidências nos temas e viewports exigidos.
8. Registrar exceções.

Decisões aprovadas em C6 anteriores não são reabertas por este documento.

---

## 10. Governança

Mudanças neste documento exigem:

- evidência de problema real;
- impacto avaliado em todas as abas;
- reflexo no Design System;
- atualização de `ESPECIFICACAO-VISUAL.md` quando o baseline mudar;
- atualização de `docs/README.md`;
- registro da decisão e do SHA da publicação.

Não alterar a direção visual por preferência momentânea.

---

## 11. Princípio orientador

O LIVRO-CAIXA deve parecer um produto financeiro projetado, não uma coleção de componentes.

Cada elemento precisa ter uma função. Cada superfície precisa organizar informação. Cada cor precisa ter significado. Cada tela pode ter composição própria, desde que permaneça reconhecível como LIVRO-CAIXA.

A qualidade visual vem da coerência verificável entre tokens, estados, temas e conteúdo — não da quantidade de efeitos.

---

Fim do documento — Versão inicial para validação.
