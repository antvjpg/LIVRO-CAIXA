/* LIVRO-CAIXA · js/38-category.js — categorias, ícones e emoji picker (DOM + estado global). */

  let CATEGORY_PALETTE = ['#93584B', '#386D54', '#B89034', '#426980', '#593553', '#AA825A', '#678974', '#AC5E88'];

  let CATEGORY_ICON_RULES = [
    [/aliment|restaur|mercado|comida/i, '🍔'], [/transporte|uber|ônibus|combust/i, '🚗'],
    [/moradia|casa|aluguel|luz|água/i, '🏠'], [/salário|renda|receb|trabalho/i, '💰'],
    [/invest|cripto|cdb|renda fixa/i, '📈'], [/lazer|jogo|cinema|stream/i, '🎮'],
    [/compra|loja/i, '🛒'], [/saúde|farmácia|médic/i, '❤️'], [/educa|curso|livro/i, '📚'], [/transfer/i, '↔️']
  ];

  let categoryColorMap = new Map();

  function pickCategoryColor(key) {
    const used = new Set(categoryColorMap.values());
    const seed = [...key].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    for (let i = 0; i < CATEGORY_PALETTE.length; i++) {
      const candidate = CATEGORY_PALETTE[(seed + i) % CATEGORY_PALETTE.length];
      if (!used.has(candidate)) return candidate;
    }
    return `hsl(${(216 + categoryColorMap.size * 137.508) % 360}, 24%, 58%)`;
  }
  function categoryColor(category) {
    if (!category) return '#66746B';
    if (category.color) return category.color;
    const key = String(category.id || category.name || 'outros');
    if (!categoryColorMap.has(key)) {
      (Array.isArray(categories) ? categories : []).forEach(cat => {
        const catKey = cat && String(cat.id || cat.name || 'outros');
        if (catKey && !categoryColorMap.has(catKey)) categoryColorMap.set(catKey, pickCategoryColor(catKey));
      });
      if (!categoryColorMap.has(key)) categoryColorMap.set(key, pickCategoryColor(key));
    }
    return categoryColorMap.get(key);
  }

  let normalizeTextKey = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('pt-BR');

  function findCategoryByName(name) {
    const key = normalizeTextKey(name);
    return categories.find(c => normalizeTextKey(c.name) === key) || null;
  }

  function categoryIcon(category, flow = 'in') {
    const resolve = typeof LC_ICON !== 'undefined' ? LC_ICON.resolveIcon : null;
    const base = category?.icon || '';
    if (base) return resolve ? resolve(base) : base;
    const name = String(category?.name || '');
    const match = CATEGORY_ICON_RULES.find(([rule]) => rule.test(name));
    if (match) return resolve ? resolve(match[1]) : match[1];
    return flow === 'out' ? 'trending-down' : 'trending-up';
  }
  function categoryIconHTML(category, flow = 'in') {
    if (typeof LC_ICON !== 'undefined') {
      return `<i class="${LC_ICON.getIconClass(categoryIcon(category, flow))}" aria-hidden="true"></i>`;
    }
    return escapeHTML(categoryIcon(category, flow));
  }

  let EMOJI_CATALOG = window.LC_EMOJI_CATALOG || [];

  // emojiLabel/isEmojiValue/normalizeEmojiSearch: definidos canonicamente em js/10-state.js
  function setCategoryDraftIcon(icon) {
    const resolved = typeof LC_ICON !== 'undefined'
      ? LC_ICON.resolveIcon(icon)
      : String(icon || 'package').trim();
    document.getElementById('cIcon').value = resolved;
    document.getElementById('cEmojiPreview').innerHTML = typeof LC_ICON !== 'undefined'
      ? `<i class="${LC_ICON.getIconClass(resolved)}" aria-hidden="true"></i>`
      : escapeHTML(resolved);
    const label = typeof LC_ICON !== 'undefined' ? LC_ICON.getIconLabel(resolved) : null;
    document.getElementById('cEmojiLabel').textContent = label || 'Ícone personalizado';
  }
  let emojiFloatPending = null;

  let categoryIconTouched = false;

  let categoryIconSuggested = null;

  // normalizeEmojiSearch: definido canonicamente em js/10-state.js
  function suggestIconForCategoryName(name) {
    const query = normalizeEmojiSearch(name);
    if (!query || typeof LC_ICON === 'undefined') return null;
    const entries = LC_ICON.getTablerIconCatalog().map((entry) => ({ id: entry.id, l: normalizeEmojiSearch(entry.label), g: normalizeEmojiSearch(entry.group) }));
    const match = entries.find(e => e.l === query)
      || entries.find(e => e.l.startsWith(query))
      || entries.find(e => e.l.includes(query))
      || entries.find(e => e.g === query)
      || entries.find(e => query.includes(e.l));
    return match ? match.id : null;
  }
  function applyCategoryNameSuggestion() {
    if (categoryIconTouched) return;
    const suggestion = suggestIconForCategoryName(document.getElementById('cNome').value);
    const current = document.getElementById('cIcon').value || 'package';
    if (suggestion) {
      if (current !== suggestion) {
        categoryIconSuggested = suggestion;
        setCategoryDraftIcon(suggestion);
      }
    } else if (categoryIconSuggested && current === categoryIconSuggested) {
      categoryIconSuggested = null;
      setCategoryDraftIcon('package');
    }
  }
  function renderEmojiFloatGrid() {
    const entries = typeof LC_ICON !== 'undefined' ? LC_ICON.getTablerIconCatalog() : [];
    const current = typeof LC_ICON !== 'undefined' ? LC_ICON.resolveIcon(emojiFloatPending || document.getElementById('cIcon').value || 'package') : (emojiFloatPending || document.getElementById('cIcon').value || 'package');
    const rawQuery = document.getElementById('emojiFloatSearch')?.value || '';
    const query = normalizeEmojiSearch(rawQuery);
    const matches = entries.filter((entry) => !query
      || normalizeEmojiSearch(entry.label).includes(query)
      || normalizeEmojiSearch(entry.group).includes(query)
      || entry.id.includes(query));
    let html = '';
    let lastGroup = '';
    for (const entry of matches) {
      if (entry.group && entry.group !== lastGroup) {
        lastGroup = entry.group;
        html += `<div class="emoji-float-group">${escapeHTML(entry.group)}</div>`;
      }
      const selected = entry.id === current;
      html += `<button type="button" class="${selected ? 'selected' : ''}" data-icon="${entry.id}" title="${escapeHTML(entry.label)}" aria-label="${escapeHTML(entry.label)}" aria-pressed="${selected}"><i class="${LC_ICON.getIconClass(entry.id)}" aria-hidden="true"></i><span class="emoji-float-btn-label">${escapeHTML(entry.label)}</span></button>`;
    }
    if (!matches.length) {
      html = `<div class="emoji-float-empty">Nenhum ícone encontrado para “${escapeHTML(rawQuery)}”</div>`;
    }
    document.getElementById('emojiFloatGrid').innerHTML = html;
  }
  function openEmojiFloat() {
    emojiFloatPending = typeof LC_ICON !== 'undefined' ? LC_ICON.resolveIcon(document.getElementById('cIcon').value || 'package') : (document.getElementById('cIcon').value || 'package');
    document.getElementById('emojiFloatOverlay').classList.add('open');
    document.getElementById('emojiFloatSearch').value = '';
    renderEmojiFloatGrid();
  }
  function closeEmojiFloat() {
    document.getElementById('emojiFloatOverlay').classList.remove('open');
  }
  function initCategoryEmojiPicker() {
    document.getElementById('btnEmojiCatalog').onclick = openEmojiFloat;
    document.getElementById('emojiFloatSearch').addEventListener('input', renderEmojiFloatGrid);
    document.getElementById('cNome').addEventListener('input', applyCategoryNameSuggestion);
    document.getElementById('emojiFloatClose').onclick = closeEmojiFloat;
    document.getElementById('emojiFloatOverlay').onclick = event => {
      if (event.target.id === 'emojiFloatOverlay') closeEmojiFloat();
    };
    document.getElementById('emojiFloatGrid').onclick = event => {
      const button = event.target.closest('[data-icon]');
      if (!button) return;
      emojiFloatPending = button.dataset.icon;
      renderEmojiFloatGrid();
    };
    document.getElementById('emojiFloatConfirm').onclick = () => {
      categoryIconTouched = true;
      setCategoryDraftIcon(emojiFloatPending || document.getElementById('cIcon').value);
      closeEmojiFloat();
    };
    setCategoryDraftIcon(document.getElementById('cIcon').value || 'package');
  }

  // --- Objetivo: seletor de ícones Tabler (reutiliza LC_ICON catálogo) ---
  function openGoalEmojiFloat() {
    emojiFloatPending = typeof LC_ICON !== 'undefined' ? LC_ICON.resolveIcon(document.getElementById('goalIcone').value || 'target') : (document.getElementById('goalIcone').value || 'target');
    document.getElementById('goalEmojiFloatOverlay').classList.add('open');
    renderGoalEmojiFloatGrid();
  }

  function renderGoalEmojiFloatGrid() {
    const current = emojiFloatPending || document.getElementById('goalIcone').value || 'target';
    const rawQuery = document.getElementById('goalEmojiFloatSearch')?.value || '';
    const query = normalizeEmojiSearch(rawQuery);
    const entries = typeof LC_ICON !== 'undefined' ? LC_ICON.getTablerIconCatalog() : [];
    const matches = entries.filter((entry) => !query
      || normalizeEmojiSearch(entry.label).includes(query)
      || normalizeEmojiSearch(entry.group).includes(query)
      || entry.id.includes(query));
    let html = '';
    let lastGroup = '';
    for (const entry of matches) {
      if (entry.group && entry.group !== lastGroup) {
        lastGroup = entry.group;
        html += `<div class="emoji-float-group">${escapeHTML(entry.group)}</div>`;
      }
      const selected = entry.id === current;
      html += `<button type="button" class="${selected ? 'selected' : ''}" data-icon="${entry.id}" title="${escapeHTML(entry.label)}" aria-label="${escapeHTML(entry.label)}" aria-pressed="${selected}"><i class="${LC_ICON.getIconClass(entry.id)}" aria-hidden="true"></i><span class="emoji-float-btn-label">${escapeHTML(entry.label)}</span></button>`;
    }
    if (!matches.length) {
      html = `<div class="emoji-float-empty">Nenhum ícone encontrado para “${escapeHTML(rawQuery)}”</div>`;
    }
    document.getElementById('goalEmojiFloatGrid').innerHTML = html;
  }

  function openGoalEmojiFloatWrapper() {
    openGoalEmojiFloat();
  }

  function closeGoalEmojiFloat() {
    document.getElementById('goalEmojiFloatOverlay').classList.remove('open');
  }

  function goalEmojiFloatConfirm() {
    const selected = emojiFloatPending || document.getElementById('goalIcone').value;
    setGoalDraftIcon(selected);
    closeGoalEmojiFloat();
  }

  function setGoalDraftIcon(icon) {
    const resolved = typeof LC_ICON !== 'undefined' ? LC_ICON.resolveIcon(icon) : icon;
    document.getElementById('goalIcone').value = resolved;
    updateGoalPreviewIcon(resolved);
  }

  function updateGoalPreviewIcon(icon) {
    const resolved = typeof LC_ICON !== 'undefined' ? LC_ICON.getIconClass(icon) : 'fi fi-rr-star';
    document.getElementById('goalEmojiPreview').innerHTML = `<i class="${resolved}" aria-hidden="true"></i>`;
    document.getElementById('goalEmojiLabel').textContent = typeof LC_ICON !== 'undefined' ? LC_ICON.getIconLabel(icon) : emojiLabel(icon);
  }

  // Hooks de abertura/fecho do seletor de metas
  document.getElementById('goalEmojiCatalog').onclick = openGoalEmojiFloatWrapper;
  document.getElementById('goalEmojiFloatClose').onclick = closeGoalEmojiFloat;
  document.getElementById('goalEmojiFloatOverlay').onclick = event => {
    if (event.target.id === 'goalEmojiFloatOverlay') closeGoalEmojiFloat();
  };
  document.getElementById('goalEmojiFloatSearch').addEventListener('input', renderGoalEmojiFloatGrid);
  document.getElementById('goalEmojiFloatGrid').onclick = event => {
    const button = event.target.closest('[data-icon]');
    if (!button) return;
    emojiFloatPending = button.dataset.icon;
    renderGoalEmojiFloatGrid();
  };
  document.getElementById('goalEmojiFloatConfirm').onclick = goalEmojiFloatConfirm;

  function renderCategorySelect() {
    const sel = document.getElementById('fCategoria');
    const currentVal = sel.value;
    sel.innerHTML = categories.map(c => {
      const subs = Array.isArray(c.subcategories) ? c.subcategories.filter(s => s && s.id) : [];
      const parentOption = `<option value="${c.id}">${escapeHTML(subs.length ? c.name + ' (sem subcategoria)' : c.name)}</option>`;
      if (!subs.length) return parentOption;
      const subOptions = subs.map(s => `<option value="${c.id}::${s.id}">${escapeHTML(c.name)} › ${escapeHTML(s.name || '')}</option>`).join('');
      return `<optgroup label="${escapeHTML(c.name)}">${parentOption}${subOptions}</optgroup>`;
    }).join('');
    const isKnown = value => value && (categories.some(c => c.id === value) ||
      (value.includes('::') && (() => { const [catId, subId] = value.split('::'); return (categories.find(c => c.id === catId)?.subcategories || []).some(s => s.id === subId); })()));
    if (isKnown(currentVal)) sel.value = currentVal;
    updateCategoryTriggerLabel();
  }

  function updateCategoryTriggerLabel() {
    const sel = document.getElementById('fCategoria');
    const summary = document.getElementById('fCategoriaSummary');
    if (!sel || !summary) return;
    const value = sel.value;
    if (!value) { summary.textContent = 'Sem categoria'; return; }
    const [catId, subId] = value.includes('::') ? value.split('::') : [value, ''];
    const cat = categories.find(c => c.id === catId);
    if (!cat) { summary.textContent = 'Sem categoria'; return; }
    const sub = subId && Array.isArray(cat.subcategories) ? cat.subcategories.find(s => s.id === subId) : null;
    summary.innerHTML = sub
      ? `${categoryIconHTML(cat)} ${escapeHTML(cat.name)} › ${escapeHTML(sub.name)}`
      : `${categoryIconHTML(cat)} ${escapeHTML(cat.name)}`;
  }

  function renderCatPickerList() {
    const list = document.getElementById('catPickerList');
    const sel = document.getElementById('fCategoria');
    if (!list || !sel) return;
    const current = sel.value;
    const query = (catPickerSearchTerm || '').toLocaleLowerCase('pt-BR');
    const rows = [`<button type="button" class="filter-choice-option cat-pick-option ${!current ? 'is-selected' : ''}" data-value=""><span class="category-dot" style="background:#66746B">—</span><span>Sem categoria</span></button>`];
    categories.forEach(c => {
      const name = String(c.name || '');
      const subs = Array.isArray(c.subcategories) ? c.subcategories.filter(s => s && s.id) : [];
      const catMatch = !query || name.toLocaleLowerCase('pt-BR').includes(query);
      const matchingSubs = subs.filter(s => !query || String(s.name || '').toLocaleLowerCase('pt-BR').includes(query));
      if (!catMatch && !matchingSubs.length) return;
      const color = categoryColor(c);
      if (catMatch || !subs.length) {
        rows.push(`<button type="button" class="filter-choice-option cat-pick-option ${current === c.id ? 'is-selected' : ''}" data-value="${c.id}"><span class="category-dot" style="background:${color}">${categoryIconHTML(c)}</span><span>${escapeHTML(c.name)}${subs.length ? ' (sem subcategoria)' : ''}</span></button>`);
      }
      matchingSubs.forEach(s => {
        const val = `${c.id}::${s.id}`;
        rows.push(`<button type="button" class="filter-choice-option cat-pick-option cat-pick-sub ${current === val ? 'is-selected' : ''}" data-value="${val}"><span class="category-dot" style="background:${color};opacity:.7">${categoryIconHTML(c)}</span><span>${escapeHTML(c.name)} › ${escapeHTML(s.name || '')}</span></button>`);
      });
    });
    list.innerHTML = rows.join('') + (categories.length === 0 && !query ? '<div class="filter-choice-empty">Nenhuma categoria cadastrada. Toque em + para criar.</div>' : '');
    list.querySelectorAll('.cat-pick-option').forEach(btn => {
      btn.addEventListener('click', () => {
        sel.value = btn.dataset.value || '';
        updateCategoryTriggerLabel();
        closeCategoryPicker();
      });
    });
  }

  function openCategoryPicker() {
    const sheet = document.getElementById('catPickerSheet');
    const search = document.getElementById('catPickerSearch');
    if (!sheet) return;
    catPickerSearchTerm = '';
    if (search) { search.value = ''; search.placeholder = 'Buscar categoria'; }
    sheet.classList.add('open');
    sheet.setAttribute('aria-hidden', 'false');
    document.getElementById('panelNovo')?.classList.add('sheet-open');
    renderCatPickerList();
  }

  function closeCategoryPicker() {
    const sheet = document.getElementById('catPickerSheet');
    if (sheet) {
      sheet.classList.remove('open');
      sheet.setAttribute('aria-hidden', 'true');
      const list = document.getElementById('catPickerList');
      if (list) list.replaceChildren();
      const search = document.getElementById('catPickerSearch');
      if (search) search.value = '';
    }
    document.getElementById('panelNovo')?.classList.remove('sheet-open');
  }

function renderCategoryManageList() {
    const container = document.getElementById('catManageList');
    if (!container) return;
    const summary = document.getElementById('categorySummaryCard');
    const cats = Array.isArray(categories) ? categories : [];
    const subCount = cats.reduce((acc, c) => acc + (Array.isArray(c.subcategories) ? c.subcategories.filter(s => s && s.id).length : 0), 0);
    if (summary) {
      summary.innerHTML = `
        <div class="budget-summary-hero-main">
          <span class="label">Categorias</span>
          <strong>${cats.length}</strong>
          <small>${cats.length === 1 ? '1 categoria cadastrada' : `${cats.length} categorias cadastradas`}</small>
        </div>
        <div class="budget-summary-hero-meta">
          <span>Subcategorias</span>
          <b>${subCount}</b>
          <small>${subCount ? 'Organização detalhada ativa' : 'Nenhuma subcategoria criada'}</small>
        </div>`;
    }
    if (!cats.length) {
      container.innerHTML = '<div class="bank-empty-state"><strong>Nenhuma categoria cadastrada</strong><span>Crie uma categoria para organizar seus lançamentos.</span></div>';
      return;
    }
    container.innerHTML = cats.map(c => {
      const subs = Array.isArray(c.subcategories) ? c.subcategories.filter(s => s && s.id) : [];
      const subList = subs.map(s => {
        const subId = s.id || Date.now() + '';
        return `<span class="sub-cat-label" onclick="editSubcategory('${c.id}', '${subId}')" style="cursor:pointer;user-select:none;">${escapeHTML(s.name || '')}<span class="sub-del" title="Excluir" onclick="event.stopPropagation(); removeSubcategory('${c.id}', '${subId}')">×</span></span>`;
      }).join(' ');
      const subMeta = subs.length ? `${subs.length} subcategoria(s)` : 'Sem subcategorias';
      return `
      <div class="category-manage-card">
        <div class="cat-list-item">
          <span class="category-dot" style="background:${categoryColor(c)}">${categoryIconHTML(c)}</span>
          <div class="manage-item-copy">
            <strong class="cat-name">${escapeHTML(c.name)}</strong>
            <span>${subMeta}</span>
          </div>
          <div class="cat-actions">
            <button type="button" class="action-btn icon-button tiny add" onclick="openSubcategoryPopover('${c.id}')" aria-label="Adicionar subcategoria" title="Adicionar subcategoria"><i class="fi fi-rr-plus" aria-hidden="true"></i></button>
            <button type="button" class="action-btn icon-button tiny edit" onclick="editCategory('${c.id}')" aria-label="Editar categoria" title="Editar categoria"></button>
            <button type="button" class="action-btn icon-button tiny delete danger" onclick="deleteCategory('${c.id}')" aria-label="Excluir categoria" title="Excluir categoria"></button>
          </div>
        </div>
        <div class="sub-cats-line">${subList || '<span class="sub-cats-empty">Nenhuma subcategoria</span>'}</div>
      </div>
      `;
}).join('');
  }
  function openSubcategoryPopover(catId) {
    let popover = document.getElementById('subcat-popover');
    if (!popover) {
      const overlay = document.createElement('div');
      overlay.id = 'subcat-popover';
      overlay.style.position = 'fixed';
      overlay.style.top = '0';
      overlay.style.left = '0';
      overlay.style.width = '100%';
      overlay.style.height = '100%';
      overlay.style.background = 'rgba(0,0,0,0.5)';
      overlay.style.display = 'flex';
      overlay.style.justifyContent = 'center';
      overlay.style.alignItems = 'center';
      overlay.style.zIndex = '1500';
      const content = document.createElement('div');
      content.style.background = 'var(--surface)';
      content.style.padding = '20px';
      content.style.borderRadius = '8px';
      content.style.minWidth = '250px';
      content.style.width = 'min(250px, 80vw)';
      const input = document.createElement('input');
      input.type = 'text';
      input.placeholder = 'Nome da subcategoria';
      input.ariaLabel = 'Nome da subcategoria';
      input.style.width = '100%';
      input.style.padding = '8px';
      input.style.marginBottom = '12px';
      input.style.boxSizing = 'border-box';
      const confirmBtn = document.createElement('button');
      confirmBtn.type = 'button';
      confirmBtn.style.background = 'var(--accent)';
      confirmBtn.style.color = 'var(--accent-foreground)';
      confirmBtn.style.padding = '8px 16px';
      confirmBtn.style.border = 'none';
      confirmBtn.style.borderRadius = '4px';
      confirmBtn.style.cursor = 'pointer';
      confirmBtn.textContent = 'Confirmar';
      confirmBtn.onclick = () => {
        const name = input.value.trim();
        if (name) {
          addSubcategory(catId, name);
          closeSubcategoryPopover();
        }
      };
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.style.background = 'var(--surface)';
      cancelBtn.style.color = 'var(--ink)';
      cancelBtn.style.padding = '8px 16px';
      cancelBtn.style.border = '1px solid var(--line)';
      cancelBtn.style.borderRadius = '4px';
      cancelBtn.style.marginLeft = '12px';
      cancelBtn.textContent = 'Cancelar';
      cancelBtn.onclick = closeSubcategoryPopover;
      content.appendChild(input);
      content.appendChild(confirmBtn);
      content.appendChild(cancelBtn);
      overlay.appendChild(content);
      document.body.appendChild(overlay);
      popover = overlay;
    }
    popover.style.display = 'flex';
  }
  function closeSubcategoryPopover() {
    const popover = document.getElementById('subcat-popover');
    if (popover) {
      popover.style.display = 'none';
    }
  }
