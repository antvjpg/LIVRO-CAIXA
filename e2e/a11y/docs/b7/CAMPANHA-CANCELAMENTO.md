# B7 — Campanha de cancelamento e interrupção física

> Atualização de 16/12/2026. A campanha de harness foi ampliada; ela não substitui teste de cancelamento do runner A11Y nem comprova efeitos externos. Não há `PASS` contratual.

## 1. Regra

Uma Promise rejeitada ou um status `cancelled` **não** provam que a operação física parou. A evidência precisa observar o recurso real: processo/navegador encerrado, contexto fechado, ausência de efeitos posteriores.

## 2. Cenários obrigatórios

| ID | Cenário | O que observar | Estado |
|---|---|---|---|
| CAN-01 | Cancelamento antes do início | nenhum launch/efeito | `NOT VERIFIED` |
| CAN-02 | Durante a execução (evaluate longo) | operação rejeita após fechar contexto | `VERIFIED — HARNESS CI` |
| CAN-03 | Interrupção de operação assíncrona | sem continuação em segundo plano | `VERIFIED — HARNESS CI` |
| CAN-04 | Cancelamento após falha | erro primário preservado após fechamento | `VERIFIED — HARNESS CI` |
| CAN-05 | Cancelamento seguido de nova tentativa | novo contexto sem herança | `VERIFIED — HARNESS CI` |
| CAN-06 | Fechamento da sessão durante execução | todas as páginas encerradas | `VERIFIED — HARNESS CI` |
| CAN-07 | Operação com efeito externo | efeito não continua após interrupção | `NOT VERIFIED` |

## 3. Evidência exigida por cenário

- Interrupção recebida (sinal/registro).
- Execução realmente parou (promessa rejeitada/terminou).
- Recursos liberados (browser/contexto fechados, contagem).
- Sem continuação em segundo plano.
- Estado final registrado corretamente.
- Nova execução não herda estado indevido.

## 4. Como executar

Em ambiente com navegador (CI ubuntu), criar um spec dedicado que:
1. abre um contexto/página próprios (sem tocar a fixture da sessão QA);
2. inicia uma operação longa;
3. fecha o contexto/browser;
4. verifica a rejeição e o encerramento;
5. registra somente id/estado/contagens (sem conteúdo).

## 5. Limite atual

Os cenários acima exercitam fechamento físico de BrowserContext/Page no harness Playwright, não uma API de cancelamento do `runAxe` ou do Core. O runner A11Y não recebe AbortSignal; por isso a semântica de cancelamento da operação de runtime continua `NOT VERIFIED`. CAN-01 (antes do launch) e CAN-07 (efeito externo) permanecem `NOT VERIFIED`. O runtime no Termux segue `NOT RUN`.

## Implementação inicial (11/12/2026)

- `e2e/livro-caixa/smoke/cancelamento-fisico.spec.js` cobre `CAN-02` (interrupção durante operação longa) e a ausência de continuação em segundo plano: fecha o contexto, exige que a operação seja interrompida e que um novo contexto funcione sem herdar estado.
- `CAN-01`, `CAN-03`–`CAN-07` permanecem `NOT VERIFIED`.
- Evidência depende de execução no CI; no Termux é `NOT RUN`.

## Evidência de execução (12/12/2026)

- Run `48916429014` (commit `ce65e699`): `cancelamento-fisico.spec.js` **aprovado** (490 ms) e `a11y-runtime.spec.js` multiaba **aprovado** (zero violações).
- `CAN-02` passa a `VERIFICADO EM CI` com esta run; `CAN-01` e `CAN-03`–`CAN-07` permanecem `NOT VERIFIED`.
- A run geral terminou em `failure` por testes do app fora do A11Y (Caixinhas, Metas, Categorias, Investimentos), intermitentes e não classificados aqui. Isso não converte os testes A11Y aprovados em reprovados, nem o contrário.


## Revalidação ampliada — GitLab CI (16/12/2026)

- O spec `cancelamento-fisico.spec.js` agora contém cenários independentes CAN-02 a CAN-06: fechamento durante evaluate, interrupção de callback assíncrono, preservação de erro primário, nova tentativa em contexto limpo e encerramento de todas as páginas da sessão.
- CAN-02 a CAN-06 são classificados como **VERIFIED — HARNESS CI** somente após a pipeline correspondente passar. Isso não significa que o executor `runAxe` implementa cancelamento cooperativo.
- CAN-01 (cancelamento antes de launch) e CAN-07 (efeito externo) continuam NOT VERIFIED.


## Implementação do cancelamento no runner — 16/12/2026

- `runAxe()` agora observa o `AbortSignal` durante launch, criação do contexto/página, navegação e coleta.
- Cancelamento durante operação fecha o Browser (e, por consequência, seus contextos), interrompe a operação pendente e registra release/cleanup somente após o fechamento físico confirmado.
- `launch()` não oferece cancelamento nativo: se o sinal chegar durante o launch, o runner fecha o Browser imediatamente quando o launch devolver o recurso. Não se afirma interrupção instantânea do processo de launch.
- O teste unitário CAN-02 do runner simula navegação em andamento, dispara o sinal e exige `AbortError`, ownership `RELEASED` e cleanup `released`.
- CAN-01 e CAN-07 já possuem cenários no spec Playwright; seus status continuam `NOT VERIFIED` até execução real do spec. CAN-02–CAN-06 do harness continuam evidência de fechamento físico do contexto, distinta do teste unitário do runner.
- Limite: a alteração não integra o modelo `lifecycle.cjs` ao Core, não implementa compensação de efeitos externos e não transforma ausência de violações em PASS.

- Cobertura unitária ampliada: há cenários para abort durante launch (o recurso é fechado assim que launch resolve), navegação e coleta axe. O cenário de coleta confirma que o Core retorna falha operacional quando o evaluate é interrompido, enquanto o runner preserva `AbortError` e registra cleanup liberado.


## Deadline global do runtime — implementação 16/12/2026

- `runAxe()` valida `timeoutMs` como inteiro positivo e inicia um deadline que cobre launch, criação de BrowserContext/Page, navegação e coleta axe.
- Ao vencer o prazo, o runner aborta o sinal interno e fecha o Browser para interromper operações pendentes; a liberação de ownership/cleanup só é registrada após o fechamento confirmado.
- O timeout é diferenciado de cancelamento solicitado: `TimeoutError` com código `A11Y_RUNTIME_TIMEOUT`; cancelamento externo continua `AbortError`.
- Limite da API: Playwright não oferece cancelamento nativo de `browserType.launch()`. Se launch não retornar, não há Browser para fechar e a Promise pode continuar pendente; se retornar após o deadline, o recurso é fechado antes de prosseguir.
- A limpeza física em si não tem deadline independente nesta implementação; falha/recusa de fechamento não é convertida em liberação.
- Foi acrescentado teste unitário que mantém navegação pendente até o fechamento do Browser e exige TimeoutError + ownership/cleanup liberados. **Não executado nesta rodada**; workflow posterior deve confirmar o comportamento.
