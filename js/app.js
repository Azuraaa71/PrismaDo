window.TodoApp = window.TodoApp || {};

(function (app) {
  const { PRIORITY_META } = app.CONSTANTS;
  const { loadLabels, saveLabels, loadTasks, saveTasks } = app.storage;
  const { escapeHtml, formatDate, setTodayDate, showToast, getLabelMeta, refreshIcons } = app.utils;
  const {
    closeAllDropdowns,
    toggleDropdown,
    renderAllDropdowns,
    renderLabelControls,
    renderLabelManagerModal,
    syncCollapsePanels
  } = app.components;

  const nowInit = new Date();
  app.state = {
    tasks: [],
    labels: [],
    categoryFilter: 'all',
    statusFilter: 'all',
    searchQuery: '',
    chartPeriod: 'daily',
    selectedNewLabelColor: 'violet',
    addOptionsOpen: true,
    statsOpen: true,
    expandedTaskIds: {},
    openDropdown: null,
    calendarView: {
      'add-date': { year: nowInit.getFullYear(), month: nowInit.getMonth() },
      'edit-date': { year: nowInit.getFullYear(), month: nowInit.getMonth() }
    }
  };

  app.render = function render() {
    const total = app.state.tasks.length;
    const doneCount = app.state.tasks.filter(t => t.done).length;
    const activeCount = total - doneCount;
    const pct = total === 0 ? 0 : Math.round((doneCount / total) * 100);

    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-active').textContent = activeCount;
    document.getElementById('stat-done').textContent = doneCount;
    document.getElementById('progress-text').textContent = `${doneCount} / ${total} selesai`;
    document.getElementById('progress-pct').textContent = `${pct}%`;

    const circumference = 97.39;
    const offset = circumference - (pct / 100) * circumference;
    document.getElementById('progress-ring').style.strokeDashoffset = offset.toFixed(2);

    document.getElementById('clear-done-btn').disabled = doneCount === 0;

    renderLabelControls();
    syncCollapsePanels();

    const query = app.state.searchQuery.trim().toLowerCase();
    const filtered = app.state.tasks
      .filter(t => {
        if (app.state.categoryFilter !== 'all' && t.category !== app.state.categoryFilter) return false;
        if (app.state.statusFilter === 'active' && t.done) return false;
        if (app.state.statusFilter === 'done' && !t.done) return false;
        if (query && !t.title.toLowerCase().includes(query) && !(t.note || '').toLowerCase().includes(query)) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        const pRank = { tinggi: 0, sedang: 1, rendah: 2 };
        if (pRank[a.priority] !== pRank[b.priority]) return pRank[a.priority] - pRank[b.priority];
        return b.createdAt - a.createdAt;
      });

    const listEl = document.getElementById('task-list');
    const emptyEl = document.getElementById('empty-state');

    if (filtered.length === 0) {
      listEl.innerHTML = '';
      emptyEl.classList.remove('hidden');
    } else {
      emptyEl.classList.add('hidden');
      listEl.innerHTML = filtered.map(task => {
        const lbl = getLabelMeta(app.state.labels, task.category);
        const pri = PRIORITY_META[task.priority] || PRIORITY_META.sedang;
        const hasNote = Boolean(task.note && task.note.trim());
        const isExpanded = Boolean(app.state.expandedTaskIds[task.id]);
        const dueHtml = task.dueDate
          ? `<span class="badge badge-due"><i data-lucide="calendar" class="icon-xs"></i>${escapeHtml(formatDate(task.dueDate))}</span>`
          : '';

        return `
          <li data-id="${escapeHtml(task.id)}" class="task-item ${task.done ? 'is-done' : ''}">
            <div class="task-row">
              <div class="task-main">
                <button
                  type="button"
                  data-action="toggle"
                  aria-label="${task.done ? 'Tandai belum selesai' : 'Tandai selesai'}"
                  class="task-checkbox ${task.done ? 'is-checked' : ''}"
                >
                  ${task.done ? '<i data-lucide="check" class="icon-xs"></i>' : ''}
                </button>
                <div class="task-content">
                  <p class="task-title ${task.done ? 'is-done' : ''}">${escapeHtml(task.title)}</p>
                  <div class="task-badges">
                    <span class="badge ${lbl.style.badge}">
                      <span class="badge-dot ${lbl.style.dot}"></span>${escapeHtml(lbl.name)}
                    </span>
                    <span class="badge ${pri.badge}">
                      <span class="badge-dot ${pri.dot}"></span>${pri.label}
                    </span>
                    ${dueHtml}
                  </div>
                </div>
              </div>
              <div class="task-actions">
                ${hasNote ? `
                  <button type="button" data-action="expand-note" aria-label="Lihat catatan" aria-expanded="${isExpanded}" class="task-btn task-btn-note">
                    <i data-lucide="chevron-down" class="icon-sm chevron-icon ${isExpanded ? 'is-rotated' : ''}"></i>
                  </button>
                ` : ''}
                <button type="button" data-action="edit" aria-label="Edit tugas" class="task-btn task-btn-edit">
                  <i data-lucide="pencil" class="icon-sm"></i>
                </button>
                <button type="button" data-action="delete" aria-label="Hapus tugas" class="task-btn task-btn-del">
                  <i data-lucide="trash-2" class="icon-sm"></i>
                </button>
              </div>
            </div>
            ${hasNote ? `
              <div class="collapse-panel ${isExpanded ? 'is-open mt-25' : ''}">
                <div class="collapse-inner">
                  <div class="glass-subtle task-note-box">
                    ${escapeHtml(task.note)}
                  </div>
                </div>
              </div>
            ` : ''}
          </li>
        `;
      }).join('');
    }

    app.chart.render();
    refreshIcons();
  };

  function openEditModal(taskId) {
    const task = app.state.tasks.find(t => t.id === taskId);
    if (!task) return;
    document.getElementById('edit-task-id').value = task.id;
    document.getElementById('edit-title-input').value = task.title;
    document.getElementById('edit-category-input').value =
      app.state.labels.some(l => l.id === task.category) ? task.category : 'none';
    document.getElementById('edit-priority-input').value = task.priority;
    document.getElementById('edit-due-input').value = task.dueDate || '';
    if (task.dueDate) {
      const parts = task.dueDate.split('-');
      if (parts.length === 3) {
        app.state.calendarView['edit-date'] = { year: Number(parts[0]), month: Number(parts[1]) - 1 };
      }
    }
    document.getElementById('edit-note-input').value = task.note || '';
    renderAllDropdowns();
    refreshIcons();
    document.getElementById('edit-modal').classList.remove('hidden');
  }

  function closeEditModal() {
    closeAllDropdowns();
    document.getElementById('edit-modal').classList.add('hidden');
  }

  function openLabelModal() {
    closeAllDropdowns();
    renderLabelManagerModal();
    document.getElementById('label-modal').classList.remove('hidden');
  }

  function closeLabelModal() {
    document.getElementById('label-modal').classList.add('hidden');
  }

  document.addEventListener('DOMContentLoaded', () => {
    setTodayDate();
    app.state.labels = loadLabels();
    app.state.tasks = loadTasks();
    app.render();

    document.addEventListener('click', e => {
      const trigger = e.target.closest('[data-dropdown-trigger]');
      if (trigger) {
        e.stopPropagation();
        toggleDropdown(trigger.dataset.dropdownTrigger);
        return;
      }
      if (!e.target.closest('[data-dropdown]')) {
        closeAllDropdowns();
      }
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        closeAllDropdowns();
        closeEditModal();
        closeLabelModal();
      }
    });

    document.getElementById('toggle-add-options-btn').addEventListener('click', () => {
      closeAllDropdowns();
      app.state.addOptionsOpen = !app.state.addOptionsOpen;
      syncCollapsePanels();
    });

    document.getElementById('toggle-stats-btn').addEventListener('click', () => {
      app.state.statsOpen = !app.state.statsOpen;
      syncCollapsePanels();
      if (app.state.statsOpen) {
        setTimeout(() => app.chart.render(), 310);
      }
    });

    document.getElementById('add-task-form').addEventListener('submit', e => {
      e.preventDefault();
      const titleInput = document.getElementById('task-title-input');
      const noteInput = document.getElementById('task-note-input');
      const title = titleInput.value.trim();
      if (!title) return;

      const newTask = {
        id: 'task-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        title,
        note: noteInput.value.trim(),
        category: document.getElementById('task-category-input').value,
        priority: document.getElementById('task-priority-input').value,
        dueDate: document.getElementById('task-due-input').value,
        done: false,
        createdAt: Date.now(),
        completedAt: null
      };

      app.state.tasks.unshift(newTask);
      saveTasks(app.state.tasks);
      titleInput.value = '';
      noteInput.value = '';
      document.getElementById('task-due-input').value = '';
      app.render();
      showToast('Tugas berhasil ditambahkan');
    });

    document.getElementById('category-tabs').addEventListener('click', e => {
      const btn = e.target.closest('.cat-tab');
      if (!btn) return;
      app.state.categoryFilter = btn.dataset.category;
      app.render();
    });

    document.getElementById('chart-period-tabs').addEventListener('click', e => {
      const btn = e.target.closest('.period-tab');
      if (!btn) return;
      app.state.chartPeriod = btn.dataset.period;
      if (!app.state.statsOpen) {
        app.state.statsOpen = true;
        syncCollapsePanels();
      }
      app.chart.render();
    });

    document.getElementById('search-input').addEventListener('input', e => {
      app.state.searchQuery = e.target.value;
      app.render();
    });

    document.getElementById('clear-done-btn').addEventListener('click', () => {
      const before = app.state.tasks.length;
      app.state.tasks = app.state.tasks.filter(t => !t.done);
      if (app.state.tasks.length !== before) {
        saveTasks(app.state.tasks);
        app.render();
        showToast('Tugas yang selesai dihapus');
      }
    });

    document.getElementById('task-list').addEventListener('click', e => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const li = btn.closest('li[data-id]');
      if (!li) return;
      const id = li.dataset.id;
      const action = btn.dataset.action;

      if (action === 'toggle') {
        const task = app.state.tasks.find(t => t.id === id);
        if (task) {
          task.done = !task.done;
          task.completedAt = task.done ? Date.now() : null;
          saveTasks(app.state.tasks);
          app.render();
        }
      } else if (action === 'expand-note') {
        app.state.expandedTaskIds[id] = !app.state.expandedTaskIds[id];
        app.render();
      } else if (action === 'edit') {
        openEditModal(id);
      } else if (action === 'delete') {
        app.state.tasks = app.state.tasks.filter(t => t.id !== id);
        saveTasks(app.state.tasks);
        app.render();
        showToast('Tugas dihapus');
      }
    });

    document.getElementById('edit-task-form').addEventListener('submit', e => {
      e.preventDefault();
      const id = document.getElementById('edit-task-id').value;
      const task = app.state.tasks.find(t => t.id === id);
      if (!task) return;

      const newTitle = document.getElementById('edit-title-input').value.trim();
      if (!newTitle) return;

      task.title = newTitle;
      task.category = document.getElementById('edit-category-input').value;
      task.priority = document.getElementById('edit-priority-input').value;
      task.dueDate = document.getElementById('edit-due-input').value;
      task.note = document.getElementById('edit-note-input').value.trim();

      saveTasks(app.state.tasks);
      closeEditModal();
      app.render();
      showToast('Perubahan disimpan');
    });

    document.getElementById('close-modal-btn').addEventListener('click', closeEditModal);
    document.getElementById('cancel-edit-btn').addEventListener('click', closeEditModal);
    document.getElementById('edit-modal').addEventListener('click', e => {
      if (e.target.id === 'edit-modal') closeEditModal();
    });

    document.getElementById('manage-labels-btn').addEventListener('click', openLabelModal);
    document.getElementById('close-label-modal-btn').addEventListener('click', closeLabelModal);
    document.getElementById('label-modal').addEventListener('click', e => {
      if (e.target.id === 'label-modal') closeLabelModal();
    });

    document.getElementById('label-color-picker').addEventListener('click', e => {
      const btn = e.target.closest('button[data-color]');
      if (!btn) return;
      app.state.selectedNewLabelColor = btn.dataset.color;
      renderLabelManagerModal();
    });

    document.getElementById('add-label-form').addEventListener('submit', e => {
      e.preventDefault();
      const input = document.getElementById('new-label-name');
      const name = input.value.trim();
      if (!name) return;

      const newLabel = {
        id: 'lbl-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        name,
        color: app.state.selectedNewLabelColor
      };

      app.state.labels.push(newLabel);
      saveLabels(app.state.labels);
      input.value = '';
      renderLabelManagerModal();
      app.render();
      showToast(`Label "${name}" dibuat`);
    });

    document.getElementById('custom-labels-list').addEventListener('click', e => {
      const btn = e.target.closest('button[data-delete-label]');
      if (!btn) return;
      const labelId = btn.dataset.deleteLabel;
      app.state.labels = app.state.labels.filter(l => l.id !== labelId);
      app.state.tasks.forEach(t => {
        if (t.category === labelId) t.category = 'none';
      });
      if (app.state.categoryFilter === labelId) {
        app.state.categoryFilter = 'all';
      }
      saveLabels(app.state.labels);
      saveTasks(app.state.tasks);
      renderLabelManagerModal();
      app.render();
      showToast('Label dihapus');
    });
  });
})(window.TodoApp);
