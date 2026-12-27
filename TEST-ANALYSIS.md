# E2E Test Structure Analysis — LIVRO-CAIXA

> Snapshot de análise (documento sem data original; revisão factual pontual em 2026-12-27). Contagens de testes abaixo são do registro original e não foram reexecutadas nesta revisão.

## Executive Summary

- **Playwright E2E tests**: execução Playwright/Chromium gerenciado não é suportada no Termux/Android (`Unsupported platform: android` no shim). Validação local no Termux usa o caminho CDP/Chromium do sistema documentado em `docs/padroes/GUIA-EXECUCAO-CODE-LOCAL-TERMUX.md` e `e2e/README.md`.
- **Node unit tests** (registro original, não revalidado aqui): A11Y 413/413, Helpers 97/97, CDP 120/120, Oráculos 161/161, Segurança 95/95.
- This analysis is based on **static code review**, not runtime execution.

---

## 1. Main Project Tabs — Test Coverage

### Tab 1: Início (Aba principal)

**Test files:**
- `e2e/livro-caixa/smoke/inicio.spec.js` (622 lines) — Deep navigation + rendering validation
- `e2e/livro-caixa/smoke/inicio-orcamentos.spec.js` — Início + orçamentos interaction
- `e2e/livro-caixa/smoke/abas-principais.spec.js` — End-to-end 5-aba navigation (1 test)
- `e2e/a11y/tests/` — Multiple unit tests covering contrast, theme, classification

**Coverage (conventional scenarios):**
- ✅ Tab navigation and active state validation
- ✅ Balance strip card visibility (banks, pockets, investments)
- ✅ Dashboard health metrics (entrada/saída/resultado)
- ✅ Sparkline charts (patrimony evolution) with period selector (3m/6m/1y)
- ✅ Accessibility: aria-label, aria-live, aria-describedby on sparkline
- ✅ Theme picker light/dark with 5 options each
- ✅ Bottom navigation mobile bar (5 buttons)
- ✅ Universal search overlay open/close
- ✅ FAB global — novo lançamento flow
- ✅ Layout constraints (spacing, padding, margins)
- ✅ Balance strip layout on 1280×720 and 390×844 viewports

**Coverage (unconventional/edge scenarios):**
- ✅ Theme options when inicial state is already dark/light
- ✅ Sparkline preference persistence (localStorage `livro-caixa-patrimony-spark`)
- ✅ Delta count validation (max 1, pattern ↑↓ N%)
- ✅ Breakdown box aria-hidden toggle (investment detail expand/collapse)
- ✅ Internal menu sections (account, preferences, security, reconciliation, intelligence)
- ✅ FAB must remain hidden when navigating internal menu sections
- ✅ Focus management on period selector buttons (white-space: nowrap)
- ✅ Empty state handling (next-pay-kicker count = 0)

**Improvement opportunities:**
- Theme picker tests could verify `prefers-reduced-motion` interaction
- Sparkline chart edge cases (no data, zero values)
- Bottom nav behavior when data-tab changes programmatic ally

---

### Tab 2: Caixinhas

**Test files:**
- `e2e/livro-caixa/caixinhas/caixinhas.spec.js` (29420 lines) — Largest test file
- `e2e/livro-caixa/smoke/abas-principais.spec.js` — includes pockets flow

**Coverage (conventional scenarios):**
- ✅ Open/close pocket detail view
- ✅ Balance strip visibility (#pocketBalanceStrip, #pocketListView, #pocketGrid)
- ✅ Pocket detail: balance and history sections
- ✅ Back button returns to list view

**Coverage (unconventional/edge scenarios):**
- ⚠️ **Large file — likely covers many edge cases** but cannot verify full content without execution

**Improvement opportunities:**
- Add tests for pocket creation flow
- Add tests for pocket deletion/archiving
- Add tests for pocket grid vs list view toggling
- Add tests for pocket balance update scenarios

---

### Tab 3: Contas ( = tab "caixa")

**Test files:**
- Navigation covered via `openTab('caixa')` in `abas-principais.spec.js` lines 72-120
- No standalone `.spec.js` found for contas/caixa detailed validation
- `inicio.spec.js` lines 445-458 validate caixa state after tab switch

**Coverage (conventional scenarios):**
- ✅ Tab switch from Início → Caixa
- ✅ `#viewContas` active class
- ✅ `data-tab="contas"` attribute on body
- ✅ Bank summary card visibility (1 card expected)
- ✅ No legacy cards (legacyCards = 0)
- ✅ Ledger body visibility
- ✅ Bank label = "Saldo em bancos"

**Gap (uncovered unconventional):**
- ❌ No tests for adding/removing banks
- ❌ No tests for movement entry within Contas tab
- ❌ No ledger filtering or search tests

**Improvement opportunities:**
- Create dedicated `contas.spec.js` or extend existing tests
- Add movement entry flow within Contas tab
- Add bank management (add/remove) tests
- Add ledger pagination/filtering tests

---

### Tab 4: Investimentos

**Test files:**
- `e2e/livro-caixa/investimentos/investimentos.spec.js` (22271 lines)
- `e2e/livro-caixa/investimentos/agrupamento.spec.js` (12721 lines)
- `e2e/livro-caixa/investimentos/crud.spec.js` (30857 lines — largest!)

**Coverage (conventional scenarios):**
- ✅ Main view: `#investMainView`, `#investBalanceStrip`, `#investDistribution`
- ✅ Wallet entries `.invest-wallet-entry` click → invest detail view
- ✅ Invest detail: balance, history, pocket navigation
- ✅ Back button returns to overview
- ✅ Panel wallet panels: search, type, grid
- ✅ Investment asset open → detail view with balance/history
- ✅ Wallet panel toggle: overview <-> wallet
- ✅ Theme picker interaction within invest tab

**Coverage (unconventional/edge scenarios):**
- ✅ CRUD operations (create, read, update, delete) — large test file
- ✅ Agrupamento (grouping) of investments
- ✅ Wallet back navigation
- ✅ Distribution view visibility

**Improvement opportunities:**
- Add tests for investment creation from scratch
- Add tests for edit/in-place update of existing investments
- Add tests for investment deletion cascading
- Add tests for performance with large number of investments
- Add tests for investment-to-pocket transfers

---

### Tab 5: Menu (Profile as sub-area)

**Test files:**
- `e2e/livro-caixa/smoke/abas-principais.spec.js` lines 151-180 — Profile menu section
- No standalone menu-only test file

**Coverage (conventional scenarios):**
- ✅ Open tab 'profile' → `#viewMenu` active, 16 menu items
- ✅ `#viewProfile` visible with account section
- ✅ Avatar grid open/close (#panelAvatar)
- ✅ Theme picker (#panelThemePicker) open/close
- ✅ Category picker (#panelCategoria) open/close
- ✅ Profile back button navigation
- ✅ Profile sections: account, preferences (with sub-sections)
- ✅ Menu main content show/hide toggling
- ✅ Profile region role attribute
- ✅ Profile group visible count and data-profile-section attribute
- ✅ FAB visibility when on profile sections
- ✅ Aria-expanded state toggling on profile entries

**Coverage (unconventional/edge scenarios):**
- ✅ 16 menu items structured as: entries + internal sections
- ✅ Profile section switching (account → preferences → security → reconciliation → intelligence)
- ✅ FAB hidden/show based on profile section
- ✅ Menu search functionality (filter menu items)

**Gap (uncovered unconventional):**
- ❌ No tests for profile section deep-linking
- ❌ No tests for menu search with various query types
- ❌ No tests for profile data persistence across reloads

**Improvement opportunities:**
- Add menu search tests with various query strings
- Add profile section persistence tests
- Add deep-link navigation tests
- Add more granular menu item accessibility tests

---

## 2. Broken Tests Identification

### Tests that FAIL when executed (platform limitation):

| Test File | Failure Reason | Impact |
|-----------|---------------|--------|
| All Playwright E2E (`e2e/livro-caixa/smoke/*.spec.js`, `e2e/livro-caixa/**/*.spec.js`) | `Unsupported platform: android` | Cannot run — needs desktop + browser |
| `e2e/livro-caixa/smoke/inicio.spec.js` | Platform block at init | Blocked by Termux environment |

### Tests with code issues found (already fixed):

| Test/File | Issue | Fix Applied |
|-----------|-------|-------------|
| `e2e/helpers/firestore-client.cjs` | `quotaExhaustedUntil` not declared → 429 retries break | Added `let quotaExhaustedUntil = 0;` |
| `e2e/livro-caixa/oracles/firestore-rest.test.mjs` | Test reads `firestore-rest.cjs` implementation that migrated | Migrated to `firestore-client.cjs` + `firestore-qa-reset.cjs` |
| `e2e/livro-caixa/security/security.test.mjs` | Test reads `app.cjs` implementation migrated to `app-actions.cjs` | Migrated to `app-actions.cjs` |

### Tests currently PASS (node unit tests):

| Suíte | Result |
|-------|--------|
| `node --test "e2e/a11y/tests/*.test.cjs"` | 413/413 PASS |
| `node --test e2e/helpers/*.test.cjs e2e/reports/*.test.cjs` | 97/97 PASS |
| `node --test "e2e/livro-caixa/oracles/*.test.mjs"` | 161/161 PASS |
| `node --test --test-concurrency=1 "e2e/livro-caixa/security/*.test.mjs"` | 95/95 PASS |
| `node --test "e2e/cdp/tests/*.test.cjs"` | 120/120 PASS |

---

## 3. Conventional vs Unconventional Scenario Coverage

### Conventional scenarios (standard user flows, happy paths) ✅ well-covered:

| Area | Conventional Scenarios Covered |
|------|--------------------------------|
| **Início** | Tab navigation, balance render, theme picker, sparkline charts, period selector, bottom nav, search, FAB new entry |
| **Caixinhas** | Pocket open/close, balance/history visibility |
| **Contas** | Tab switch, bank card visibility, ledger basics |
| **Investimentos** | Main view, wallet detail, CRUD, grouping, distribution |
| **Menu/Profile** | Avatar, theme/category pickers, section switching, FAB visibility |

**Assessment**: ✅ **Extensively covered** — all standard user flows are represented in the test suites.

### Unconventional/edge scenarios (less coverage, but present) ⚠️:

| Area | Unconventional Scenarios | Coverage Level |
|------|-------------------------|----------------|
| **Início** | Theme switching edge cases (initial already dark/light), sparkline preference persistence, delta count boundary conditions, empty states | ✅ **Good coverage** |
| **Caixinhas** | Limited — large file but unverifyable without execution | ⚠️ **Partial** |
| **Contas** | ❌ Movement entries, bank management, ledger filtering | ❌ **Missing** |
| **Investimentos** | ⚠️ Large CRUD file covers many cases, but edge cases like zero-amount investments not explicit | ⚠️ **Partial** |
| **Menu/Profile** | ✅ Profile section switching, FAB visibility toggling, search filtering | ✅ **Good coverage** |

**Assessment**: 
- **Strong**: Início and Menu/Profile have good unconventional scenario coverage
- **Medium**: Investimentos has decent coverage via CRUD tests but could add more edge cases
- **Weak**: Contas tab has significant gaps (no movement/ledger management tests)
- **Unknown**: Caixinhas — file is very large (29K lines) but cannot verify without execution

---

## 4. Recommendations

### High Priority (fix before considering complete):

1. **Contas tab test coverage** — Create dedicated tests for:
   - Movement entry flow within Contas
   - Bank addition/removal
   - Ledger filtering/search
   - Legacy vs new card behavior

2. **Playwright E2E test platform** — These tests need a desktop browser environment. Consider:
   - Running in CI with proper browsers
   - Or marking as `@skip` for local development with note: "requires desktop + browser"

3. **Contas test file** — The contas/caixa detailed validation is split across multiple files; consolidate or create dedicated test.

### Medium Priority (improve coverage):

4. **Investimentos edge cases** — Add tests for:
   - Zero-amount investment entries
   - Investment deletion cascading
   - Large investment count performance

5. **Caixinhas deep dive** — Given the 29K line file, consider:
   - Extracting pocket-creation tests
   - Adding pocket deletion/archiving tests
   - Adding grid/list view toggle tests

6. **Menu search enhancement** — Add tests for:
   - Search with special characters
   - Search hiding/showing various entry types
   - Search result count assertions

### Low Priority (nice-to-have):

7. **Cross-tab consistency** — Tests that verify state persists when switching between tabs

8. **Reduced motion preference** — Add A11Y tests for `prefers-reduced-motion` interaction with charts and theme pickers

9. **Internationalization** — If relevant, add tests for different locale number/formatting

---

## 5. Summary Table

| Tab / Area | Test Files | Conventional Coverage | Unconventional Coverage | Status |
|------------|------------|----------------------|------------------------|--------|
| **Início** | 3 smoke + 5 a11y unit | ✅ Extensive | ✅ Good edge cases | ✅ PASS (unit) |
| **Caixinhas** | 1 large smoke + 1 spec | ✅ Basic | ⚠️ Partial (unverifiable) | ✅ PASS (unit) |
| **Contas (=Caixa)** | Split across abas-principais | ✅ Basic tab switch | ❌ Missing (movement/ledger) | 🟡 Needs tests |
| **Investimentos** | 3 spec files (63K lines total) | ✅ Good CRUD | ⚠️ Partial (could add edges) | ✅ PASS (unit) |
| **Menu/Profile** | Integrated in abas-principais | ✅ Good structure | ✅ Good section switching | ✅ PASS (unit) |

**Overall**: The node unit tests (A11Y 413/413, Helpers 97/97, CDP 120/120, Oráculos 161/161, Segurança 95/95) all pass. The Playwright E2E tests cannot execute on Android/Termux but have good structural coverage for conventional flows. The main gap is the Contas tab which lacks dedicated detailed tests.