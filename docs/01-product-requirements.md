# Product Requirements

## 1. Product vision
**Approved:** PrismaDo dikembangkan sebagai aplikasi produktivitas desktop yang ambisius, dengan pengelolaan tugas sebagai fondasi dan ruang untuk kapabilitas produktivitas lain pada tahap berikutnya.

## 2. Target penggunaan
- Pengguna personal dengan akun pribadi.
- Pengguna membutuhkan akses tugas saat online maupun offline.
- Pengguna membutuhkan tampilan kalender dan visualisasi aktivitas.
- Pengguna membutuhkan riwayat aktivitas jangka panjang.

Persona, segmentasi, dan kebutuhan aksesibilitas rinci belum ditetapkan (**Open**).

## 3. Requirement yang sudah disepakati
| ID | Requirement | Status |
|---|---|---|
| PR-01 | Aplikasi berbentuk desktop app | Approved |
| PR-02 | Mendukung akun personal | Approved |
| PR-03 | Data menggunakan pendekatan hybrid local + cloud | Approved |
| PR-04 | Fungsi inti tetap tersedia tanpa internet | Approved |
| PR-05 | Riwayat tugas/aktivitas disimpan permanen | Approved |
| PR-06 | Task Detail dibuka sebagai modal | Approved |
| PR-07 | Create Task menggunakan halaman/form penuh | Approved |
| PR-08 | Tampilan kalender default adalah week view | Approved |
| PR-09 | Archive menjadi halaman terpisah dan hanya berisi task berstatus completed | Approved |
| PR-10 | Project Management dan Notes ditunda ke tahap berikutnya | Approved |
| PR-11 | Menyelesaikan task otomatis memindahkannya dari Task ke Archive | Approved |
| PR-12 | Task di Archive dapat diaktifkan kembali melalui aksi uncheck; task kembali ke Task | Approved |
| PR-13 | Task aktif dapat dihapus permanen | Approved |
| PR-14 | Task completed di Archive tidak dapat dihapus langsung; harus diaktifkan kembali terlebih dahulu | Approved |
| PR-15 | Task aktif tidak dapat dipindahkan ke Archive secara manual | Approved |
| PR-16 | Riwayat event tetap dipertahankan ketika task dihapus | Approved |
| PR-17 | Satu task dapat memiliki banyak label melalui relasi many-to-many | Approved |
| PR-18 | Nama label dinormalisasi secara Unicode-aware dan unik berdasarkan `normalized_name` | Approved |
| PR-19 | Task menggunakan priority P1–P4 dengan semantik warna tetap dan default awal P4 | Approved |
| PR-20 | Perubahan domain, activity event, dan operasi outbox disimpan secara atomik | Approved |
| PR-21 | Sync Outbox menggunakan status pending, processing, retry_wait, synced, dan blocked sesuai state machine | Approved |

## 4. Ruang lingkup produk
### Fondasi yang sudah ada
- Dashboard To-Do List satu halaman.
- Pembuatan dan penyimpanan tugas melalui localStorage.
- Label/kategori dan prioritas.
- Deadline/tanggal tugas.
- Grafik aktivitas harian, mingguan, dan bulanan.

Fitur di atas merupakan baseline yang pernah ditinjau; perilaku aktual harus tetap diuji sebelum migrasi.

### Arah pengembangan
- Desktop shell dan navigasi multi-halaman.
- Task management yang tetap berfungsi offline.
- Calendar dengan default week view.
- Archive sebagai halaman terpisah untuk task completed.
- Riwayat aktivitas permanen.
- Akun personal dan sinkronisasi cloud.

### Ditunda
- Project Management.
- Notes.

### Belum diputuskan
- Detail recurring tasks, subtasks, attachments, reminders/notifications, search/filter lanjutan, sharing/collaboration, import/export, onboarding, billing, dan batas MVP final.

## 5. Kualitas produk
- Aplikasi tidak boleh kehilangan perubahan lokal saat koneksi terputus.
- Status sinkronisasi harus dapat dipahami pengguna.
- Error penyimpanan/sinkronisasi harus terlihat dan dapat ditindaklanjuti; jangan ditelan diam-diam.
- Riwayat permanen harus memiliki kebijakan retensi dan penghapusan yang konsisten, termasuk untuk penghapusan akun/data cloud.
- Perilaku UI harus konsisten saat loading, empty, error, offline, dan konflik data.
- Validasi status harus ditegakkan oleh business logic, bukan hanya dengan menyembunyikan tombol di UI.

Target numerik performa, recovery, dan reliability belum ditetapkan (**Open**).
