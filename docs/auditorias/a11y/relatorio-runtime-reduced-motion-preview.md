# Auditoria runtime de Reduced Motion — Livro-Caixa

## Resultado

A sessão da conta de teste foi restaurada e a página inicial do [preview](https://caixa-git-feat-code-accessibility-antvjpg.vercel.app/) carregou. A inspeção registrou estados e movimentos reais com **`prefers-reduced-motion: no-preference`**, mas a comparação com **`reduce` permanece bloqueada**: o navegador autenticado não oferece emulação dessa preferência, e o navegador separado que a oferece não conseguiu passar pela proteção do preview.

No cenário normal, houve transições efetivamente registradas no fechamento da barra de período e na abertura do overlay de filtros. Isso não é, por si, uma violação de Reduced Motion. Sem observar `reduce`, não há evidência suficiente para declarar conformidade ou registrar um achado de descumprimento da política.

## Preview, acesso e ambiente

- **Rota e aba:** `/`, página inicial da aplicação no preview informado. A página apresentou dados da conta de teste e a ação “SAIR”. A sessão continuava autenticada na aba ao término da inspeção; sua manutenção depende da validade da sessão e do ambiente.
- **Referência de código:** branch [`feat/code-accessibility`](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/tree/feat/code-accessibility). A API do GitLab informou para essa branch o SHA `57d02cb871997f7d9cf4776d4279eced41666c73`. É uma referência da branch, **não um SHA comprovado do deploy**; a versão efetivamente implantada não foi identificada.
- **Política:** [Política A11Y — Reduced Motion](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/raw/feat/code-accessibility/e2e/a11y/docs/b7/POLITICA-REDUCED-MOTION.md).
- **Ambiente:** Chrome `155.0.0.0`, Linux; viewport relatado por `innerWidth × innerHeight`: `1280 × 649` CSS px. A área visual capturada tinha 1265 px de largura por causa da barra de rolagem. A interface aparentava tema claro; as classes de `html` e `body` estavam vazias, o que não determina sozinho a configuração do tema.
- **Media feature efetiva:** `matchMedia('(prefers-reduced-motion: no-preference)').matches = true`; `matchMedia('(prefers-reduced-motion: reduce)').matches = false`. O cenário `reduce` não foi estabelecido nem medido.

## Como as evidências foram obtidas

No navegador autenticado foram feitas leituras de `matchMedia`, `getComputedStyle`, classes e atributos, além de uma consulta a `document.getAnimations()` em repouso. Foram acionados apenas controles transitórios: abrir e fechar a gaveta, expandir e recolher a barra de período, abrir e fechar o painel de filtros e rolar a página. Um observador temporário registrou `transitionrun`, `transitionend`, `animationstart` e `animationend`; foi removido após a coleta. As leituras ocorreram em momentos específicos e podem não capturar movimentos breves já encerrados ou animações em canvas.

A verificação comparativa exigia repetir as mesmas ações nos dois cenários, com a preferência efetiva comprovada em cada um. Apenas o cenário normal pôde ser executado. Os valores computados indicam regras aplicadas no momento da leitura; somente os eventos identificados abaixo evidenciam a execução das transições correspondentes.

**Legenda:** `BLOCKED` = a comparação foi impedida por limitação técnica; `INCONCLUSIVO` = há observação parcial, mas insuficiente para conclusão sobre a política; `NOT OBSERVED` = componente ou estado visual não observado; `NOT RUN` = ação não executada. `ND` = valor não determinado. Nenhum item não observado é tratado como conforme.

## Matriz de observações

Todas as linhas referem-se à rota `/`. Em todas elas, a coluna `reduce` está **ND — BLOCKED**, porque a preferência não pôde ser aplicada na sessão autenticada. Os resultados abaixo expressam a situação da auditoria Reduced Motion, não defeitos presumidos.

| Componente / seletor e estado acionado | `no-preference`: valores e evidência | `reduce` | Resultado |
|---|---|---|---|
| Gaveta `#appDrawerOverlay` e `.app-drawer`; abrir e fechar pelo menu | Abertura: overlay `app-drawer-overlay is-open`, `aria-hidden=false`, `display:block`, `opacity:1`. `.app-drawer`: `transition-property: transform`, `transition-duration: 0.24s`, transformação final de identidade. Após fechar: overlay sem `is-open`, `aria-hidden=true`, `display:none`. Não houve evento da transição do drawer capturado na abertura ou fechamento; não se comprova deslocamento executado. | ND — BLOCKED | **INCONCLUSIVO** para Reduced Motion. A transição é um valor computado, não comprovação de movimento. |
| Overlay `#modalOverlay`; abrir e fechar filtros | Aberto: `modal-overlay open`, `display:flex`, `opacity:1`, transição de `opacity` de `0.2s`, sem animação CSS nomeada. Na abertura houve `transitionrun` e `transitionend` de `opacity`, este com `elapsedTime: 0.2s`. No fechamento capturou-se `transitionrun` de `opacity`; a coleta terminou antes de registrar um possível `transitionend`. Após acomodação: sem classe `open`, `opacity:0`, `pointer-events:none`. | ND — BLOCKED | **INCONCLUSIVO** para Reduced Motion. A transição de abertura foi executada no cenário normal. |
| Painel `#panelFiltros`; abrir e fechar sem preencher ou aplicar | Aberto: classe `panel open`, `display:block`, `transform:none`, `animation-name:none`, `animation-duration:0s`, `transition-property:all`, `transition-duration:0s`. Fechado: classe `panel`, `display:none`. | ND — BLOCKED | **INCONCLUSIVO**; painel aberto e fechado no cenário normal, sem movimento próprio comprovado. |
| Barra `#universalPeriodBar` e `#periodBarBody`; expandir/recolher | Inicial: `period-bar is-collapsed`, corpo `visibility:hidden`, `opacity:0`. Aberta: classe `period-bar`, `aria-expanded=true`, corpo `visibility:visible`, `opacity:1`, `grid-template-rows:82.5px`. Corpo com `transition-property: grid-template-rows, opacity, visibility` e durações `0.3s, 0.3s, 0s`. No fechamento, houve `transitionrun` e `transitionend` para `grid-template-rows` e `opacity`, ambos com `elapsedTime:0.3s`; `.period-bar-chevron` teve `transitionend` de `transform` em `0.2s`. Retornou a `is-collapsed`, `aria-expanded=false`. Mês inalterado. | ND — BLOCKED | **INCONCLUSIVO** para Reduced Motion. As transições de fechamento foram executadas no cenário normal. |
| Navegação `.mobile-bottom-nav` e `::before`; rolagem e retorno | Em desktop, `display:none`; ao rolar até `scrollY:898`, a classe incluía `nav-hidden`, e no retorno ao topo ela foi removida. `::before` tinha propriedades computadas `transform, width, background-color, box-shadow` e durações `0.22s`, mas o pai estava oculto. Não houve observação visual da navegação móvel ou de seu deslocamento. | ND — BLOCKED | **NOT OBSERVED** para movimento visual da navegação inferior; estado móvel não foi testado. |
| Carrossel de cartões; avançar, retroceder e teclado | Não foi identificado um carrossel claramente acionável na inspeção realizada; a busca estática também não o identificou de forma conclusiva. Os cartões visíveis não demonstram um carrossel. | ND — BLOCKED | **NOT OBSERVED** para o componente; interações de carrossel **NOT RUN**. Não se conclui que ele inexista em toda a aplicação. |
| Botões e `.toolbar .quick-action`; controles visíveis | Seis quick-actions: propriedades computadas de transição `background, color, border-color, transform`, duração `0.16s` em cada; `animation-name:none`. Ações financeiras e de importação/exportação não foram acionadas. Foram observados eventos de transição no botão de abertura do menu, sem usá-los como prova de conformidade geral de botões. | ND — BLOCKED | **INCONCLUSIVO**; propriedades computadas não demonstram execução em todos os estados. |
| `.value-refresh`; elementos visíveis em repouso | `animation-name:v1616-value`, `animation-duration:0.26s`, `animation-iteration-count:1`; transformação final `matrix(1, 0, 0, 1, 0, 0)`. `document.getAnimations()` em repouso retornou dez objetos `CSSAnimation` de nome `v1616-value`, todos `playState:finished`, não em execução no momento da consulta. | ND — BLOCKED | **INCONCLUSIVO**; nome e duração computados e objetos finalizados não medem novamente a animação em `reduce`. |
| `.card-lancamento`; cartões visíveis | `transition-property:background-color, border-color, transform`, com `transition-duration:0.18s` para cada propriedade. Leitura de estilo em repouso; transição do cartão não foi reproduzida. | ND — BLOCKED | **INCONCLUSIVO**; interação com o cartão **NOT RUN**. |
| `.tab-content`; amostras ocultas | `animation-name:tab-content-enter`, `animation-duration:0.22s`, `display:none`. A troca de aba não foi acionada porque a implementação local consultada indicou gravação em `sessionStorage`. | ND — BLOCKED | **NOT RUN** para entrada de aba; valores computados em elementos ocultos não comprovam execução. |

A coleta em repouso de `document.getAnimations()` não encontrou animações ativas entre os dez objetos retornados. Isso não exclui movimentos que já terminaram, que ocorreriam em outros estados ou que sejam desenhados em canvas. Deslocamento e escala intermediários não foram amostrados continuamente; os valores de transformação registrados são estados finais. Fora o `::before` da navegação oculta, pseudoelementos não foram medidos sistematicamente.

## Cascata: referência estática, não validação do deploy

Na referência local de [`style/features.css`](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/raw/feat/code-accessibility/style/features.css), próxima à linha 819, consta a regra:

```css
@media (prefers-reduced-motion:reduce){button,.mobile-bottom-nav::before,.tab-content,.value-refresh,.card-lancamento{transition:none;animation:none;}}
```

Também foi identificada uma regra para `#universalPeriodBar .period-bar-body` com `transition:none` sob `reduce`. O código local e o deploy não foram comprovados idênticos, e essas declarações não demonstram quais regras vencem a cascata nem o comportamento efetivo em `reduce`. Não se atribui conformidade ou achado a partir dessas regras isoladas.

## Histórico e bloqueios

Na tentativa anterior, a conta de teste autenticou inicialmente, mas uma reinicialização interrompeu a sessão. Em uma tentativa de restauração, o console mostrou `ReferenceError: closeAllPanels is not defined` no callback de autenticação; esse registro isolado não comprova a causa de toda a falha de login. Após a retomada, recarregar o preview restaurou a sessão autenticada e permitiu as medições descritas neste relatório.

O navegador de testes separado expôs emulação de media features, mas a proteção do preview solicitou autenticação e o Google recusou o acesso com a mensagem “This browser or app may not be secure”. O navegador autenticado não disponibilizou comando de emulação de `prefers-reduced-motion`. Não foram transferidos dados de sessão entre os navegadores.

Para completar a auditoria, é necessário um ambiente autorizado que reúna **a mesma sessão de teste, o preview protegido e a capacidade de aplicar e confirmar tanto `no-preference` quanto `reduce`**. Nele, repetir a matriz, inclusive em viewport móvel e, se identificado, no carrossel, registrando eventos, estilos, pseudoelementos e movimentos efetivos em cada cenário.

## Estado final

Gaveta e painel de filtros foram fechados, barra de período recolhida e rolagem devolvida ao topo. O observador temporário foi removido. A aba do preview permaneceu autenticada e disponível para inspeção complementar enquanto a sessão continuar válida.

A inclusão deste relatório na branch `feat/code-accessibility` foi a única alteração solicitada. Nenhum arquivo-fonte foi modificado intencionalmente; não foram aplicados filtros, alterados dados financeiros ou executados workflows ou pipelines.
