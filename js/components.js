window.TodoApp = window.TodoApp || {};

(function (app) {
  const {
    COLOR_PALETTE,
    PRIORITY_META,
    STATUS_OPTIONS,
    MONTH_NAMES,
    DAY_NAMES
  } = app.CONSTANTS;

  const { escapeHtml, formatDate, toIsoDate, refreshIcons } = app.utils;

  app.components = {
    closeAllDropdowns() {
      app.state.openDropdown = null;
      document.querySelectorAll('[data-dropdown-menu]').forEach(menu => {
        menu.classList.remove('is-open');
        menu.classList.add('is-closed');
      });
      document.querySelectorAll('[data-dropdown-trigger] .chevron-icon').forEach(icon => {
        icon.classList.remove('is-rotated');
      });
    },

    toggleDropdown(name) {
      const isOpening = app.state.openDropdown !== name;
      app.components.closeAllDropdowns();
      if (!isOpening) return;

      app.state.openDropdown = name;
      const menu = document.querySelector(`[data-dropdown-menu="${name}"]`);
      const chevron = document.querySelector(`[data-dropdown-trigger="${name}"] .chevron-icon`);
      if (menu) {
        menu.classList.remove('is-closed');
        menu.classList.add('is-open');
      }
      if (chevron) chevron.classList.add('is-rotated');
    },

    renderDropdown(name, options, selectedValue, onSelect) {
      const displayEl = document.querySelector(`[data-dropdown-display="${name}"]`);
      const menuEl = document.querySelector(`[data-dropdown-menu="${name}"]`);
      if (!displayEl || !menuEl) return;

      const active = options.find(o => o.value === selectedValue) || options[0];
      if (active) {
        displayEl.innerHTML = active.dot
          ? `<span class="badge-dot ${active.dot} shrink-0"></span><span class="truncate">${escapeHtml(active.label)}</span>`
          : `<span class="truncate">${escapeHtml(active.label)}</span>`;
      }

      menuEl.innerHTML = options.map(opt => {
        const isSelected = opt.value === (active && active.value);
        return `
          <button
            type="button"
            data-option-value="${escapeHtml(opt.value)}"
            class="dropdown-option ${isSelected ? 'is-selected' : ''}"
          >
            <span class="dropdown-display">
              ${opt.dot ? `<span class="badge-dot ${opt.dot} shrink-0"></span>` : ''}
              <span class="truncate">${escapeHtml(opt.label)}</span>
            </span>
            ${isSelected ? '<i data-lucide="check" class="icon-xs text-indigo shrink-0"></i>' : ''}
          </button>
        `;
      }).join('');

      menuEl.onclick = e => {
        const btn = e.target.closest('button[data-option-value]');
        if (!btn) return;
        onSelect(btn.dataset.optionValue);
        app.components.closeAllDropdowns();
      };
    },

    renderDatePicker(name, inputId) {
      const inputEl = document.getElementById(inputId);
      const displayEl = document.querySelector(`[data-dropdown-display="${name}"]`);
      const menuEl = document.querySelector(`[data-dropdown-menu="${name}"]`);
      if (!inputEl || !displayEl || !menuEl) return;

      const selectedVal = inputEl.value;
      displayEl.innerHTML = selectedVal
        ? `<span>${escapeHtml(formatDate(selectedVal))}</span>`
        : `<span class="text-muted">Pilih tanggal...</span>`;

      const view = app.state.calendarView[name];
      const year = view.year;
      const month = view.month;
      const firstDay = new Date(year, month, 1).getDay();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const prevMonthDays = new Date(year, month, 0).getDate();

      const today = new Date();
      const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());

      let cellsHtml = '';
      for (let i = firstDay - 1; i >= 0; i--) {
        cellsHtml += `<span class="cal-day-muted">${prevMonthDays - i}</span>`;
      }
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = toIsoDate(year, month, d);
        const isSelected = iso === selectedVal;
        const isToday = iso === todayIso;
        let cls = 'cal-day-btn';
        if (isSelected) cls += ' is-selected';
        else if (isToday) cls += ' is-today';
        cellsHtml += `<button type="button" data-pick-date="${iso}" class="${cls}">${d}</button>`;
      }
      const totalFilled = firstDay + daysInMonth;
      const remaining = (7 - (totalFilled % 7)) % 7;
      for (let n = 1; n <= remaining; n++) {
        cellsHtml += `<span class="cal-day-muted">${n}</span>`;
      }

      menuEl.innerHTML = `
        <div class="cal-header">
          <span class="cal-month-title">${MONTH_NAMES[month]} ${year}</span>
          <div class="cal-nav-group">
            <button type="button" data-cal-nav="-1" aria-label="Bulan sebelumnya" class="cal-nav-btn">
              <i data-lucide="chevron-left" class="icon-sm"></i>
            </button>
            <button type="button" data-cal-nav="1" aria-label="Bulan berikutnya" class="cal-nav-btn">
              <i data-lucide="chevron-right" class="icon-sm"></i>
            </button>
          </div>
        </div>
        <div class="cal-grid">
          ${DAY_NAMES.map(dn => `<span class="cal-weekday">${dn}</span>`).join('')}
        </div>
        <div class="cal-grid">
          ${cellsHtml}
        </div>
        <div class="cal-footer">
          <button type="button" data-cal-clear="true" class="cal-btn-clear">Hapus</button>
          <button type="button" data-cal-today="true" class="cal-btn-today">Hari Ini</button>
        </div>
      `;

      menuEl.onclick = e => {
        e.stopPropagation();
        const navBtn = e.target.closest('button[data-cal-nav]');
        if (navBtn) {
          const delta = Number(navBtn.dataset.calNav);
          let nextM = app.state.calendarView[name].month + delta;
          let nextY = app.state.calendarView[name].year;
          if (nextM < 0) { nextM = 11; nextY--; }
          if (nextM > 11) { nextM = 0; nextY++; }
          app.state.calendarView[name] = { year: nextY, month: nextM };
          app.components.renderDatePicker(name, inputId);
          refreshIcons();
          return;
        }
        const pickBtn = e.target.closest('button[data-pick-date]');
        if (pickBtn) {
          inputEl.value = pickBtn.dataset.pickDate;
          app.components.renderDatePicker(name, inputId);
          app.components.closeAllDropdowns();
          return;
        }
        if (e.target.closest('button[data-cal-clear]')) {
          inputEl.value = '';
          app.components.renderDatePicker(name, inputId);
          app.components.closeAllDropdowns();
          return;
        }
        if (e.target.closest('button[data-cal-today]')) {
          const t = new Date();
          app.state.calendarView[name] = { year: t.getFullYear(), month: t.getMonth() };
          inputEl.value = toIsoDate(t.getFullYear(), t.getMonth(), t.getDate());
          app.components.renderDatePicker(name, inputId);
          app.components.closeAllDropdowns();
        }
      };
    },

    renderAllDropdowns() {
      const labelOptions = [
        ...app.state.labels.map(l => ({
          value: l.id,
          label: l.name,
          dot: (COLOR_PALETTE[l.color] || COLOR_PALETTE.indigo).dot
        })),
        { value: 'none', label: 'Tanpa Label', dot: 'color-dot-slate' }
      ];

      const priorityOptions = Object.entries(PRIORITY_META).map(([key, val]) => ({
        value: key,
        label: val.label,
        dot: val.dot
      }));

      const addLabelInput = document.getElementById('task-category-input');
      if (!labelOptions.some(o => o.value === addLabelInput.value)) {
        addLabelInput.value = labelOptions[0].value;
      }
      app.components.renderDropdown('add-label', labelOptions, addLabelInput.value, val => {
        addLabelInput.value = val;
        app.components.renderAllDropdowns();
        refreshIcons();
      });

      const addPriorityInput = document.getElementById('task-priority-input');
      app.components.renderDropdown('add-priority', priorityOptions, addPriorityInput.value, val => {
        addPriorityInput.value = val;
        app.components.renderAllDropdowns();
        refreshIcons();
      });

      const editLabelInput = document.getElementById('edit-category-input');
      app.components.renderDropdown('edit-label', labelOptions, editLabelInput.value, val => {
        editLabelInput.value = val;
        app.components.renderAllDropdowns();
        refreshIcons();
      });

      const editPriorityInput = document.getElementById('edit-priority-input');
      app.components.renderDropdown('edit-priority', priorityOptions, editPriorityInput.value, val => {
        editPriorityInput.value = val;
        app.components.renderAllDropdowns();
        refreshIcons();
      });

      app.components.renderDropdown('status-filter', STATUS_OPTIONS, app.state.statusFilter, val => {
        app.state.statusFilter = val;
        document.getElementById('status-filter').value = val;
        app.render();
      });

      app.components.renderDatePicker('add-date', 'task-due-input');
      app.components.renderDatePicker('edit-date', 'edit-due-input');
    },

    renderLabelControls() {
      app.components.renderAllDropdowns();

      const tabsEl = document.getElementById('category-tabs');
      let tabsHtml = `<button type="button" data-category="all" class="cat-tab ${app.state.categoryFilter === 'all' ? 'is-active' : ''}">Semua</button>`;
      tabsHtml += app.state.labels.map(l => {
        const isActive = app.state.categoryFilter === l.id;
        const c = COLOR_PALETTE[l.color] || COLOR_PALETTE.indigo;
        return `<button type="button" data-category="${escapeHtml(l.id)}" class="cat-tab ${isActive ? 'is-active' : ''}"><span class="badge-dot ${c.dot}" style="${isActive ? 'background:#fff;' : ''}"></span>${escapeHtml(l.name)}</button>`;
      }).join('');

      tabsEl.innerHTML = tabsHtml;
    },

    renderLabelManagerModal() {
      const pickerEl = document.getElementById('label-color-picker');
      pickerEl.innerHTML = Object.entries(COLOR_PALETTE).map(([key, val]) => {
        const selected = app.state.selectedNewLabelColor === key;
        return `<button type="button" data-color="${key}" aria-label="Warna ${val.name}" class="color-dot-btn ${val.dot} ${selected ? 'is-selected' : ''}"></button>`;
      }).join('');

      const listEl = document.getElementById('custom-labels-list');
      if (app.state.labels.length === 0) {
        listEl.innerHTML = '<p class="empty-desc" style="text-align:center;padding:1rem 0;">Belum ada custom label. Buat label pertamamu di atas.</p>';
      } else {
        listEl.innerHTML = app.state.labels.map(l => {
          const c = COLOR_PALETTE[l.color] || COLOR_PALETTE.indigo;
          const count = app.state.tasks.filter(t => t.category === l.id).length;
          return `
            <div data-label-id="${escapeHtml(l.id)}" class="custom-label-item">
              <div class="custom-label-info">
                <span class="dot ${c.dot} shrink-0"></span>
                <span class="custom-label-name truncate">${escapeHtml(l.name)}</span>
                <span class="custom-label-count">(${count})</span>
              </div>
              <button type="button" data-delete-label="${escapeHtml(l.id)}" aria-label="Hapus label ${escapeHtml(l.name)}" class="task-btn task-btn-del">
                <i data-lucide="trash-2" class="icon-sm"></i>
              </button>
            </div>
          `;
        }).join('');
      }

      refreshIcons();
    },

    syncCollapsePanels() {
      const addPanel = document.getElementById('add-options-panel');
      const addChevron = document.getElementById('add-options-chevron');
      const addBtn = document.getElementById('toggle-add-options-btn');
      addPanel.classList.toggle('is-open', app.state.addOptionsOpen);
      addChevron.classList.toggle('is-rotated', app.state.addOptionsOpen);
      addBtn.setAttribute('aria-expanded', String(app.state.addOptionsOpen));

      const statsPanel = document.getElementById('stats-collapse-panel');
      const statsChevron = document.getElementById('stats-chevron');
      const statsBtn = document.getElementById('toggle-stats-btn');
      statsPanel.classList.toggle('is-open', app.state.statsOpen);
      statsChevron.classList.toggle('is-rotated', app.state.statsOpen);
      statsBtn.setAttribute('aria-expanded', String(app.state.statsOpen));
    }
  };
})(window.TodoApp);
