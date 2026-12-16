window.TodoApp = window.TodoApp || {};

window.TodoApp.CONSTANTS = {
  STORAGE_KEY: 'gemini_todo_tasks_v1',
  LABELS_STORAGE_KEY: 'gemini_todo_labels_v1',

  COLOR_PALETTE: {
    indigo: { name: 'Indigo', dot: 'color-dot-indigo', badge: 'color-badge-indigo' },
    emerald: { name: 'Emerald', dot: 'color-dot-emerald', badge: 'color-badge-emerald' },
    sky: { name: 'Biru', dot: 'color-dot-sky', badge: 'color-badge-sky' },
    rose: { name: 'Merah', dot: 'color-dot-rose', badge: 'color-badge-rose' },
    amber: { name: 'Kuning', dot: 'color-dot-amber', badge: 'color-badge-amber' },
    violet: { name: 'Ungu', dot: 'color-dot-violet', badge: 'color-badge-violet' },
    slate: { name: 'Netral', dot: 'color-dot-slate', badge: 'color-badge-slate' }
  },

  DEFAULT_LABELS: [
    { id: 'belajar', name: 'Belajar & Tugas', color: 'indigo' },
    { id: 'harian', name: 'Harian & Rumah', color: 'emerald' },
    { id: 'kerja', name: 'Pekerjaan & Proyek', color: 'sky' }
  ],

  PRIORITY_META: {
    tinggi: { label: 'Tinggi', dot: 'color-dot-rose', badge: 'color-badge-rose' },
    sedang: { label: 'Sedang', dot: 'color-dot-amber', badge: 'color-badge-amber' },
    rendah: { label: 'Rendah', dot: 'color-dot-slate', badge: 'color-badge-slate' }
  },

  STATUS_OPTIONS: [
    { value: 'all', label: 'Semua Status' },
    { value: 'active', label: 'Belum Selesai' },
    { value: 'done', label: 'Sudah Selesai' }
  ],

  MONTH_NAMES: [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ],

  DAY_NAMES: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],

  DEFAULT_TASKS: [
    {
      id: 'task-1',
      title: 'Mengerjakan EAS',
      note: 'Fokus materi inti dan latihan soal terakhir',
      category: 'belajar',
      priority: 'tinggi',
      dueDate: '',
      done: false,
      createdAt: Date.now() - 3000,
      completedAt: null
    },
    {
      id: 'task-2',
      title: 'Bahasa Inggris',
      note: 'Review kosakata dan reading comprehension',
      category: 'belajar',
      priority: 'sedang',
      dueDate: '',
      done: false,
      createdAt: Date.now() - 2000,
      completedAt: null
    },
    {
      id: 'task-3',
      title: 'Merapikan meja belajar & ruang kerja',
      note: '',
      category: 'harian',
      priority: 'rendah',
      dueDate: '',
      done: false,
      createdAt: Date.now() - 1000,
      completedAt: null
    }
  ]
};
