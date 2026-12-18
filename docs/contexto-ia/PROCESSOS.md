# Processos de desenvolvimento

Resumo operacional dos processos usados no LIVRO-CAIXA. `../../AGENTS.md` é a fonte completa quando houver conflito.

## 1. Processo importante: evidência antes de conclusão

```text
localizar
→ entender
→ verificar dependências
→ planejar
→ implementar
→ validar
```

Regras:

- Não assumir que documentação antiga descreve o código atual.
- Não duplicar implementação existente antes de pesquisar.
- Fazer a menor alteração que resolve o problema.
- Preservar contratos, dados persistidos e compatibilidade.
- Nunca converter `BLOCKED`, `NOT RUN`, `INCONCLUSIVO` ou `NOT OBSERVED` em `CONFORME`.
- Distinguir fato observado, interpretação, hipótese e resultado esperado.
- Registrar limitações e itens não verificados.

## 2. Antes de alterar código

1. `git status --short`.
2. Localizar a implementação atual e os consumidores.
3. Verificar persistência, renderização, IDs, listeners e fluxos relacionados.
4. Identificar riscos de dados, autenticação, regras financeiras e Service Worker.
5. Planejar o que será alterado e o que não será.
6. Implementar somente o necessário.
7. Validar sintaxe, testes e fluxo afetado.
8. Revisar `git diff`.

## 3. Dados financeiros e domínio

- Tratar cálculos como lógica de domínio, não como detalhe visual.
- Localizar entrada → regra → resultado → persistência → renderização.
- Demonstrar antes/depois quando o resultado financeiro mudar.
- Não alterar schema persistido sem migração, compatibilidade e rollback definidos.

## 4. Autenticação e Firebase

- Não alterar login, logout, sessão, PIN, WebAuthn ou listeners sem necessidade explícita.
- Não copiar cookies, tokens ou credenciais entre navegadores ou sessões.
- Usar conta QA efêmera quando testes autenticados forem autorizados.
- Mascarar e-mail/UID nos relatórios.
- Limpar Firestore e excluir a conta QA em `finally`.

## 5. Auditoria de Reduced Motion

Vocabulário permitido: `CONFORME`, `ACHADO`, `INCONCLUSIVO`, `NOT OBSERVED`, `NOT RUN`, `BLOCKED`.

- `ACHADO` de acessibilidade não reprova a execução; deve ser documentado.
- Falha de harness, coleta ou divergência com o relatório é problema separado.
- Medir preferência efetiva com `matchMedia`; não basta enviar o comando de emulação.
- Registrar SHA, viewport, rota, estado, seletor, propriedades, duração e artefato.
- Medir animações de canvas/JS pelo mecanismo real: `onProgress`/`onComplete`, não apenas eventos CSS.
- Para transições curtas (<300 ms), amostrar dentro da página via `requestAnimationFrame`; ida e volta CDP por amostra pode perder a animação inteira.
- Não presumir que uma declaração CSS foi executada.

## 6. Workflows e CI

- Workflows manuais por padrão.
- Apenas `main` pode disparar automaticamente por `push`.
- Exceções temporárias exigem autorização explícita e devem ser removidas quando o objetivo for concluído.
- Não usar `pull_request` como gatilho automático.
- Nome curto do workflow.
- Actions pinadas por SHA.
- `permissions` mínimas.
- `concurrency` e `timeout-minutes` explícitos.
- Relatórios sanitizados com `run_id`/`run_attempt`, retenção declarada e resumo em `$GITHUB_STEP_SUMMARY`.
- Segredos mascarados; nunca em logs ou artefatos.
- `ACHADO` não reprova; divergência entre medição e documento gera aviso não bloqueante.

## 7. Git, commit, push e reconciliação

Só executar quando solicitado explicitamente.

1. Inspecionar `git status`, `git diff` e `git log`.
2. Adicionar apenas os arquivos intencionais.
3. Escrever mensagem coerente com o estilo do repositório.
4. Fazer o commit.
5. Publicar no(s) remoto(s) solicitados (`origin`/GitHub e/ou `gitlab`).
6. Executar `fetch --prune` nos remotos publicados.
7. Confirmar que local e remotos publicados apontam para o mesmo SHA.
8. Confirmar working tree limpa.

## 8. Documentação

- Documentar decisões, contratos, limitações e migrações.
- Não copiar o código inteiro para a documentação.
- Marcar informações temporais com data.
- Não registrar segredos nem dados pessoais desnecessários.
- Preferir contexto durável em vez de detalhes que mudam semanalmente.
