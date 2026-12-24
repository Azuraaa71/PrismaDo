# PrismaDo — Project Overview

**Status dokumen:** Living document  
**Status keputusan:** Campuran Approved dan Proposed; lihat Decision Log.

## Ringkasan
PrismaDo adalah aplikasi produktivitas desktop untuk membantu pengguna mengelola tugas dan aktivitasnya. Aplikasi diarahkan menjadi produk yang lebih lengkap daripada dashboard To-Do List statis yang ada saat ini.

## Arah produk yang disepakati
- Platform: aplikasi desktop, bukan aplikasi yang berjalan sebagai web app biasa di browser. (**Approved**)
- Kategori: produktivitas. (**Approved**)
- Ambisi produk: luas/ambisius, dikembangkan bertahap. (**Approved**)
- Model akun: akun personal. (**Approved**)
- Penyimpanan: hybrid local + cloud. (**Approved**)
- Aplikasi harus tetap dapat digunakan saat offline. (**Approved**)
- Riwayat tugas dipertahankan secara permanen. (**Approved**)

## Prinsip utama
1. **Offline-first:** interaksi inti tidak boleh menunggu koneksi cloud.
2. **Local-first responsiveness:** perubahan lokal harus terasa langsung.
3. **History matters:** riwayat aktivitas tidak boleh hilang hanya karena tugas dihapus.
4. **Security by boundary:** renderer UI tidak diberi akses langsung ke Node.js, filesystem, atau database.
5. **Documented decisions:** perubahan stack, alur, atau model data harus dicatat agar implementasi tidak menyimpang tanpa disadari.

## Kondisi baseline
Repository saat dokumentasi awal dibuat berisi aplikasi vanilla HTML, CSS, dan JavaScript dengan satu halaman dashboard. Penyimpanan tugas/label saat ini menggunakan localStorage. Ini adalah kondisi kode awal, bukan arsitektur target.

File utama yang pernah ditinjau:
- `index.html`
- `css/`
- `js/constants.js`
- `js/storage.js`
- `js/utils.js`
- `js/components.js`
- `js/chart.js`
- `js/app.js`

Model tugas saat ini mencakup identitas, judul, catatan, kategori, prioritas, tanggal jatuh tempo, status selesai, waktu dibuat, dan waktu selesai. Struktur ini perlu dievaluasi saat migrasi ke database relasional.

## Batas interpretasi
Dokumen ini tidak menyatakan bahwa Electron, SQLite, Supabase, outbox sync, atau event log sudah terpasang. Itu adalah arah arsitektur yang disepakati/diusulkan untuk pembangunan berikutnya dan harus ditandai implemented hanya setelah diverifikasi di repository.
