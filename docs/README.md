# Documentação — LIVRO-CAIXA

Índice de entrada da pasta `docs/`. O **GitHub é a fonte do arquivo**; o Notion mantém o planejamento, as decisões e o histórico complementar. Em caso de divergência entre documento e código, **o código atual prevalece**.

## Finalidade

Esta pasta reúne auditorias, implementações, padrões, referências e especificações de design do LIVRO-CAIXA. A organização é por **função do documento**, não por data, autor ou extensão. Documentos históricos não são apagados: seu recorte temporal é declarado no próprio conteúdo.

## Mapa de áreas

| Área | O que encontro aqui |
|---|---|
| `arquitetura/` | Visão de como componentes e responsabilidades se relacionam (inclui `ia/` histórico) |
| `auditorias/` | Diagnóstico, inspeção, achados, limitações e vereditos — inclui `autenticacao/`, `ia/`, `visual/`, `c6-visaogeral/` e o pacote `c4-v05-b/` (`navegacao/` fica reservada para auditorias futuras) |
| `design-system/` | Especificações, tokens e evolução visual (inclui `auth-overlay/`) |
| `implementacoes/` | O que foi alterado, por quê, em quais arquivos e com quais testes — inclui `autenticacao/`, `ia/`, `navegacao/` e `correcoes/` |
| `padroes/` | Metodologias, contratos e modelos reutilizáveis |
| `referencias/` | Matrizes, inventários e materiais de consulta (inclui `financeiro/`) |

Não existe pasta `historico/`: temporalidade é informação de conteúdo, não de local.

## Documentos

| Documento | Finalidade | Estado temporal | Área |
|---|---|---|---|
| [`arquitetura/ia/AUDITORIA-IA-RESUMO.md`](arquitetura/ia/AUDITORIA-IA-RESUMO.md) | Auditoria cruzada do subsistema de IA | Histórico (01/11/2026; funcionalidade removida) | Arquitetura / IA |
| [`arquitetura/navegacao/ESPECIFICACAO-NAVEGACAO.md`](arquitetura/navegacao/ESPECIFICACAO-NAVEGACAO.md) | Mapa de destinos, aliases, dispatcher, persistência e transições | Proposta derivada de auditoria C.2 — aguardando aceite | Arquitetura / navegação |
| [`auditorias/autenticacao/AUDITORIA-ARQUITETURA-AUTH-PERSISTENCIA.md`](auditorias/autenticacao/AUDITORIA-ARQUITETURA-AUTH-PERSISTENCIA.md) | Diagnóstico de arquitetura, auth e persistência | Histórico (27/09/2026) | Auditoria / autenticação |
| [`auditorias/ia/AUDITORIA-GROQ-EXCLUSIVA.md`](auditorias/ia/AUDITORIA-GROQ-EXCLUSIVA.md) | Diagnóstico de não exclusividade de provider | Histórico (02/11/2026) | Auditoria / IA |
| [`auditorias/visual/AUDITORIA-VISUAL-MODAIS.md`](auditorias/visual/AUDITORIA-VISUAL-MODAIS.md) | Auditoria visual de modais em desktop | Histórico (19–25/10/2026) | Auditoria / visual |
| [`auditorias/c6-visaogeral/C6-VISAOGERAL-01-INVENTARIO-FRONTEIRA.md`](auditorias/c6-visaogeral/C6-VISAOGERAL-01-INVENTARIO-FRONTEIRA.md) | Inventário funcional, renderizadores, filtros, matriz de integração e fronteira da Início | Publicada em `ac363fd`; código-base examinado `8d1c788`; aguardando segunda revisão independente e decisão do usuário | Auditoria / C6 Visão Geral |
| [`auditorias/c6-visaogeral/INDICE-EVIDENCIAS-C6-VISAOGERAL-01.md`](auditorias/c6-visaogeral/INDICE-EVIDENCIAS-C6-VISAOGERAL-01.md) | Comandos, afirmações e evidências estáticas do inventário C6-VISAOGERAL-01 | Publicada em `ac363fd`; código-base examinado `8d1c788`; aguardando segunda revisão independente e decisão do usuário | Auditoria / evidências |
| [`auditorias/c6-visaogeral/METODOLOGIA-C6-VISAOGERAL-02.md`](auditorias/c6-visaogeral/METODOLOGIA-C6-VISAOGERAL-02.md) | Metodologia das rodadas de correção, fixtures, verificação e evidências | Consolidada após `f481a784`; aguardando auditoria final | Metodologia / C6 Visão Geral |
| [`auditorias/c6-visaogeral/C6-VISAOGERAL-02-IMPLEMENTACAO.md`](auditorias/c6-visaogeral/C6-VISAOGERAL-02-IMPLEMENTACAO.md) | Contexto único, AUD-01 a AUD-08, escopo, serviços, testes e limitações | Consolidada após `f481a784`; aguardando auditoria final | Implementação / C6 Visão Geral |
| [`auditorias/c6-visaogeral/EVIDENCIAS-C6-VISAOGERAL-02.md`](auditorias/c6-visaogeral/EVIDENCIAS-C6-VISAOGERAL-02.md) | Comandos, saídas, IDs de run e evidências por teste após AUD-07/08 | Consolidada após `f481a784`; aguardando auditoria final | Evidências / C6 Visão Geral |
| [`auditorias/AUDITORIA-DOCUMENTAL-GERAL-2026-11-29.md`](auditorias/AUDITORIA-DOCUMENTAL-GERAL-2026-11-29.md) | Varredura dos 189 `.md` do projeto e inconsistências encontradas | Somente leitura; correções pendentes | Auditoria / documentação |
| [`auditorias/AUDITORIA-CONFORMIDADE-E2E-DIRETRIZES-2026-12-11.md`](auditorias/AUDITORIA-CONFORMIDADE-E2E-DIRETRIZES-2026-12-11.md) | Conformidade da pasta `e2e/` com as diretrizes, 17 achados, testes executados e plano de correção | Recorte em `1fc0e5d7` (11/12/2026); INCONCLUSIVA — NÃO APROVADA; correções não aplicadas | Auditoria / C.O.D.E. |
| [`auditorias/REVISAO-DOCUMENTAL-A11Y-2026-12-11.md`](auditorias/REVISAO-DOCUMENTAL-A11Y-2026-12-11.md) | Revisão documental A11Y (B1–B7): Notion × auditorias × código, 23 achados consolidados | Abertura em `df19bb01` (11/12/2026), com evidências posteriores citadas no próprio relatório; PARCIAL; sem PASS contratual | Auditoria / documentação |
| [`auditorias/PACOTE-REVISAO-EXTERNA-B6.md`](auditorias/PACOTE-REVISAO-EXTERNA-B6.md) | Pacote para revisão externa independente da B6/B7: escopo, critérios, decisões, evidências, limitações e formato do parecer | HEAD de referência `31853de4` (11/12/2026); aguarda terceiro; sem PASS contratual | Auditoria / documentação |
| [`design-system/DOCUMENTACAO_VARIAVEIS_CSS.md`](design-system/DOCUMENTACAO_VARIAVEIS_CSS.md) | Inventário de tokens e regras de temas | Referência vigente (o código prevalece) | Design system |
| [`design-system/ESPECIFICACAO-VISUAL.md`](design-system/ESPECIFICACAO-VISUAL.md) | Baseline visual por tela/tema/viewport e critérios de aceite | Aceita pelo usuário em 21/11/2026; sem auditoria independente humana e com HEAD anterior ao C6 atual | Design system |
| [`design-system/DIRECAO-VISUAL-PRINCIPIOS.md`](design-system/DIRECAO-VISUAL-PRINCIPIOS.md) | Direção visual descritiva, tokens concretos, temas, componentes e critérios de aprovação | Versão inicial para validação | Design system |
| [`design-system/DIRECAO-VISUAL-CONFERENCIA.md`](design-system/DIRECAO-VISUAL-CONFERENCIA.md) | Conferência entre a direção visual e o Design System/código | Recorte em `9390038`; pendências registradas | Auditoria / design |
| [`design-system/auth-overlay/AUTHOVERLAY-EVOLUCAO-VISUAL.md`](design-system/auth-overlay/AUTHOVERLAY-EVOLUCAO-VISUAL.md) | Histórico e referência visual do AuthOverlay | Histórico/referência (03/11/2026) | Design system |
| [`implementacoes/autenticacao/REFATORACAO-AUTENTICACAO-RELATORIO.md`](implementacoes/autenticacao/REFATORACAO-AUTENTICACAO-RELATORIO.md) | Refatoração do ciclo de autenticação | Histórico (02/11/2026) | Implementação / autenticação |
| [`implementacoes/ia/CORRECOES-GROQ-EXCLUSIVO.md`](implementacoes/ia/CORRECOES-GROQ-EXCLUSIVO.md) | Correções e validação da migração Groq | Histórico (02/11/2026) | Implementação / IA |
| [`implementacoes/navegacao/NOTION_PHASE_B_CONTENT.md`](implementacoes/navegacao/NOTION_PHASE_B_CONTENT.md) | Consolidação estrutural da aba Início e divergências D-01 a D-08 | Histórico (`23444f0`); composição preservada em [`auditorias/HISTORICO-TMP-C13.md`](auditorias/HISTORICO-TMP-C13.md) | Implementação / navegação |
| [`auditorias/HISTORICO-TMP-C13.md`](auditorias/HISTORICO-TMP-C13.md) | Auditoria/correção da cascata CSS da Início (C6-INICIO-06) | Histórico | Auditoria / CSS |
| [`auditorias/HISTORICO-TMP-C13.md`](auditorias/HISTORICO-TMP-C13.md) | Levantamento de `.md` candidatos a renomeação/consolidação | Histórico | Documentação / manutenção |
| [`implementacoes/correcoes/OPENGOALS_PANEL_FIX_SUMMARY.md`](implementacoes/correcoes/OPENGOALS_PANEL_FIX_SUMMARY.md) | Correção pontual de `openGoalsPanel()` | Histórico (09/11/2026) | Implementação / correções |
| [`referencias/financeiro/COBERTURA-FLUXOS-FINANCEIROS.md`](referencias/financeiro/COBERTURA-FLUXOS-FINANCEIROS.md) | Matriz/taxonomia de fluxos financeiros | Referência histórica (não é cobertura vigente) | Referência / financeiro |
| [`padroes/METODOLOGIA-VALIDACAO-NAVEGACAO-CDP.md`](padroes/METODOLOGIA-VALIDACAO-NAVEGACAO-CDP.md) | Metodologia de validação visual com Chromium/CDP | Vigente | Padrões |
| [`padroes/GUIA-EXECUCAO-CODE-LOCAL-TERMUX.md`](padroes/GUIA-EXECUCAO-CODE-LOCAL-TERMUX.md) | Guia descritivo da execução local do C.O.D.E. no Termux, incluindo wrapper, Playwright, Chromium e CDP | Vigente | Padrões / testes |
| [`padroes/MODELO-RELATORIO-AUDITORIA.md`](padroes/MODELO-RELATORIO-AUDITORIA.md) | Modelo para relatórios técnicos de auditoria | Vigente | Padrões |
| [`padroes/DIRETRIZES-DESENVOLVIMENTO.md`](padroes/DIRETRIZES-DESENVOLVIMENTO.md) | Diretrizes consolidadas (Notion) + expansão prática; consulta obrigatória ao criar ou modificar qualquer coisa no app | Vigente | Padrões / diretrizes |

### Pacote C.4

[`auditorias/c4-v05-b/`](auditorias/c4-v05-b/) é o pacote histórico de auditoria e evidências C.4 (contagem registrada na época: 142 arquivos, 14 diretórios; o snapshot atual pode conter mais artefatos). Permanece no caminho original, com subdiretórios e nomes internos preservados. Para encontrar um artefato específico, começar por [`auditorias/c4-v05-b/INDICE-EVIDENCIAS.md`](auditorias/c4-v05-b/INDICE-EVIDENCIAS.md) e pelos índices de cada rodada. Manifestos `*integrity.json` e os scripts `gerar-*`/`verificar-*` calculam e conferem os hashes. Não alterar por conveniência de organização.

## Como adicionar um documento

1. Escolher a área pela **função**, usando o mapa acima.
2. Usar nome claro e estável; incluir data no nome **somente** quando a data fizer parte da identidade do artefato (ex.: evidências de uma rodada).
3. Declarar no início do documento: recorte temporal (data/branch/commit), classificação (auditoria, implementação, padrão ou referência) e limitações.
4. Não transformar referência ou diagnóstico em relatório de aprovação. Toda conclusão deve apontar para evidência verificável.
5. Adicionar linha neste índice com link relativo, finalidade e estado temporal.
6. Ao mover um arquivo, atualizar **todos** os links relativos e referências em `docs/`, READMEs de raiz, scripts e workflows antes de considerar a mudança concluída.

## Evidências de execução

Os relatórios das fases F0–F6 desta reorganização ficavam em `tmp-c13/` (fora de `docs/`) para manter o baseline de 155 arquivos íntegro: `f0-relatorio.md`, `f0-inventario-baseline.json`, `f0-mapeamento-referencias.json` e `f1.1-relatorio.md` a `f1.5-relatorio.md`. Eles foram consolidados em [`auditorias/HISTORICO-TMP-C13.md`](auditorias/HISTORICO-TMP-C13.md) antes da remoção de `tmp-c13` (19/12/2026). O inventário F0 registra os caminhos **anteriores** à movimentação e não deve ser reescrito.
