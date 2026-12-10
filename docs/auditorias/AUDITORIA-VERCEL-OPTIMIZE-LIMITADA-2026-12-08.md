# Auditoria Vercel Optimize — execução limitada

**Data:** 2026-12-08
**Projeto Vercel:** `caixa` (`prj_Lco0zt1OIWnch4gjHqAKenmPp0qo`)
**Time:** `antvjpg` (`team_KID4j9dvVhFUIAFDQw5WW1eQ`)
**Branch local:** `feat/code-accessibility`
**HEAD local:** `e93acd4235265743613accccd128dd10797ab053`
**Skill:** `vercel-optimize`

## 1. Estado da execução

**LIMITADA. O pipeline oficial da Skill não foi concluído.**

Não foi possível gerar `signals.json` pelo coletor oficial porque:

- o checkout não está vinculado a um projeto Vercel (`.vercel/project.json` e `.vercel/repo.json` ausentes);
- a sessão do Vercel CLI está expirada (`login_required`);
- o framework detectado é `unknown` (`framework: null`), fora da lista suportada;
- o executável `vercel` do Termux tem shebang quebrado, embora o CLI 65.9.0 funcione via `node .../dist/vc.js`.

O projeto e o time foram identificados pelo MCP da Vercel. A auditoria foi adaptada para usar os sinais disponíveis via MCP e o scanner de código da Skill.

## 2. Sinais Vercel obtidos

### Projeto

- Nome: `caixa`
- Framework: `null` (não declarado)
- Node: `24.x`
- Domínios: `livro-caixa-delta-swart.vercel.app`, `caixa-vinicius-942e.vercel.app`, `caixa-git-main-vinicius-942e.vercel.app`
- SSO protection: habilitada para `all_except_custom_domains`
- Latest deployment: `dpl_38QwGJmfnqxRCtYBzWHr3tMVBg3P`, estado `READY`

### Deployments

Foram listados 10 deployments recentes, todos `READY`, todos originados de `feat/code-accessibility`. O mais recente corresponde ao commit `e93acd42`.

### Web Analytics

Consulta de pageviews de `2026-11-24` a `2026-12-08`, agrupada por `requestPath`:

```json
{"data": []}
```

Nenhum pageview retornado.

### Eventos

A consulta de eventos falhou com:

```text
402 payment_required
Accessing Analytics custom events requires an Enterprise or Pro plan.
```

### Runtime errors

Consulta dos últimos 7 dias:

```text
No runtime errors found in the selected time range.
```

### Runtime logs

- Últimos 30 minutos, agrupados por `requestPath`: nenhum grupo retornado.
- Últimos 7 dias: bloqueado pela retenção do plano Hobby, que mantém 1 hora de logs.

### Consulta de observabilidade

Foram tentadas duas consultas MCP para a métrica `vercel.request.count`, com escopo de projeto/time, mas a API respondeu:

```text
400 bad_request
POST /v2/observability/query
```

Portanto **não foi possível confirmar** se o vazio de pageviews significa ausência de tráfego ou ausência de instrumentação. Os nomes de métricas disponíveis foram lidos do schema de observabilidade da Vercel.

## 3. Scanner de código

Execução em diretório novo fora do repositório:

```text
RUN_DIR=/data/data/com.termux/files/usr/tmp/vercel-optimize-9TC7ss
```

Resultado do `scan-codebase.mjs`:

- 594 arquivos examinados;
- 0 rotas detectadas;
- framework `unknown`;
- 15 scanners;
- 2 achados.

Os dois achados foram descartados pela regra da Skill porque têm `trafficIndependent: false` e não estão ligados a uma rota do aplicativo:

1. `.opencode/skills/anti-ai-ui-review/tests/fixtures/content-attributes.html:5` — `<img>` de fixture.
2. `.opencode/skills/vercel-optimize/lib/scanners/max-age-without-s-maxage.mjs:12` — texto de exemplo do próprio scanner.

Nenhum achado independente de tráfego do aplicativo foi encontrado.

## 4. Etapas não executadas

- `merge-signals.mjs`
- `gate-investigations.mjs`
- `deep-dive.mjs`
- `reconcile-candidates.mjs`
- geração de briefs
- investigação por subagentes da Skill
- `verify-and-regen.mjs`
- `render-report.mjs`

Essas etapas dependem do `signals.json` do pipeline oficial ou de candidates válidos produzidos pelo gate. Executá-las sem esses insumos fabricaria um resultado.

## 5. Observações e recomendações

### Recomendações com evidência métrica

**Nenhuma.** Não há tráfego métrico confirmado nem candidate válido do scanner.

### Observações

- O projeto tem deployments recentes e prontos, mas o Web Analytics não retornou pageviews no período.
- Não é possível afirmar se isso é ausência real de tráfego, falta de instrumentação de Web Analytics ou outra limitação de plano/consulta.
- Os runtime errors estão vazios nos últimos 7 dias, mas isso não prova ausência de erros sem tráfego.
- O runtime do Worker/Vercel não tem logs além de uma hora no plano Hobby.
- A proteção SSO está ativa em deployments que não sejam domínios customizados.

### Próximos passos para concluir a Skill

1. Autenticar o Vercel CLI no ambiente, sem colar token no chat:
   ```bash
   node /data/data/com.termux/files/usr/lib/node_modules/vercel/dist/vc.js login
   ```
   ou definir `VERCEL_TOKEN` no ambiente.
2. Vincular o checkout ao projeto e time:
   ```bash
   node /data/data/com.termux/files/usr/lib/node_modules/vercel/dist/vc.js link --yes --project caixa --team antvjpg
   ```
3. Aceitar explicitamente a auditoria limitada para framework não suportado.
4. Se houver tráfego, habilitar Observability Plus ou aceitar auditoria apenas de plataforma/scanner.
5. Reexecutar o pipeline oficial da Skill em um `RUN_DIR` novo.

## 6. Limitações

- Nenhuma recomendação de performance por rota foi produzida.
- Nenhum código do aplicativo foi alterado.
- Nenhum teste de runtime foi executado.
- Nenhum `PASS` contratual foi declarado.
- O resultado desta execução é **não conclusivo** para otimização de performance da aplicação.

---

## Retificação da reverificação (09/12/2026)

> Seção aditiva; o relatório original acima foi preservado. Consultas Vercel via MCP em modo somente leitura.

### Manifesto

| Campo | Valor |
|---|---|
| Auditoria | Reverificação de `AUDITORIA-VERCEL-OPTIMIZE-LIMITADA-2026-12-08` |
| Data | 09/12/2026 (`America/Sao_Paulo`); horário exato não cronometrado |
| Time / projeto | `antvjpg` / `caixa` (`prj_Lco0zt1OIWnch4gjHqAKenmPp0qo`) |
| Commit examinado | `18b5fe32` (`feat/code-accessibility`) |
| Natureza | somente leitura |

### Comparabilidade

- Rodada anterior: 08/12/2026. Agora há 10 deployments `READY`; o mais recente é `dpl_5cayrgGaTSh1ueHmBPFkFFwWUzCh` (commit `18b5fe32`, 09/12/2026). O deployment `dpl_38QwGJmfnqxRCtYBzWHr3tMVBg3P` (`e93acd42`) citado antes agora é o 4º mais recente.
- Projeto: `framework:null`, Node `24.x`, SSO `all_except_custom_domains`, password protection desligada; sem mudança observada.

### Sinais reverificados

| Sinal | Resultado em 09/12/2026 | Estado |
|---|---|---|
| Pageviews (25/11–09/12) | 0 visitantes / 0 pageviews | MANTIDO |
| Eventos de analytics | `402 payment_required` (requestId `iad1:gru1:iad1:sfo1::xzrb8-1796824861791-e527e4ff34ff`) | BLOQUEADO |
| Runtime errors (7d) | nenhum | MANTIDO |
| Runtime logs (30m) | nenhum | MANTIDO |
| Runtime logs (7d) | `400 bad_request`: retenção Hobby de 1h | BLOQUEADO |
| Consulta de observabilidade | não reexecutada | NÃO INVESTIGADA |
| Scanner de código | não reexecutado | NÃO INVESTIGADO |

Pageviews zero continuam sem distinguir ausência de tráfego de ausência de instrumentação.

### Cobertura e veredito

- CONCLUÍDA: projeto, deployments, contagem de pageviews, errors 7d e logs 30m.
- BLOQUEADA: eventos, logs 7d e Observability Plus.
- NÃO INVESTIGADA: consulta de observabilidade e scanner.
- **Veredito:** permanece `LIMITADO`/INCONCLUSIVO para otimização de performance. Nenhuma recomendação por rota foi produzida.

### Preservação

Nenhum código, configuração ou deploy foi alterado; nenhum `PASS` contratual foi declarado.
