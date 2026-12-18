# Política A11Y — Reduced Motion

> **Estado:** DIRETRIZES APROVADAS PELO PROPRIETÁRIO — formalização documental.  
> **Escopo:** contrato de auditoria A11Y da branch `feat/code-accessibility`.  
> **Natureza:** política normativa para avaliar e registrar o comportamento do aplicativo; não autoriza alterações nos componentes, estilos ou lógica de produção.

## 1. Objetivo

Definir como a auditoria deve avaliar a preferência `prefers-reduced-motion: reduce`, identificando movimentos desnecessários, verificando alternativas estáticas e preservando informação, feedback, navegação e funcionalidade.

A auditoria deve **detectar e relatar** o comportamento observado. A presença de um achado de Reduced Motion, por si só, não deve interromper a execução nem ser convertida em erro operacional. Falhas de infraestrutura, integridade, coleta ou geração de evidência continuam sendo classificadas separadamente.

## 2. Princípios obrigatórios

1. Eliminar movimento decorativo e animações infinitas sem necessidade funcional.
2. Substituir spinners e skeletons animados por alternativas estáticas que preservem a informação de carregamento.
3. Reduzir ou remover deslocamentos, escalas, rotações e transições de entrada/saída.
4. Preservar informações, feedback, navegação, estados e funcionalidades.
5. Nenhuma informação, estado ou funcionalidade pode depender exclusivamente de movimento.

A preferência do sistema deve ser respeitada sem exigir que a pessoa usuária configure uma opção adicional dentro do aplicativo.

## 3. Regras por categoria

| Categoria | Comportamento esperado sob `reduce` | Evidência exigida |
|---|---|---|
| Movimento decorativo | Não executar; usar estado estático ou remover o efeito visual | Regra aplicada e ausência de animação ativa no alvo/estado reproduzido |
| Pulsação, brilho ou movimento infinito | Desativar quando não for indispensável à função | Nome do efeito, alvo e estado computado; confirmar ausência de execução |
| Skeletons | Exibir placeholder estático, sem pulsação ou shimmer | Inspecionar elemento e pseudoelementos; verificar estado durante loading |
| Spinners e indicadores de carregamento | Preservar a indicação de carregamento em forma estática; não depender de rotação | Indicador visível, texto/semântica de status e ausência de rotação |
| Entrada e saída de painéis, drawers, modais e abas | Remover deslocamento/escala e evitar movimento espacial; mudança de estado pode ocorrer imediatamente | Medir transições no estado de abertura, fechamento e troca |
| Transições de cor e opacidade | Avaliar individualmente; só podem permanecer se não produzirem deslocamento, escala ou movimento contínuo e não forem necessárias para comunicar informação exclusiva | Propriedades e duração computadas, justificativa e alternativa estática |
| Gráficos/Chart.js | Preferir renderização sem animação; valores e tendências devem permanecer compreensíveis sem movimento | Instância real com dados, configuração de animação e comparação do estado final |
| Toasts e feedback de sucesso/erro | Preservar mensagem e estado; evitar entrada/saída com deslocamento ou escala | Mensagem, semântica, duração/dispensação e transições observadas |
| Drag and drop e carrosséis | Preservar a operação e o estado final sem animação espacial desnecessária; oferecer alternativa de teclado quando aplicável | Arraste real, estado final, foco e operação por teclado |
| Scroll programático | Não impor rolagem suave sob `reduce`; usar deslocamento imediato | Chamada efetiva, comportamento observado e preferência ativa |
| Atualização de valores e barras | Preservar valor/estado final sem pulsos ou deslocamentos decorativos | Antes/depois, propriedades animadas e valor final acessível |

## 4. Critérios de avaliação

Cada efeito identificado deve ser avaliado por estas perguntas:

- É decorativo, funcional, feedback, carregamento, navegação ou atualização de dados?
- Qual elemento, pseudoelemento ou superfície de desenho é afetado?
- Qual evento ou estado dispara o efeito?
- O que a pessoa perde se o movimento for removido?
- A mesma informação e função permanecem disponíveis em estado estático?
- Sob `reduce`, o efeito é desativado, reduzido, mantido ou não foi possível determinar?
- Existe justificativa funcional específica para uma exceção?

Não presumir que toda declaração CSS é executada. Distinguir definição, referência, gatilho, execução observada e comportamento sob `reduce`.

## 5. Exceções

Exceção é restrita e não automática. Só pode ser proposta quando:

1. O movimento estiver diretamente ligado a uma função essencial e não apenas à estética.
2. A alternativa estática tiver sido analisada e documentadamente não preservar a função.
3. A exceção identificar efeito, alvo, gatilho, duração/continuidade, risco e evidência.
4. A informação principal continuar disponível sem depender exclusivamente do movimento.
5. A exceção ficar marcada como **PENDENTE DE ACEITE HUMANO** até decisão explícita do proprietário.

Não são justificativas suficientes: consistência visual, preferência estética, conveniência de implementação ou existência de uma animação no comportamento padrão.

## 6. Resultados e vocabulário da auditoria

Cada item deve receber um dos seguintes estados:

- **CONFORME:** evidência suficiente demonstra que o comportamento observado atende à política.
- **ACHADO:** evidência demonstra que o comportamento observado contraria uma regra aplicável.
- **INCONCLUSIVO:** a coleta existe, mas não permite concluir.
- **NOT RUN:** o cenário não foi executado.
- **BLOCKED:** a execução foi impedida por dependência ou condição externa identificada.

Os estados descrevem a evidência, não o sucesso do processo. Um ACHADO de acessibilidade deve aparecer no relatório e não reprovar a execução apenas por ter sido encontrado. BLOCKED, NOT RUN e INCONCLUSIVO nunca podem ser convertidos em CONFORME.

A política Reduced Motion não equivale, isoladamente, a uma declaração de conformidade WCAG. O relatório deve evitar essa extrapolação.

## 7. Requisitos mínimos de evidência

Para cada efeito e cenário:

- SHA exato do código auditado;
- preferência efetiva (`no-preference` ou `reduce`) e confirmação por `matchMedia`;
- viewport, tema, aba, estado e ação que reproduzem o efeito;
- arquivo/linha, seletor, keyframe ou chamada JS relacionada;
- elemento e pseudoelemento afetados;
- propriedades e duração computadas;
- estado de execução observado (incluindo animações Web Animations API quando aplicável);
- alternativa estática e impacto funcional;
- resultado, limitação e artefato de origem.

A cobertura deve distinguir cenários executados dos esperados e registrar combinações ausentes. Captura de CSS computado, isoladamente, não prova execução; ausência de objetos em `getAnimations()` não prova ausência de movimento em canvas ou em mecanismos não cobertos pela API.

## 8. Plano de validação para o inventário atual

A matriz de pendências do inventário `auditoria-inventario-animacoes-reduced-motion.md` continua sendo a fonte dos alvos ainda não comprovados. A validação deve priorizar:

1. R03 `diag-pulse` e R05 skeletons: confirmar regressão após futura implementação, sem alterar código nesta branch.
2. `sync-spin`: acompanhar como achado adicional, separado de R04.
3. R02: verificar a transição da barra de período.
4. R04, R06, R07 e R10: reproduzir os estados reais; Chart.js exige dados e sessão QA autorizada.
5. R08 e R09: isolar scroll suave e `.nav-hidden`.
6. Reconciliar as 13 declarações `transition` ainda sem classificação.
7. Revalidar a matriz em viewports/estados pertinentes e registrar SHA de cada execução.

A matriz histórica não deve ser marcada como resolvida apenas porque a política foi aprovada.

## 9. Limite de atuação da branch de auditoria

A branch `feat/code-accessibility` tem finalidade de auditoria, instrumentação, testes, relatórios e documentação do contrato. Nesta política:

- **Permitido:** inspecionar código, acrescentar/ajustar testes de auditoria, coletores, schemas, relatórios e documentação necessários para detectar e evidenciar o comportamento.
- **Não permitido sem autorização específica:** alterar CSS/HTML/JS de produção, componentes, animações, transições, comportamento visual ou funcional do aplicativo.
- **Não permitido por consequência automática:** corrigir o alvo auditado, remover animações, aplicar regras globais ou alterar o design para fazer o relatório passar.
- Toda recomendação corretiva deve ser registrada como achado/proposta para execução em branch apropriada, fora do escopo de auditoria.

A aprovação desta política **não autoriza implementação no aplicativo**. Qualquer futura correção de produção exige decisão e escopo próprios.

## 10. Estado de aprovação

- Direções gerais: **APROVADAS PELO PROPRIETÁRIO**.
- Regras por categoria, critérios de evidência, classificação e limites da branch: formalizados neste documento para orientar a auditoria.
- Inventário técnico: **PARCIAL**, conforme matriz R01–R11 do relatório de inventário.
- Implementação de Reduced Motion no aplicativo: **NÃO AUTORIZADA / FORA DO ESCOPO DESTA BRANCH**.
- Conformidade final: **NÃO DECLARADA**; depende de evidências após execução e, quando houver correções, de auditoria posterior.

