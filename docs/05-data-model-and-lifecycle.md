# Data Model & Lifecycle

## 1. Existing task shape
Model tugas pada baseline JavaScript yang pernah ditinjau mencakup:
- `id`
- `title`
- `note`
- `category`
- `priority`
- `dueDate`
- `done`
- `createdAt`
- `completedAt`

Label disimpan terpisah di localStorage. Bentuk persis skema target SQLite/Postgres belum disahkan.

## 2. Target conceptual entities
Entitas konseptual target:
- `tasks`: keadaan terkini setiap task.
- `labels`: label/kategori yang dapat dipakai ulang.
- `task_labels`: tabel penghubung many-to-many antara task dan label.
- `activity_events`: catatan append-only tentang aktivitas/perubahan.
- `sync_outbox`: operasi lokal yang menunggu sinkronisasi.
- `sync_metadata`: cursor/revision/status sinkronisasi per akun atau perangkat.

Entitas dan nama tabel di atas adalah rancangan data target; belum berarti skema database telah dibuat atau diimplementasikan.

## 3. Approved task lifecycle

### Status task
Status lifecycle cukup menggunakan dua nilai:
- `active`: task aktif dan tampil di menu Task.
- `completed`: task selesai dan tampil di Archive.

Tidak diperlukan status `archived` terpisah. Archive adalah tampilan/filter untuk task berstatus `completed`, bukan state lifecycle ketiga.

### Create
- Task baru dibuat dengan status `active`.
- `completed_at` bernilai NULL.
- Catat event `task.created`.

### Complete
- Checklist dicentang dari menu Task.
- Ubah status menjadi `completed`.
- Isi `completed_at` dengan waktu penyelesaian.
- Task keluar dari menu Task dan masuk ke Archive.
- Catat event `task.completed`.

### Reopen
- Task completed dapat di-uncheck dari Archive.
- Ubah status task yang sama (ID tetap) menjadi `active`.
- Set `completed_at` menjadi NULL karena task tidak lagi dalam kondisi completed saat ini.
- Task keluar dari Archive dan kembali ke menu Task.
- Catat event `task.reopened`.
- Event `task.completed` sebelumnya tidak dihapus atau ditimpa; siklus completion berulang tetap dapat ditelusuri melalui event log.

### Delete
- Delete hanya diizinkan untuk task berstatus `active`.
- Task completed di Archive tidak dapat dihapus langsung. Pengguna harus reopen terlebih dahulu, lalu menghapusnya dari menu Task.
- Penghapusan task bersifat permanen terhadap record task.
- Sebelum record task dihapus, catat event `task.deleted` dengan snapshot ringkas data task agar riwayat tetap dapat dipahami.
- Event history tidak boleh ikut terhapus bersama task.

### Archive constraints
- Task aktif tidak dapat diarsipkan secara manual.
- Tidak ada state `archived` terpisah.
- Isi Archive ditentukan oleh `status = 'completed'`.
- UI tidak menawarkan aksi Delete untuk item Archive; aturan ini juga wajib ditegakkan pada business logic/data access layer.

## 4. Conceptual entities and relationships

### Tasks
Rancangan awal field tabel `tasks`:
| Field | Makna |
|---|---|
| `id` | ID unik task, stabil lintas perangkat |
| `title` | Judul task |
| `note` | Catatan/deskripsi opsional |
| `priority` | Kode prioritas tetap: `P1`, `P2`, `P3`, atau `P4`; default awal `P4` |
| `status` | `active` atau `completed` |
| `due_at` | Waktu/tanggal jatuh tempo |
| `created_at` | Waktu pembuatan |
| `updated_at` | Waktu perubahan terakhir |
| `completed_at` | Waktu completion saat ini; NULL jika active |

Kolom `label_id` tidak ditempatkan pada `tasks` karena satu task dapat memiliki banyak label.

### Labels
Rancangan field tabel `labels`:
- `id`
- `name`: nama untuk display setelah whitespace dirapikan.
- `normalized_name`: nilai kanonis untuk pemeriksaan keunikan.
- `color`
- `created_at`
- `updated_at`

#### Label name normalization
**Approved behavior:** normalisasi dilakukan secara konsisten pada Create, Rename, Import, dan Sync:
1. Unicode normalization NFC.
2. Trim whitespace di awal dan akhir.
3. Collapse rangkaian whitespace Unicode menjadi satu spasi ASCII.
4. Unicode case folding untuk menghasilkan `normalized_name`.

`name` menyimpan bentuk display setelah NFC, trim, dan whitespace collapse, tetapi mempertahankan kapitalisasi yang dimasukkan pengguna. `normalized_name` menyimpan hasil case folding dari bentuk display tersebut. Contoh: `  Mata  Kuliah ` disimpan sebagai `name = 'Mata Kuliah'` dan `normalized_name = 'mata kuliah'`; `MATA KULIAH` menjadi `name = 'MATA KULIAH'` dan `normalized_name = 'mata kuliah'` sehingga ditolak sebagai duplikat.

Implementasi normalisasi harus memakai satu fungsi Unicode-aware dan versi/aturan yang konsisten di seluruh jalur data. Jangan mengandalkan SQLite `lower()` bawaan untuk Unicode case folding. Database menegakkan keunikan melalui unique index pada `normalized_name`. Strategi migrasi untuk label lama yang bertabrakan setelah normalisasi harus diselesaikan sebelum migration dijalankan.

### Task-label relationship
Satu task dapat memiliki banyak label, dan satu label dapat digunakan oleh banyak task. Relasi many-to-many dikelola oleh tabel `task_labels`:
- `task_id`
- `label_id`
- `created_at`

Kandidat primary key adalah gabungan `(task_id, label_id)` untuk mencegah relasi duplikat. Foreign key dari `task_labels` ke `tasks` dan `labels` dapat menggunakan cascade delete pada tabel penghubung saja. Menghapus label akan menghapus relasi label tersebut dari seluruh task, tetapi tidak menghapus task dan tidak mengubah relasi ke label lain.

Contoh: task "Mengerjakan EAS" memiliki label "Mata Kuliah Reguler", "EAS", dan "Kuliah". Ketika label "EAS" dihapus, task tetap ada dengan dua label yang tersisa.

Constraint, tipe SQL, index, dan strategi timestamp final masih perlu ditetapkan dalam schema design.

### Task priority semantics
**Approved behavior:** task menggunakan empat kode prioritas tetap dengan urutan `P1` (tertinggi) sampai `P4` (terendah). Kode dan warna merupakan semantik produk dan tidak dapat dikustomisasi pengguna.

| Kode | Makna | Warna |
|---|---|---|
| `P1` | Critical | Merah (`#DC2626`) |
| `P2` | Medium | Kuning (`#EAB308`) |
| `P3` | Low | Biru (`#2563EB`) |
| `P4` | Lowest | Putih (`#FFFFFF`) |

Default priority awal untuk task baru adalah `P4`. Pengguna dapat mengubah preferensi default melalui Settings; perubahan preferensi hanya berlaku untuk task yang dibuat setelah perubahan dan tidak mengubah task yang sudah ada. Setiap task tetap menyimpan priority individual. UI harus menampilkan kode selain warna, dan menjaga kontras P4 pada light/dark theme tanpa mengubah warna semantiknya.

Kandidat constraint database: `priority TEXT NOT NULL DEFAULT 'P4' CHECK (priority IN ('P1', 'P2', 'P3', 'P4'))`. Nama field preferensi default dan tabel penyimpanannya masih perlu ditetapkan dalam schema design.

## 5. Permanent activity history

**Approved:** riwayat tugas/aktivitas dipertahankan secara permanen sebagai requirement produk. Activity History berorientasi pada **timeline aktivitas**: pengguna perlu mengetahui apa yang terjadi, kapan, dan oleh siapa. Activity History bukan fitur untuk merekonstruksi seluruh kondisi task pada waktu lampau atau mengembalikan task ke state sebelumnya.

### Event storage approach
Gunakan pendekatan **delta event**, dengan snapshot ringkas khusus untuk event penghapusan task:
- Event perubahan biasa hanya menyimpan detail yang relevan terhadap aktivitas tersebut.
- Event yang mengubah nilai menyimpan nilai sebelum dan sesudah jika relevan.
- Event label menyimpan ID dan nama label agar timeline tetap terbaca setelah label dihapus atau diganti nama.
- Event `task.deleted` menyimpan snapshot ringkas task sebelum record task dihapus.
- Snapshot tidak disimpan untuk setiap perubahan; rekonstruksi penuh state masa lalu bukan tujuan sistem.

### Event taxonomy awal
Task events:
- `task.created`
- `task.title_updated`
- `task.note_updated`
- `task.priority_updated`
- `task.due_date_updated`
- `task.label_added`
- `task.label_removed`
- `task.completed`
- `task.reopened`
- `task.deleted`

Label events:
- `label.created`
- `label.renamed`
- `label.color_updated`
- `label.deleted`

Event taxonomy dapat diperluas melalui keputusan dan perubahan dokumentasi yang eksplisit. Hindari membuat event jika tidak ada perubahan aktual.

### Conceptual activity_events fields
- `id`: UUID event.
- `entity_type`: jenis objek, misalnya `task` atau `label`.
- `entity_id`: ID objek terkait; referensi logis, bukan foreign key cascade.
- `event_type`: nama event dari taxonomy.
- `event_version`: versi struktur payload event.
- `payload_json`: detail perubahan dalam JSON.
- `occurred_at`: waktu kejadian.
- `actor_id`: identitas pengguna, nullable untuk konteks sistem yang sesuai.
- `device_id`: identitas perangkat asal, nullable bila belum tersedia.

### Payload conventions
Setiap event memiliki kontrak payload sesuai `event_type`. Contoh berikut bersifat konseptual:

Task dibuat:
```json
{
  "title": "Mengerjakan EAS",
  "priority": "P2"
}
```

Judul diubah:
```json
{
  "old_value": "Mengerjakan EAS",
  "new_value": "Mengerjakan EAS Semester 2"
}
```

Label dihapus dari task:
```json
{
  "label_id": "label-002",
  "label_name": "EAS"
}
```

Task diselesaikan:
```json
{
  "completed_at": 1798200000000
}
```

Task dibuka kembali:
```json
{
  "previous_completed_at": 1798200000000
}
```

Task dihapus:
```json
{
  "snapshot": {
    "title": "Mengerjakan EAS",
    "note": "Persiapan ujian akhir semester",
    "priority": "high",
    "labels": [
      { "id": "label-001", "name": "Mata Kuliah Reguler" },
      { "id": "label-002", "name": "EAS" },
      { "id": "label-003", "name": "Kuliah" }
    ]
  }
}
```

Ketentuan:
- Payload harus menyimpan konteks minimum agar timeline dapat dibaca tanpa mengambil record task/label yang mungkin sudah dihapus.
- Untuk event yang menyebut label, simpan nama label saat event terjadi; jangan hanya mengandalkan lookup ke tabel `labels`.
- `event_version` digunakan untuk evolusi format payload. Perubahan format harus tetap dapat dibaca melalui version-aware parser/migration.
- Event bersifat append-only. Koreksi dicatat sebagai event baru, bukan mengubah jejak historis lama.
- `entity_id` adalah referensi logis; jangan gunakan foreign key dengan cascade delete dari task/label ke event.
- Timeline tidak menjanjikan rekonstruksi penuh task pada tanggal tertentu maupun undo otomatis dari event.
- Update task/relasi label + insert event harus berada dalam satu transaksi database.
- Delete task + insert event snapshot + pencatatan operasi sync harus berada dalam satu transaksi database.
- Penghapusan label + penghapusan relasi task-label + pencatatan event label terkait + operasi sync harus dilakukan secara atomik sesuai desain sync final.

Requirement riwayat permanen tetap membutuhkan kebijakan privasi, retensi, penghapusan akun, dan penghapusan data cloud yang eksplisit. Makna "permanen" tidak boleh ditafsirkan sebagai pengecualian otomatis terhadap kewajiban privasi atau permintaan penghapusan data.

## 6. Lifecycle transaction expectations
| Aksi | Perubahan domain | Event | Catatan |
|---|---|---|---|
| Create task | Insert active task | `task.created` | `completed_at = NULL` |
| Update title/note/priority/due date | Update field terkait | Event spesifik | Delta old/new value |
| Add label | Insert `task_labels` relation | `task.label_added` | Simpan ID dan nama label |
| Remove label from task | Delete satu `task_labels` relation | `task.label_removed` | Task dan label lain tetap ada |
| Complete | Set completed + timestamp | `task.completed` | Task berpindah ke Archive |
| Reopen | Set active + clear timestamp | `task.reopened` | Task kembali ke Task |
| Delete task | Delete active task + its task-label relations | `task.deleted` | Simpan snapshot sebelum delete |
| Delete label | Delete label + related task-label relations | `label.deleted` | Task tetap ada |

Validasi status harus dilakukan di lapisan domain/data, bukan hanya di UI. Transisi delete dari status completed harus ditolak.

## 7. Remaining database design work
Sebelum implementasi:
- Tetapkan primary key dan strategi ID yang aman lintas perangkat.
- Tetapkan tipe waktu dan aturan zona waktu.
- Tetapkan kontrak payload lengkap dan versioning untuk setiap event.
- Tetapkan strategi idempotency dan conflict resolution untuk sync.
- Tentukan indexing untuk due date, status, label, event timeline, dan antrean sync.
- Definisikan migration versioning dan backup/restore.
- Tetapkan kebijakan penghapusan akun dan data cloud tanpa membuat klaim retensi yang bertentangan dengan privasi.
