/* LIVRO-CAIXA · js/22-profile.js — perfil e diagnóstico (app.js: 6884-7289). Separação por responsabilidade; conteúdo preservado. */

  function renderUserBar() {
    const bar = document.getElementById('userBar');
    if (!currentUser) { bar.innerHTML = ''; renderProfile(); return; }
    bar.innerHTML = `<span class="sync-dot" id="syncDot"></span> ${escapeHTML(currentUser.email)} <button type="button" id="btnLogout">Sair</button>`;
    document.getElementById('btnLogout').onclick = () => auth.signOut();
    renderProfile();
  }

  function renderProfile() {
    const email = currentUser?.email || 'Sua conta';
    const target = document.getElementById('profileEmail');
    if (target) target.textContent = email;
    const setProfileText = (id, value) => {
      const element = document.getElementById(id);
      if (element) element.textContent = value || '—';
    };
    const formatAccountDate = value => {
      if (!value) return 'Não disponível';
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? 'Não disponível' : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
    };
    const providerIds = [...new Set((currentUser?.providerData || []).map(provider => provider.providerId).filter(Boolean))];
    const providerNames = providerIds.map(id => ({
      'google.com': 'Google', password: 'E-mail e senha', 'facebook.com': 'Facebook',
      'apple.com': 'Apple', 'github.com': 'GitHub', phone: 'Telefone'
    }[id] || id));
    setProfileText('profileDisplayName', currentUser?.displayName || 'Não informado');
    setProfileText('profileAccountEmail', email);
    setProfileText('profileAuthProvider', providerNames.length ? providerNames.join(', ') : 'Não identificado');
    setProfileText('profileCreatedAt', formatAccountDate(currentUser?.metadata?.creationTime));
    setProfileText('profileLastLogin', formatAccountDate(currentUser?.metadata?.lastSignInTime));
    setProfileText('profileNetworkStatus', navigator.onLine ? 'Conectado à internet' : 'Sem conexão com a internet');
    setProfileText('profileLastSync', window.profileLastSyncAt ? formatAccountDate(window.profileLastSyncAt) : 'Aguardando sincronização nesta sessão');
    const hour = new Date().getHours();
    const greeting = hour >= 6 && hour < 12 ? 'Bom dia' : hour >= 12 && hour < 18 ? 'Boa tarde' : 'Boa noite';
    const greetEl = document.getElementById('headerGreeting');
    if (greetEl) greetEl.textContent = greeting;
    const greetNameEl = document.getElementById('headerGreetingName');
    if (greetNameEl) greetNameEl.textContent = (currentUser?.displayName || currentUser?.email || '').trim() || '—';
    const remindersChk = document.getElementById('featureReminders');
    if (remindersChk) remindersChk.checked = featureSettings.reminders;
    const remindersAdvance = document.getElementById('featureReminderAdvanceDays');
    if (remindersAdvance) remindersAdvance.value = featureSettings.reminderAdvanceDays;
    const cycleInput = document.getElementById('inputFinancialCycleDay');
    if (cycleInput) cycleInput.value = getFinancialCycleStartDay();
    renderFeatureProfile();
  }

  function renderReconciliationHistory() {
    const historyKey = 'reconciliationHistory';
    const list = document.getElementById('reconciliationHistoryList');
    const historyDiv = document.getElementById('reconciliationHistory');
    if (!list || !historyDiv) return;

    try {
      const stored = localStorage.getItem('reconciliationHistory');
      const history = stored ? JSON.parse(stored) : [];

      if (history.length === 0) {
        historyDiv.hidden = true;
        return;
      }

      historyDiv.hidden = false;
      list.innerHTML = history.map(item => `
        <div class="reconciliation-history-item">
          <span class="history-date">${escapeHTML(item.date)}</span>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:2px;">
            <span class="history-bank" style="font-weight:var(--font-weight-semibold);color:var(--ink);font-size:var(--font-size-small);">${escapeHTML(item.bankName)}</span>
            <span class="history-diff ${item.difference > 0 ? 'positive' : (item.difference < 0 ? 'negative' : 'zero')}" style="font-weight:var(--font-weight-semibold);font-size:var(--font-size-label);color:${item.difference > 0 ? 'var(--color-red)' : (item.difference < 0 ? 'var(--color-green)' : 'var(--color-green)')};">
              ${item.difference === 0 ? '✓ Conciliado' : (item.difference > 0 ? '+' : '') + fmt(Math.abs(item.difference))}
            </span>
          </div>
        </div>
      `).join('');
    } catch (err) {
    }
  }

  function addReconciliationToHistory(bankId, calculated, reported, difference, isMatch) {
    const bank = banks.find(b => b.id === bankId);
    if (!bank) return;

    const historyKey = 'reconciliationHistory';
    try {
      const stored = localStorage.getItem(historyKey);
      const history = stored ? JSON.parse(stored) : [];
      const entry = {
        bankId,
        bankName: bank.name,
        calculated,
        reported,
        difference,
        isMatch,
        timestamp: Date.now(),
        date: todayISO()
      };
      history.unshift(entry);
      if (history.length > 50) history.length = 50;
      localStorage.setItem(historyKey, JSON.stringify(history));
      renderReconciliationHistory();
    } catch (err) {
    }
  }


  function syncProfileEmail() {
    const user = (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser : null;
    const elProfileEmail = document.getElementById('profileEmail');
    if (elProfileEmail && user?.email) {
      elProfileEmail.textContent = user.email;
    }
  }

  // ===== P2.3.2 — Detecção real de inconsistências =====
  function runDiagnostics() {
    const issues = [];

    const orphanEntryBanks = entries.filter(e => e.bank && !banks.some(b => b.id === e.bank));
    if (orphanEntryBanks.length) issues.push({ severity: 'warning', title: 'Lançamentos com banco inexistente', detail: `${orphanEntryBanks.length} lançamento(s) referenciam um banco que não existe mais.` });

    const orphanEntryCats = entries.filter(e => e.category && !categories.some(c => c.id === e.category));
    if (orphanEntryCats.length) issues.push({ severity: 'warning', title: 'Lançamentos com categoria inexistente', detail: `${orphanEntryCats.length} lançamento(s) referenciam uma categoria que não existe mais.` });

    const orphanPurchaseCards = purchases.filter(p => p.cardId && !cards.some(c => c.id === p.cardId));
    if (orphanPurchaseCards.length) issues.push({ severity: 'warning', title: 'Compras sem cartão vinculado', detail: `${orphanPurchaseCards.length} compra(s) referenciam um cartão que não existe mais.` });

    const orphanBudgets = budgets.filter(b => b.categoryId && !categories.some(c => c.id === b.categoryId));
    if (orphanBudgets.length) issues.push({ severity: 'warning', title: 'Limites de orçamento órfãos', detail: `${orphanBudgets.length} limite(s) de orçamento apontam pra uma categoria que não existe mais.` });

    const catNamesSeen = {};
    categories.forEach(c => { const key = String(c.name || '').trim().toLowerCase(); if (key) catNamesSeen[key] = (catNamesSeen[key] || 0) + 1; });
    const dupCatNames = Object.entries(catNamesSeen).filter(([, count]) => count > 1);
    if (dupCatNames.length) issues.push({ severity: 'warning', title: 'Categorias com nome repetido', detail: `${dupCatNames.length} nome(s) de categoria aparecem mais de uma vez: ${dupCatNames.map(([name]) => name).join(', ')}.` });

    const bankNamesSeen = {};
    banks.forEach(b => { const key = String(b.name || '').trim().toLowerCase(); if (key) bankNamesSeen[key] = (bankNamesSeen[key] || 0) + 1; });
    const dupBankNames = Object.entries(bankNamesSeen).filter(([, count]) => count > 1);
    if (dupBankNames.length) issues.push({ severity: 'warning', title: 'Bancos com nome repetido', detail: `${dupBankNames.length} nome(s) de banco aparecem mais de uma vez: ${dupBankNames.map(([name]) => name).join(', ')}.` });

    const negativePockets = pockets.filter(p => pocketCurrentBalance(p) < -0.005);
    if (negativePockets.length) issues.push({ severity: 'warning', title: 'Caixinhas com saldo negativo', detail: `${negativePockets.length} caixinha(s) têm mais resgate do que aporte registrado: ${negativePockets.map(p => p.name).join(', ')}.` });

    const cardsWithoutBank = cards.filter(c => c.active !== false && !c.bankId);
    if (cardsWithoutBank.length) issues.push({ severity: 'warning', title: 'Cartões sem banco definido', detail: `${cardsWithoutBank.length} cartão(ões) ativo(s) não têm banco de pagamento vinculado.` });

    const goalsPastDeadline = goals.filter(g => {
      const current = goalCurrentAmount(g);
      return g.deadline && g.deadline < todayISO() && current != null && current < Number(g.targetAmount || 0);
    });
    if (goalsPastDeadline.length) issues.push({ severity: 'warning', title: 'Metas com prazo vencido', detail: `${goalsPastDeadline.length} meta(s) passaram do prazo sem atingir o objetivo: ${goalsPastDeadline.map(g => g.name).join(', ')}.` });

    return issues;
  }
  function buildFinancialSnapshot() {
    const entriesSafe = Array.isArray(entries) ? entries : [];
    const currentMonth = currentMonthYM();
    const diagnosticIssues = runDiagnostics();

    const totalIncome = entriesSafe
      .filter(e => e.type === 'in')
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);

    const totalExpense = entriesSafe
      .filter(e => e.type === 'out')
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);

    const categoryTotals = new Map();

    entriesSafe
      .filter(e => e.type === 'out')
      .forEach(e => {
        const categoryName =
          categories.find(c => c.id === e.category)?.name || 'Sem categoria';

        categoryTotals.set(
          categoryName,
          (categoryTotals.get(categoryName) || 0) + Number(e.amount || 0)
        );
      });

    const expensesByCategory = [...categoryTotals.entries()]
      .map(([category, amount]) => ({
        category,
        amount: Number(amount.toFixed(2))
      }))
      .sort((a, b) => b.amount - a.amount);

    const monthlyFlow = [];
    const monthsSeen = new Set();

    entriesSafe.forEach(e => {
      const month = String(e.date || '').slice(0, 7);
      if (month) monthsSeen.add(month);
    });

    [...monthsSeen]
      .sort()
      .slice(-12)
      .forEach(month => {
        const monthEntries = entriesSafe.filter(
          e => String(e.date || '').startsWith(month)
        );

        const income = monthEntries
          .filter(e => e.type === 'in')
          .reduce((sum, e) => sum + Number(e.amount || 0), 0);

        const expense = monthEntries
          .filter(e => e.type === 'out')
          .reduce((sum, e) => sum + Number(e.amount || 0), 0);

        monthlyFlow.push({
          month,
          income: Number(income.toFixed(2)),
          expense: Number(expense.toFixed(2)),
          net: Number((income - expense).toFixed(2)),
          transactions: monthEntries.length
        });
      });

    const patrimony = getPatrimonySummaryBlock();

    /* Contas: rótulo + saldo. Sem números de conta, sem IDs internos. */
    const accountSummary = banks
      .filter(bank => bank && bank.id !== 'geral')
      .map(bank => ({
        name: String(bank.name || 'Conta'),
        balance: Number(bankBalance(bank.id).toFixed(2))
      }));

    /* Caixinhas: usa as mesmas fórmulas da tela (pocketCurrentBalance e a
       progressão exibida em pocketGoalMarkup) — nada de regra paralela. */
    const pocketSummary = pockets.map(pocket => {
      const balance = Number(pocketCurrentBalance(pocket).toFixed(2));
      const target = Number(pocket.goalAmount) || 0;
      const percent = target > 0 ? Math.min(100, Math.max(0, balance / target * 100)) : null;
      return {
        name: String(pocket.name || 'Caixinha'),
        objective: pocket.goal ? String(pocket.goal) : null,
        balance,
        target: target > 0 ? target : null,
        progressPercent: percent == null ? null : Number(percent.toFixed(1)),
        remaining: target > 0 ? Number(Math.max(0, target - balance).toFixed(2)) : null
      };
    });

    const investmentSummary = investments.map(inv => {
      const crypto = isCryptoType(inv.type);
      return {
        name: String(inv.name || inv.alias || 'Ativo'),
        type: String(inv.type || 'Não informado'),
        institution: inv.institution ? String(inv.institution) : null,
        value: Number(
          (
            inv.type === 'Renda Fixa'
              ? fixedIncomeCurrentValue(inv)
              : Number(inv.value || 0)
          ).toFixed(2)
        ),
        units: crypto && inv.units != null
          ? Number(cryptoCurrentUnits(inv))
          : null,
        rate: inv.rate ? String(inv.rate) : null,
        dueDate: inv.dueDate || null
      };
    });

    const budgetSummary = budgets.map(budget => {
      const categoryName =
        categories.find(c => c.id === budget.categoryId)?.name ||
        'Sem categoria';

      const spent = budgetSpent(budget.categoryId);

      return {
        categoryId: budget.categoryId,
        category: categoryName,
        amount: Number(budget.amount || 0),
        limit: Number(budget.amount || 0),
        spent: Number(spent.toFixed(2))
      };
    });

    /* Metas: goalPlanning()/goalCurrentAmount() são a fonte oficial de
       alvo, atual, restante e prazo. */
    const goalSummary = goals.map(goal => {
      const plan = goalPlanning(goal);
      const percent = plan.target > 0 && plan.hasCurrent
        ? Math.min(100, Math.max(0, plan.current / plan.target * 100))
        : null;
      return {
        name: String(goal.name || 'Meta'),
        target: plan.target,
        current: plan.hasCurrent ? plan.current : null,
        remaining: plan.remaining,
        progressPercent: percent == null ? null : Number(percent.toFixed(1)),
        deadline: goal.deadline || null,
        status: goal.status || 'active',
        daysRemaining: plan.daysRemaining,
        source: goal.sourceType || (goal.caixinhaId ? 'pocket' : null)
      };
    });

    /* Cartões: agregados do motor (card-engine) — nunca dados completos
       do cartão, titular, número ou compras individuais. */
    const cardSummary = dashCardSummary();
    const cardTotals = cardSummary
      ? {
          activeCount: cards.filter(card => card.active !== false).length,
          invoiceLaunchCount: invoiceLaunches.length,
          purchaseCount: purchases.length,
          currentInvoiceTotal: Number(cardSummary.currentInvoiceTotal || 0),
          currentInvoiceRemaining: Number(cardSummary.currentInvoiceRemaining || 0),
          previousInvoiceRemaining: Number(cardSummary.previousInvoiceRemaining || 0),
          totalLimit: Number(cardSummary.totalLimit || 0),
          totalUsed: Number(cardSummary.totalUsed || 0),
          committed: Number(cardSummary.committed || 0)
        }
      : {
          activeCount: cards.filter(card => card.active !== false).length,
          invoiceLaunchCount: invoiceLaunches.length,
          purchaseCount: purchases.length
        };

    return {
      schemaVersion: 'P3.5',
      generatedAt: new Date().toISOString(),
      period: {
        currentMonth,
        monthsIncluded: monthlyFlow.length,
        currentMonthComplete: (() => {
          const today = todayISO();
          const monthEnd = monthEndDate(currentMonth);
          return today >= monthEnd;
        })(),
        /* Totais do mês corrente mesmo quando ainda não há lançamento
           nele — evita a IA tratar "sem dados" como "sem gastos". */
        currentMonthTotals: (() => {
          const inMonth = entriesSafe.filter(e => String(e.date || '').startsWith(currentMonth));
          const inc = inMonth.filter(e => e.type === 'in').reduce((s, e) => s + Number(e.amount || 0), 0);
          const exp = inMonth.filter(e => e.type === 'out').reduce((s, e) => s + Number(e.amount || 0), 0);
          return {
            income: Number(inc.toFixed(2)),
            expense: Number(exp.toFixed(2)),
            net: Number((inc - exp).toFixed(2)),
            transactions: inMonth.length
          };
        })(),
        latestEntryDate: entriesSafe
          .map(e => String(e.date || ''))
          .filter(Boolean)
          .sort()
          .pop() || null
      },

      cashFlow: {
        totalIncome: Number(totalIncome.toFixed(2)),
        totalExpense: Number(totalExpense.toFixed(2)),
        net: Number((totalIncome - totalExpense).toFixed(2)),
        transactionCount: entriesSafe.length,
        expensesByCategory
      },

      monthlyFlow,

      patrimony: {
        banks: Number(patrimony.bankTotal.toFixed(2)),
        pockets: Number(patrimony.pocketTotal.toFixed(2)),
        investments: Number(patrimony.investTotal.toFixed(2)),
        total: Number(patrimony.total.toFixed(2))
      },

      accounts: accountSummary,
      pockets: pocketSummary,
      investments: investmentSummary,

      cards: cardTotals,

      budgets: budgetSummary,
      goals: goalSummary,

      /* Referência externa de mercado (BCB/Tesouro) — contexto adicional.
         null quando ainda não há indicadores; nunca entra em cálculo. */
      indicators: (() => {
        const info = financialIndicatorsState();
        if (!info) return null;
        const current = info.indicators;
        const pick = item => (item ? { value: item.value, unit: item.unit, date: item.date } : null);
        return {
          source: 'BCB SGS e Tesouro Nacional',
          fetchedAt: info.fetchedAt || null,
          selic: pick(current.selic),
          cdi: pick(current.cdi),
          ipca: pick(current.ipca),
          tesouro: current.tesouro && Array.isArray(current.tesouro.titles)
            ? { date: current.tesouro.date, titleCount: current.tesouro.titles.length }
            : null
        };
      })(),

      structuralDiagnosis: {
        issueCount: diagnosticIssues.length,
        issues: diagnosticIssues.map(issue => ({
        severity: issue.severity,
        title: issue.title
      }))
      }
    };
  }

  /* ETAPA 3 (V.20-02) — o orçamento do snapshot (CHAT_SNAPSHOT_REDUCTIONS e
     fitChatSnapshotToBudget) mora em ai-chat-contract.js junto dos limites
     que ele usa; aqui só chamamos contract.fitChatSnapshotToBudget(). */

  function renderDiagnosticResults() {
    const issues = runDiagnostics();
    const card = document.getElementById('profileAnalysisCard');
    const body = document.getElementById('profileAnalysisCardBody');
    const results = document.getElementById('diagnosticResults');
    const status = document.getElementById('profileAnalysisStatus');
    if (card && body) {
      card.hidden = false;
      const itemHTML = (title, detail) => `<div class="analysis-item"><strong>${escapeHTML(title)}:</strong><span>${escapeHTML(detail)}</span></div>`;
      body.innerHTML = issues.length
        ? `<strong>Diagnóstico de consistência</strong>${issues.map(i => itemHTML(i.title, i.detail)).join('')}`
        : itemHTML('Tudo certo', 'Nenhuma inconsistência encontrada.');
      if (results) results.innerHTML = '';
    }
    if (status) status.innerHTML = 'Diagnóstico concluído · resultado no cartão abaixo.';
    return issues;
  }

  // Reconciliação de saldo (extraído de 99-init.js)
  let pendingReconciliation = null;
  function initReconciliationUI() {
    document.getElementById('btnRunReconciliation')?.addEventListener('click', () => {
      const bankId = document.getElementById('reconcileBank')?.value;
      const reported = readMoneyInput('reconcileReported');
      const calculated = bankBalance(bankId);
      const difference = reported - calculated;

      if (!bankId) {
        const result = document.getElementById('reconciliationResult');
        if (result) result.textContent = 'Selecione um banco para conciliar.';
        return;
      }

      if (reported <= 0) {
        const result = document.getElementById('reconciliationResult');
        if (result) result.textContent = 'Informe o saldo do extrato bancário.';
        return;
      }

      const differenceAbs = Math.abs(difference);
      const isMatch = differenceAbs <= 0.005;

      const badge = document.getElementById('reconciliationStatusBadge');
      if (badge) {
        badge.hidden = false;
        badge.textContent = isMatch ? 'Conciliado' : 'Diferença detectada';
        badge.className = 'reconciliation-badge ' + (isMatch ? 'ok' : 'warning');
      }

      const balancesDiv = document.getElementById('reconciliationBalances');
      if (balancesDiv) balancesDiv.hidden = false;

      const calculatedEl = document.getElementById('reconciliationCalculated');
      if (calculatedEl) calculatedEl.textContent = fmt(calculated);

      const reportedEl = document.getElementById('reconciliationReportedValue');
      if (reportedEl) reportedEl.textContent = fmt(reported);

      const diffEl = document.getElementById('differenceAmount');
      const diffLabel = document.getElementById('differenceLabel');

      if (diffEl) {
        diffEl.textContent = fmt(differenceAbs);
        diffEl.className = 'difference-amount ' + (difference > 0 ? 'positive' : (difference < 0 ? 'negative' : 'zero'));
      }

      if (diffLabel) {
        if (isMatch) {
          diffLabel.textContent = 'Saldo conferido — nenhuma diferença';
          diffLabel.style.color = 'var(--color-green)';
        } else if (difference > 0) {
          diffLabel.textContent = 'O extrato bancário informa mais que o calculado';
          diffLabel.style.color = 'var(--color-gold)';
        } else {
          diffLabel.textContent = 'O saldo calculado é maior que o informado';
          diffLabel.style.color = 'var(--color-red)';
        }
      }

      const applyBtn = document.getElementById('btnApplyReconciliation');
      if (applyBtn) applyBtn.hidden = Math.abs(difference) <= 0.005;

      const result = document.getElementById('reconciliationResult');
      if (result) {
        if (isMatch) {
          result.textContent = `Conciliação conferida: ${fmt(calculated)}. Nenhum ajuste necessário.`;
        } else {
          result.textContent = `Saldo calculado: ${fmt(calculated)} · informado: ${fmt(reported)} · diferença sugerida: ${fmt(difference)}.`;
        }
      }

      pendingReconciliation = isMatch ? null : { bankId, reported, calculated, difference };
      addReconciliationToHistory(bankId, calculated, reported, difference, isMatch);
    });

    document.getElementById('btnApplyReconciliation')?.addEventListener('click', async () => {
      if (!pendingReconciliation) return;
      const bank = banks.find(item => item.id === pendingReconciliation.bankId);
      if (!bank) return;
      const amount = Math.abs(pendingReconciliation.difference);
      const category = categories.find(item => item.name === 'Outros') || categories[0];
      entries.push({
        id: 'e' + Date.now() + Math.random().toString(36).slice(2, 7),
        date: todayISO(),
        desc: 'Ajuste de conciliação',
        bank: bank.id,
        category: category?.id || '',
        amount,
        type: pendingReconciliation.difference > 0 ? 'in' : 'out',
        isReconciliationAdjustment: true
      });
      try {
        await persistAll();
        window.logEvent('INFO', 'Lançamento', 'Ajuste de conciliação', 'Ajuste de saldo aplicado.', {
          bankId: bank.id,
          amount: amount,
          type: pendingReconciliation.difference > 0 ? 'in' : 'out',
          reported: pendingReconciliation.reported,
          calculated: pendingReconciliation.calculated,
          difference: pendingReconciliation.difference
        });
        if (window.recordAuditEvent) {
          window.recordAuditEvent({
            entityType: 'entry',
            entityId: 'e' + Date.now(),
            action: 'Ajuste de conciliação',
            result: 'Sucesso',
            details: { bankId: bank.id, amount: amount, type: pendingReconciliation.difference > 0 ? 'in' : 'out', difference: pendingReconciliation.difference }
          });
        }
      } catch (err) {
        console.error(err);
      }
      pendingReconciliation = null;
      document.getElementById('btnApplyReconciliation').hidden = true;
      document.getElementById('reconciliationResult').textContent = 'Ajuste aplicado e incorporado ao Livro-Caixa.';
      render();
    });
  }
  window.initReconciliationUI = initReconciliationUI;
