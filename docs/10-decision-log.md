# Decision Log

Catatan ini menjadi sumber utama untuk menelusuri alasan dan status keputusan. Tambahkan entri baru saat keputusan berubah; jangan menghapus sejarah keputusan lama.

## Approved decisions

| ID | Keputusan | Catatan |
|---|---|---|
| D-001 | PrismaDo adalah aplikasi desktop | Bukan web app yang berjalan di browser |
| D-002 | Kategori produk adalah productivity | Ruang lingkup ambisius, dibangun bertahap |
| D-003 | Model akun personal | Bukan multi-tenant team product sebagai target awal |
| D-004 | Penyimpanan hybrid local + cloud | Offline-first |
| D-005 | Riwayat tugas permanen | Harus tahan terhadap penghapusan task |
| D-006 | Project Management ditunda | Bukan fokus fondasi awal |
| D-007 | Notes ditunda | Bukan fokus fondasi awal |
| D-008 | Archive halaman terpisah | Detail lifecycle kini ditetapkan pada D-015 s.d. D-020 |
| D-009 | Task Detail berupa modal |  |
| D-010 | Create Task berupa halaman/form penuh |  |
| D-011 | Calendar default week view |  |
| D-012 | Karakter visual balanced | Detail design tokens belum diputuskan |
| D-013 | Electron sebagai desktop runtime | Arah stack yang disepakati |
| D-014 | Supabase sebagai cloud backend | Auth/Postgres; kebijakan final perlu dirinci |
| D-015 | Task hanya memiliki status active dan completed | Archive adalah tampilan untuk status completed, bukan status ketiga |
| D-016 | Complete otomatis memindahkan task ke Archive | Checklist dicentang, status menjadi completed, completed_at diisi |
| D-017 | Reopen dilakukan dari Archive dengan uncheck | Task yang sama kembali active; completed_at dikosongkan; event completion lama tetap ada |
| D-018 | Task aktif dapat dihapus permanen | Delete hanya dari menu Task untuk status active |
| D-019 | Task di Archive tidak dapat dihapus langsung | Pengguna harus reopen dahulu, lalu delete dari Task |
| D-020 | Tidak ada manual archive untuk task aktif | Archive hanya berisi task berstatus completed |

### D-015 — Task hanya memiliki status active dan completed
- Status: Approved
- Konteks: Task memiliki dua konteks navigasi: Task dan Archive.
- Keputusan: Status lifecycle task hanya `active` dan `completed`. Archive merupakan daftar/filter untuk status completed; tidak ada status `archived` tersendiri.
- Alternatif: Menambahkan state archived atau flag archive terpisah.
- Konsekuensi: Keanggotaan menu diturunkan dari status task sehingga tidak ada kombinasi status/flag yang saling bertentangan.
- Dokumen terdampak: Product Requirements, Information Architecture, Data Model & Lifecycle.

### D-016 — Complete otomatis memindahkan task ke Archive
- Status: Approved
- Konteks: Penyelesaian task harus langsung tercermin pada navigasi.
- Keputusan: Checklist yang dicentang mengubah status menjadi `completed`, mengisi `completed_at`, dan memindahkan task dari Task ke Archive.
- Alternatif: Mempertahankan task completed di daftar Task atau meminta pengguna mengarsipkan secara manual.
- Konsekuensi: UI Task menampilkan task active; Archive menampilkan task completed.
- Dokumen terdampak: Product Requirements, Information Architecture, Data Model & Lifecycle.

### D-017 — Reopen dilakukan dari Archive dengan uncheck
- Status: Approved
- Konteks: Pengguna dapat tidak sengaja menyelesaikan task atau ingin mengerjakannya kembali.
- Keputusan: Uncheck dari Archive mengembalikan task yang sama (ID tidak berubah) ke status `active`, mengosongkan `completed_at`, dan mencatat event `task.reopened`.
- Alternatif: Membuat salinan task baru atau menghapus event completion sebelumnya.
- Konsekuensi: Riwayat completion tetap tersedia; task kembali ke menu Task.
- Dokumen terdampak: Product Requirements, Information Architecture, Data Model & Lifecycle.

### D-018 — Task aktif dapat dihapus permanen
- Status: Approved
- Konteks: Pengguna membutuhkan penghapusan task yang tidak lagi diperlukan.
- Keputusan: Task berstatus `active` dapat dihapus permanen dari menu Task.
- Alternatif: Soft delete atau memindahkan task ke Trash.
- Konsekuensi: Record task dihapus, tetapi event `task.deleted` beserta snapshot harus dipertahankan di activity history.
- Dokumen terdampak: Product Requirements, Information Architecture, Data Model & Lifecycle, Sync Strategy.

### D-019 — Task di Archive tidak dapat dihapus langsung
- Status: Approved
- Konteks: Archive dikhususkan untuk task yang sudah completed.
- Keputusan: Aksi Delete tidak tersedia untuk task di Archive. Pengguna harus reopen task terlebih dahulu, kemudian menghapusnya dari menu Task.
- Alternatif: Mengizinkan delete langsung dari Archive.
- Konsekuensi: Aturan harus ditegakkan oleh UI dan business logic/data layer, bukan UI saja.
- Dokumen terdampak: Product Requirements, Information Architecture, Data Model & Lifecycle.

### D-020 — Tidak ada manual archive untuk task aktif
- Status: Approved
- Konteks: Archive dimaksudkan sebagai daftar task yang telah diselesaikan.
- Keputusan: Task aktif tidak dapat dipindahkan ke Archive secara manual.
- Alternatif: Menambahkan aksi Archive terpisah dari Complete.
- Konsekuensi: Semua item Archive memiliki status `completed`.
- Dokumen terdampak: Product Requirements, Information Architecture, Data Model & Lifecycle.

## Proposed architecture decisions
| ID | Rancangan | Status/Catatan |
|---|---|---|
| P-001 | SQLite sebagai local database | Proposed; validasi library dan migrasi |
| P-002 | Transactional outbox untuk sync | Proposed |
| P-003 | Append-only activity event log | Proposed sebagai mekanisme implementasi untuk memenuhi permanent history |
| P-004 | Electron main/preload/renderer boundary | Baseline keamanan yang harus diterapkan |
| P-005 | Supabase RLS dan publishable key | Harus diuji sebelum rilis |
| P-006 | safeStorage untuk material sesi sensitif | Proposed |
| P-007 | Vite | Pernah dibahas sebagai opsi; belum dikunci |
| P-008 | better-sqlite3 | Pernah dibahas sebagai opsi; belum dikunci |
| P-009 | Migrasi TypeScript bertahap | Pernah dibahas sebagai opsi; belum dikunci |

## Change protocol
Untuk setiap perubahan:
1. Identifikasi keputusan/dokumen/fitur yang terdampak.
2. Jelaskan alasan dan konsekuensi.
3. Ubah status keputusan lama menjadi Superseded (jangan hapus sejarah).
4. Tambahkan keputusan baru dengan ID baru.
5. Perbarui dokumen arsitektur, requirement, data model, atau UX terkait.
6. Buat commit yang menjelaskan perubahan.
7. Jika perubahan memengaruhi implementasi yang sudah ada, tambahkan migration/compatibility plan dan test.

## Decision entry template
```md
### D-XXX — Judul keputusan
- Status: Proposed | Approved | Superseded | Implemented
- Tanggal:
- Konteks:
- Keputusan:
- Alternatif:
- Konsekuensi:
- Dokumen terdampak:
```
