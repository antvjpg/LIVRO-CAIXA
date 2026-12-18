# Auditor semântico de leitor de tela

Local: `e2e/a11y/screen-reader/`

Este módulo complementa o axe-core com:
- árvore de acessibilidade do Chromium via CDP (`Accessibility.getFullAXTree`);
- inspeção DOM de nomes calculáveis, estrutura de títulos, regiões live e diálogos;
- classificação separada de violações, verificações aprovadas e inconclusivas.

## Contrato de resultados

- `violation`: problema demonstrado pela evidência coletada.
- `pass`: verificação satisfeita no escopo observado.
- `incomplete`: informação insuficiente ou regra que exige avaliação humana.
- `UNAVAILABLE`: a árvore AX não pôde ser coletada; a inspeção DOM permanece disponível.

A coleta não reprova a execução por encontrar violações. Exceções operacionais inesperadas da inspeção DOM devem ser tratadas pelo chamador como erro de coleta.

## Limites

Não é um leitor de tela falante e não certifica experiência real com NVDA, TalkBack ou VoiceOver. A ordem de leitura, a qualidade dos anúncios dinâmicos e a pronúncia ainda exigem testes manuais com tecnologias assistivas reais.

## Integração

O chamador Playwright deve importar `collectScreenReaderAudit(page)`, executar após estabilizar a aba/estado e anexar o objeto retornado como JSON. O módulo não cria navegador, não altera a aplicação e não inicia pipelines.
