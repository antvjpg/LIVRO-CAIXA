# B7 — Campanha de cancelamento e interrupção física

> Preparação de 11/12/2026. **Não executada.** Estado: `NOT VERIFIED`. Não há `PASS` contratual nem aprovação.

## 1. Regra

Uma Promise rejeitada ou um status `cancelled` **não** provam que a operação física parou. A evidência precisa observar o recurso real: processo/navegador encerrado, contexto fechado, ausência de efeitos posteriores.

## 2. Cenários obrigatórios

| ID | Cenário | O que observar | Estado |
|---|---|---|---|
| CAN-01 | Cancelamento antes do início | nenhum launch/efeito | `NOT VERIFIED` |
| CAN-02 | Durante a execução (evaluate longo) | operação rejeita após fechar contexto | `NOT VERIFIED` |
| CAN-03 | Interrupção de operação assíncrona | sem continuação em segundo plano | `NOT VERIFIED` |
| CAN-04 | Cancelamento após falha | erro primário preservado | `NOT VERIFIED` |
| CAN-05 | Cancelamento seguido de nova tentativa | novo estado, sem herança | `NOT VERIFIED` |
| CAN-06 | Fechamento da sessão durante execução | sessão e recursos encerrados | `NOT VERIFIED` |
| CAN-07 | Operação com efeito externo | efeito não continua após interrupção | `NOT VERIFIED` |

## 3. Evidência exigida por cenário

- Interrupção recebida (sinal/registro).
- Execução realmente parou (promessa rejeitada/terminou).
- Recursos liberados (browser/contexto fechados, contagem).
- Sem continuação em segundo plano.
- Estado final registrado corretamente.
- Nova execução não herda estado indevido.

## 4. Como executar (futuro)

Em ambiente com navegador (CI ubuntu), criar um spec dedicado que:
1. abre um contexto/página próprios (sem tocar a fixture da sessão QA);
2. inicia uma operação longa;
3. fecha o contexto/browser;
4. verifica a rejeição e o encerramento;
5. registra somente id/estado/contagens (sem conteúdo).

## 5. Limite atual

O runtime no Termux é indisponível; nenhum cenário foi executado. O executor A11Y registra cancelamento lógico, mas a interrupção física continua não demonstrada.

## Implementação inicial (11/12/2026)

- `e2e/livro-caixa/smoke/cancelamento-fisico.spec.js` cobre `CAN-02` (interrupção durante operação longa) e a ausência de continuação em segundo plano: fecha o contexto, exige que a operação seja interrompida e que um novo contexto funcione sem herdar estado.
- `CAN-01`, `CAN-03`–`CAN-07` permanecem `NOT VERIFIED`.
- Evidência depende de execução no CI; no Termux é `NOT RUN`.

## Evidência de execução (12/12/2026)

- Run `48916429014` (commit `ce65e699`): `cancelamento-fisico.spec.js` **aprovado** (490 ms) e `a11y-runtime.spec.js` multiaba **aprovado** (zero violações).
- `CAN-02` passa a `VERIFICADO EM CI` com esta run; `CAN-01` e `CAN-03`–`CAN-07` permanecem `NOT VERIFIED`.
- A run geral terminou em `failure` por testes do app fora do A11Y (Caixinhas, Metas, Categorias, Investimentos), intermitentes e não classificados aqui. Isso não converte os testes A11Y aprovados em reprovados, nem o contrário.
