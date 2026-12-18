# Contexto para modelos de IA

Esta pasta reúne contexto operacional para agentes de código que trabalham no LIVRO-CAIXA. O objetivo é reduzir perda de contexto quando o modelo ou a sessão muda.

## Como usar

1. Leia este `README.md`.
2. Leia `FERRAMENTAS.md` para conhecer o ambiente e as ferramentas.
3. Leia `PROCESSOS.md` para conhecer o fluxo de trabalho obrigatório.
4. Consulte `../../AGENTS.md` para as regras completas de engenharia.
5. Confirme o estado atual no repositório antes de assumir qualquer versão, arquivo ou comportamento.

## Precedência

1. Instrução explícita atual do usuário.
2. Código e estado atuais do repositório.
3. Contratos públicos e dados persistidos.
4. `../../AGENTS.md`.
5. Documentação histórica e relatórios antigos.

## Processo importante

O processo central deste projeto é **evidência antes de conclusão**:

- localizar → entender → verificar dependências → planejar → implementar → validar;
- nunca declarar conformidade sem evidência reproduzível;
- `BLOCKED`, `NOT RUN`, `INCONCLUSIVO` e `NOT OBSERVED` nunca viram `CONFORME`;
- `ACHADO` de acessibilidade não reprova a auditoria; ele é documentado;
- falha de infraestrutura, harness ou divergência documental é classificada separadamente;
- commit e push só ocorrem quando solicitados explicitamente.

## Manutenção

- Não colocar segredos, tokens, senhas, cookies ou dados financeiros reais.
- Informações temporais devem ser datadas.
- O inventário detalhado do ambiente está em `../infra/INVENTARIO-AMBIENTE-2026-12-17.md`.
- As correções do actionlint estão em `../infra/ACTIONLINT-CORRECOES-2026-12-17.md`.
