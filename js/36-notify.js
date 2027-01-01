/* LIVRO-CAIXA · js/36-notify.js — notificações e gaveta (DOM + estado global). */

  function renderNotifications() {
    const list = document.getElementById('notificationList');
    const badge = document.getElementById('notificationBadge');
    if (!list || !badge) return;
    const alerts = getDashboardAlerts();
    badge.hidden = alerts.length === 0;
    badge.textContent = alerts.length > 9 ? '9+' : String(alerts.length);
    const botaoAvisos = document.getElementById('btnNotifications');
    if (botaoAvisos) {
      botaoAvisos.setAttribute('aria-label', alerts.length ? `Abrir avisos: ${badge.textContent}` : 'Abrir avisos');
    }
    list.innerHTML = alerts.length ? alerts.map(alert => `<article class="notification-item"><span class="notification-item-icon">${alert.icon}</span><div><strong>${escapeHTML(alert.title)}</strong><p>${escapeHTML(alert.detail)}</p></div></article>`).join('') : `<div class="notification-empty">Nenhum aviso pendente. Seus dados estão organizados.</div>`;
  }

  function closeDrawer() {
    document.body.classList.remove('nav-menu-open');
    document.documentElement.classList.remove('nav-menu-locked');
  }

  function closeNotifications() {
    const overlay = document.getElementById('notificationOverlay');
    overlay?.classList.remove('is-open');
    overlay?.setAttribute('aria-hidden', 'true');
  }

  function openDrawer() {
    closeNotifications();
    if (typeof closeUniversalSearch === 'function') closeUniversalSearch();
    if (typeof window.switchTab === 'function') window.switchTab('menu');
  }

  function openNotifications() {
    closeDrawer();
    if (typeof closeUniversalSearch === 'function') closeUniversalSearch();
    renderNotifications();
    const overlay = document.getElementById('notificationOverlay');
    overlay?.classList.add('is-open');
    overlay?.setAttribute('aria-hidden', 'false');
  }
