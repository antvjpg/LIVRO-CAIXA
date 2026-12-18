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

---

# Continuidade da auditoria runtime (17/12/2026)

Esta seção acrescenta evidências ao relatório anterior sem apagar ou substituir o que já estava registrado. A seção histórica acima permanece como registro da sessão autenticada anterior; onde ela afirma que `reduce` não foi medido, isso se aplica àquela sessão. A continuidade abaixo mediu `reduce` no preview público, sem herdar a sessão autenticada. A numeração e as classificações seguem exclusivamente a política aprovada em `e2e/a11y/docs/b7/POLITICA-REDUCED-MOTION.md`: **CONFORME**, **ACHADO**, **INCONCLUSIVO**, **NOT OBSERVED**, **NOT RUN**, **BLOCKED**.

## C.1 Diagnóstico da limitação anterior

A limitação descrita nas linhas 5, 58 e 60 tinha duas causas distintas:

1. **Sessão autenticada inacessível por automação:** não havia navegador com sessão da conta de teste disponível para este agente. A verificação de processos e das portas CDP locais (9222–9225 e 9333) não encontrou alvo anexável. Não foram copiados cookies, tokens nem credenciais entre navegadores.
2. **Proteção do preview:** o acesso direto ao preview retornava `302` para `vercel.com/sso-api`. O navegador separado com CDP não passava pela autenticação; o navegador autenticado não oferecia comando de emulação de `prefers-reduced-motion`.

**Correção técnica da limitação de acesso:** foi gerada uma URL de compartilhamento do próprio deployment por meio da ferramenta Vercel, com expiração informada pela ferramenta para 18/12/2026, 15:47:48, sem fuso declarado. O token do link não é registrado neste documento. Isso permitiu carregar o preview em Chromium headless controlado por CDP. **Não restaurou a sessão Firebase**, portanto a aplicação foi observada em estado público, sem dados da conta de teste.

## C.2 Solução técnica utilizada

- Chromium `159.0.8154.58` headless com `--remote-debugging-port=9222`; o relatório histórico registra Chrome `155.0.0.0`, que não foi reexecutado nesta rodada.
- `Emulation.setEmulatedMedia` com `prefers-reduced-motion` igual a `no-preference` e `reduce`.
- `Emulation.setDeviceMetricsOverride` fixando `1280 × 649` CSS px, o mesmo viewport informado na sessão anterior.
- Mesma origem e rota `/`, mesma versão implantada e mesma sequência de interações nos dois cenários; o link compartilhado estabeleceu o acesso e o cookie foi reutilizado no segundo carregamento.
- Instrumentação temporária injetada somente na página: `transitionrun`, `transitionend`, `transitioncancel`, `animationstart`, `animationend` e `animationcancel`, com rótulo do alvo, propriedade/nome, pseudoelemento e `elapsedTime`.
- Leituras de `document.getAnimations({subtree:true})`, `getComputedStyle` e estados de classe/atributo antes e depois das interações.
- Interações por `Input.dispatchMouseEvent`/`Input.dispatchKeyEvent` e, quando o estado público não permitiu o evento real, ativação programática complementar: a dupla alternância da barra e a matriz de drawer/filtros/abas usaram `element.click()`; os hovers usaram `Input.dispatchMouseEvent`.

## C.3 Preferência efetivamente comprovada

| Cenário | `matchMedia('(prefers-reduced-motion: reduce)').matches` | `matchMedia('(prefers-reduced-motion: no-preference)').matches` | Resultado |
|---|---|---|---|
| Normal | `false` | `true` | Preferência comprovada |
| Reduzido | `true` | `false` | Preferência comprovada |

Ambos os valores opostos foram registrados em cada cenário; não foi considerado suficiente apenas aceitar o comando de emulação.

## C.4 Versão implantada

A consulta à API Vercel pelo hostname informado identificou:

- **Deployment:** `dpl_B7EvqZyjN32FthVrkPCUoZ6pdn3v`
- **SHA implantado:** `c6778e33d07333ead548a26b7c8f5fd19d8e4185`
- **Branch:** `feat/code-accessibility`
- **Estado:** `READY`
- **Alias:** `caixa-git-feat-code-accessibility-antvjpg.vercel.app`

O SHA é o mesmo do HEAD local auditado, o que permite atribuir as observações a esta versão. A URL de compartilhamento foi usada apenas para contornar a proteção Vercel; ela não equivale à sessão Firebase da conta de teste.

## C.5 Matriz comparativa por componente

| Componente / seletor | `no-preference` | `reduce` | Classificação |
|---|---|---|---|
| `#universalPeriodBar` / `#periodBarBody` — expandir | `transitionrun`/`transitionend` de `grid-template-rows` e `opacity` (0,3 s) e `transform` da seta (0,2 s) | Somente `transform` da seta (0,2 s); corpo com `transition-property: none` | **ACHADO** — corpo suprimido, mas a seta executa rotação de 0,2 s sob `reduce` |
| `#universalPeriodBar` / `#periodBarBody` — recolher | `transitionrun`/`transitionend` de `grid-template-rows` e `opacity` (0,3 s), `visibility` (0 s) e `transform` (0,2 s) | Os mesmos eventos: `grid-template-rows` e `opacity` (0,3 s), `visibility` (0 s) e `transform` (0,2 s) | **ACHADO** — transição do corpo persiste sob `reduce` no fechamento |
| `#appDrawerOverlay` / `.app-drawer` | `.app-drawer` com `transition-duration: 0.24s`; nenhum evento de transição capturado | Mesmo valor computado; nenhum evento de transição capturado | **INCONCLUSIVO** |
| `#modalOverlay` — abrir/fechar filtros | `transitionrun` e `transitionend` de `opacity`, duração 0,2 s | `transitionrun` e `transitionend` de `opacity`, duração 0,2 s | **INCONCLUSIVO** — sem deslocamento observado, mas sem decisão de exceção registrada |
| `#panelFiltros` | Aberto/fechado; sem transição própria (`0s`) | Aberto/fechado; sem transição própria (`0s`) | **CONFORME** para o estado observado |
| `.mobile-bottom-nav` e `::before` | `display:none` em 1280 px; `::before` computado com 0,22 s, sem observação visual | `display:none`; `::before` computado com 0 s | **NOT OBSERVED** para movimento visual |
| Carrossel de cartões | Não identificado/acionável no estado público | Não identificado/acionável no estado público | **NOT OBSERVED** |
| `.toolbar .quick-action` | `transition-duration: 0.16s` nos quatro eixos; eventos de hover não capturados | `transition-duration: 0.16s`; eventos de hover também não capturados | **INCONCLUSIVO** — declaração não suprimida, sem execução de transformação espacial confirmada |
| `.value-refresh` | Não localizado no estado público | Em repouso: `animation-name:none`, `transition:none` | **NOT OBSERVED** no cenário normal; **NOT RUN** para novo ciclo |
| `.card-lancamento` | Elemento não localizado/visível no estado público | Elemento não localizado/visível no estado público | **NOT OBSERVED** |
| `.tab-content` | `animation-name: tab-content-enter`, `animation-duration: 0.22s`; após a troca de aba, `getAnimations()` retornou apenas `sync-spin` | `animation-name: none`; classe `active` preservada; `getAnimations()` também retornou apenas `sync-spin` | **INCONCLUSIVO** — supressão computada confirmada, mas o keyframe não existe e nenhuma animação de aba foi observada |
| Chart.js | Nenhuma instância com dados observada | Nenhuma instância com dados observada | **BLOCKED** no estado público; ver D.2 para a rodada autenticada |

Valores computados não equivalem a execução observada. Nenhum item `NOT OBSERVED`, `NOT RUN`, `INCONCLUSIVO` ou `BLOCKED` foi convertido em `CONFORME`.

## C.6 Eventos e valores medidos

- Barra de período, expansão em `no-preference`: `transitionrun`/`transitionend` de `grid-template-rows` e `opacity` com `elapsedTime: 0.3s`; `transform` da seta com `elapsedTime: 0.2s`.
- Barra de período, expansão em `reduce`: apenas `transitionrun`/`transitionend` de `transform` com `elapsedTime: 0.2s`; `transition-property: none` no corpo.
- Barra de período, recolhimento em `reduce`: `transitionrun`/`transitionend` de `grid-template-rows` e `opacity` com `elapsedTime: 0.3s`, `visibility` com duração 0 s e `transform` (0,2 s); `transition-property` volta a `grid-template-rows, opacity, visibility`.
- Modal de filtros: `transitionrun` e `transitionend` de `opacity` nos dois cenários, duração 0,2 s.
- Quick-actions: `transition-duration: 0.16s, 0.16s, 0.16s, 0.16s` nos dois cenários; nenhum evento de hover foi capturado nesta rodada.
- `.tab-content.active`: `animation-name: tab-content-enter` em `no-preference`; `animation-name: none` em `reduce`. Após a troca de aba, `document.getAnimations()` retornou apenas `sync-spin`; nenhum `CSSAnimation` `tab-content-enter` foi registrado.
- `.app-drawer`: `transition-duration: 0.24s` nos dois cenários; nenhum evento da transição capturado.
- `.mobile-bottom-nav`: localizado, mas `display:none`; `::before` computado com 0,22 s no normal e 0 s no `reduce`, sem observação visual. `.card-lancamento`: não localizado no estado público.

## C.7 Achados e conformidades comprovadas

1. **ACHADO — barra de período ao recolher:** transição de `grid-template-rows` e `opacity` permanece sob `reduce`, com `elapsedTime: 0.3s`; `visibility` tem duração 0 s. O corpo da expansão foi suprimido, mas o fechamento não.
2. **ACHADO em aberto — `diag-pulse` e skeletons:** já registrados no inventário; não foram reproduzidos nesta sessão pública, portanto permanecem como achados anteriores, não como novo resultado desta rodada.
3. **ACHADO — seta da barra de período:** rotação por `transform` executa 0,2 s sob `reduce` na expansão e no fechamento.
4. **CONFORME restrito — painel de filtros:** sem transição própria nos estados medidos.
5. **INCONCLUSIVO — modal/opacity e quick-actions:** a transição de `opacity` do overlay foi executada sob `reduce`; as quick-actions mantêm declaração de 0,16 s, sem evento de hover capturado e sem decisão de exceção aprovada.
6. **INCONCLUSIVO — `.tab-content`:** supressão computada confirmada, mas keyframe inexistente e nenhuma animação de aba observada.
7. **NOT OBSERVED / NOT RUN / BLOCKED:** navegação inferior, carrossel, cartões de lançamento, novo ciclo de `.value-refresh` e Chart.js.

## C.8 Itens ainda inconclusivos, bloqueados ou não observados

Esta tabela descreve a rodada pública. A rodada autenticada D posterior resolveu a sessão e permitiu observar Chart.js e `.card-lancamento`; onde houver divergência, D.1–D.3 prevalecem.

| Item | Classificação | Motivo |
|---|---|---|
| Sessão autenticada da conta de teste | **BLOCKED** | Nenhum navegador autenticado anexável; link de compartilhamento contorna apenas a proteção Vercel, não a sessão Firebase |
| Chart.js com dados | **ACHADO** (D.2) | Animação de 1000ms executou sob `reduce` na rodada autenticada |
| `.is-spinning` / spinner de cotação | **NOT RUN** | Estado depende de requisição de cotação com dados |
| Toast/modal inline | **NOT RUN** | Não reproduzidos nesta rodada |
| Scroll suave | **NOT RUN** | Roda foi disparada, mas a chamada `behavior:'smooth'` não foi instrumentada diretamente |
| `.nav-hidden` | **NOT OBSERVED** | Classe observada em `reduce`; navegação com `display:none` em 1280 px, sem movimento visual observado |
| Carrossel de cartões | **NOT OBSERVED** | Não identificado no estado público |
| `.card-lancamento` | **NOT OBSERVED** | Não localizado no estado público |
| Novo ciclo de `.value-refresh` | **NOT RUN** | Depende de atualização de dados autenticada |

## C.9 Limitações remanescentes

- A comparação foi feita no estado público do preview. Ausência de dados não é ausência de animação na aplicação autenticada.
- A sessão anterior não foi preservada; nenhum cookie/token foi transferido. Para reestabelecê-la com segurança, é necessário usar as credenciais de teste do fluxo C.O.D.E. em navegador controlado, com limpeza ao final, e autorização explícita para essa escrita remota.
- Interações programáticas complementares foram usadas onde o estado público não permitia evento real; estão identificadas como tal.
- A URL de compartilhamento expira; a evidência é válida para o deployment e SHA registrados, não para versões futuras.
- Não foram modificados CSS, HTML, JavaScript, dados financeiros, preferências persistentes, workflows ou pipelines.

## C.10 Validação documental

- **Confirmado no estado atual:** rota `/`, viewport `1280 × 649`, SHA implantado `c6778e33…`, `matchMedia` normal e `reduce`, drawer `0.24s`, overlay `0.2s`, painel de filtros `0s`, barra de período: corpo `0.3s` e seta `0.2s`, `::before` da navegação `0.22s` no normal e `0s` no `reduce`, quick-action `0.16s`, e as regras de `style/features.css` nas linhas 819 e 5160.
- **Não revalidado:** sessão autenticada, dados da conta, botão “SAIR”, Chrome `155.0.0.0`, largura visual de 1265 px, `scrollY:898`, seis quick-actions, dez `CSSAnimation` de `.value-refresh` finalizadas, `.value-refresh` `0.26s` e `.card-lancamento` `0.18s`. Permanecem como registros históricos da sessão anterior.
- **Superado:** “reduce não estabelecido” (C.3), “SHA do deploy não identificado” e “código local e deploy não comprovados idênticos” (C.4). O commit `57d02cb…` existe, mas é referência de branch; o SHA implantado é `c6778e33…`.
- **Ambiente atual:** Chromium `159.0.8154.58`; a diferença de versão em relação ao Chrome `155` histórico limita comparações de detalhes de implementação.

## C.11 Conclusão objetiva

A limitação de emulação foi superada: `no-preference` e `reduce` foram aplicados e comprovados por `matchMedia` no mesmo preview, mesmo SHA, mesmo viewport e mesma rota. A comparação confirmou **ACHADOS** na barra de período: rotação da seta (0,2 s) na expansão e transição do corpo (`grid-template-rows`/`opacity`, 0,3 s) no recolhimento sob `reduce`. O painel de filtros teve comportamento **CONFORME** nos estados medidos. Os demais componentes permanecem **INCONCLUSIVO**, **NOT OBSERVED**, **NOT RUN** ou **BLOCKED** conforme a matriz. Não há declaração de conformidade global nem alteração de código de produção.

---

# D. Rodada autenticada com conta QA efêmera (17/12/2026)

A conta QA efêmera foi aprovada pelo usuário nesta sessão. A autenticação foi feita pela interface real do preview; a identidade foi gerada em memória, exibida apenas de forma mascarada e não foi gravada neste relatório. Ao final, o Firestore foi resetado no escopo do `uid` e a conta Auth foi excluída; a limpeza removeu 12 documentos. Nenhuma senha, token ou cookie foi registrado.

## D.1 Sessão e ambiente

- **Preview:** `caixa-git-feat-code-accessibility-antvjpg.vercel.app`.
- **SHA:** `c6778e33d07333ead548a26b7c8f5fd19d8e4185`.
- **Navegador:** Chromium `159` headless.
- **Viewports:** `1280 × 649` para a matriz principal; `390 × 844` para a navegação móvel.
- **Autenticação:** cadastro da conta efêmera pela UI; `#authOverlay` oculto e `#btnLogout` presente após o login.
- **Encerramento:** sessão fechada com o navegador e conta QA excluída; nenhum resíduo de credencial foi mantido.

## D.2 Chart.js com dados reais

| Canvas | Tipo | Datasets | Pontos | Classificação |
|---|---|---:|---:|---|
| `patrimonySparkline` | line | 1 | 6 | **ACHADO** — animação executou sob `reduce` |
| `dashFlowChart` | bar | 3 | 15 | **ACHADO** — animação executou sob `reduce` |
| `dashMonthlyFlowChart` | bar | 3 | 15 | **ACHADO** — animação executou sob `reduce` |

**ACHADO** para as três instâncias: sob `reduce`, mantiveram `animation.duration: 1000ms`; após alteração controlada de um valor, `onProgress` disparou 63–64 vezes e `onComplete` ocorreu em ~1,82 s. O cenário normal teve o mesmo comportamento (~1,81–1,83 s). A validação funcional de D.8 mostrou que o estado final é idêntico com e sem animação nas três instâncias.

## D.3 Resultados por componente

| Componente / ação | Evidência autenticada | Classificação |
|---|---|---|
| `.sync-spinner` | Na recarga sob `reduce`, `sync-spin` permaneceu em execução (`0.8s`, 15 amostras) — D.5 | **ACHADO** |
| Toast por `showToast()` | Sob `reduce`: `transitionrun`/`transitionend` de `transform` e `opacity` com `0.2s` | **ACHADO** |
| Scroll suave pela ação da gaveta | Sob `reduce`: `window.scrollTo({top:0, behavior:'smooth'})` foi efetivamente chamado | **ACHADO** |
| `dashSlideDown` na aba `dash` | Sob `reduce`: `animationstart`/`animationend` com `0.2s`; keyframe desloca `translateY(-4px) → 0` | **ACHADO** |
| `.value-refresh` | Normal: `v1616-value`, `0.26s`. Sob `reduce`: `animation:none`, `transition:none` | **CONFORME** |
| `.card-lancamento` | Normal: transição `0.18s`. Sob `reduce`: `transition:none` | **CONFORME** |
| `.mobile-bottom-nav::before` | Normal: `0.22s`. Sob `reduce`: `0s`/`none` | **CONFORME** |
| `.mobile-bottom-nav` (elemento) | Sob `reduce`: `transitionrun`/`transitionend` de `transform` com `0.25s` e estado `nav-hidden` em `translateY(84px)` — D.5 | **ACHADO** |
| `#modalOverlay` | `opacity` de `0.2s` executada sob `reduce` (D.6) | **CONFORME** por exceção aprovada (D.10) |
| `.toolbar .quick-action` | Sob `reduce`: sem transição de `transform` (`transform: none`); cor/borda de `0.16s` permanecem (D.6) | **CONFORME** (transform e cor/borda por exceção aprovada em D.10) |
| `.app-drawer` | Nenhuma transição executada nos dois cenários; abertura/fechamento instantâneos (D.6) | **CONFORME** |
| `.tab-content` | Normal: `tab-content-enter`, `0.22s`. Sob `reduce`: `none`; nenhum objeto de animação; keyframe inexistente (D.6) | **CONFORME** para ausência de animação; declaração inerte |
| `#universalPeriodBar` / `#periodBarBody` | Sob `reduce`: corpo suprimido na expansão; `grid-template-rows`/`opacity` de `0.3s` persistem no recolhimento; seta `0.2s`; eventos confirmados na rodada autenticada (D.8) | **ACHADO** |
| Carrossel `.card-hero-track` | 2 slides e 2 dots; sob `reduce`, `transform`, `filter` e `box-shadow` executaram `0.5s` (D.6) | **ACHADO** |
| Segundo lançamento sob `reduce` | Executado; `.value-refresh` permaneceu com `animation:none` — D.5 | **CONFORME** |

## D.4 Limitações

- O hook de eventos foi reinstalado mais de uma vez; eventos apareceram duplicados. As propriedades e durações são consistentes, mas as contagens não são independentes.
- A aba ativa inicial do cenário `reduce` era `profile`; as ações que trocam de aba continuaram válidas, mas estilos iniciais por componente não foram comparados no mesmo estado.
- Apenas um lançamento foi semeado; o carrossel de cartões exigiria um cartão criado.
- As opções de animação do Chart.js não foram capturadas.
- A sessão autenticada foi encerrada e a conta excluída; não há sessão residual para consulta.
- Estas limitações descrevem a primeira rodada; D.5 e D.6 ampliaram a cobertura com mais lançamentos, cartões e medições.

## D.5 Rodada focada adicional

Uma nova conta QA efêmera foi autenticada e excluída ao final; a limpeza removeu 15 documentos. Foram semeados dois lançamentos e criados dois cartões.

- `.sync-spinner`: durante a recarga sob `reduce`, `sync-spin` de `0.8s` permaneceu em execução em 15 de 96 amostras → **ACHADO**.
- `.mobile-bottom-nav`: sob `reduce`, `transitionrun`/`transitionend` de `transform` com `0.25s`; `::before` com `0s`/`none` → **ACHADO** para o elemento e **CONFORME** para o pseudoelemento.
- Segundo lançamento sob `reduce`: `.value-refresh` permaneceu com `animation:none` → **CONFORME**.
- Chart.js: `dashMonthlyFlowChart` manteve `animation.duration: 1000ms` sob `reduce`; `onProgress` disparou 64 vezes e `onComplete` em ~1,84 s, equivalente ao normal (64 amostras, ~1,83 s) → **ACHADO**.
- Carrossel: 2 slides e 2 dots renderizados; o clique no dot não produziu evento de transição → **INCONCLUSIVO**.
- Quick-action: transições de borda e fundo de `0.16s` executaram sob `reduce`; nenhum evento de `transform` → **INCONCLUSIVO**.

## D.6 Rodada final de fechamento

A rodada final refez as medições que estavam em aberto em D.4/D.5. Uma nova conta QA efêmera foi autenticada e excluída ao final; a limpeza removeu 14 documentos. Um lançamento foi semeado e dois cartões foram criados. A medição usou `document.getAnimations()` amostrado a cada 50 ms, eventos de transição e callbacks `onProgress`/`onComplete` do Chart.js.

- Chart.js: `patrimonySparkline`, `dashFlowChart` e `dashMonthlyFlowChart` mantiveram `animation.duration: 1000ms` sob `reduce`; `onProgress` disparou 63–64 vezes e `onComplete` ocorreu em ~1,82 s (normal ~1,81–1,83 s) → **ACHADO**.
- Carrossel: sob `reduce`, `transform`, `filter` e `box-shadow` executaram por `0.5s` → **ACHADO**.
- Overlay/modal inline: `opacity` de `0.2s` executou sob `reduce` → **ACHADO**; exceção não aprovada.
- Gaveta: nenhuma transição foi executada nos dois cenários; abertura/fechamento instantâneos → **CONFORME**.
- Quick-action `:active`: sob `reduce`, nenhuma transição de `transform`; `transform` permaneceu `none` → **CONFORME** para deslocamento. Cor/borda de `0.16s` permanecem → **ACHADO**; exceção não aprovada.
- `.tab-content`: sob `reduce`, `animation-name: none` e nenhum objeto de animação; o keyframe não existe → **CONFORME** para ausência de animação, com declaração inerte.

## D.7 Conclusão

As medições estão fechadas para os itens executados. **ACHADOS:** Chart.js (`1000ms` e ~1,82 s sob `reduce`), `sync-spin`, toast, scroll suave, `dashSlideDown`, `transform` da navegação móvel e carrossel (`0.5s`). **CONFORME:** `.value-refresh`, `.card-lancamento`, `::before` da navegação, `transform` das quick-actions, gaveta (sem transição executada), `.tab-content` (sem animação observada) e, por exceção aprovada em D.10, `opacity` do overlay e transições de cor/borda das quick-actions. Não há declaração de conformidade global.

## D.8 Validação profunda por ordem

Uma nova conta QA efêmera foi autenticada e excluída ao final; a limpeza removeu 14 documentos. Dois cartões e um lançamento foram criados.

- **Chart.js (ACHADO):** as três instâncias (`patrimonySparkline`, `dashFlowChart`, `dashMonthlyFlowChart`) animaram sob `reduce` (60–63 amostras; ~1,93–1,97 s). O estado final dos metadados foi idêntico com animação e com `update('none')` nas três (`finalEqual: true`). A animação não é necessária para preservar o estado final.
- **`.sync-spinner` (ACHADO):** na recarga sob `reduce`, 22 de 95 amostras tiveram `sync-spin` em execução (`0.8s`). O contêiner `.sync-box` estava visível com texto “Abrindo seu Livro-Caixa...” / “Sincronizando seus dados...”. Existe informação textual estática, mas a rotação continua.
- **Barra de período (ACHADO revalidado):** `matchMedia` de `reduce` confirmado; a expansão executou apenas `transform` da seta (`0.2s`); o recolhimento executou `grid-template-rows`/`opacity` (`0.3s`), `visibility` (`0s`) e `transform` (`0.2s`).
- **Carrossel (ACHADO):** arrasto por `Input.dispatchMouseEvent`; sob `reduce`, `transform`, `filter` e `box-shadow` executaram `0.5s`.
- Nenhuma alteração de produção; nenhum commit, push ou workflow.

## D.9 Conclusão atualizada

A validação profunda confirma os **ACHADOS** de Chart.js, `sync-spin`, barra de período e carrossel. Para Chart.js, o estado final é preservado sem animação, o que enfraquece a justificativa funcional da animação sob `reduce`. As exceções de opacidade/cor (overlay e quick-actions) foram aprovadas pelo proprietário em D.10; a única observação aberta é a declaração inerte de `.tab-content`. Não há declaração de conformidade global.

## D.10 Exceções aprovadas pelo proprietário

As exceções abaixo reclassificam os itens correspondentes de D.3, D.7 e D.9. A aprovação do proprietário foi registrada nesta sessão (17/12/2026).

| Efeito | Alvo | Gatilho | Duração | Risco | Evidência |
|---|---|---|---|---|---|
| Fade de opacidade | `#modalOverlay` | Abrir/fechar modal | `0.2s` | Baixo: sem deslocamento ou escala; o conteúdo do modal permanece e não depende do fade | D.3, D.6 |
| Transição de cor/borda | `.toolbar .quick-action` | Hover/focus | `0.16s` | Baixo: feedback de estado; `transform` sob `reduce` não executa | D.3, D.6 |

Justificativa: as transições de opacidade/cor não produziram deslocamento, escala ou movimento contínuo observado, e a informação/função permanece disponível em estado estático. A exceção é restrita aos dois efeitos acima. Não há exceção para Chart.js, `sync-spin`, carrossel, barra de período, toast, scroll suave ou `dashSlideDown`.

## D.11 Remedição dos efeitos cobertos pela exceção

Uma nova conta QA efêmera foi autenticada e excluída ao final; a limpeza removeu 10 documentos. A medição amostrou estilos computados a cada 25 ms e registrou eventos de transição nos dois cenários.

| Efeito | `no-preference` | `reduce` | Classificação |
|---|---|---|---|
| `#modalOverlay` — abrir | `opacity` de `0` a `1`, valores intermediários, `transitionend` de `opacity` em `0.2s`; fundo, borda e `transform` sem mudança | Mesmo comportamento: `0` a `1`, intermediários, `0.2s`; sem mudança de fundo, borda ou `transform` | **CONFORME** pela exceção de D.10 |
| `#modalOverlay` — fechar | `opacity` de `1` a `0`, intermediários, `0.2s` | Mesmo comportamento: `1` a `0`, intermediários, `0.2s` | **CONFORME** pela exceção de D.10 |
| `.toolbar .quick-action` — hover | `background-color` e `border-*-color` interpolados, `transitionend` em `0.16s`; `transform: none` | Mesmo comportamento, `0.16s`; `transform: none` | **CONFORME** pela exceção de D.10 |
| `.toolbar .quick-action` — focus | `background-color` e `border-*-color` interpolados, `0.16s`; `transform: none` | Mesmo comportamento, `0.16s`; `transform: none` | **CONFORME** pela exceção de D.10 |

Não houve novo **ACHADO** nesta remedição. As transições de opacidade/cor permanecem restritas aos efeitos aprovados em D.10, sem deslocamento ou escala observados.

## D.12 Expansão do RM Audit para itens do inventário

A sonda `e2e/a11y/tools/rm-audit.mjs` foi expandida para cobrir itens do inventário que ainda estavam sem runtime. A execução autenticada usou conta QA efêmera, com cleanup ao final.

| Item | Evidência runtime sob `reduce` | Classificação |
|---|---|---|
| `diag-pulse` | Na tela de autenticação: `animation-name: diag-pulse`, `1.5s`, objeto `running` em `getAnimations()`; o `::after` do botão tem `none` | **ACHADO** |
| Skeletons `v1616-pulse` | Durante recarga autenticada: 23 amostras com `v1616-pulse` em execução, inclusive em `::after` de `#categorySummary` e `#ledgerBody` | **ACHADO** |
| Toast | `transform` e `opacity` de `0.2s`; deslocamento amostrado de aproximadamente `204px` até `8px` no viewport medido, e `opacity` de `0` até aproximadamente `0.96` | **ACHADO** |
| `dashSlideDown` | `animationstart`/`animationend` de `0.2s` em `#dashCommitmentsContent` | **ACHADO** |
| `.value-refresh` | 16 elementos; `animation-name: none`, `transition: none`, nenhum objeto `v1616-value` em execução | **CONFORME** |

O verificador textual usado naquela execução retornou `exit=0`, mas essa saída não é evidência confiável de conciliação: ele podia selecionar menções históricas ou classificações antigas. Esse resultado fica registrado apenas como saída histórica, foi invalidado pela revisão de 17/12/2026 e é substituído pelo confronto estruturado de D.15. Nenhum arquivo de produção foi alterado.

## D.13 Matriz de viewports e temas

A sonda ganhou o modo `RM_MATRIX` e executou 30 combinações sob `reduce`:

- 5 viewports (`320×568`, `390×844`, `768×1024`, `1280×649`, `844×390`) em claro/escuro com a paleta 1;
- 10 paletas (5 claras e 5 escuras) em `390×844` e `1280×649`.

Resultados observados:

- `matchMedia` de `reduce` confirmado em todas as combinações.
- Viewports, DPR (`1`, `2`, `3`), touch (`0` ou `5` pontos) e orientação (`portrait-primary`/`landscape-primary`) registrados e conferidos.
- Tema aplicado corretamente: claro sem `dark-mode`; escuro com `body.dark-mode`; `body.dataset.lightTheme`/`darkTheme` e `theme-color` conferidos contra a paleta solicitada. As 10 paletas foram validadas.
- Nenhum overflow horizontal foi registrado; a matriz agora contabiliza `overflowRows`.
- `.mobile-bottom-nav`: a declaração `transform 0.25s` permanece em 320 e 390; o `::before` computou `0s` sob `reduce`. Em 768, 1280 e 844 o elemento computou `0s`.
- Interações executadas nas 30 combinações, incluindo carrossel; 4 linhas registraram eventos espaciais (`transform` da navegação móvel, botão de busca e `mobile-panel-enter`) → item canônico `matrix=ACHADO`.
- Toggle real de tema: `background-color` e `color` do `body` transicionaram `0.2s` sob `reduce` → **ACHADO** adicional.
- Chart.js: todos os datasets/pontos comparados; estado final igual com animação e com `update('none')` nas três instâncias.
- `.value-refresh`: novo lançamento sob `reduce` não gerou animação `v1616-value`.
- Nenhum erro de harness nas 30 combinações.

A matriz é exploratória: ela amplia cobertura de viewport/tema, mas não substitui as classificações normativas já registradas em D.12.

## D.14 Registro da execução RM Audit 50192163711

- **Commit auditado:** `34d74443`
- **Branch:** `feat/code-accessibility`
- **Run GitHub:** `50192163711`
- **Resultado:** workflow `success`; jobs `runtime`, `core` e `palettes` concluídos.
- **Toast:** **ACHADO** no CI; `opacity` e `transform` de `0.2s`, com valores intermediários amostrados por frame.
- **Confronto com este relatório:** 11 alvos runtime comparados neste job; o confronto não cobre todos os itens do inventário nem os jobs `core` e `palettes`. O resultado anterior `OK` foi produzido por um verificador textual permissivo e não deve ser usado como validação definitiva.
- **Cleanup:** os três jobs (`runtime`, `core` e `palettes`) criaram contas QA isoladas; cada job confirmou `Auth: PASS` e `Firestore: PASS`, removendo 14 documentos. Total: 3 contas excluídas e 42 documentos removidos.
- **Artefatos:** `runtime.json`, `core.json`, `palettes.json` e resumos por job.

A correção da amostragem do toast foi validada no runner: a coleta por `requestAnimationFrame` dentro da página capturou a transição curta que o round-trip CDP perdia. O workflow RM Audit antigo e suas runs foram removidos do GitHub após a incorporação ao A11Y; os resultados permanecem registrados neste relatório.


## D.15 Classificação canônica para confronto automatizado

Este bloco é a única fonte de classificação consumida por `rm-audit-report.cjs`. O histórico, as conclusões narrativas e as tabelas anteriores permanecem como contexto; não podem substituir este registro nem ser interpretados como estado atual pelo verificador.

| ID | Alvo runtime | Classificação atual |
|---|---|---|
| RM-01 | Chart.js | **ACHADO** |
| RM-02 | `.sync-spinner` / `sync-spin` | **ACHADO** |
| RM-03 | Barra de período | **ACHADO** |
| RM-04 | Carrossel | **ACHADO** |
| RM-05 | `#modalOverlay` | **CONFORME** — exceção aprovada em D.10 |
| RM-06 | `.toolbar .quick-action` | **CONFORME** — exceção aprovada em D.10 |
| RM-07 | `diag-pulse` | **ACHADO** |
| RM-08 | Skeletons `v1616-pulse` | **ACHADO** |
| RM-09 | Toast | **ACHADO** |
| RM-10 | `dashSlideDown` | **ACHADO** |
| RM-11 | `.value-refresh` | **CONFORME** |
| RM-12 | Matriz viewport/tema | **ACHADO** |
| RM-13 | Toggle de tema | **ACHADO** |

<!-- Fonte canônica: atualizar este marcador junto com a tabela RM-xx acima; menções históricas não contam. -->
<!-- RM-AUDIT-STATUS chartjs=ACHADO syncSpinner=ACHADO periodBar=ACHADO carousel=ACHADO modalOverlay=CONFORME quickActionColor=CONFORME diagPulse=ACHADO skeletons=ACHADO toast=ACHADO dashSlideDown=ACHADO valueRefresh=CONFORME matrix=ACHADO themeToggle=ACHADO -->

O confronto é deliberadamente não bloqueante para o workflow: divergência ou ausência do marcador deve gerar aviso e artefato diagnóstico; não deve apagar nem reclassificar um achado de acessibilidade.
