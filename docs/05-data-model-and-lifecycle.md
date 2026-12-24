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
- Sebelum record task dihapus, catat event `task.deleted` dengan snapshot data task agar riwayat tetap dapat dipahami.
- Event history tidak boleh ikut terhapus bersama task.

### Archive constraints
- Task aktif tidak dapat diarsipkan secara manual.
- Tidak ada state `archived` terpisah.
- Isi Archive ditentukan oleh `status = 'completed'`.
- UI tidak menawarkan aksi Delete untuk item Archive; aturan ini juga wajib ditegakkan pada business logic/data access layer.

## 4. Conceptual task fields
Rancangan awal field tabel `tasks`:
| Field | Makna |
|---|---|
| `id` | ID unik task, stabil lintas perangkat |
| `title` | Judul task |
| `note` | Catatan/deskripsi opsional |
| `label_id` | Referensi label, nullable sesuai aturan label |
| `priority` | Prioritas task |
| `status` | `active` atau `completed` |
| `due_at` | Waktu/tanggal jatuh tempo |
| `created_at` | Waktu pembuatan |
| `updated_at` | Waktu perubahan terakhir |
| `completed_at` | Waktu completion saat ini; NULL jika active |

Field, tipe SQL, constraint, index, dan strategi timestamp final masih perlu ditetapkan dalam schema design.

## 5. Permanent activity history

**Approved:** riwayat tugas/aktivitas dipertahankan secara permanen sebagai requirement produk. Model yang dipilih adalah append-only event history.

Event minimum yang diperlukan:
- `task.created`
- `task.updated`
- `task.completed`
- `task.reopened`
- `task.deleted`

Event label dapat ditambahkan ketika lifecycle label dirinci.

Rancangan konseptual `activity_events`:
- `id`
- `entity_type`
- `entity_id`
- `event_type`
- `payload_json` — termasuk snapshot yang relevan, khususnya pada `task.deleted`
- `occurred_at`
- `actor_id`
- `device_id`

Ketentuan:
- `entity_id` adalah referensi logis; jangan gunakan foreign key dengan cascade delete dari task ke event.
- Event harus tetap bermakna walaupun record task sudah tidak ada.
- Koreksi/perubahan dicatat sebagai event baru, bukan mengubah jejak historis sebelumnya.
- Update task + insert event harus berada dalam satu transaksi database.
- Delete task + insert event snapshot + pencatatan operasi sync harus berada dalam satu transaksi database.
- Untuk operasi yang disinkronkan, perubahan lokal dan outbox harus ditulis atomik agar tidak ada perubahan yang hilang dari antrean sync.

Requirement riwayat permanen tetap membutuhkan kebijakan privasi, retensi, penghapusan akun, dan penghapusan data cloud yang eksplisit. Makna "permanen" tidak boleh ditafsirkan sebagai pengecualian otomatis terhadap kewajiban privasi atau permintaan penghapusan data.

## 6. Lifecycle transaction expectations
| Aksi | Perubahan task | Event | Catatan |
|---|---|---|---|
| Create | Insert active task | `task.created` | `completed_at = NULL` |
| Update | Update field task | `task.updated` | Snapshot/delta perlu ditentukan |
| Complete | Set completed + timestamp | `task.completed` | Task berpindah ke Archive |
| Reopen | Set active + clear timestamp | `task.reopened` | Task kembali ke Task |
| Delete | Delete active task record | `task.deleted` | Simpan snapshot sebelum delete |

Validasi status harus dilakukan di lapisan domain/data, bukan hanya di UI. Transisi delete dari status completed harus ditolak.

## 7. Remaining database design work
Sebelum implementasi:
- Tetapkan primary key dan strategi ID yang aman lintas perangkat.
- Tetapkan tipe waktu (UTC epoch atau ISO string) dan aturan zona waktu.
- Tetapkan payload schema/version untuk setiap event.
- Tetapkan strategi idempotency dan conflict resolution untuk sync.
- Tentukan indexing untuk due date, status, label, dan event timeline.
- Definisikan migration versioning dan backup/restore.
- Definisikan perilaku saat label dihapus atau digunakan oleh task.
- Tetapkan kebijakan penghapusan akun dan data cloud tanpa membuat klaim retensi yang bertentangan dengan privasi.
