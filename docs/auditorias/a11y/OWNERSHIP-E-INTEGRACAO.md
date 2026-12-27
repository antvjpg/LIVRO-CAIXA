# Ownership e integração — C.O.D.E. A11Y

> **Nota de recorte (2026-12-09, estado observado):** verificar estrutura/ownership atual antes de assumir como vigente.

## Objetivo
Registrar as fronteiras de responsabilidade existentes para finalizar o A11Y sem criar um segundo núcleo de simulação nem transferir ownership entre departamentos.

## Responsabilidades

| Componente | Ownership | Limites |
|---|---|---|
| **SIM** (`e2e/sim`) | Núcleo autônomo de simulação: ambiente, viewport, media features, ações, ponteiro, teclado, toque, assertions e composição de contexto. Mantém contratos e testes próprios. | Não implementa regras de acessibilidade, classificação de achados ou execução específica do RM Audit; não depende do A11Y. |
| **Adaptador Livro-Caixa** (`e2e/adapters/livro-caixa-sim.cjs`) | Traduz ações específicas da aplicação para o contrato público do SIM. | Não implementa primitives genéricas nem integra o núcleo SIM ao A11Y. |
| **RM Audit** (`e2e/a11y/tools/rm-audit.mjs`) | Executa a sonda Reduced Motion, provisiona e limpa identidade QA, coleta runtime, executa a matriz e serializa evidências. Consome SIM e adaptador por suas APIs. | Não duplica primitives do SIM nem decide sozinho o estado contratual global do A11Y. |
| **A11Y** (`e2e/a11y`) | Possui contratos e critérios A11Y, coordena workflow, valida evidências, confronta inventário canônico e publica resultados. Integra o RM Audit como etapa. | Não absorve o núcleo SIM nem duplica o runner RM Audit. |
| **API central C.O.D.E.** (`e2e/api.cjs`) | Compõe e expõe APIs dos departamentos sob demanda. | Não executa auditorias, abre browser ou cria ciclos de dependência. |

## Direção das dependências
- SIM permanece independente de A11Y e dos adaptadores de aplicação.
- Adaptador depende do contrato público do SIM.
- RM Audit consome API central, SIM e adaptador Livro-Caixa.
- A11Y coordena e valida a execução do RM Audit; não é dependência do núcleo SIM.
- API central compõe APIs, sem substituir os owners dos componentes.
- Dependências internas podem ser compostas quando necessário, mas não podem formar ciclos.

## CI e evidência de integração
O job **Contrato A11Y** executa `npm run code:sim`, cobrindo os testes do núcleo SIM e do adaptador Livro-Caixa. O job **RM Audit** executa a sonda que consome essas APIs e confronta `all.json` (inventário integral de 13 alvos) com o marcador canônico.

A publicação global preserva arquivos de evidência em diretórios ocultos e publica:
- `summary.md`: resultados dos jobs, contagens por grupo e relação dos arquivos;
- `manifest.json`: SHA/ref/run, estados dos jobs, quantidade total, caminhos e tamanhos.

## Critérios de interpretação
- Job verde valida apenas os critérios automatizados executados; não declara conformidade WCAG global.
- `INCONCLUSIVO`, `BLOCKED`, `NOT OBSERVED` e `NOT RUN` não equivalem a `CONFORME`.
- Evidência ausente, pacote incompleto ou confronto divergente impede considerar a validação integral concluída.
- A classificação canônica pertence ao inventário documentado; runtime mede e confronta, não altera automaticamente decisões humanas.

## Manutenção
Corrigir cada componente no seu owner e refletir a mudança nos testes/contratos correspondentes. Integrações específicas permanecem em adaptadores. Reaproveitar as fronteiras existentes; não criar nova camada, runner ou API sem necessidade demonstrada.
