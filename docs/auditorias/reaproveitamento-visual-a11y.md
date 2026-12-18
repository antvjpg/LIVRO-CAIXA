# Reaproveitamento dos testes visuais para o A11Y

## Objetivo

Avaliar o que da infraestrutura de `e2e/livro-caixa/visual/` pode ser reutilizado pelo harness `e2e/a11y/`, sem tratar testes de layout como testes de acessibilidade.

## Conclusão

Reaproveitamento recomendado apenas para infraestrutura de navegador, abertura de painéis, medições objetivas e evidências. As asserções visuais não devem ser promovidas a asserções A11Y.

## Reutilizável

- Lançamento do Chromium no Termux com `PW_CHROMIUM_EXECUTABLE`.
- Servidor HTTP estático embutido.
- Espera de prontidão do app e do DOM.
- Mapa de abridores reais dos painéis.
- Captura de screenshot, console e diálogos.
- Medições de overflow, corte, controles sem altura e texto abaixo do tamanho mínimo.
- Conexão CDP direta de `audit-categorias.mjs`.
- Estrutura de relatórios JSON/Markdown.

## Não reutilizável como A11Y

- Árvore de acessibilidade.
- Papéis e nomes acessíveis.
- Labels, `aria-*` e relações de formulário.
- Ordem de foco e navegação por teclado.
- Contraste WCAG.
- Regras axe-core, `violations`, `passes` e `incomplete`.
- Estados `not-applicable`, `unknown` e `inapplicable`.
- Proveniência, sanitização e gate de publicação.

## Plano de integração

1. Extrair lançamento de Chromium, servidor estático, prontidão e evidências para `e2e/helpers/`.
2. Fazer os scripts visuais consumirem o helper compartilhado.
3. Criar `e2e/a11y/adapters/playwright-cdp-adapter.cjs` implementando `collect(request)`.
4. Retornar `accessibility` opaco e `provenance`; o Core não interpreta regras WCAG.
5. Reutilizar os IDs dos painéis como catálogo inicial de cenários.
6. Separar painel vazio, autenticado, tema claro/escuro e viewports.
7. Criar testes unitários com página/sessão fake.
8. Executar integração real apenas em CI/Linux, pois Playwright não roda no Android.

## Dependências futuras

Axe-core e `@axe-core/playwright` exigem autorização e alteração de dependências. Não estão instalados nesta etapa.

## Riscos

- Porta CDP fixa e conexão própria no script de categorias.
- Overlay de autenticação oculto: os painéis são medidos no estado vazio.
- Screenshots e payloads brutos exigem sanitização antes de publicação.
- `visual/saida/` é evidência histórica gerada, não fixture confiável.

## Critério de aceite

O A11Y reutiliza infraestrutura compartilhada sem duplicar navegador, servidor ou ciclo de evidência; coleta semântica permanece responsabilidade nova do adapter A11Y; nenhum estado não-PASS é convertido em `PASS`.
