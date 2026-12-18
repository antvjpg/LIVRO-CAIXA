# Política do SIM

**Estado:** PROPOSTA INICIAL PARA REVISÃO  
**Escopo:** `e2e/sim/`  
**Natureza:** política interna de biblioteca de interação

## 1. Objetivo

O SIM é uma biblioteca auxiliar para interações de UI reutilizáveis. Ele não é uma suíte de testes, não é um runner e não substitui o C.O.D.E., o RM Audit ou o E2E.

## 2. Princípios formalizados

### 2.1 Autonomia

O SIM é responsável por suas próprias funcionalidades e componentes.

Implicações:

- mantém o contrato público em `e2e/sim/api.cjs`;
- implementa e evolui seus adaptadores internamente;
- não transfere ao consumidor a responsabilidade por gestos, contexto ou asserções básicas;
- pode mudar detalhes internos desde que preserve o contrato e os testes;
- responde pelos próprios erros de validação e pelos estados que expõe.

### 2.2 Autossuficiência

Não duplicar dependências externas quando puder resolver internamente, mas também não reinventar ferramentas consolidadas sem necessidade.

Implicações:

- preferir APIs nativas, Playwright e CDP já disponíveis;
- uma dependência externa só entra com justificativa, escopo e manutenção claros;
- não copiar implementação de terceiros para dentro do núcleo;
- não criar navegador, servidor, runner ou autenticação próprios;
- quando a ferramenta consolidada já existe no projeto, reutilizá-la em vez de manter cópia interna.

### 2.3 Isolamento

Integrações específicas com outros departamentos ou aplicações ficam em adaptadores, fora do núcleo.

Implicações:

- o núcleo não conhece A11Y, RM Audit, E2E, Firebase ou Vercel;
- `e2e/sim` não importa helpers nem fixtures; dependências externas do SIM são proibidas por padrão;
- adaptadores fazem a ponte entre o SIM e cada consumidor e ficam preferencialmente em `e2e/adapters/`;
- adaptadores podem depender de helpers quando isso for indispensável à integração;
- consumidores externos importam a API central `e2e/api.cjs`;
- integração não altera o contrato central nem cria dependência circular.

### 2.4 Regras derivadas

- Reutilização antes de nova implementação.
- Uma responsabilidade por adaptador: toque, ponteiro, teclado, ações, asserções ou ambiente.
- Nenhuma regra de negócio do LIVRO-CAIXA no SIM.
- Nenhum segredo, conta real ou dado financeiro real.
- Evidência antes de conclusão.
- Mudanças pequenas, compatíveis e testáveis.

## 3. Fronteiras arquiteturais

O SIM pode:

- criar contexto de interação para um `page` existente;
- usar sessão CDP quando o consumidor fornecer uma;
- descrever viewport, tema e preferência de movimento;
- declarar módulos e cenários por contrato.

O SIM não pode:

- abrir navegador;
- autenticar conta;
- limpar Firestore ou conta Auth;
- disparar workflows;
- importar a fachada central `e2e/api.cjs` internamente, pois isso criaria ciclo;
- alterar CSS, HTML ou JavaScript de produção.

Consumidores externos devem preferir a API central `e2e/api.cjs`. Implementações internas do SIM usam os módulos do próprio componente.

## 4. Contrato público

A API pública fica em `e2e/sim/api.cjs`:

- `SCHEMA`: versão do contrato;
- `defineModule(def)`;
- `registerModule(def)`;
- `listModules()`;
- `createContext(options)`;
- `VIEWPORTS`, `normalizeViewport`, `normalizeEnvironment`, `mediaFeatures`.

Regras:

- `defineModule` valida nome, cenários, nomes únicos e função `run`.
- `schema` é reservado e não pode ser sobrescrito pela definição.
- `createContext` exige `page` e `step`.
- `ctx.pointer` e `ctx.keyboard` funcionam com qualquer `page`.
- `ctx.touch` só existe quando há sessão CDP com `send()`.
- `ctx.environment` é descritivo; o SIM não aplica viewport, tema ou mídia.

## 5. Adaptadores de interação

### Toque

- Usa CDP `Input.dispatchTouchEvent`.
- Deve emitir `touchStart`, `touchMove` e `touchEnd` coerentes.
- Deve liberar o toque mesmo em erro.

### Ponteiro

- Usa a API de mouse do Playwright.
- Deve resolver coordenadas após `scrollIntoView`.
- Deve liberar o botão pressionado mesmo em erro.

### Teclado

- Deve cobrir tecla, combinação, texto, Tab/Shift+Tab, Enter/Space e inspeção de foco.
- Não deve depender de animação.

## 6. Asserções

As asserções são exclusivamente de UI:

- visível/oculto;
- classe;
- `aria-expanded`;
- aba ativa;
- texto;
- erros de console.

Cada asserção deve exigir apenas o método de `page` que realmente utiliza. Ausência de um método deve gerar erro claro, não falso positivo.

## 7. Ambiente

`environment.cjs` descreve:

- viewport;
- DPR;
- touch;
- orientação;
- tema e paleta;
- `prefers-reduced-motion`.

Presets não são configuração aplicada. O consumidor continua responsável por `Emulation.setDeviceMetricsOverride`, `Emulation.setTouchEmulationEnabled` e `Emulation.setEmulatedMedia`.

## 8. Evidência e classificação

Quando o consumidor produzir relatório, usar exclusivamente:

- `CONFORME`
- `ACHADO`
- `INCONCLUSIVO`
- `NOT OBSERVED`
- `NOT RUN`
- `BLOCKED`

Regras:

- `ACHADO` não reprova execução de auditoria.
- `INCONCLUSIVO`, `NOT RUN`, `NOT OBSERVED` e `BLOCKED` nunca viram `CONFORME`.
- Falha de infraestrutura deve ser separada de achado funcional.
- Não presumir que uma declaração CSS foi executada.

## 9. Segurança

- Nunca registrar senha, token, cookie ou chave.
- Mascarar e-mail e UID.
- Dados de QA são efêmeros.
- O consumidor é responsável pelo cleanup.
- Não contornar autenticação, proteção de preview ou regras do Firestore.
- URLs de preview devem ser validadas pelo consumidor antes de receber credenciais.

## 10. Testes exigidos

- Testes unitários dos adaptadores com `page`/sessão fake.
- Testes de contrato da API.
- Testes de ambiente e presets.
- Integração mínima com pelo menos um consumidor real.
- Nenhum teste unitário pode abrir navegador.

## 11. Compatibilidade

- `SCHEMA` só muda com justificativa e migração.
- Campos existentes não devem ser removidos sem período de compatibilidade.
- Novas capacidades devem ser opcionais.
- Consumidores antigos devem continuar funcionando.

## 12. Governança

- Mudanças de contrato exigem revisão do proprietário.
- Exceções devem ser registradas com efeito, alvo, gatilho, duração, risco e evidência.
- A política não autoriza alteração de produção.
- O estado da política deve ser atualizado quando o contrato mudar.
