# Validação — fluxo de navegação e interação da Proteção local

Data: 2026-12-26  
Escopo: Proteção local (Acesso ao aplicativo + Métodos de desbloqueio) no Perfil (aba Menu).  
Ambiente: app local servido em `http://127.0.0.1:8000` (server estático temporário; **8080 não usado**), Chromium CDP em `127.0.0.1:9222`, viewport 390x844 (`deviceScaleFactor:3`, mobile), cache desabilitado.

## Objetivo
Validar o fluxo:
1. Início do app.
2. Navegação até Proteção local.
3. Interação na Proteção local.
4. Atualização/reload da aba.
5. Retorno para Início.
6. Análise de sobreposição/duplicação de informação.

## Método
Automação CDP (Playwright-less, cliente `e2e/cdp/core/cdp-client.mjs`: `connectCdp/evalJs/screenshotTo`) com script temporário (`/data/data/com.termux/files/usr/tmp/opencode/validate-protection-flow.mjs`).

Passos executados (evidência por screenshot + snapshot JSON):
- `01-inicio-app`: carregamento de `index.html?__e2e=1`; ocultação programática de overlays `authOverlay/syncOverlay/pinOverlay` **apenas para observação visual** do fluxo (sem alterar dados/PIN).
- `02-menu-protecao-local`: `switchTab('menu')`, abertura do Perfil/seção segurança (`data-profile-section-id="security-access"/"security-methods"`), `updateProtectionLocalUI()`.
- `03-interacao-toggle-sem-pin`: clique no toggle `#block-lock-on-open` (sem PIN configurado).
- `04-interacao-cancelar-criar-pin`: clique em “Cancelar” no formulário inline de criação de PIN.
- `05-apos-refresh-protecao`: `Page.reload({ignoreCache:true})`, reabertura da seção Proteção local + `updateProtectionLocalUI()`.
- `06-volta-inicio`: `switchTab('inicio')`.

Artefatos:
- Screenshots: `/data/data/com.termux/files/usr/tmp/opencode/protection-flow-validation/01..06-*.png`
- Dados: `/data/data/com.termux/files/usr/tmp/opencode/protection-flow-validation/steps.json`

Heurística de sobreposição (complementar): coleta de elementos visíveis na seção segurança e detecção de interseção de retângulos + textos duplicados. Depois refinada para elementos-folha (para reduzir falsos positivos de pai/filho).

## Resultado observado (fatos)

| Passo | Estado observado |
|---|---|
| 01 Início | View ativa observada: `viewMenu` (o app não caiu em Início neste contexto de execução; activeTab não detectado pelo seletor usado). Overlays auth/pin/sync ocultos (ação do teste). Security não visível. |
| 02 Menu > Proteção local | `viewMenu` + `viewProfile` visíveis; grupos segurança visíveis: `security-access` (Acesso ao aplicativo, y=120, h=229) e `security-methods` (Métodos de desbloqueio, y=364, h=283). Estado: sem PIN, botão `Configurar PIN`, autolock “Configure um PIN para ativar o bloqueio.” |
| 03 Toggle sem PIN | Interação real confirmada: formulário inline abriu (`Salvar PIN`, `Cancelar`), status “Crie um PIN para ativar o bloqueio ao abrir ou retornar.”; toggle não ficou ativado sem PIN. |
| 04 Cancelar | Voltou ao estado inicial (`Configurar PIN`, sem formulário, sem PIN criado). |
| 05 Após refresh | Seção reaberta com estado consistente (sem PIN, `Configurar PIN`). Posição Y diferente (layout/scroll), conteúdo consistente. |
| 06 Volta Início | `viewInicio` visível; grupos segurança não visíveis. |

## Análise de sobreposição/duplicação

- **Sobreposição visual real (seção Proteção local):** não confirmada. A heurística inicial reportou 14 overlaps/duplicatas por contar texto de containers pai/filho (falso positivo). A verificação refinada (elementos-folha) encontrou 2 interseções pai/filho no mesmo bloco e 1 “duplicata” `INTERVALO DE TOLERÂNCIA` causada por `<label>` contendo `<strong>` com o mesmo texto (não é duplicação visível ao usuário).
- **Duplicação de legenda real:** a duplicata anterior “Configure um PIN para ativar o bloqueio / poder ativar o bloqueio” foi removida na correção anterior; neste fluxo só apareceu uma legenda de estado.
- **Achar observado fora da seção, mas relevante ao fluxo:** `modalOverlay` permaneceu com classe `modal-overlay` e visível no DOM em todos os passos (z-index 300, viewport inteira) no estado observado; o teste o ignorou para navegação forçada. Não foi evidenciado overlap visual sobre os cards de segurança, mas pode afetar interação real por clique dependendo do estado. (Não corrigido neste passo; requer confirmação do comportamento esperado do modalOverlay no estado padrão.)

## Correção aplicada durante a validação
- `js/99-init.js`: toggle de bloqueio passou a exibir `checked` apenas quando `hasPin && lockOnOpen` (antes podia exibir ligado com `lockOnOpen=true` persistido e sem PIN, estado inconsistente). Isso foi necessário para a interação do passo 3 refletir o estado real.

## Limitações
- Fluxo não foi 100% “usuário puro”: overlays auth/pin/sync foram ocultados por DOM para observação; navegação até a seção segurança usou `switchTab` + exposição direta da seção/`updateProtectionLocalUI()` como fallback determinístico.
- Não foi criado PIN real (interação limitada a abrir/cancelar formulário) para evitar efeito persistente.
- `activeTab` não foi identificado pelo seletor de bottom-nav usado na coleta (limitação do coletor), mas as views visíveis foram registradas.
- Não houve validação em dispositivo real/touch/biometria.

## Status
- Fluxo validado com evidência (screenshots+JSON): **OK** para navegação/retorno/refresh/estado da seção.
- Sobreposição de informação real na seção Proteção local: **não confirmada**.
- `modalOverlay` visível no estado padrão: **observação a confirmar** (fora do escopo da correção aplicada).

## Atualização de estado (27/12/2026)
Mudanças aplicadas após esta validação (commit `ff6892fc`, branch `feat/app-layout-redesign`):
- Toggle “Solicitar desbloqueio ao abrir/retornar”: sem PIN configurado, abre o formulário de criação de PIN e só ativa após salvar; com PIN, liga/desliga normalmente.
- Fluxo de PIN em UI inline/modal (configurar/alterar), sem `prompt/alert/confirm` no fluxo de criação/alteração; remoção de PIN usa confirmação padrão (`confirm()`) e reset local por 2 toques.
- `updateProtectionLocalUI()` chamado na inicialização para sincronizar estado visual.
- Restauração de aba/sub-aba do Perfil via `sessionStorage` após reload (`js/15-tabs-nav.js`, `js/17-sync-persistence.js`, `js/99-init.js`).
- Correção CSS do card “Intervalo de tolerância” quando o toggle de proteção está ativo (`.profile-item-copy` com `flex:1 1 0; min-width:0` no bloco de segurança) — commit `6fed21ea`.

Limitação remanescente conhecida (não revalidada nesta atualização): remover PIN local sem rede pode deixar credencial WebAuthn órfã no servidor (J3).
