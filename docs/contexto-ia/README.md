# Contexto para modelos de IA

Esta pasta reúne contexto operacional para agentes de código que trabalham no LIVRO-CAIXA. O objetivo é reduzir perda de contexto quando o modelo ou a sessão muda.

## Como usar

1. Leia este `README.md`.
2. Leia `FERRAMENTAS.md` para conhecer o ambiente e as ferramentas.
3. Leia `PROCESSOS.md` para conhecer o fluxo de trabalho obrigatório.
4. Consulte `../../AGENTS.md` para as regras completas de engenharia.
5. Confirme o estado atual no repositório antes de assumir qualquer versão, arquivo ou comportamento.

## Precedência

A ordem completa está em `../../AGENTS.md` §2: instrução atual do usuário > estado atual do repositório > contratos e dados persistidos > `AGENTS.md` > documentação histórica.

## Processo importante

O processo central é **evidência antes de conclusão** (`AGENTS.md` §53) e as regras de confiabilidade de relatórios estão na §60. Em resumo: nunca converter `BLOCKED`, `NOT RUN`, `INCONCLUSIVO` ou `NOT OBSERVED` em `CONFORME`; `ACHADO` de acessibilidade é documentado, não reprovado.

## Manutenção

- Não colocar segredos, tokens, senhas, cookies ou dados financeiros reais.
- Informações temporais devem ser datadas.
- O inventário detalhado do ambiente está em `../infra/INVENTARIO-AMBIENTE-2026-12-17.md`.
- As correções do actionlint estão em `../infra/ACTIONLINT-CORRECOES-2026-12-17.md`.
