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
Berikut entitas konseptual untuk dibahas, bukan migrasi final:
- `tasks`: keadaan tugas terkini.
- `labels`: label/kategori yang dapat dipakai ulang.
- `activity_events`: catatan append-only tentang aktivitas/perubahan.
- `sync_outbox`: operasi lokal yang menunggu sinkronisasi.
- `sync_metadata`: cursor/revision/status sinkronisasi per akun atau perangkat.

## 3. Permanent history requirement
**Approved:** riwayat tugas dipertahankan secara permanen.

Konsekuensi desain yang disepakati:
- Riwayat tidak boleh ikut terhapus karena cascade delete pada task.
- Event perlu menyimpan snapshot atau data referensi yang cukup agar tetap bermakna setelah task dihapus.
- Perubahan task dan pencatatan event terkait harus terjadi dalam transaksi SQLite yang sama.
- Riwayat aktivitas sebaiknya append-only; koreksi dilakukan dengan event baru, bukan mengedit/menghapus jejak lama tanpa aturan audit yang jelas.

Detail event taxonomy, payload schema, privasi, dan export history masih **Open**.

## 4. Lifecycle questions
Belum diputuskan:
- Archive vs soft delete vs permanent delete.
- Apakah restore membuat event baru.
- Kebijakan penghapusan akun dan data cloud.
- Apakah pengguna dapat menghapus data riwayat tertentu meskipun retention default permanen.
- Skema relasi label dan perilaku saat label dihapus.

## 5. Database design requirements
Sebelum implementasi:
- Tetapkan primary key dan strategi ID yang aman lintas perangkat.
- Tetapkan created/updated timestamps dan server revision.
- Tentukan indexing untuk due date, status, label, dan event timeline.
- Definisikan migration versioning dan backup/restore.
- Hindari foreign key cascade dari task ke activity event.
