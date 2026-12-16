window.TodoApp = window.TodoApp || {};

(function (app) {
  const {
    STORAGE_KEY,
    LABELS_STORAGE_KEY,
    DEFAULT_LABELS,
    DEFAULT_TASKS
  } = app.CONSTANTS;

  app.storage = {
    loadLabels() {
      try {
        const raw = localStorage.getItem(LABELS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
      return DEFAULT_LABELS.map(l => ({ ...l }));
    },

    saveLabels(labels) {
      try {
        localStorage.setItem(LABELS_STORAGE_KEY, JSON.stringify(labels));
      } catch (e) {}
    },

    loadTasks() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            return parsed.map(t => ({
              ...t,
              note: t.note || '',
              completedAt: t.completedAt || (t.done ? (t.createdAt || Date.now()) : null)
            }));
          }
        }
      } catch (e) {}
      return DEFAULT_TASKS.map(t => ({ ...t }));
    },

    saveTasks(tasks) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      } catch (e) {}
    }
  };
})(window.TodoApp);
