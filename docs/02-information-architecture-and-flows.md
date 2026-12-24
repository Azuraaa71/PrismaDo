# Information Architecture & User Flows

## 1. Keputusan IA
| Area | Keputusan | Status |
|---|---|---|
| Dashboard | Halaman utama aplikasi | Approved |
| Archive | Halaman terpisah | Approved |
| Project Management | Ditunda | Approved |
| Notes | Ditunda | Approved |
| Task Detail | Modal | Approved |
| Create Task | Halaman penuh/form penuh | Approved |
| Calendar default | Week view | Approved |

## 2. Struktur navigasi target awal
Struktur berikut adalah kerangka awal berdasarkan keputusan yang ada. Nama menu, urutan final, dan halaman tambahan masih **Proposed**.

- Dashboard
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
5. Tugas disimpan ke penyimpanan lokal terlebih dahulu.
6. Perubahan masuk antrean sinkronisasi bila akun/cloud tersedia.
7. UI menampilkan hasil simpan dan status sync.

Langkah teknis local-first dan outbox merupakan rancangan target; belum berarti sudah diimplementasikan.

### Melihat detail tugas
1. Pengguna memilih tugas.
2. Task Detail tampil sebagai modal.
3. Pengguna dapat melihat informasi dan melakukan aksi yang nantinya ditentukan dalam spesifikasi fitur.

### Kalender
1. Pengguna membuka Calendar.
2. Tampilan awal adalah week view.
3. Pengguna dapat berpindah rentang waktu; kontrol navigasi dan pilihan view lain masih perlu spesifikasi.

### Archive
1. Pengguna membuka halaman Archive.
2. Daftar item arsip ditampilkan terpisah dari daftar aktif.
3. Aturan kapan tugas masuk Archive dan apakah archive berbeda dari delete masih **Open**.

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
- Apakah task selesai otomatis masuk Archive atau tetap di daftar aktif?
- Apakah Archive dapat di-restore?
- Apa perbedaan Archive, soft delete, dan permanent delete?
- Apakah Calendar memiliki day/month/agenda view selain week?
- Apa isi dan aksi yang tersedia di Task Detail modal?
