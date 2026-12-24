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
| D-021 | Satu task dapat memiliki banyak label | Relasi many-to-many menggunakan tabel penghubung task_labels |
| D-022 | Penghapusan label tidak menghapus task | Hapus label menghapus relasi label-task terkait; task dan label lain tetap ada |
| D-023 | Activity History berorientasi timeline | Tidak menjanjikan rekonstruksi penuh state masa lalu atau undo otomatis |
| D-024 | Activity event menggunakan delta payload dengan deletion snapshot | Event biasa menyimpan detail perubahan; task.deleted menyimpan snapshot ringkas |
| D-025 | Payload event memiliki versi | activity_events menyimpan event_version untuk evolusi kontrak payload |
| D-026 | Label menggunakan normalized-name uniqueness | NFC, trim, Unicode whitespace collapse, dan Unicode case folding; nama display tetap mempertahankan kapitalisasi input |
| D-027 | Task menggunakan priority P1–P4 dengan semantik warna tetap | P1 Critical/merah, P2 Medium/kuning, P3 Low/biru, P4 Lowest/putih; default awal P4 dan dapat diubah melalui Settings untuk task baru |
| D-028 | Sync Outbox menggunakan lima status dan retry tanpa batas untuk kegagalan sementara | State machine, lease, idempotency, retry policy, dan blocked recovery dirinci pada Offline & Sync Strategy |
| D-029 | Sync operation ordering menggunakan hybrid per-entity FIFO + explicit cross-entity dependencies; coalescing tidak digunakan pada v1 | Operasi dalam satu entity stream berurutan; stream independen dapat paralel; dependensi harus synced terlebih dahulu |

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

### D-021 — Satu task dapat memiliki banyak label
- Status: Approved
- Konteks: Pengguna perlu mengelompokkan satu task ke beberapa label sekaligus.
- Keputusan: Relasi task dan label bersifat many-to-many dan dimodelkan melalui tabel `task_labels`, bukan kolom `label_id` tunggal di `tasks`.
- Alternatif: Membatasi satu label per task atau menyimpan daftar label dalam JSON di tabel task.
- Konsekuensi: Kombinasi task-label harus unik. Penghapusan relasi tidak menghapus task.
- Dokumen terdampak: Data Model & Lifecycle.

### D-022 — Penghapusan label tidak menghapus task
- Status: Approved
- Konteks: Label dapat digunakan bersama oleh banyak task; menghapus label tertentu tidak boleh menghapus task atau label lain.
- Keputusan: Menghapus label menghapus record relasi terkait di `task_labels`. Task tetap ada dan label lainnya tetap terhubung.
- Alternatif: Menolak penghapusan label yang sedang digunakan atau menghapus task terkait.
- Konsekuensi: Cascade delete hanya berlaku dari label ke baris relasi `task_labels`, bukan ke task. Event label tetap menyimpan konteks yang dibutuhkan timeline.
- Dokumen terdampak: Data Model & Lifecycle.

### D-023 — Activity History berorientasi timeline
- Status: Approved
- Konteks: Tujuan Activity History adalah memperlihatkan aktivitas yang terjadi, kapan, dan oleh siapa.
- Keputusan: Timeline tidak ditujukan untuk merekonstruksi seluruh state task pada waktu lampau atau menyediakan undo otomatis.
- Alternatif: Event sourcing penuh dengan kemampuan replay/reconstruction.
- Konsekuensi: Payload event dapat lebih ringkas dan berorientasi pada deskripsi perubahan.
- Dokumen terdampak: Data Model & Lifecycle.

### D-024 — Activity event menggunakan delta payload dengan deletion snapshot
- Status: Approved
- Konteks: Timeline perlu menyimpan detail perubahan tanpa menduplikasi seluruh state task pada setiap event.
- Keputusan: Event perubahan biasa menyimpan delta yang relevan; event `task.deleted` menyimpan snapshot ringkas task sebelum record dihapus.
- Alternatif: Snapshot lengkap pada setiap event atau delta murni termasuk pada delete.
- Konsekuensi: Rekonstruksi penuh state masa lalu tidak dijamin; event tetap harus memiliki konteks cukup agar timeline dapat dibaca setelah objek terkait dihapus.
- Dokumen terdampak: Data Model & Lifecycle.

### D-025 — Payload event memiliki versi
- Status: Approved
- Konteks: Struktur payload dapat berkembang selama aplikasi dikembangkan.
- Keputusan: Setiap event menyimpan `event_version` agar pembaca timeline dapat menafsirkan format payload sesuai versinya.
- Alternatif: Mengandalkan format payload tunggal tanpa versioning.
- Konsekuensi: Parser timeline harus version-aware dan kompatibel dengan payload historis.
- Dokumen terdampak: Data Model & Lifecycle.

### D-026 — Label menggunakan normalized-name uniqueness
- Status: Approved
- Konteks: Label yang hanya berbeda kapitalisasi atau whitespace tidak seharusnya menjadi duplikat.
- Keputusan: Bentuk display dinormalisasi dengan NFC, trim whitespace tepi, dan collapse rangkaian whitespace Unicode menjadi satu spasi. `normalized_name` dibuat dengan Unicode case folding dari bentuk display. Keunikan ditegakkan pada `normalized_name`; kapitalisasi asli tetap dipertahankan di `name`.
- Alternatif: Membandingkan nama mentah, hanya menggunakan lowercase ASCII, atau membiarkan spasi berulang membedakan nama.
- Konsekuensi: Create, Rename, Import, dan Sync harus menggunakan implementasi normalisasi Unicode-aware yang sama. SQLite `lower()` bawaan tidak cukup untuk Unicode case folding. Migrasi harus mendeteksi dan menyelesaikan collision pada data Label lama sebelum unique index dibuat.
- Dokumen terdampak: Data Model & Lifecycle.

### D-027 — Task menggunakan priority P1–P4 dengan semantik warna tetap
- Status: Approved
- Konteks: Priority merupakan bagian inti dari alur pengelolaan task dan harus mudah dikenali secara konsisten.
- Keputusan: `P1` adalah Critical (merah, `#DC2626`), `P2` Medium (kuning, `#EAB308`), `P3` Low (biru, `#2563EB`), dan `P4` Lowest (putih, `#FFFFFF`). Urutan prioritas dari tertinggi ke terendah adalah P1 → P2 → P3 → P4. Kode dan warna tidak dapat dikustomisasi. Default awal task baru adalah P4; pengguna dapat mengubah default melalui Settings dan perubahan hanya berlaku untuk task baru.
- Alternatif: Tiga level, empat level dengan nama generik, atau warna yang dapat dikustomisasi.
- Konsekuensi: Database membatasi nilai priority ke P1–P4. UI menampilkan kode dan warna serta menjaga kontras P4 pada light/dark theme. Perubahan default tidak mengubah task yang sudah ada.
- Dokumen terdampak: Data Model & Lifecycle, Product Requirements, UI/UX Guidelines.

## Proposed architecture decisions
| ID | Rancangan | Status/Catatan |
|---|---|---|
| P-001 | SQLite sebagai local database | Proposed; validasi library dan migrasi |
| P-002 | Transactional outbox untuk sync | Proposed |
| P-003 | Append-only activity event log | Mekanisme implementasi yang dipilih untuk memenuhi permanent history |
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


### D-028 — Sync Outbox menggunakan lima status dan retry tanpa batas untuk kegagalan sementara
- Status: Approved
- Konteks: PrismaDo harus tetap dapat digunakan offline dan memulihkan sinkronisasi tanpa kehilangan operasi lokal akibat gangguan jaringan.
- Keputusan: Sync Outbox memiliki lima status resmi: `pending`, `processing`, `retry_wait`, `synced`, dan `blocked`. Transisi hanya mengikuti tabel state machine pada Offline & Sync Strategy. Kegagalan sementara di-retry tanpa batas jumlah percobaan menggunakan exponential backoff dengan full jitter dan batas backoff 15 menit; `Retry-After` yang valid harus dihormati. `blocked` memerlukan perbaikan/resolusi eksplisit sebelum kembali ke `pending`. Operasi `synced` dipertahankan lokal dan dibersihkan melalui kebijakan retensi terpisah.
- Alternatif: Batas percobaan global yang mengubah operasi menjadi blocked; retry langsung tanpa backoff; menghapus record segera setelah ACK.
- Konsekuensi: Implementasi memerlukan klasifikasi error transien/permanen, jadwal retry, lease dan crash recovery, idempotency server, serta kebijakan cleanup. Retry unlimited hanya berlaku untuk error transien; bukan untuk konflik atau error permanen.
- Dokumen terdampak: Offline & Sync Strategy, Technical Architecture, Data Model & Lifecycle.


### D-029 — Hybrid operation ordering dan no coalescing pada v1
- Status: Approved
- Tanggal: 2026-12-25
- Konteks: Outbox membutuhkan urutan deterministik untuk operasi pada entity yang sama, tetapi global FIFO berisiko menahan seluruh antrean karena satu operasi bermasalah. Relasi lintas entity seperti task-label juga membutuhkan prasyarat eksplisit.
- Keputusan:
  1. Gunakan FIFO per logical entity stream yang diidentifikasi oleh pasangan stabil `entity_type` + `entity_id`.
  2. Operasi dalam stream yang sama diproses sesuai urutan lokal yang durable; operasi berikutnya tidak boleh mendahului operasi sebelumnya yang belum `synced`.
  3. Stream entity yang independen boleh diproses paralel.
  4. Dependency lintas entity dinyatakan dengan referensi `operation_id`; operasi dependen baru eligible setelah seluruh prerequisite `synced`.
  5. Dependency graph harus acyclic. Operasi yang blocked menahan stream/dependent chain terkait, tetapi tidak menghentikan stream independen.
  6. Tidak ada operation coalescing pada v1. Setiap perubahan domain mempertahankan operation ID dan urutannya sendiri.
- Alternatif: Global FIFO; dependency graph penuh tanpa baseline per-entity FIFO; menggabungkan atau membuang operasi antrean yang dianggap redundan.
- Konsekuensi:
  - Worker memerlukan durable per-entity ordering, dependency eligibility checks, cycle detection, dan mekanisme agar operasi downstream tidak mendahului prerequisite.
  - Task-label add bergantung pada keberadaan task dan label di server.
  - Penghapusan label harus atomik di sisi server terhadap penghapusan seluruh relasi task-label terkait, atau memakai urutan eksplisit yang menjamin tidak ada relasi yatim.
  - Task yang dibuat lalu dihapus ketika offline tetap menghasilkan create lalu delete yang terurut pada v1; keduanya tidak diubah menjadi no-op.
  - Operasi blocked menahan operasi berikutnya dalam stream yang sama; stream lain tetap dapat berjalan.
  - No coalescing meningkatkan jumlah operasi dan dapat mengirim intermediate state, tetapi mempertahankan jejak operasi yang mudah dipulihkan dan diaudit. Activity History tetap merupakan sumber timeline produk yang terpisah.
  - FIFO lokal tidak menyelesaikan konflik lintas perangkat. Revision/version dan conflict resolution pada D-028 tetap wajib.
  - Coalescing di masa depan memerlukan keputusan baru mengenai keamanan semantik, preservasi Activity History, idempotency, dan pembaruan dependency references.
- Dokumen terdampak: Offline & Sync Strategy, Technical Architecture, Roadmap & Open Questions.


### D-030 — Generic tombstone dan server-authoritative conflict resolution
- Status: Approved (prinsip); detail retensi dan implementasi lanjutan masih terbuka
- Tanggal: 2026-12-25
- Konteks: PrismaDo offline-first dan akan berkembang melampaui Task/Label. Perangkat yang lama offline tidak boleh menghidupkan kembali entitas yang sudah dihapus atau menimpa perubahan yang lebih dahulu diterima server.
- Keputusan:
  1. Terapkan Generic Tombstone Protocol pada setiap domain entity yang memiliki identitas stabil, disinkronkan ke cloud, dan dapat dihapus. Ini bukan kewajiban untuk setiap tabel database. Activity Events tetap append-only; Outbox adalah transport record; relasi murni dikelola melalui lifecycle entitas terkait kecuali kelak memiliki lifecycle independen.
  2. Tombstone di-scope dengan identitas akun dan entitas, sekurangnya kombinasi `account_id + entity_type + entity_id`. ID entitas yang sudah dihapus tidak digunakan kembali; pembuatan ulang memakai ID baru.
  3. Server menjadi otoritas untuk state cloud. Setiap operasi update membawa `base_revision`; server memvalidasi revision dan menerapkan operasi secara atomik. Operasi pertama yang berhasil di-commit menjadi state terbaru yang sah.
  4. Operasi stale ditolak, tidak di-retry sebagai payload lama, dan perangkat menerima canonical state/revision terbaru dari server. Setelah reconciliation berhasil disimpan secara lokal, perangkat menampilkan state server. Perangkat lain memperoleh state yang sama melalui incremental sync saat kembali online; perangkat yang sedang offline tidak dapat dijamin ter-update sampai tersambung kembali.
  5. Konflik revision bukan kegagalan transien dan tidak masuk `retry_wait`. Operasi konflik ditahan sebagai `blocked` dengan reason terstruktur, lalu direkonsiliasi. Operasi baru hanya boleh dibuat setelah state terbaru diketahui dan keputusan domain yang sah dibuat; gunakan `operation_id` baru jika payload/semantik berubah.
  6. Server harus menyimpan tombstone dan hasil idempotency secara atomik dengan penghapusan domain entity. Tombstone harus ikut dalam initial/incremental sync agar perangkat lama menghapus salinan stale dan menolak operasi lama.
  7. Retensi tombstone harus melindungi akun dari resurrection oleh perangkat yang lama offline. Retensi tanpa batas selama akun aktif adalah rekomendasi desain, tetapi durasi final dan interaksi dengan device revocation/account deletion masih memerlukan keputusan eksplisit. Penghapusan akun dan kewajiban privasi memiliki proses purge tersendiri.
- Alternatif: hard delete tanpa tombstone; tombstone hanya untuk Task/Label; last-write-wins berbasis jam perangkat; merge otomatis semua field.
- Konsekuensi:
  - Setiap syncable entity memerlukan server revision dan kontrak operasi yang version-aware.
  - Server perlu mengirim canonical entity state atau mekanisme fetch yang terikat pada revision ketika menolak operasi stale.
  - Client harus menerapkan snapshot dan status operasi lokal secara atomik agar crash di tengah reconciliation tidak meninggalkan state campuran.
  - Tombstone memerlukan account scoping, device identity/authorization, revision ordering, serta dukungan initial dan incremental sync.
  - Kebijakan merge field-level tidak diasumsikan. Untuk v1, first accepted write wins pada tingkat entity revision; perubahan stale tidak otomatis digabung.
  - Perangkat yang offline akan konvergen ketika berhasil melakukan sync, bukan secara real-time saat terputus.
- Dokumen terdampak: Offline & Sync Strategy, Technical Architecture, Data Model & Lifecycle, Roadmap & Open Questions.

### D-031 — Project adalah workspace terisolasi; Inbox dan Label memiliki scope Project
- Status: Approved
- Tanggal: 2026-12-25
- Konteks: Pengguna menginginkan Project sebagai dunia/workspace yang terpisah, bukan folder lintas konteks. Task harus tetap bisa dibuat tanpa pengguna membuat Project sendiri.
- Keputusan:
  1. Setiap akun memiliki Inbox sebagai system-defined workspace yang dibuat otomatis dan menjadi tujuan default Task.
  2. Custom Project bersifat opsional dan dibuat oleh pengguna. Inbox tidak dapat dihapus atau diubah menjadi custom Project.
  3. Setiap Task tepat berada di satu Project pada satu waktu; tidak ada membership Task ke beberapa Project.
  4. Setiap Label dimiliki tepat satu Project. Label tidak dibuat otomatis; Project baru dan Inbox dimulai tanpa Label. Pengguna membuat Label secara eksplisit.
  5. Task dapat memiliki nol atau banyak Label, tetapi seluruh Label yang terhubung harus dimiliki Project yang sama dengan Task.
  6. Label dengan nama/normalized_name yang sama boleh ada di Project berbeda. Keunikan nama Label ditegakkan dalam scope Project, yaitu `(project_id, normalized_name)`, menggunakan aturan Unicode normalization D-026.
  7. Memindahkan Task active antar-Project mempertahankan identitas dan atribut Task, melepaskan seluruh relasi Label lama, tidak menghapus Label dari Project asal, dan tidak membuat/memasang Label otomatis di Project tujuan. Task di Project tujuan menjadi tanpa Label sampai pengguna memilih Label di sana.
  8. Task completed bersifat read-only. Task completed tidak dapat diedit atau dipindahkan; pengguna harus reopen terlebih dahulu. Setelah active, Task dapat dipindahkan dengan aturan di atas.
- Alternatif: Task tanpa Project; satu Task berada di banyak Project; Label global; membuat Label default otomatis; memindahkan Label bersama Task.
- Konsekuensi:
  - Data model menggunakan `tasks.project_id` dan `labels.project_id`; tidak membutuhkan tabel many-to-many `task_projects`.
  - Database harus menjamin Task dan Label yang terhubung berasal dari akun dan Project yang sama, bukan hanya mengandalkan validasi UI.
  - Relasi `task_labels` tetap many-to-many dan opsional.
  - Operasi pemindahan Task harus atomik: catat Project asal/tujuan dan Label yang dilepas, hapus relasi Task-Label, ubah `project_id`, tulis Activity Events, dan enqueue operasi sync dalam satu transaksi lokal.
  - Activity History perlu mempertahankan snapshot identitas/nama Label yang dilepas agar timeline tetap dapat dibaca setelah Label berubah atau dihapus.
  - Kebijakan penghapusan Custom Project beserta Task dan Label di dalamnya belum ditetapkan oleh keputusan ini; jangan mengasumsikan cascade atau pemindahan otomatis sebelum keputusan tersendiri.
- Dokumen terdampak: Product Requirements, Data Model & Lifecycle, Offline & Sync Strategy, Information Architecture.

