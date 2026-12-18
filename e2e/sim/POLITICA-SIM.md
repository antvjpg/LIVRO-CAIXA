# Política do SIM

**Estado:** APROVADA — aplicação em andamento  
**Escopo:** biblioteca `e2e/sim/` e seus limites de integração  
**Natureza:** requisito arquitetural e política de evolução

## 1. Objetivo

O SIM (Simulação) é uma biblioteca autocontida de capacidades genéricas de interação, instrumentação e simulação de interfaces. Não é suíte de testes, runner, executor de cenários nem orquestrador.

## 2. Princípios obrigatórios

### 2.1 Autonomia e autossuficiência

O SIM responde pelas próprias funcionalidades, componentes, contratos, validações e testes. Deve preferir reutilizar componentes internos existentes antes de criar novas implementações. Autossuficiência não significa reinventar ferramentas consolidadas: APIs nativas do Node.js e do navegador, Playwright e CDP podem ser utilizadas quando tecnicamente necessárias.

### 2.2 Dependências internas

Componentes do SIM podem depender de outros componentes internos quando isso representar composição coerente. Dependências devem ter direção clara, sem ciclos. A API pública reúne os componentes; módulos internos não devem importar a API pública para obter utilitários internos quando isso gerar ciclo.

### 2.3 Dependências externas excepcionais

Uma dependência externa só pode entrar quando houver necessidade técnica concreta não atendida adequadamente por recursos internos ou nativos; estiver justificada e limitada ao componente que precisa dela; e houver avaliação de manutenção, compatibilidade e impacto. Não adicionar dependências por conveniência quando a capacidade já existir no SIM ou nas APIs nativas.

### 2.4 Isolamento departamental

O núcleo não pode depender de A11Y, Helpers, CDP, Reports, Fixtures, E2E ou qualquer departamento do C.O.D.E., nem conhecer regras de negócio do LIVRO-CAIXA. Integrações específicas pertencem a adaptadores externos, preferencialmente em `e2e/adapters/`. Adaptadores podem depender de outros departamentos quando indispensável, sem vazar essa dependência para o núcleo.

### 2.5 Direção das dependências

Consumidores e adaptadores podem depender da API pública do SIM. O SIM não importa a API central `e2e/api.cjs` nem consumidores. Não são permitidos ciclos entre componentes internos.

## 3. Fronteiras de responsabilidade

O SIM oferece interações genéricas com página, teclado, ponteiro, toque, estados de UI, ambiente e sincronização. Fluxos e cenários específicos do LIVRO-CAIXA, seletores e navegação da aplicação, autenticação, sessão de QA, regras financeiras, Firestore, publicação de relatórios, políticas de auditoria e orquestração E2E ficam fora do núcleo. Cenários específicos de aplicação devem residir junto ao adaptador/consumidor correspondente.

## 4. Critérios para novas funcionalidades

Uma funcionalidade só entra quando for genérica, necessária, reutilizável, coerente com a responsabilidade do SIM, não duplicada, testável e compatível com o contrato. Antes de implementar: inventariar equivalentes, avaliar extensão de componente existente, justificar dependências/localização e definir assinatura, retornos, erros e limitações. Mudanças de escopo/contrato exigem aprovação.

## 5. API pública e adaptadores

A API pública fica em `e2e/sim/api.cjs`. Adaptadores são fornecidos pelo consumidor e ficam fora do núcleo. Ações de adaptador não podem sobrescrever ações nativas do SIM e devem permanecer identificáveis e isoladas no contexto.

## 6. Testes e qualidade

Toda funcionalidade exige testes unitários isolados, validação de argumentos, erros previsíveis e testes de contrato quando aplicável. Testes de adaptadores devem estar incluídos em comando de validação documentado. Testes unitários não devem abrir navegador nem acessar serviços externos. Não presumir testes aprovados sem execução e evidência.

## 7. Compatibilidade

Mudanças devem preservar consumidores existentes sempre que possível. Mudanças incompatíveis exigem migração explícita, atualização dos consumidores e testes de regressão. Não remover operações específicas antes de identificar e migrar todos os consumidores.

## 8. Segurança e evidências

O SIM não armazena credenciais ou dados financeiros reais. Erros operacionais não podem ser convertidos em falsos positivos. Relatórios e classificações de auditoria pertencem aos departamentos responsáveis.

## 9. Governança

Exceções de dependência devem registrar justificativa, componente afetado, risco e evidência. O cumprimento da política deve ser demonstrado por auditoria de imports, testes e validação dos consumidores.
