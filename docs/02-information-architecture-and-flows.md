# Information Architecture & User Flows

## 1. Keputusan IA
| Area | Keputusan | Status |
|---|---|---|
| Dashboard | Halaman utama aplikasi | Approved |
| Task | Menu untuk task berstatus active | Approved |
| Archive | Halaman terpisah yang hanya menampilkan task completed | Approved |
| Project Management | Ditunda | Approved |
| Notes | Ditunda | Approved |
| Task Detail | Modal | Approved |
| Create Task | Halaman penuh/form penuh | Approved |
| Calendar default | Week view | Approved |

## 2. Struktur navigasi target awal
Struktur berikut adalah kerangka awal berdasarkan keputusan yang ada. Nama menu, urutan final, dan halaman tambahan masih **Proposed**.

- Dashboard
- Task
- Calendar
- Archive
- (Future) Project Management
- (Future) Notes

## 3. Alur inti

### Membuat tugas
1. Pengguna membuka aksi Create Task.
2. Aplikasi menampilkan halaman/form penuh.
3. Pengguna mengisi informasi tugas.
4. Aplikasi memvalidasi input.
5. Tugas dibuat dengan status `active` dan muncul di menu Task.
6. Aplikasi menyimpan perubahan secara lokal terlebih dahulu.
7. Perubahan masuk antrean sinkronisasi bila akun/cloud tersedia.
8. UI menampilkan hasil simpan dan status sync.

### Menyelesaikan tugas
1. Pengguna mencentang checklist pada task di menu Task.
2. Aplikasi mengubah status task menjadi `completed` dan mengisi `completed_at`.
3. Aplikasi mencatat event `task.completed`.
4. Task langsung hilang dari menu Task dan muncul di Archive.
5. Perubahan task, event, dan operasi outbox (bila sync aktif) harus disimpan secara atomik.

### Mengaktifkan kembali tugas dari Archive
1. Pengguna membuka Archive dan memilih checklist task completed untuk di-uncheck.
2. Aplikasi mengubah status task yang sama (ID tidak berubah) menjadi `active`.
3. Aplikasi mengosongkan `completed_at`.
4. Aplikasi mencatat event `task.reopened`; event completion sebelumnya tetap ada dalam riwayat.
5. Task hilang dari Archive dan kembali muncul di menu Task.

### Menghapus tugas
1. Aksi Delete hanya tersedia untuk task berstatus `active` di menu Task.
2. Pengguna mengonfirmasi penghapusan permanen.
3. Aplikasi mencatat event `task.deleted` beserta snapshot task.
4. Aplikasi menghapus record task dari tabel task.
5. Riwayat event tidak ikut terhapus.
6. Task berstatus `completed` di Archive tidak dapat dihapus langsung. Pengguna harus mengaktifkannya kembali ke Task terlebih dahulu, lalu menghapusnya dari sana.

### Batasan Archive
- Archive bukan tempat penyimpanan manual untuk task aktif.
- Tidak ada aksi manual "Archive" pada task aktif.
- Tidak ada aksi Delete langsung pada task di Archive.
- Keanggotaan Archive ditentukan oleh status `completed`, bukan flag arsip terpisah.

### Melihat detail tugas
1. Pengguna memilih tugas.
2. Task Detail tampil sebagai modal.
3. Aksi yang tersedia mengikuti status task dan aturan lifecycle di atas.

### Kalender
1. Pengguna membuka Calendar.
2. Tampilan awal adalah week view.
3. Pengguna dapat berpindah rentang waktu; kontrol navigasi dan pilihan view lain masih perlu spesifikasi.

Langkah teknis local-first dan outbox merupakan rancangan target; belum berarti sudah diimplementasikan.

## 4. State UI wajib dispesifikasikan
Untuk setiap halaman/fitur, dokumentasikan:
- Initial/loading
- Populated
- Empty
- Error
- Offline
- Pending sync
- Sync conflict (jika relevan)
- Permission/session expired (jika relevan)

## 5. Open questions
- Apakah Calendar memiliki day/month/agenda view selain week?
- Apa isi dan aksi tambahan yang tersedia di Task Detail modal?
- Bagaimana kebijakan penghapusan akun dan data cloud berinteraksi dengan requirement riwayat permanen?
- Apakah pengguna dapat mengekspor riwayat aktivitas?
