# Metodologia de revisão do LIVRO-CAIXA

**Natureza:** metodologia de auditoria técnica, funcional, documental e de qualidade.  
**Aplicação:** revisões completas, auditorias de funcionalidade, investigação de bugs, análise de regressões e revisão antes de implementar correções.  
**Princípio:** revisar não é apenas encontrar erros; é verificar se o aplicativo está correto, consistente, seguro, reutilizável e alinhado às decisões aprovadas.

## Objetivo

A revisão deve responder se o LIVRO-CAIXA funciona corretamente, se o código está bem estruturado, se o que já existe está sendo reaproveitado, se há duplicidade ou complexidade desnecessária, se os dados financeiros estão íntegros, se a segurança é adequada, se a experiência do usuário é satisfatória, se os testes comprovam o funcionamento e se a documentação representa fielmente o código.

A revisão não termina quando algo funciona. É necessário verificar se funciona da maneira correta, se respeita a arquitetura e se atende aos critérios definidos para o projeto.

---

## 1. Critérios de análise do código

| Critério | O que deve ser verificado |
|---|---|
| Correção | Se o código executa corretamente o que deveria fazer. |
| Reutilização | Se existem funções, componentes, hooks ou estruturas que podem ser reaproveitados. |
| Duplicidade | Se existem implementações repetidas ou desnecessárias. |
| Arquitetura | Se a implementação respeita a arquitetura existente do projeto. |
| Organização | Se arquivos, pastas, funções e responsabilidades estão bem distribuídos. |
| Manutenibilidade | Se o código pode ser atualizado sem criar problemas em outras áreas. |
| Complexidade | Se existem soluções excessivamente complexas para problemas simples. |
| Compatibilidade | Se a implementação funciona com as tecnologias e versões utilizadas pelo projeto. |
| Consistência | Se diferentes partes do aplicativo seguem os mesmos padrões. |

**Regra fundamental:** antes de criar uma nova implementação, investigar se já existe algo que possa ser reaproveitado.

---

## 2. Critérios de funcionamento

Verificar se cada funcionalidade realmente cumpre seu propósito:

- fluxos completos, do início à conclusão;
- operações de cadastro, edição e exclusão;
- persistência dos dados;
- atualização correta das informações na interface;
- cálculos e operações financeiras;
- comunicação entre componentes;
- integração com Firebase e Firestore;
- tratamento de erros e exceções;
- estados de carregamento, vazio e falha;
- comportamento após atualização ou recarregamento da página;
- consistência entre dados apresentados e dados armazenados.

---

## 3. Critérios de experiência e interface

| Critério | Verificação |
|---|---|
| Navegação | Se o usuário consegue navegar sem dificuldades. |
| Hierarquia visual | Se informações importantes recebem destaque adequado. |
| Consistência visual | Se cores, tipografia, ícones e componentes seguem os padrões. |
| Responsividade | Se funciona em diferentes dimensões de tela. |
| Acessibilidade | Se atende aos critérios de acessibilidade definidos no projeto. |
| Feedback | Se ações apresentam respostas claras ao usuário. |
| Usabilidade | Se os fluxos são intuitivos e não exigem etapas desnecessárias. |
| Densidade visual | Se não existem elementos excessivos ou informações desorganizadas. |

---

## 4. Critérios de segurança

Verificar:

- autenticação e autorização;
- isolamento dos dados entre usuários;
- regras de segurança do Firestore;
- validação de entradas;
- proteção contra operações não autorizadas;
- tratamento de informações sensíveis;
- integridade dos dados financeiros;
- proteção contra duplicidade de operações;
- ausência de exposição indevida de informações;
- verificação de permissões em operações críticas.

---

## 5. Critérios de testes

Não basta verificar se o código parece correto. É necessário comprovar o funcionamento.

| Tipo de teste | Objetivo |
|---|---|
| Unitário | Validar funções e unidades isoladas. |
| Integração | Verificar comunicação entre módulos. |
| E2E | Simular fluxos reais de utilização. |
| Regressão | Garantir que correções não quebrem funcionalidades existentes. |
| Convencional | Simular a utilização esperada pelo usuário. |
| Não convencional | Explorar situações incomuns, limites e combinações inesperadas. |
| Acessibilidade | Identificar problemas de navegação, semântica e interação. |
| Responsividade | Verificar diferentes dimensões e condições de tela. |
| Persistência | Confirmar que os dados permanecem corretos após recarregamentos e mudanças de estado. |

Também verificar se os testes existentes são realmente úteis, reutilizáveis, confiáveis e compatíveis com os critérios do aplicativo.

Um teste aprovado não prova que toda a funcionalidade está correta. Um teste ausente não prova que existe defeito.

---

## 6. Critérios de documentação

A revisão não deve ficar restrita ao código. Comparar implementação e documentação e verificar se:

- a documentação está atualizada;
- decisões técnicas estão registradas;
- requisitos aprovados foram implementados;
- Notion e GitHub estão coerentes;
- contratos, testes e código não divergem;
- histórico e evidências foram preservados;
- documentos duplicados foram evitados;
- o status real das atividades está correto;
- pendências possuem correções objetivas.

Uma funcionalidade implementada não significa automaticamente que sua documentação esteja concluída.

---

## 7. Classificação dos achados

Cada problema deve receber classificação fundamentada em evidências.

| Classificação | Significado |
|---|---|
| Crítico | Compromete segurança, integridade financeira ou funcionamento essencial. |
| Alto | Problema importante que compromete uma funcionalidade ou fluxo relevante. |
| Médio | Problema que prejudica usabilidade, consistência ou manutenção. |
| Baixo | Ajuste pontual, melhoria ou inconsistência de menor impacto. |
| Atendido | Critério verificado e comprovadamente atendido. |

> Os rótulos acima normalizam a tabela original, cujos textos de significado foram preservados.

Separar também a natureza do achado:

- **Bug comprovado:** existe comportamento incorreto reproduzível ou evidência técnica suficiente.
- **Problema identificado:** existe inconsistência, mas ainda falta comprovação do impacto.
- **Melhoria:** oportunidade de evolução, sem necessariamente existir defeito.
- **Risco:** condição que pode gerar problemas futuros.
- **Dúvida técnica:** informação insuficiente para concluir.

Não classificar suspeita como bug comprovado. Registrar o que é fato observado, interpretação, hipótese e item não verificado.

---

## 8. Execução da revisão

1. **Investigar o contexto:** entender funcionalidade, finalidade, arquitetura e histórico.
2. **Examinar o que já existe:** procurar implementações, componentes, testes e documentação reutilizáveis.
3. **Comparar alternativas e decisões:** verificar se o comportamento atual respeita requisitos e decisões aprovadas.
4. **Identificar e reproduzir problemas:** não classificar suspeitas como bugs confirmados.
5. **Definir correções:** especificar arquivo, problema, alteração necessária e resultado esperado.
6. **Implementar incrementalmente:** evitar alterações fora do escopo e preservar o que funciona.
7. **Realizar revisão independente:** conferir alterações e executar novamente os testes pertinentes.
8. **Registrar evidências:** atualizar Notion, documentação e registros técnicos.
9. **Validar a conclusão:** só considerar concluído com evidências suficientes.

---

## 9. Regras que não podem ser ignoradas

- Não adivinhar: investigar antes de propor alterações.
- Reutilizar primeiro: não criar estruturas novas sem verificar as existentes.
- Não corrigir apenas superficialmente: investigar a causa raiz.
- Não alterar fora do escopo: preservar funcionalidades não relacionadas.
- Não desfazer commits: preservar histórico e alterações existentes.
- Não confundir implementação com aprovação.
- Não concluir sem evidências.
- Preservar o histórico: documentos antigos continuam identificados como históricos.
- Manter Notion e GitHub coerentes.
- Manter a decisão humana para aprovações que dela dependem.
- Nunca converter estado não verificado, bloqueado, parcial ou desconhecido em aprovação.

---

## 10. Critério final de qualidade

Uma revisão completa deve responder:

- O aplicativo funciona corretamente?
- O código está bem estruturado?
- Estamos reaproveitando o que já existe?
- Existem duplicidades ou complexidade desnecessária?
- Os dados financeiros estão íntegros?
- A segurança está adequada?
- A experiência do usuário está satisfatória?
- Os testes realmente comprovam o funcionamento?
- A documentação representa fielmente o código?
- As pendências estão identificadas e possuem correções objetivas?
- As alterações foram verificadas independentemente?
- Existem evidências suficientes para considerar o trabalho concluído?

## Interpretação central

Não basta um aplicativo que funcione. O objetivo é um aplicativo tecnicamente consistente, financeiramente confiável, acessível, reutilizável, documentado e sustentável para evoluir.
