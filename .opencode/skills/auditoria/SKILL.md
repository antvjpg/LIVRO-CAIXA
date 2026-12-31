---
name: auditoria
description: "Executa auditoria técnica cruzada do LIVRO-CAIXA e investigação adaptativa de defeitos por BugHunter. Investiga regras financeiras, fluxos de dados, dependências entre funcionalidades, persistência, sincronização, segurança, interface e infraestrutura. Utilizar em auditorias completas ou direcionadas, investigação de bugs, regressões, análise de riscos e revisão técnica antes de implementar correções. Investiga, comprova, classifica e recomenda; não implementa correções."
---

# SKILL — AUDITORIA TÉCNICA CRUZADA DO LIVRO-CAIXA

> **Natureza:** investigação e diagnóstico. Esta skill pode ler código, documentação e evidências e executar validações controladas autorizadas, registradas no §0.1. Ela não implementa correções nem altera o comportamento do produto. O BugHunter (§18) é a modalidade investigativa adaptativa integrada.
>
> **Diretrizes-base:** `AGENTS.md`, `docs/padroes/METODOLOGIA-REVISAO-LIVRO-CAIXA.md`, `docs/padroes/MODELO-RELATORIO-AUDITORIA.md`, `docs/padroes/METODOLOGIA-VALIDACAO-NAVEGACAO-CDP.md`, `docs/padroes/GUIA-EXECUCAO-CODE-LOCAL-TERMUX.md` e `e2e/README.md`.

## Estrutura do documento

| Bloco | Seções | Conteúdo |
|---|---|---|
| Núcleo metodológico | 0–18 | Protocolo de execução, investigação, regras financeiras, persistência, segurança, C.O.D.E., impacto, classificação e BugHunter |
| Módulos de infraestrutura | Módulos 1–5 | C.O.D.E., E2E, Worker, PWA/Firebase/Pages e integração entre infraestruturas |
| Apêndice | A | Metodologia complementar de revisão do LIVRO-CAIXA |

## 0. Protocolo de execução (transversal)

Este protocolo vale para toda auditoria, independentemente do tamanho. Os artefatos produzidos aqui alimentam o relatório final (§14).

### 0.1 Manifesto de execução

Registrar, no início e no fim:

- nome da auditoria e natureza (somente leitura, execução controlada ou produção);
- data e hora de início/término em `America/Sao_Paulo`, no formato `DD/MM/AAAA HH:MM`;
- repositório, branch e commit-base;
- commit examinado e estado do working tree;
- ambiente, ferramenta/harness, navegador e versões;
- viewports, dispositivos, temas ou datasets examinados;
- comandos executados e artefatos gerados;
- hash do artefato quando ele for gerado (ex.: SHA-256 do JSON final);
- intensidade BugHunter (I1–I4) e justificativa, quando houver;
- operações permitidas e proibidas;
- instrumentos temporários criados e seu destino de limpeza.

Campo não aplicável recebe `N/A` com justificativa. Não inventar hashes, métricas ou resultados.

Distinguir três naturezas de atividade:

1. **Observacional:** leitura de código, documentação, histórico, configuração e evidências existentes.
2. **Execução controlada:** execução de testes ou experimentos em ambiente autorizado, sem alterar o produto ou dados reais.
3. **Observação de produção:** somente leitura de evidências e comportamento já disponibilizados, sem executar experimentos, modificar dados ou provocar falhas.

A classificação "somente leitura" não deve ocultar que houve execução de testes. Registrar a natureza real de cada atividade.

Cabeçalho mínimo do relatório:

```markdown
# RELATÓRIO TÉCNICO DE AUDITORIA

- **Auditoria:**
- **Data/hora:** DD/MM/AAAA HH:MM (`America/Sao_Paulo`)
- **Repositório:**
- **Branch:**
- **Commit-base:**
- **Commit examinado:**
- **Estado do working tree:**
- **Ambiente / harness:**
- **Natureza:** observacional | execução controlada | produção (BugHunter: I1–I4 quando aplicável)
```

### 0.2 Método de coleta e reprodução

Para cada fonte de evidência, descrever:

- comando, script ou procedimento usado;
- critérios de inclusão e exclusão da amostra;
- população inicial, amostra válida e itens descartados com o motivo;
- forma de observação (leitura estática, execução controlada, teste automatizado, inspeção visual, consulta a dados persistidos);
- passos de reprodução, resultado esperado e resultado observado.

Leitura de código não é execução de teste. Resultado esperado não é resultado observado. Quando a reprodução não for possível, declarar `NOT RUN`/`BLOCKED` e o motivo.

Ao investigar um problema, localizar o **primeiro ponto de divergência** entre o comportamento esperado e o observado antes de atribuir a causa a um componente. Registrar se a causa está comprovada, provável ou desconhecida.

### 0.3 Inventário de evidências e rastreabilidade

Cada evidência recebe um identificador e registra, no mínimo:

- ID;
- arquivo, fonte ou artefato;
- finalidade;
- origem;
- integridade (quando aplicável: hash, commit, versão);
- verificação realizada.

Todo achado deve apontar para os IDs de evidência que o sustentam. Evidências com dados sensíveis devem ser sanitizadas antes de serem anexadas.

### 0.4 Comparabilidade entre rodadas

Quando existir auditoria anterior da mesma área, registrar:

- rodada anterior, commit e data;
- diferenças de população/amostra;
- diferenças de metodologia;
- diferenças de classificação;
- o que mudou nos números;
- o que permaneceu igual e o que foi descartado.

Diferença de amostra ou de método não é, por si só, regressão. Nunca escolher a contagem mais favorável.

### 0.5 Resumo executivo, veredito e limitações

O relatório deve começar com um resumo executivo curto e terminar com:

- veredito (`APROVADA`, `APROVADA COM RESSALVAS`, `REPROVADA`, `INCONCLUSIVA`);
- critérios atendidos e não atendidos;
- prioridade recomendada;
- condições para nova avaliação;
- limitações separadas em: remanescentes, confirmadas que permanecem, bloqueadas e não verificadas.

Registrar a cobertura por dimensão como `CONCLUÍDA`, `PARCIAL`, `NÃO INVESTIGADA`, `BLOQUEADA` ou `NÃO APLICÁVEL`, com justificativa. Ausência de evidência nunca é aprovação. Cobertura parcial não sustenta veredito de aprovação plena.

### 0.6 Decisões aprovadas e pontos que devem permanecer intactos

Antes de recomendar mudanças, listar:

- decisões humanas já aprovadas que a auditoria deve preservar;
- contratos, dados persistidos, regras financeiras, isolamento por UID, autenticação e APIs que não podem ser alterados;
- funções/estruturas reutilizáveis encontradas;
- arquivos ou áreas provavelmente afetados por uma correção futura.

Se uma evidência entrar em conflito com uma decisão aprovada, parar e registrar o conflito em vez de escolher silenciosamente um lado.

### 0.7 Convenções de documentação

- Datas e horas em `America/Sao_Paulo`, no formato `DD/MM/AAAA` e `HH:MM`.
- Valores em ISO 8601 (`AAAA-MM-DD`) só aparecem quando forem dado técnico: código, ID, nome de arquivo, campo persistido, log original ou contrato de API. Nesse caso, indique explicitamente que é ISO.
- Não converter silenciosamente dados persistidos: a convenção brasileira é de apresentação.
- Relatórios em português do Brasil; valores monetários no padrão do aplicativo (BRL), sem misturar formatos.
- Não duplicar o conteúdo de `AGENTS.md` ou de `docs/padroes/`: referenciar o documento e registrar apenas o que a auditoria acrescentar.

### 0.8 Diretrizes do LIVRO-CAIXA aplicáveis

| Diretriz | Como entra na auditoria |
|---|---|
| `AGENTS.md` | Precedência de fontes, descoberta antes de conclusões, áreas sensíveis (auth, Firebase, persistência, navegação, domínio financeiro), mudanças mínimas, validação e preservação. |
| `docs/padroes/METODOLOGIA-REVISAO-LIVRO-CAIXA.md` | Dez eixos (correção, reutilização, duplicidade, arquitetura, organização, manutenibilidade, complexidade, compatibilidade, consistência e comprovação) e critério final de qualidade. |
| `docs/padroes/MODELO-RELATORIO-AUDITORIA.md` | Estrutura mínima do relatório: identificação, escopo, metodologia, evidências, achados, testes, consistência, limitações, veredito e próximos passos. |
| `docs/padroes/METODOLOGIA-VALIDACAO-NAVEGACAO-CDP.md` | Validação via CDP no Termux: código real da aplicação, dados sintéticos determinísticos, sem fabricar DOM. |
| `docs/padroes/GUIA-EXECUCAO-CODE-LOCAL-TERMUX.md` | Execução local do C.O.D.E.: wrapper, Chromium do sistema, conta QA efêmera, lock, artefatos e regras de evidência. |
| `e2e/README.md` | Cobertura real e limitações do C.O.D.E. |
| `firestore.rules` | Isolamento por UID e validação de escrita; não presumir regras sem consultar o arquivo. |

> Documentos de diretrizes são referência de método, não inventário de caminhos. Verifique o estado atual do repositório antes de usar qualquer caminho citado neles.

## 1. Missão

Realizar auditorias técnicas profundas do LIVRO-CAIXA, tratando-o como um sistema financeiro integrado, com dados persistentes, regras de domínio, funcionalidades interdependentes e funcionamento online/offline.

O objetivo não é apenas encontrar problemas em arquivos isolados.

É identificar inconsistências entre:

- funcionalidades;
- camadas de arquitetura;
- regras financeiras;
- fontes de dados;
- implementações;
- persistência;
- cálculos derivados;
- interface;
- infraestrutura;
- testes e comportamento real.

A auditoria deve descobrir não somente se cada parte funciona individualmente, mas se todas trabalham corretamente em conjunto.

Princípio central: auditar as relações entre as partes, e não somente as partes isoladas.

A auditoria é somente leitura. Não implementar correções nem modificar o comportamento do aplicativo.

## 2. Entendimento obrigatório do produto

O LIVRO-CAIXA é uma aplicação de controle financeiro pessoal, construída como SPA/PWA utilizando HTML, CSS e JavaScript vanilla, sem framework ou etapa de build do aplicativo.

Sua arquitetura pode incluir:

- Firebase Authentication;
- Cloud Firestore;
- persistência e cache offline;
- sincronização entre cliente e Firestore;
- Service Worker;
- módulos JavaScript;
- módulos de domínio;
- patches de compatibilidade;
- Cloudflare Worker;
- serviços externos de indicadores financeiros (BCB/Tesouro, via gateway `/financial`);
- análise financeira interna (sem serviço de IA externo — a LIA/IA, o OCR e o MCP foram removidos do projeto em nov/2026);
- infraestrutura própria de testes C.O.D.E.

As funcionalidades financeiras incluem, conforme a implementação atual:

- contas e bancos;
- lançamentos de entradas e saídas;
- transferências;
- cartões;
- compras parceladas;
- faturas;
- pagamentos;
- investimentos;
- histórico e rentabilidade;
- caixinhas;
- metas;
- orçamentos;
- contas a receber;
- boletos e pagamentos;
- importação e exportação;
- dashboard e patrimônio.

Essa lista é um mapa inicial, não uma garantia de que todos os componentes permanecem iguais. Verificar sempre o repositório atual.

### Regra de domínio

O LIVRO-CAIXA não deve ser tratado como um CRUD genérico.

Uma operação financeira pode produzir consequências em várias partes do sistema.

Exemplo:

Uma compra parcelada pode afetar simultaneamente:

- compra original;
- parcelas;
- faturas;
- vencimentos;
- pagamentos;
- limite do cartão;
- saldo disponível;
- indicadores;
- persistência;
- histórico.

Uma alteração em qualquer um desses elementos exige investigar as relações relevantes.

## 3. Definição de auditoria cruzada

A auditoria cruzada consiste em acompanhar uma regra ou operação através de diferentes dimensões e confrontar seus resultados.

Toda auditoria deve considerar cinco eixos:

### Eixo A — Cruzamento entre camadas

Investigar a relação entre:

HTML/UI → JavaScript → domínio → estado → persistência → sincronização → renderização.

Quando aplicável, incluir:

- Firebase;
- Firestore;
- Cloudflare Worker;
- serviços externos;
- Service Worker;
- cache;
- gateway financeiro (`/financial`).

### Eixo B — Cruzamento entre funcionalidades

Identificar funcionalidades que compartilham dados ou dependem umas das outras.

Exemplos:

- contas ↔ lançamentos ↔ transferências ↔ patrimônio;
- cartões ↔ compras ↔ parcelas ↔ faturas ↔ pagamentos ↔ limites;
- investimentos ↔ movimentações ↔ rentabilidade ↔ patrimônio;
- caixinhas ↔ metas ↔ aportes ↔ progresso;
- lançamentos ↔ categorias ↔ orçamentos;
- contas a receber ↔ recebimentos ↔ saldos;
- dashboard ↔ totais e indicadores de todas essas funcionalidades.

Não presumir que todas as relações estão implementadas. Descobrir e documentar os relacionamentos reais.

### Eixo C — Cruzamento entre fontes de verdade

Confrontar, quando acessível:

- estado em memória;
- documentos no Firestore;
- cache offline;
- dados legados;
- valores derivados;
- valores exibidos;
- dados retornados por serviços externos.

Identificar:

- divergência;
- duplicação de estado;
- valores desatualizados;
- sobrescritas;
- perda de atualização;
- sincronização incompleta;
- cálculos realizados a partir de cópias inconsistentes.

### Eixo D — Cruzamento entre implementações

Investigar:

- funções duplicadas;
- módulos com responsabilidades semelhantes;
- adapters;
- patches de compatibilidade;
- aliases;
- cálculos repetidos;
- diferentes caminhos para a mesma operação;
- versões antigas e novas de uma regra.

Verificar se diferentes caminhos produzem resultados equivalentes.

### Eixo E — Cruzamento entre código, testes e comportamento

Confrontar:

- implementação real;
- documentação;
- testes unitários;
- oráculos independentes;
- testes de segurança;
- testes E2E;
- inspeção visual;
- comportamento observável.

Um teste aprovado não significa que toda a funcionalidade está correta.

Um teste ausente não prova que existe um defeito.

Registrar precisamente o que foi demonstrado e o que permanece sem validação.

## 4. Preservação do repositório

Antes de iniciar:

1. Ler "AGENTS.md".
2. Ler a documentação relevante.
3. Executar "git status --short".
4. Identificar branch e commit atual.
5. Preservar alterações locais e arquivos não rastreados.
6. Determinar o escopo da auditoria.
7. Identificar os testes e ferramentas disponíveis.

Não executar:

- modificações de código;
- formatação automática;
- migrações;
- exclusões;
- alterações de dados;
- commits;
- push;
- deploy.

Não sobrescrever alterações locais.

Testes e experimentos controlados autorizados são permitidos desde que não alterem o produto nem dados reais; instrumentos temporários seguem o §18.6 e devem ser limpos ao final.

## 5. Fase 1 — Reconstrução da arquitetura real

Antes de avaliar defeitos, reconstruir a arquitetura atual da área investigada.

Identificar:

1. Entradas e pontos de inicialização.
2. Arquivos HTML e componentes relacionados.
3. Funções JavaScript envolvidas.
4. Módulos de domínio.
5. Estado utilizado.
6. Persistência.
7. Serviços externos.
8. Eventos e listeners.
9. Consumidores.
10. Testes existentes.

Mapear o fluxo real, sem confiar cegamente em documentação histórica.

Atenção especial a:

- módulos "js/";
- "js/domain/";
- "js/legacy/";
- "js/99-init.js";
- "worker/";
- "sw.js";
- "style/";
- "e2e/";
- ".github/workflows/".

Não assumir que os caminhos ou nomes acima permanecem inalterados.

## 6. Fase 2 — Reconstrução das regras financeiras

Para cada funcionalidade financeira relevante, determinar:

- entidade envolvida;
- fonte de verdade;
- entradas;
- validações;
- regra de negócio;
- cálculo;
- resultado;
- persistência;
- efeitos derivados;
- consumidores;
- comportamento após reload.

Representar o fluxo:

ENTRADA
↓
VALIDAÇÃO
↓
REGRA DE DOMÍNIO
↓
ESTADO
↓
PERSISTÊNCIA
↓
SINCRONIZAÇÃO
↓
CÁLCULOS DERIVADOS
↓
INTERFACE

Quando houver caminhos alternativos, reconstruir cada um e compará-los.

### Integridade financeira

Verificar:

- precisão decimal;
- arredondamento;
- sinais;
- valores positivos, negativos e zero;
- datas;
- timezone;
- vencimentos;
- parcelamentos;
- pagamentos parciais;
- liquidação;
- saldos;
- limites;
- transferências;
- rentabilidade;
- valores acumulados;
- consistência dos totais.

Não inventar regras financeiras. Determinar a semântica a partir do código, dos contratos e do comportamento existente.

Se a regra esperada não puder ser determinada, registrar a ambiguidade.

## 7. Fase 3 — Auditoria cruzada por funcionalidade

Selecionar os relacionamentos relevantes de acordo com o escopo.

### Contas e lançamentos

Confrontar:

- criação de banco;
- saldo inicial;
- entrada;
- saída;
- transferência;
- edição;
- exclusão;
- saldo calculado;
- patrimônio;
- dashboard;
- persistência.

### Cartões e faturas

Confrontar:

- cadastro do cartão;
- compra;
- parcelamento;
- motor de domínio;
- adapter;
- geração das parcelas;
- fechamento;
- vencimento;
- pagamento;
- limite;
- faturas;
- persistência;
- histórico.

Não duplicar regras do motor de cartões na interface.

### Investimentos

Confrontar:

- cadastro;
- instituição;
- ativo;
- tipo;
- movimentações;
- aportes;
- resgates;
- rentabilidade;
- histórico;
- totais;
- patrimônio;
- renderização;
- persistência.

### Caixinhas e metas

Confrontar:

- objetivo;
- valor acumulado;
- aportes;
- vínculos;
- atualização automática;
- progresso;
- remoção de vínculo;
- exclusão;
- renderização.

Não presumir que meta e caixinha são a mesma entidade.

### Orçamentos

Confrontar:

- categorias;
- lançamentos;
- período;
- limites;
- gastos considerados;
- cálculo do consumo;
- alertas;
- atualização;
- persistência.

### Dashboard e patrimônio

Confrontar os valores exibidos com suas fontes de origem.

Identificar se o dashboard utiliza:

- cálculo próprio;
- valor armazenado;
- função compartilhada;
- cache;
- agregação de outras funcionalidades.

Verificar se diferentes telas representam a mesma grandeza financeira de forma consistente.

## 8. Fase 4 — Persistência, sincronização e funcionamento offline

Investigar o fluxo completo do Firestore.

Verificar:

- isolamento por UID;
- caminhos de documentos;
- coleções;
- carregamento;
- listeners;
- alterações;
- gravação;
- batches;
- exclusões;
- conflitos;
- cache offline;
- recuperação de conexão;
- atualização após reload;
- migração de dados legados.

Investigar também:

- localStorage;
- IndexedDB;
- Service Worker;
- estratégia de cache;
- atualizações de versão;
- dados desatualizados.

Não presumir que a interface reflete imediatamente a persistência ou vice-versa.

Distinguir:

- valor ainda não sincronizado;
- erro de gravação;
- erro de leitura;
- dado antigo;
- divergência real;
- limitação de observabilidade.

## 9. Fase 5 — Segurança e privacidade

Auditar:

- autenticação;
- autorização;
- isolamento de usuários;
- regras Firestore;
- validação de entradas;
- XSS;
- injeção;
- tratamento de arquivos;
- exposição de dados;
- logs;
- credenciais;
- APIs;
- Worker;
- CORS;
- App Check;
- integração com IA;
- prompt injection.

Para análise de dados financeiros (análise interna sem IA externa, ou dados de indicadores via gateway `/financial`), identificar:

- quais dados são enviados;
- finalidade;
- serviço destinatário;
- validação de entrada;
- tratamento de resposta;
- possíveis instruções maliciosas;
- exposição de dados financeiros.

Usar OWASP ASVS como referência de verificação de segurança, selecionando os controles aplicáveis ao projeto. Não transformar o padrão inteiro em checklist obrigatório sem avaliar relevância.

## 10. Fase 6 — C.O.D.E. e validação independente

O C.O.D.E. é a infraestrutura de Controle Operacional de Diagnóstico e Execução do LIVRO-CAIXA.

Não substituí-lo nem criar outra infraestrutura paralela de QA.

Utilizar o que já existe:

- testes de sintaxe;
- oráculos;
- testes unitários;
- testes de segurança;
- testes E2E;
- testes visuais;
- fixtures;
- identidade QA;
- comparação UI × oracle × Firestore;
- relatórios;
- CI.

Antes de propor novos testes:

1. localizar a cobertura existente;
2. verificar se o teste realmente cobre o comportamento;
3. verificar se o oráculo é independente;
4. identificar lacunas;
5. propor a menor extensão necessária.

### Independência dos oráculos

Um oráculo não deve importar o cálculo que pretende verificar.

A implementação independente deve representar a regra de negócio esperada, e não copiar mecanicamente a lógica de produção.

A coincidência entre dois resultados não é suficiente se ambos compartilham o mesmo erro conceitual.

### Classificação de validação

- PASS: executado e aprovado.
- FAIL: executado e apresentou divergência.
- BLOCKED: impedido por ambiente, credenciais ou dependência.
- SKIPPED: não executado intencionalmente, com justificativa.
- FLAKY: comportamento instável entre execuções.
- NOT RUN: não executado.

Não declarar cobertura que não foi efetivamente demonstrada.

## 11. Fase 7 — Análise de impacto e regressões

Para cada achado, identificar:

- funcionalidade de origem;
- módulos diretamente afetados;
- consumidores;
- funcionalidades dependentes;
- dados persistidos envolvidos;
- efeitos financeiros;
- riscos de regressão;
- testes que poderiam detectar o problema.

Criar um mapa de impacto.

Não considerar uma alteração isolada quando ela modifica uma fonte compartilhada.

## 12. Severidade e confiança

### Severidade

- CRÍTICO: corrupção financeira grave, exposição relevante de dados ou comprometimento de contas.
- ALTO: perda de dados, falha de segurança ou funcionalidade essencial comprometida.
- MÉDIO: erro funcional reproduzível ou divergência relevante entre funcionalidades.
- BAIXO: inconsistência localizada com impacto limitado.
- INFORMATIVO: melhoria, dívida técnica ou oportunidade de prevenção.

### Confiança

- ALTA: evidência direta, fluxo demonstrado ou reprodução.
- MÉDIA: evidência no código, mas condições incompletas.
- BAIXA: hipótese dependente de ambiente, configuração ou informação externa.

Nunca confundir severidade com confiança.

### Dimensões independentes do achado

Além de severidade e confiança, registrar quando aplicável:

| Dimensão | Valores |
|---|---|
| Natureza | bug funcional/financeiro/integridade/persistência/sincronização/integração/interface/performance/segurança; risco; melhoria; lacuna; dúvida técnica |
| Estado da hipótese | CONFIRMADA, PROVÁVEL, HIPÓTESE, DESCARTADA, NÃO REPRODUZIDA |
| Estado da investigação | ABERTA, EM ANDAMENTO, BLOQUEADA, ENCERRADA |
| Estado do teste | PASS, FAIL, BLOCKED, SKIPPED, FLAKY, NOT RUN |

`NÃO REPRODUZIDA` não equivale a `DESCARTADA`: a falta de reprodução não é evidência contrária por si só.

## 13. Evidências obrigatórias

Todo achado deve apresentar:

1. ID.
2. Severidade.
3. Confiança.
4. Arquivo e linha.
5. Função ou componente.
6. Fluxo envolvido.
7. Evidência técnica.
8. Condição de ocorrência.
9. Impacto financeiro ou funcional.
10. Funcionalidades relacionadas.
11. Teste ou reprodução.
12. Correção recomendada.
13. Primeira divergência comprovada.
14. Causa confirmada, provável ou desconhecida.
15. Critérios de aceitação para validação futura.
16. O que não deve ser alterado.
17. Limitações e decisões humanas pendentes.

Separar claramente:

- defeito confirmado;
- risco potencial;
- ausência de cobertura;
- melhoria opcional;
- limitação do ambiente.

Não transformar uma hipótese em defeito confirmado.

## 14. Relatório final

### Auditoria Técnica Cruzada — LIVRO-CAIXA

> Seguir `docs/padroes/MODELO-RELATORIO-AUDITORIA.md` e registrar os artefatos do §0: manifesto (§0.1), método de coleta (§0.2), inventário de evidências (§0.3), comparabilidade (§0.4), resumo executivo/veredito/limitações (§0.5) e decisões aprovadas/pontos intactos (§0.6). Datas em `DD/MM/AAAA`, `America/Sao_Paulo`; ISO somente para dado técnico.

#### 1. Escopo

- Objetivo;
- commit e branch;
- arquivos investigados;
- funcionalidades abrangidas;
- limitações.

#### 2. Arquitetura encontrada

Apresentar o fluxo real da área investigada e suas dependências.

#### 3. Mapa de relacionamentos

Mostrar as funcionalidades, módulos, dados e camadas que dependem uns dos outros.

#### 4. Achados

Tabela com ID, severidade, confiança, localização, evidência e impacto.

#### 5. Auditoria cruzada

Demonstrar quais fluxos foram acompanhados e quais resultados foram confrontados.

#### 6. Integridade financeira

Apresentar as regras investigadas, resultados esperados, resultados observados e divergências.

#### 7. Persistência e segurança

Apresentar os resultados específicos dessas áreas.

#### 8. C.O.D.E. e cobertura

Informar testes existentes, executados, pendentes e lacunas encontradas.

#### 9. Mapa de impacto

Identificar funcionalidades que seriam afetadas por cada problema.

#### 10. Plano de correção recomendado

Priorizar:

- correções críticas;
- correções funcionais;
- prevenção de regressões;
- melhorias estruturais;
- melhorias opcionais.

Indicar a menor solução adequada e os testes necessários.

#### 11. Conclusão

Classificar a área como:

- APROVADA;
- APROVADA COM RESSALVAS;
- REPROVADA;
- INCONCLUSIVA.

Fundamentar com evidências, critérios atendidos/não atendidos, prioridade recomendada, condições para nova avaliação e limitações remanescentes.

Justificar com evidências.

#### 12. Preservação

Confirmar que não houve alterações permanentes no repositório, dados, commits, push ou deploy; instrumentos temporários criados durante a investigação foram limpos (ou a pendência de limpeza foi registrada).

## 15. Eficiência

A profundidade deve ser proporcional ao escopo.

- Começar pela funcionalidade solicitada.
- Expandir a investigação seguindo dependências reais.
- Evitar ler repetidamente arquivos não relacionados.
- Reutilizar documentação e testes existentes.
- Não repetir verificações já comprovadas sem motivo.
- Não executar toda a suíte quando testes direcionados forem suficientes.
- Em auditoria completa, ampliar a cobertura para as funcionalidades e relações relevantes.
- Registrar o que não foi possível investigar.

Não confundir auditoria completa com leitura indiscriminada de todos os arquivos.

## 16. Critério de conclusão

Uma auditoria cruzada somente pode ser considerada concluída quando:

1. A implementação real foi identificada.
2. As regras de domínio relevantes foram reconstruídas.
3. Os principais consumidores foram mapeados.
4. Os fluxos entre camadas foram investigados.
5. As dependências entre funcionalidades foram avaliadas.
6. As fontes de verdade foram confrontadas quando possível.
7. Os testes existentes foram avaliados.
8. As lacunas de cobertura foram registradas.
9. Os achados possuem evidências.
10. Os impactos e riscos foram priorizados.
11. As limitações foram explicitadas.
12. O repositório permaneceu intacto.

## 17. Performance como dimensão do diagnóstico

> Esta seção é uma triagem de performance dentro da auditoria. Medição aprofundada e orientação de otimização pertencem à skill `performance`; não duplicar aqui o diagnóstico detalhado.

A auditoria deve considerar o desempenho como uma dimensão própria da qualidade técnica do LIVRO-CAIXA. Quando encontrar suspeitas de problemas de desempenho, aplicar o seguinte procedimento:

### 17.1 Identificação

Identificar o componente, fluxo ou funcionalidade envolvida:

- Arquivos JS grandes ou com loops sobre lançamentos (`js/99-init.js`, `js/18-render-core.js`, `js/20-dashboard.js`, `js/domain/card-engine-v3-combined.js`, `js/27-cards.js`);
- Renderizações e atualizações do DOM;
- Event listeners (duplicados, sem limpeza, em modais e tabs);
- Consultas DOM repetidas em loops;
- Manipulação de grandes listas e tabelas;
- Estado em memória e processamento de dados;
- Leituras e escritas no Firestore;
- Chamadas ao Cloudflare Worker e APIs externas;
- Carregamento inicial e recursos da PWA (`sw.js`, `manifest.webmanifest`, `index.html`);
- CSS, layout e responsividade (`style/features.css`, `style/layout.css`);
- Concorrência, debounce, throttle e operações assíncronas.

### 17.2 Mecanismo e evidência

Para cada suspeita, explicar o possível mecanismo do problema e buscar evidências:

- No código (padrões repetitivos, consultas em loop, renderizações completas);
- Quando possível, medições (`console.time`, `performance.now`, profiling);
- Não classificar código como lento apenas por aparência ou complexidade visual.

### 17.3 Impacto e classificação

Avaliar:

- Impacto funcional (telas travadas, navegação lenta, atualização atrasada);
- Impacto financeiro (cálculos atrasados, saldos desatualizados, renderização de faturas/cartões);
- Gravidade (Crítico, Alto, Médio, Baixo, Informativo — mesmo critério da seção 12);
- Grau de confiança (Alta, Média, Baixa — mesmo critério da seção 12).

### 17.4 Encaminhamento

A auditoria diagnostica e recomenda, não implementa otimizações automaticamente.

Quando houver suspeita confirmada de problema de desempenho:

1. Registrar a evidência e o contexto no relatório de auditoria;
2. Classificar impacto e prioridade;
3. Encaminhar a investigação aprofundada à skill de performance (`performance`);
4. Não executar medições destrutivas nem alterar o código sem autorização explícita.

---

## 18. BugHunter — modalidade investigativa adaptativa

### 18.1 Finalidade

BugHunter é a modalidade investigativa adaptativa desta skill. Procura, testa e delimita defeitos reais ou hipóteses de defeito por raciocínio adversarial, experimentos controlados, rastreamento de fluxos e correlação de evidências.

Não é skill independente, scanner automático, pentest nem substituto da auditoria completa. Compartilha o núcleo metodológico, o inventário de evidências (§0.3), a classificação (§12), a ficha de achado (§13), o modelo de relatório (§14) e os instrumentos do C.O.D.E. (§10).

### 18.2 Acionamento

Durante a auditoria convencional, o BugHunter pode ser acionado automaticamente quando surgirem indícios técnicos relevantes. O acionamento abre uma investigação; não confirma o defeito.

Indícios incluem: divergência entre valor exibido e persistido, estado diferente após reload, duplicidade, registros órfãos, comportamento dependente de sequência, inconsistência entre funcionalidades, falha intermitente ou teste que não corresponde ao comportamento observado.

### 18.3 Estratégias

- **Targeted:** investigar uma funcionalidade, fluxo ou suspeita delimitada.
- **Cross-Feature:** acompanhar uma operação por funcionalidades e camadas que compartilham dados, regras, contratos ou mecanismos.
- **Exploratory:** procurar comportamentos inesperados sem depender de suspeita inicial.

As estratégias podem ser combinadas. Targeted pode revelar dependência que justifique Cross-Feature. Exploratory deve manter hipótese, cenário e evidência rastreáveis.

### 18.4 Intensidade adaptativa

O auditor escolhe a intensidade conforme risco, impacto, complexidade, evidência, ambiente e possibilidade de validação segura:

| Nível | Nome | Profundidade |
|---|---|---|
| I1 | Observacional | Inspeção estática, contratos, histórico e testes existentes |
| I2 | Experimental | Reprodução controlada e testes seguros |
| I3 | Adversarial | Cenários extremos, repetição, concorrência e falhas simuladas em ambiente isolado |
| I4 | Intensivo | Combinações complexas, ciclos repetidos e experimentação aprofundada em ambiente isolado |

Intensidade não é abrangência. A abrangência é classificada separadamente como local, transversal ou sistêmica. Uma investigação pode ser I1 sistêmica ou I3 local.

Registrar nível, justificativa, ambiente, operações permitidas, proibições e critérios de interrupção. Intensidade não concede autorização adicional.

### 18.5 Ciclo investigativo

1. **Identificar indício:** registrar origem e comportamento suspeito.
2. **Reconstruir contrato:** determinar o comportamento esperado a partir de regras, código, documentação e decisões válidas.
3. **Formular hipóteses:** descrever mecanismo possível, condições e evidência capaz de confirmar ou refutar.
4. **Construir cenários:** selecionar casos normais, alternativos, extremos e adversos pertinentes.
5. **Experimentar:** executar testes existentes ou instrumentos temporários autorizados (§18.6).
6. **Rastrear fluxo:** acompanhar entrada, validação, regra, estado, persistência, sincronização e efeitos.
7. **Confrontar fontes:** comparar evidências independentes e explicações alternativas.
8. **Localizar causa:** identificar a primeira divergência; se não comprovada, declarar o limite.
9. **Expandir:** avaliar dependências demonstradas e registrar cada expansão (§18.7).
10. **Consolidar:** classificar, documentar cobertura, evidências, impacto e limitações.

O ciclo não é linear. Evidência nova pode exigir revisão de hipótese ou cenário.

### 18.6 Experimentação e testes temporários

É permitido criar testes, scripts e instrumentação temporários exclusivamente em ambiente isolado e autorizado, sem alterar produto, dados reais ou configurações permanentes.

Condições obrigatórias:

- identificar arquivos e comandos temporários;
- registrar ambiente, versão, dados sintéticos e condições;
- manter instrumentos separados dos testes oficiais;
- evitar chamadas externas ou efeitos persistentes não autorizados;
- preservar evidências antes da limpeza;
- verificar a limpeza ao encerrar;
- não fazer commit, push, deploy ou publicação sem autorização específica.

Não corrigir código durante a investigação, não alterar contratos para fazer teste passar, não apagar evidência contraditória e não executar operações destrutivas sem autorização específica.

Se o ambiente não puder ser isolado ou a operação não puder ser controlada: reduzir a intensidade, limitar à observação ou bloquear o experimento.

### 18.7 Expansão Cross-Feature

A expansão automática é permitida quando a evidência demonstra relação técnica: função compartilhada, serviço comum, documento persistido, contrato, estado, cálculo ou dependência real.

Registrar:

- funcionalidade de origem e funcionalidade alcançada;
- dependência comprovada e evidência da relação;
- motivo e hipótese de impacto;
- verificações adicionais;
- resultado e limitações.

A expansão pode gerar nova expansão somente se os mesmos requisitos forem atendidos. Proximidade de diretório não é justificativa suficiente. A expansão nunca amplia autorização de ambiente ou de operação.

### 18.8 Correlação de falhas

Procurar causas compartilhadas quando vários sintomas apontarem para o mesmo mecanismo. Correlacionar achados, deduplicar relatos da mesma causa e testar generalização somente onde houver dependência demonstrada.

Manter separados: defeito confirmado; sintoma relacionado ainda não confirmado; possível causa compartilhada; hipótese de propagação; recomendação de investigação adicional.

Não multiplicar achados independentes quando houver uma causa única comprovada, mas registrar os impactos distintos.

### 18.9 Limite de segurança

O BugHunter pode identificar e documentar indícios de exposição, permissão inconsistente, validação ausente, dado sensível em logs, configuração insegura ou possível falha de isolamento, usando apenas evidência obtida legitimamente.

Não realizar exploração ativa, bypass, tentativa de acesso, enumeração, escalada, exfiltração, manipulação de controles ou teste invasivo. Não acessar dados de outros usuários. Não simular ataque contra produção.

Registrar indício, componente, evidência, impacto potencial qualificado, limitações e encaminhamento para avaliação especializada. Indício não equivale a vulnerabilidade confirmada.

### 18.10 Estados da investigação

- **CONFIRMADO:** defeito demonstrado por evidência suficiente.
- **PROVÁVEL:** evidência forte, mas falta confirmação.
- **HIPÓTESE:** possibilidade ainda não investigada suficientemente.
- **NÃO REPRODUZIDO:** cenário executado sem reproduzir o comportamento.
- **DESCARTADO:** evidência contradiz a hipótese.
- **BLOQUEADO:** impedimento identificado.
- **INCONCLUSIVO:** evidência ou cobertura insuficiente.

Esses estados descrevem hipótese/investigação e não substituem severidade, confiança ou estado do teste (§12).

### 18.11 Encerramento

Uma investigação individual pode ser encerrada quando: alvo e escopo estão identificados; hipóteses relevantes foram avaliadas ou bloqueadas justificadamente; evidências foram registradas; achados classificados; dependências relevantes consideradas; cobertura e limitações explícitas; instrumentos temporários limpos ou com pendência formalmente bloqueada.

Resultados de encerramento:

- **CONCLUÍDA:** escopo investigado com evidência suficiente;
- **CONCLUÍDA COM RESSALVAS:** escopo cumprido com limitações relevantes;
- **INCONCLUSIVA:** evidência insuficiente;
- **BLOQUEADA:** impedimento impediu avançar.

Concluir a investigação não significa corrigir o defeito. Correção e validação independente pertencem a etapas posteriores.

### 18.12 Integração com recursos especializados

- A auditoria reconstrói e avalia o sistema.
- O BugHunter aprofunda hipóteses e defeitos.
- O C.O.D.E. fornece infraestrutura e rastreabilidade de QA.
- E2E verifica fluxos observáveis.
- Testes unitários verificam regras isoladas.
- Testes de integração verificam contratos entre componentes.
- A skill `performance` recebe suspeitas de desempenho (§17).
- Acessibilidade e segurança especializadas recebem os achados pertinentes.

BugHunter não substitui nem duplica essas responsabilidades.

> **Regras transversais nos Módulos 1–5:** toda execução declara ambiente e natureza no manifesto (§0.1); testes temporários seguem o §18.6; achados usam a ficha e as classificações dos §§12–13; expansões entre módulos seguem o §15 e o §18.7; indícios de segurança seguem o §18.9; mocks e testes isolados não comprovam integração real; limitações de ambiente são registradas sem serem classificadas como defeito do produto; a auditoria diagnostica e recomenda, não implementa.

---

## Módulo 1 — Auditoria da Infraestrutura C.O.D.E.

O C.O.D.E. (Controle Operacional de Diagnóstico e Execução) é a infraestrutura de QA e diagnóstico do LIVRO-CAIXA. Esta seção instrui a skill a auditar sua implementação real, reconstruindo a arquitetura antes de emitir conclusões.

### 1. Arquitetura

Identificar todos os componentes que integram o C.O.D.E.:

- `AGENTS.md` — regras de precedência, prioridade de fontes, regra de estado atual;
- Documentação do C.O.D.E. — `AGENTS.md`, `docs/auditorias/autenticacao/AUDITORIA-ARQUITETURA-AUTH-PERSISTENCIA.md`, `e2e/README.md`;
- Oráculos — `e2e/livro-caixa/oracles/*.js`, `e2e/livro-caixa/oracles/*.test.mjs`, testes de sintaxe;
- Fixtures e seeds — `e2e/fixtures/`, `e2e/livro-caixa/seeds/`;
- Testes do app e do Worker — `e2e/livro-caixa/**/*.test.mjs`, `worker/test/*.test.mjs`;
- Acessibilidade e CDP — `e2e/a11y/`, `e2e/cdp/`;
- Scripts de diagnóstico — `e2e/scripts/*.cjs`;
- Relatórios — `e2e/reports/generate-report.cjs`, `e2e/reports/history.jsonl`;
- Logs e artefatos — arquivos `*.backup-*`, `*.bak-*`, `e2e/.artifacts/`, `e2e/.state/`;
- Workflows — `.github/workflows/code-e2e.yml`, `.github/workflows/worker.yml`, `.github/workflows/pages.yml`, `.github/workflows/eol-check.yml`, `.github/workflows/firestore.yml`, `.github/workflows/model-failed-alert.yml`;
- Configurações — `package.json`, `playwright.config.cjs`, `firebase.json`, `worker/wrangler.toml`;
- Ferramentas auxiliares — Chromium headless, CDP, `chrome-remote-interface`, `firebase-tools`.

Mapear responsabilidades, dependências, entradas e saídas de cada componente.

Não confiar exclusivamente na documentação. Confrontar a documentação com a implementação real encontrada nos arquivos.

### 2. Oráculos

Verificar cada oráculo quanto a:

- **Independência em relação à implementação**: o oráculo não deve importar o cálculo que pretende verificar;
- **Correção das regras financeiras**: aritmética própria, sem copiar mecanicamente a lógica de produção;
- **Precisão decimal**: valores monetários sem perda de precisão;
- **Arredondamentos**: comportamento definido e consistente;
- **Casos-limite**: zero, negativo, valores extremos, datas de vencimento;
- **Premissas**: suposições declaradas vs. reais;
- **Comparações**: fonte de verdade independente para cada comparação;
- **Falsos positivos e falsos negativos**: dois resultados iguais não são prova de correção quando ambos dependem da mesma implementação.

Cada oráculo deve ser executado independentemente antes de ser considerado válido.

### 3. Testes e Fixtures

Investigar:

- **Cobertura**: quais funcionalidades possuem testes, quais não possuem;
- **Isolamento**: testes não dependem de estado compartilhado;
- **Reprodutibilidade**: mesmos dados e condições produzem mesmos resultados;
- **Dependências**: cada teste declara e respeita suas dependências;
- **Dados de teste**: fixtures determinísticas, prefixo `CODE_TEST_*`, valores redondos;
- **Falsas aprovações**: testes que aprovam mas não detectam defeitos;
- **Testes que não detectam os defeitos pretendidos**: lacuna entre intenção e execução.

### 4. Diagnósticos e Relatórios

Verificar:

- **Rastreabilidade**: cada achado vinculado a arquivo, linha, evidência;
- **Identificação de falhas**: detecção precoce de defeitos financeiros e de integração;
- **Classificação**: severidade (Crítico, Alto, Médio, Baixo, Informativo) e confiança (Alta, Média, Baixa);
- **Evidências**: capturas de tela, traces, vídeos, logs, consultas Firestore;
- **Correlação**: relação entre execução de teste e resultado no relatório;
- **Histórico**: comparativos entre execuções, regressões detectadas;
- **Consistência entre execução e relatório**: o que o relatório afirma corresponde ao que foi executado.

### 5. CI

Investigar:

- **Workflows**: `code-e2e.yml`, `worker.yml`, `pages.yml`, `eol-check.yml`, `firestore.yml`, `model-failed-alert.yml`;
- **Gatilhos**: push, pull_request, workflow_dispatch, schedule;
- **Dependências**: pacotes instalados, versões fixadas, variáveis de ambiente;
- **Testes executados**: suítes rodadas em cada workflow;
- **Propagação de falhas**: como uma falha em uma etapa afeta as próximas;
- **Condições de aprovação**: critérios para marcar um workflow como bem-sucedido;
- **Artefatos**: relatórios, screenshots, logs publicados;
- **Compatibilidade com execução local**: comandos que podem ser rodados fora do CI (Termux, PC).

### 6. Critérios de Conclusão

A auditoria do C.O.D.E. deve apresentar:

1. Arquitetura identificada;
2. Componentes mapeados;
3. Oráculos avaliados;
4. Testes confrontados;
5. Fixtures investigadas;
6. Relatórios verificados;
7. CI investigado;
8. Lacunas documentadas;
9. Evidências dos achados.

---

## Módulo 2 — Auditoria dos Testes End-to-End (E2E)

Audita os testes E2E como camada independente de validação comportamental do LIVRO-CAIXA. Não presumir que testes aprovados comprovam que toda a funcionalidade está correta.

### 1. Arquitetura

Investigar a estrutura real de:

- `playwright.config.cjs` — configuração de projetos, dispositivos, reporters;
- `e2e/livro-caixa/auth/` — testes de autenticação (login, Google, signup, sessão);
- `e2e/livro-caixa/smoke/` — testes smoke (funcionalidades críticas, incluindo Início);
- `e2e/livro-caixa/movimentacoes/` — fluxos de lançamentos de entrada/saída/transferência;
- `e2e/livro-caixa/orcamento/` e `e2e/livro-caixa/categorias/` — orçamento e categorias;
- `e2e/livro-caixa/seguranca/` e `e2e/livro-caixa/security/` — fluxos e testes de segurança;
- `e2e/livro-caixa/caixinhas/`, `e2e/livro-caixa/metas/`, `e2e/livro-caixa/investimentos/`, `e2e/livro-caixa/cartoes/`, `e2e/livro-caixa/receivables/` e `e2e/livro-caixa/integracao/` — suítes financeiras por funcionalidade;
- `e2e/livro-caixa/oracles/` — oráculos independentes (`*.js` e `*.test.mjs`);
- `e2e/livro-caixa/seeds/` — seeds e reset/cleanup;
- `e2e/helpers/` — utilitários de teste, provisionamento, storageState;
- `e2e/fixtures/` — fixtures de teste determinísticas;
- `e2e/reports/` e `e2e/scripts/` — geração de relatórios e execução do C.O.D.E.;
- `e2e/a11y/` — harness e testes de acessibilidade;
- `e2e/cdp/` — harness CDP/Termux, catálogo de painéis e medição visual;
- `.github/workflows/code-e2e.yml` — CI para testes E2E.

Não presumir que todos os caminhos continuam iguais. Verificar a existência de cada arquivo.

### 2. Cenários

Para cada cenário, identificar:

- Funcionalidade testada;
- Comportamento reproduzido;
- Condições iniciais;
- Entradas;
- Resultado esperado;
- Forma de observação;
- Fontes independentes;
- Consequências financeiras verificadas.

Distinguir cobertura integral de cobertura parcial.

### 3. Interface

Auditar:

- Seletores (IDs, classes, atributos);
- Navegação entre abas, modais, drawers;
- Formulários e validações;
- Estados de carregamento;
- Alertas e diálogos;
- Erros de console;
- Comportamento após reload.

Confrontar os seletores com a interface real (`index.html`, módulos `js/`).

Não recomendar `data-testid` sem demonstrar necessidade.

### 4. Fluxos Financeiros

Acompanhar cada ação do usuário:

```
AÇÃO DO USUÁRIO
↓
INTERFACE
↓
REGRA DE NEGÓCIO
↓
ATUALIZAÇÃO DE ESTADO
↓
PERSISTÊNCIA (Firestore)
↓
RECARREGAMENTO
↓
CONFERÊNCIA INDEPENDENTE (oracle / Firestore REST)
```

Quando aplicável, incluir Worker, Firebase e serviços externos.

### 5. Autenticação QA

Investigar:

- Provisionamento de conta QA;
- Signup e login;
- UID do usuário autenticado;
- Sessão e `onAuthStateChanged`;
- Isolamento entre usuários (partição `livrocaixa/{uid}`);
- StorageState (reutilização de sessão);
- Credenciais (nunca expostas);
- Cleanup de contas de teste;
- Contas preexistentes;
- Proteção de evidências.

Nenhuma execução pode atingir contas reais ou dados de outros usuários.

A exclusão de contas deve depender de propriedade comprovada.

Não executar operações destrutivas durante a auditoria.

### 6. Evidências e Estabilidade

Investigar:

- Screenshots;
- Traces;
- Vídeos;
- Logs;
- Diálogos (alert/confirm);
- Falhas;
- Sanitização de dados sensíveis;
- Timeouts;
- Retries;
- Paralelismo;
- Corridas (race conditions);
- Estado compartilhado entre testes;
- Cache;
- Service Worker.

Uma repetição aprovada não elimina uma falha anterior: classificá-la como possível instabilidade.

### 7. Cobertura

Construir matriz:

| Funcionalidade | Cenário | Interface | Oracle | Firestore | Reload | Evidência |
|---|---|---|---|---|---|---|

Classificar cada célula:

- Cobertura completa demonstrada;
- Cobertura parcial;
- Somente interface;
- Sem persistência;
- Sem oráculo;
- Sem cobertura identificada.

Considerar explicitamente lacunas documentadas, incluindo **cartões, faturas e contas a receber**.

### 8. Ambiente

Distinguir:

- Testes Node.js (`node --test`);
- Listagem com shim de plataforma (Termux/Android);
- Inspeção visual com Chromium headless;
- Execução Playwright (CI/PC);
- Limitações do Termux (`Unsupported platform: android`);
- Execução em PC e CI.

Não confundir limitação de plataforma com defeito funcional.

---

## Módulo 3 — Auditoria do Cloudflare Worker

Auditar integralmente o Worker como infraestrutura independente, integrada ao frontend.

### 1. Arquitetura

Investigar:

- `worker/wrangler.toml` — configuração, variáveis de ambiente, bindings;
- `worker/src/index.js` — handler principal (112 linhas, tabela de rotas);
- `worker/src/financial/` — gateway financeiro (BCB SGS, Tesouro Nacional);
- `worker/src/push/` — dispatch de push (Firestore → preferências → FCM);
- `worker/src/shared/` — utilitários HTTP, validação, rate limit KV/memory;
- `worker/test/` — testes do Worker (`node:test`, sem rede; contar os arquivos atuais no repositório, não fixar número aqui);
- `worker/package.json` — dependências (miniflare);
- `.github/workflows/worker.yml` — CI do Worker (testes, dry-run, deploy, smoke `/health`).

Mapear rotas, handlers, dependências, variáveis, secrets, bindings e serviços externos.

### 2. Endpoints HTTP

Para cada endpoint, identificar:

- Método (GET, POST, OPTIONS, DELETE);
- Autenticação (Firebase ID Token, MCP token, OAuth, none);
- App Check;
- CORS;
- Validação de entrada;
- Limite de corpo (maxBytes);
- Rate limit;
- Contrato de resposta;
- Tratamento de exceções.

Construir matriz endpoint × segurança.

Endpoints a auditar (estado atual, ver `worker/src/index.js`):

| Endpoint | Método | Autenticação | App Check | CORS | Rate Limit |
|---|---|---|---|---|---|
| OPTIONS * | OPTIONS | none | Não | Allowlist | Não |
| GET /health | GET | none | Não | Sim | Não |
| GET /financial, /financial/... | GET | none | Não | Allowlist | Sim |

> Rotas removidas em nov/2026 (`/ai`, `/quota`, `/openrouter-usage`, `/mcp`, OAuth `/.well-known/oauth-*`, `/register`, `/authorize`, `/token`, `/bridge/*`) retornam 404; auditorias futuras devem confirmar a ausência delas, não auditá-las.

### 3. Análise financeira interna (sem IA externa)

A LIA/IA conversacional, o OCR assistido e a integração MCP foram removidos em nov/2026. Auditar:

- `js/21-local-insights.js` — análise interna: categorização, anomalias, revisão mensal, juros compostos (sem chamadas externas);
- `js/22-profile.js` — `buildFinancialSnapshot()` e `runDiagnostics()` (payload local, não enviado a serviço de IA);
- `js/domain/financial-client.js` — cliente do gateway (`GET /financial/`, BCB/Tesouro);
- Proteção de dados financeiros: quais dados entram em payloads locais/externos, finalidade, validação, exposição;
- Ausência confirmada de chamadas a provedores de IA (OpenRouter/Groq/Google) no código atual.

### 4. Indicadores Financeiros

Investigar integração com:

- Banco Central (BCB SGS — Selic, CDI, IPCA);
- Tesouro Nacional (títulos públicos).

Verificar:

- URLs (baseUrl configurada, nunca embutir host);
- Parsing (resposta JSON, validação de contrato);
- Datas (ISO 8601 no dado técnico, fuso horário, windowDays; na documentação, `DD/MM/AAAA` em `America/Sao_Paulo`);
- Unidades (percent_per_day, percent_per_month);
- Precisão (valores finitos, sem NaN/Infinity);
- Cache (TTL, backoff após falha, restoreFromPersisted);
- Timeout (REQUEST_TIMEOUT_MS);
- Limites de leitura (MAX_TITLES_PER_DATE);
- Redirecionamentos;
- SSRF (validação de origem, allowlist);
- Respostas inválidas (código inválido → indicador indisponível).

Confrontar: `Worker → financial-client.js → interface`.

Indicadores externos não podem alterar saldos, lançamentos ou patrimônio financeiro.

### 5. MCP e OAuth (removidos)

A integração MCP (snapshot, token, OAuth, bridge) foi removida em nov/2026. Auditar apenas:

- Ausência das rotas `/mcp`, `/bridge/*`, `/.well-known/oauth-*`, `/register`, `/authorize`, `/token` no Worker e no frontend;
- Ausência de variáveis de ambiente relacionadas (`MCP_OAUTH_*`, quota KV);
- Ausência de contratos legados (`js/domain/mcp-financial-contract.js`, `ai-chat-contract.js`, `chat-persistence.js`) e resíduos no código.

> Qualquer reintrodução de superfície MCP/OAuth deve ser tratada como mudança de segurança e escopo.

### 6. Push

Investigar:

`Firestore → preferências → planejamento → FCM → pushMeta`.

A lógica compartilhada do plano de notificações vive em `functions/src/notification-plan.js` e é consumida por `worker/src/push/sender.js`; auditar também os testes do plano.

Verificar:

- Conta de serviço;
- Escopos;
- Isolamento por usuário;
- Preferências de notificação;
- Duplicidade de envio (incluindo repetição de itens vencidos);
- Idempotência;
- Tokens inválidos (cleanup);
- Falhas parciais;
- Execuções interrompidas;
- Limites de operações (cron).

### 7. KV

Mapear namespaces, prefixos e chaves.

Para cada chave, identificar:

- Responsabilidade;
- Dados armazenados;
- Vínculo com usuário (UID);
- TTL;
- Operação de leitura;
- Operação de escrita;
- Operação de exclusão;
- Tratamento de falhas.

Investigar concorrência, colisões, consistência e comportamento de falha aberta ou fechada.

Não presumir atomicidade de operações KV.

### 8. Segurança e Testes

Auditar:

- Secrets (credenciais Firebase, tokens de provedor quando aplicável);
- Tokens (Firebase ID Token);
- Logs (sem credenciais, sem dados financeiros);
- CORS (allowlist de origens);
- SSRF (validação de baseUrl);
- Injeção (validação de corpo JSON, sanitização);
- Autenticação (Firebase ID Token);
- Autorização (admin emails quando aplicável);
- Rate limit (por usuário, por IP, por rota);
- Abuso de endpoints (limites de corpo, janelas de tempo);
- Manipulação de headers (Origin, cf-connecting-ip).

Confrontar todos os testes com a implementação.

Mocks não comprovam isoladamente integração real.

### 9. Deploy

Investigar:

- Wrangler (deploy, dry-run, bindings);
- Bindings (variáveis de ambiente, secrets);
- Secrets (CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID);
- CI (`.github/workflows/worker.yml`);
- Dry-run (empacota sem publicar);
- Deploy real (apenas em `main` com environment production);
- Smoke test (GET /health obrigatório após deploy);
- Cron (push dispatch);
- Observabilidade (logs estruturados, GITHUB_STEP_SUMMARY);
- Rollback (procedimento de reversão).

Verificar se GET /health é suficiente para detectar falhas funcionais após publicação.

---

## Módulo 4 — Auditoria da Infraestrutura Externa, Publicação e PWA

Auditar a infraestrutura responsável por hospedar, distribuir, atualizar e executar o LIVRO-CAIXA.

### 1. GitHub Pages

Investigar:

- `.github/workflows/pages.yml` (permissões, gatilhos, branch, configuração Pages);
- Diretório publicado;
- Artefatos publicados;
- Concorrência entre deploys;
- Integridade da versão publicada.

Verificar:

- Validação antes do deploy (testes necessários aprovados);
- Arquivos publicados indevidamente (backups, dados sensíveis, relatórios de QA);
- Materiais de QA (screenshots, traces, evidências);
- Propagação de falhas entre workflows;
- Integridade da versão publicada (corresponde ao validado em CI).

### 2. PWA

Investigar:

- `sw.js` — Service Worker (CACHE_NAME, APP_SHELL, estratégia network-first);
- `manifest.webmanifest` — manifesto PWA (nome, ícones, start_url, display);
- `index.html` — HTML puro da aplicação shell;
- Registro do Service Worker;
- Instalação (prompt de instalação PWA);
- Ativação (service worker ativo);
- Atualização (nova versão do SW, skipWaiting, clients.claim);
- Cache (cache versionado, APP_SHELL, estratégias de cache);
- Navegação offline (recursos disponíveis offline);
- Notificações (push, FCM).

Verificar:

- Cache versionado (`CACHE_NAME` definido em `sw.js`; verificar o valor atual no arquivo);
- APP_SHELL (módulos js/, patches, emoji, CSS — `ocr/` removido do projeto em nov/2026);
- Estratégias de cache (network-first para HTML/JS/CSS);
- Recursos ausentes (módulos não precacheados);
- Arquivos obsoletos (versões antigas no cache);
- Atualização interrompida (falha ao instalar novo SW);
- Compatibilidade entre versões (dados de versões diferentes);
- Logout (limpeza de estado do SW);
- Troca de usuário (isolamento de cache por sessão);
- Recuperação offline (dados persistidos localmente).

Investigate especificamente recursos citados no precache mas ausentes do disco (e vice-versa).

### 3. Firebase

Auditar:

- **Authentication**: Firebase Auth compat SDK, e-mail/senha, Google signInWithPopup, onAuthStateChanged, configuração pública (em `js/` módulos);
- **Cloud Firestore**: todos os dados em `livrocaixa/{uid}/*`, 13 subcoleções (banks, categories, entries, investments, pockets, yieldsLog, recurringBills, receivables, budgets, goals, cards, purchases, invoiceLaunches, diagnostics);
- **Cloud Messaging**: FCM para push notifications;
- **App Check**: proteção contra abuso de APIs;
- **Configuração pública**: firebaseConfig exposta no frontend (não é credencial administrativa);
- **Persistência offline**: cache local, IndexedDB, localStorage;
- **Sincronização**: listeners onSnapshot, batches, commitDiff;
- **Regras de segurança**: isolamento por UID, permissões por coleção.

Verificar:

- Isolamento entre usuários (partição por uid);
- Leitura e escrita por coleção;
- Permissões por coleção (regras de segurança);
- Migrações (documento único legacado vs. subcoleções);
- Exclusão (operaciones deletes);
- Sessões (onAuthStateChanged, signOut);
- Comportamento offline (dados cacheados vs. remotos).

Se `firestore.rules`, `storage.rules` ou `firebase.json` não estiverem presentes no repositório, investigar se as configurações estão disponíveis em outro local (Console Firebase, CI secrets).

Não presumir que a ausência desses arquivos no GitHub significa ausência de regras em produção.

Registrar o que pode e o que não pode ser comprovado.

Não confundir configuração pública do Firebase com credenciais administrativas.

### 4. Dependências Externas

Mapear:

- Google Fonts;
- cdnjs;
- jsDelivr;
- Firebase SDK;
- Outros serviços encontrados no código.

Verificar:

- Versões (fixadas ou flutuantes);
- Integridade (SRI — Subresource Integrity);
- Dependências sem versão fixada;
- Disponibilidade dos serviços;
- Falhas de carregamento (timeout, erro de rede);
- Impacto de indisponibilidade (degradação graciosa);
- Exposição de dados (dados enviados para serviços externos).

### 5. Segurança da Publicação

Investigar:

- Permissões GitHub Actions (contents: read, environment: production);
- Actions fixadas por SHA (ex: `actions/checkout@fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09`);
- Secrets (CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID);
- Arquivos publicados (o que vai para GitHub Pages);
- Artefatos (o que é armazenado como artifact do CI);
- Recursos externos (CDNs, APIs externas);
- Políticas de segurança (App Check, CORS, rate limit).

---

## Módulo 5 — Auditoria cruzada entre infraestruturas

A auditoria cruzada investiga as fronteiras entre as quatro infraestruturas. Cada origem deve ser verificada em relação a cada destino relevante.

### Matriz de Auditoria Cruzada

| Origem | Destino | O que Verificar |
|---|---|---|
| C.O.D.E. | E2E | Correspondência entre diagnósticos do C.O.D.E. e cenários E2E |
| C.O.D.E. | Worker | Cobertura das regras do Worker pelos testes e oráculos do C.O.D.E. |
| C.O.D.E. | PWA | Validação de publicação e cache pela infraestrutura C.O.D.E. |
| E2E | Worker | Contratos e respostas reais dos endpoints do Worker |
| E2E | Firebase | Persistência de dados e identidade de usuário nos testes E2E |
| E2E | GitHub Pages | Correspondência entre versão testada em E2E e versão publicada |
| Worker | Firebase | Autenticação Firebase e isolamento por UID no Worker |
| Worker | Frontend | Compatibilidade de contratos (financeiro, push) |
| Worker | Push | Consistência entre planejamento de push e execução real |
| PWA | Firebase | Sessão de usuário e sincronização offline com Firestore |
| PWA | Worker | Atualização do PWA e compatibilidade de endpoints do Worker |
| GitHub Pages | C.O.D.E. | Integridade da publicação em relação aos diagnósticos C.O.D.E. |

### Investigações Especiais

Investigar especialmente:

1. **Código aprovado em testes, mas não publicado** — lacuna entre CI e deploy;
2. **Código publicado diferente do validado em CI** — alterações entre build e publicação;
3. **Frontend utilizando contrato antigo do Worker** — incompatibilidade de versão;
4. **Cache entregando versões incompatíveis** — Service Worker servindo assets desatualizados;
5. **Dados offline divergentes da persistência remota** — inconsistência entre cache local e Firestore;
6. **Testes que não detectam falhas nas integrações** — lacunas de cobertura entre camadas;
7. **Diferenças entre ambiente local, CI e produção** — comportamento diferente por ambiente;
8. **Dependências externas que comprometem funcionalidades** — CDN, BCB, Tesouro indisponíveis;
9. **Problemas de identidade e isolamento entre serviços** — vazamento de dados entre usuários;
10. **Falhas de propagação de erros entre camadas** — erro em uma camada não é reportado corretamente.

### Formato de Cada Achado Cruzado

Cada achado deve identificar:

- Componente de origem;
- Componente afetado;
- Evidência técnica;
- Consequência;
- Severidade (Crítico, Alto, Médio, Baixo, Informativo);
- Grau de confiança (Alta, Média, Baixa);
- Recomendação.

Não classificar hipóteses como vulnerabilidades confirmadas.

---

### Princípio final

Não basta provar que cada módulo funciona. É necessário verificar se o LIVRO-CAIXA, como sistema financeiro integrado, produz resultados coerentes em todas as partes que participam de uma mesma operação.

---

## Apêndice A — Metodologia complementar de revisão

Referência normativa: `docs/padroes/METODOLOGIA-REVISAO-LIVRO-CAIXA.md`.

A revisão deve cobrir dez eixos, não apenas defeitos:

1. **Correção** — o código faz o que deveria.
2. **Reutilização** — o que já existe foi reaproveitado antes de criar algo novo.
3. **Duplicidade** — não há implementações repetidas ou desnecessárias.
4. **Arquitetura** — a solução respeita as camadas e contratos existentes.
5. **Organização** — arquivos, funções e responsabilidades estão bem distribuídos.
6. **Manutenibilidade** — a mudança não cria dependências ocultas ou fragilidade.
7. **Complexidade** — não há solução mais complexa que o problema exige.
8. **Compatibilidade** — funciona com as versões e o ambiente do projeto.
9. **Consistência** — segue os mesmos padrões do restante do aplicativo.
10. **Comprovação** — há teste, execução e evidência suficiente para a conclusão.

### Gate mínimo de evidência

Para cada achado, separar explicitamente:

- **fato observado:** o que foi visto, medido ou executado;
- **interpretação:** a análise feita sobre o fato;
- **hipótese:** suposição ainda não confirmada;
- **não verificado:** item que deveria ser checado e ainda não foi.

Não classificar hipótese como bug comprovado. Não afirmar que um comportamento foi testado quando apenas o código foi inspecionado.

### Classificação obrigatória

- **Crítico:** compromete segurança, integridade financeira ou funcionamento essencial.
- **Alto:** compromete funcionalidade ou fluxo relevante.
- **Médio:** prejudica usabilidade, consistência ou manutenção.
- **Baixo:** ajuste pontual ou inconsistência de menor impacto.
- **Atendido:** critério verificado e comprovadamente atendido.

Natureza do achado: bug comprovado, problema identificado, melhoria, risco ou dúvida técnica.

### Regras de encerramento

- Não criar nova implementação sem antes procurar a existente.
- Não corrigir sintoma sem investigar a causa raiz.
- Não alterar área não relacionada.
- Não desfazer commits ou sobrescrever trabalho alheio.
- Não confundir código implementado com código aprovado.
- Não apagar ou reescrever documentos históricos; identificar como históricos e registrar retificação.
- Não converter `unknown`, `not-applicable`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `SKIPPED`, `FLAKY`, `PARCIAL`, `PARTIAL`, `EM CONFLITO`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `originalCause` ou `secondary` em `PASS`.
- Manter Notion e GitHub coerentes, registrando divergências em vez de escolher silenciosamente uma das fontes.
- Decisões que dependem de aprovação humana continuam humanas.
- Implementação e revisão independente são etapas posteriores, fora do escopo de execução desta skill.

### Checklist de conclusão

- [ ] Escopo, ambiente e commit identificados.
- [ ] Funcionalidade compreendida e reproduzida.
- [ ] Implementação existente procurada e comparada.
- [ ] Problema reproduzido ou corretamente classificado como não comprovado.
- [ ] Dependências e impactos avaliados.
- [ ] Correção especificada com arquivo, causa raiz, resultado esperado e critérios de aceitação.
- [ ] Testes pertinentes executados ou classificados como `BLOCKED`/`NOT RUN`.
- [ ] Implementação e revisão independente encaminhadas (fora do escopo desta skill).
- [ ] Evidências e limitações registradas.
- [ ] Instrumentos temporários limpos ou pendência explicitada.
- [ ] Documentação e Notion atualizados ou divergência registrada.
- [ ] Nenhum estado não verificado foi convertido em aprovação.