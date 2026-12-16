# Daftar Tugas & Aktivitas (To-Do List)

Aplikasi web to-do list **100% self-contained** (tanpa ketergantungan CDN atau build step) bergaya **Glassmorphism** dengan custom label, kalender tenggat kustom, dan grafik statistik produktivitas (Daily, Weekly, Monthly).

## Struktur Proyek

```text
To-do List/
├── index.html        # Struktur halaman, layout utama, dan modal
├── css/
│   └── styles.css    # Styling glassmorphism, animasi collapse, dropdown, dan layout responsif
├── js/
│   ├── constants.js  # Konstanta, palet warna, label & tugas default
│   ├── storage.js    # Manajemen baca/simpan ke localStorage
│   ├── utils.js      # Fungsi utilitas (format tanggal, ikon SVG inline, toast)
│   ├── components.js # Komponen dropdown, kalender kustom, dan kelola label
│   ├── chart.js      # Logika & rendering area line chart (Canvas 2D)
│   └── app.js        # State aplikasi, render daftar tugas, dan event listener
└── README.md         # Dokumentasi proyek
```

## Cara Menjalankan

- **Lokal (Offline-ready):** Klik dua kali `index.html` untuk membukanya langsung di browser.
- **GitHub Pages:** Push seluruh isi folder ini ke repository GitHub, lalu aktifkan **Settings → Pages → Deploy from a branch** (`main` / `root`).
