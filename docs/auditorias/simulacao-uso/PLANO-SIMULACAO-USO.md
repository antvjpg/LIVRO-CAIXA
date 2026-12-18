# Plano de simulação de uso por toques

**Data:** 17/12/2026  
**Escopo inicial:** Início, Caixinha, Livro Caixa, Investimento e Perfil  
**Objetivo:** validar interação de UI, não regras de persistência ou cálculos financeiros

## 1. Princípios

- O Sim **não é uma suíte de testes**: é uma biblioteca de interação reutilizável. O runner é um consumidor opcional.
- Integrações com helpers e CDP ficam em adaptadores/consumidores externos; o núcleo do SIM não importa outros departamentos.
- Não criar uma infraestrutura paralela ao C.O.D.E.
- Cada ação espera uma condição observável; `sleep` fixo não é gate.
- Falha gera evidência: passo, estado do DOM, console e screenshot quando possível.
- Cleanup da conta QA em `finally`.
- Nenhum segredo em logs ou artefatos.
- Simulações não destrutivas por padrão: abrir/fechar painéis, alternar estados e restaurar.

## 2. Arquitetura

```text
e2e/sim/
  api.cjs            # contrato interno
  core/
    touch.cjs        # tap, doubleTap, longPress, swipe, drag, scroll (CDP)
    pointer.cjs      # click, hover, doubleClick, drag, scroll (mouse)
    keyboard.cjs     # teclas, combinações, texto, Tab, Enter/Space
    actions.cjs      # ações genéricas de UI
    assertions.cjs   # asserções exclusivamente de UI
e2e/adapters/
  livro-caixa-sim.cjs  # integração do app, fora do SIM

e2e/livro-caixa/simulations/
  inicio.sim.cjs       # cenários consumidores específicos do app
  pockets.sim.cjs
  caixa.sim.cjs
  invest.sim.cjs
  profile.sim.cjs
```

A orquestração de navegador, conta QA e evidência fica com os runners existentes do C.O.D.E.; o Sim não mantém runner próprio.

## 3. camada de toque

`touch.cjs` usa CDP `Input.dispatchTouchEvent`:

```js
tap(seletor)
doubleTap(seletor)
longPress(seletor, duracaoMs)
swipe(seletor, { dx, dy, steps, durationMs })
drag(origem, destino)
scroll(seletor, { dy })
```

Regras:

- resolver o centro do elemento após `scrollIntoView`;
- habilitar `Emulation.setTouchEmulationEnabled` no consumidor;
- emitir `touchStart`, `touchMove` e `touchEnd` com pontos coerentes;
- aguardar dois frames após o gesto;
- nunca silenciar timeout de gesto.

### Teclado

`keyboard.cjs` cobre:

- teclas individuais (`press`);
- combinações (`Ctrl+A`, `Shift+Tab`, `Escape`);
- digitação (`type`);
- navegação (`tab`, `tabTo`);
- ativação de controles (`activate` com `Enter`/`Space`);
- inspeção do foco (`activeElement`).

## 4. Camada de ações

`actions.cjs` reaproveita os helpers existentes:

- `openTab(tab)`;
- `waitForDataReady()`;
- `openDrawer()` / `closeDrawer()`;
- `openPanel(id)` / `closePanels()`;
- `tapFab()`;
- `fillField(id, valor)`;
- `selectOption(id, valor)`;
- `waitForVisible(seletor)`;
- `waitForHidden(seletor)`;
- `readActiveTab()`.

Cada ação registra `before`, `after` e `durationMs`.

## 5. Asserções de UI

`assertions.cjs` verifica apenas interface:

- visível/oculto;
- classe;
- `aria-expanded` / `aria-hidden`;
- aba ativa;
- `data-pos` do carrossel;
- posição de scroll;
- texto de toast;
- erros de console.

Sem Firestore, saldo ou regra financeira nesta camada.

## 6. Consumo

O Sim expõe contexto pronto para um runner existente:

```js
const ctx = sim.createContext({ page, session, step });
await modulo.scenarios[0].run(ctx);
```

Quem abre navegador, autentica a conta QA, recarrega cenários, grava artefatos e faz cleanup é o runner consumidor (C.O.D.E., RM Audit ou E2E). O Sim não duplica essa orquestração.

## 7. Cenários P0

### Início

- abrir aba;
- expandir/recolher barra de período;
- abrir/fechar modal de orçamento;
- alternar sparkline com tap e double tap;
- rolar a tela com swipe.

### Livro Caixa

- abrir aba;
- abrir/fechar painel de banco;
- abrir/fechar filtros;
- expandir/recolher período;
- abrir/fechar painel de novo lançamento;
- abrir/fechar lançamento existente, se houver;
- rolar lista com swipe;
- long press sem navegação inesperada.

## 8. Fases

1. **P0:** core + Início + Livro Caixa.
2. **P1:** Caixinha, Investimento e Perfil.
3. **P2:** cobertura declarada de todos os gestos e consumo por runner existente.
4. **P3:** opcionalmente integrar viewport/tema/reduced motion.

## 9. Critérios de sucesso

- Cada gesto tem teste próprio.
- Cada módulo executa pelo menos tap, double tap, long press, swipe, scroll ou drag quando aplicável.
- Nenhum cenário depende de estado persistido de outro.
- Toda falha tem evidência suficiente para reprodução.
- O Sim não mantém runner próprio; é consumido por um runner do C.O.D.E.
- Cleanup QA é responsabilidade do runner consumidor.

## 10. API interna

Implementada em `e2e/sim/api.cjs`:

```js
const sim = require('./e2e/sim/api.cjs');

const mod = sim.defineModule({
  name: 'caixa',
  scenarios: [{ name: 'filtros', run: async (ctx) => {} }],
});

sim.registerModule(mod);
sim.listModules();

const ctx = sim.createContext({ page, session, step });
// ctx.touch, ctx.actions, ctx.assertions, ctx.step, ctx.consoleErrors

await mod.scenarios[0].run(ctx);
```

Contrato:

- `defineModule(def)` valida `name`, `scenarios`, `scenario.name` e `scenario.run`.
- `registerModule(def)` recusa módulos duplicados.
- `listModules()` devolve os módulos registrados.
- `createContext()` expõe apenas a superfície compartilhada; módulos não acessam CDP bruto.
- `ctx.pointer` está disponível para qualquer `page`; `ctx.touch` só é criado quando há `session` CDP.
- `createContext({ adapter })` mescla ações específicas do app; o núcleo não importa `e2e/helpers/app.cjs`.

Os cenários do Livro-Caixa ficam fora do pacote SIM e são registrados explicitamente pelo consumidor. A API do SIM não os carrega automaticamente. Os contratos têm testes em `e2e/sim/core/api.test.cjs`.

## 11. Estado das fases

- **P0:** implementado com Início e Livro Caixa.
- **P1:** implementado com Caixinha, Investimento e Perfil.
- **P2:** cobertura de gestos declarada; consumo pelos runners do C.O.D.E.
- **P3:** contrato de ambiente implementado; aplicação de viewport/tema/reduced motion fica com o consumidor.

## 12. P3 — contrato de ambiente

`e2e/sim/core/environment.cjs` fornece:

- `VIEWPORTS`: 5 presets (`mobile-320`, `mobile-390`, `tablet-768`, `desktop-1280`, `mobile-landscape-844`) com touch, DPR e orientação;
- `normalizeViewport(valor)`;
- `normalizeEnvironment({ viewport, theme, reducedMotion })`;
- `mediaFeatures(environment)` para `Emulation.setEmulatedMedia`.

`createContext()` aceita `environment` e o entrega normalizado em `ctx.environment`. O Sim apenas descreve o ambiente; abrir navegador, aplicar viewport/tema e emular a mídia continua sendo responsabilidade do runner consumidor. A camada Touch recebe uma sessão compatível com `send()` por injeção; não importa nem cria conexão CDP própria.
