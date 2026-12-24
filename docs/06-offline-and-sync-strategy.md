# Offline & Sync Strategy

**Status:** arah offline-first disepakati; detail protokol masih Proposed.

## 1. Core behavior
- Aplikasi harus tetap dapat digunakan tanpa internet.
- Operasi tulis lokal disimpan di SQLite terlebih dahulu.
- UI tidak menunggu round-trip Supabase untuk mengonfirmasi perubahan lokal.
- Ketika online, operasi yang belum tersinkronisasi diproses oleh sync engine.

## 2. Transactional outbox
Pola target:
1. Mulai transaksi SQLite.
2. Simpan perubahan ke tabel domain.
3. Tambahkan operasi terkait ke `sync_outbox`.
4. Commit transaksi.
5. Sync worker mengambil operasi yang siap dikirim.
6. Kirim ke cloud dengan operation ID/idempotency key.
7. Simpan acknowledgement dan revision server secara lokal.
8. Tandai operasi selesai atau jadwalkan retry.

Perubahan domain dan outbox harus berada dalam satu transaksi agar tidak ada perubahan lokal tanpa catatan sync (atau sebaliknya).

## 3. Sync Outbox state machine

### 3.1 Status resmi

| Status | Makna |
|---|---|
| `pending` | Operasi tersimpan lokal dan siap diproses |
| `processing` | Worker telah mengambil operasi dan sedang mengirim/memprosesnya |
| `retry_wait` | Operasi gagal sementara dan menunggu jadwal retry |
| `synced` | Server telah mengonfirmasi operasi dan acknowledgement telah dicatat lokal |
| `blocked` | Operasi tidak dapat dilanjutkan otomatis; memerlukan perbaikan atau resolusi eksplisit |

### 3.2 Transisi yang diizinkan

| Dari | Ke | Kondisi |
|---|---|---|
| `pending` | `processing` | Worker memperoleh lease secara atomik |
| `processing` | `synced` | Server mengonfirmasi operasi dan ACK berhasil disimpan secara lokal |
| `processing` | `retry_wait` | Kegagalan sementara/transien |
| `processing` | `blocked` | Kegagalan permanen, payload tidak valid, izin ditolak, atau konflik yang perlu intervensi |
| `retry_wait` | `processing` | `next_attempt_at` telah tercapai dan worker memperoleh lease |
| `processing` | `pending` | Lease kedaluwarsa; recovery mengambil alih operasi secara aman |
| `blocked` | `pending` | Hanya setelah masalah diperbaiki atau konflik diselesaikan secara eksplisit |

`synced` adalah status terminal. Tidak ada transisi otomatis keluar dari status ini. `blocked` tidak boleh di-retry hanya karena waktu berlalu. Setiap transisi status harus dilakukan secara atomik dengan pemeriksaan status/lease terkini.

### 3.3 Retry policy

- Retry untuk kegagalan sementara tidak memiliki batas jumlah percobaan.
- Gunakan exponential backoff dengan full jitter.
- Untuk percobaan ke-n (dimulai dari n=1), batas backoff adalah `cap_n = min(2 × 2^(n-1), 900)` detik; waktu tunggu dipilih acak dalam rentang 0 sampai cap tersebut.
- Batas backoff maksimum adalah 900 detik (15 menit).
- Jika respons server menyediakan `Retry-After` yang valid, jangan mencoba lebih awal dari waktu yang diminta server.
- `attempt_count` bertambah setiap kali operasi benar-benar dikirim, bukan ketika worker sekadar mengambil antrean.
- `next_attempt_at` diisi untuk `retry_wait` dan menjadi dasar eligibility retry.
- Saat perangkat offline atau aplikasi tidak berjalan, antrean tetap tersimpan; tidak perlu melakukan polling retry. Worker melanjutkan saat aplikasi berjalan dan koneksi tersedia.
- Kegagalan sementara tidak berubah menjadi `blocked` hanya karena jumlah percobaan atau lamanya gangguan.

### 3.4 Klasifikasi kegagalan

- Transien: network unavailable, timeout, koneksi terputus, server 5xx, dan rate limit 429 (menghormati `Retry-After`) → `retry_wait`.
- Autentikasi: untuk sesi kedaluwarsa, coba refresh session sesuai kebijakan auth. Jika pemulihan membutuhkan login pengguna, hentikan pengiriman dan tandai sebagai `blocked` dengan kode alasan yang jelas; setelah login dan pemulihan eksplisit, operasi dapat kembali ke `pending`.
- Permanen: payload tidak valid, operasi tidak didukung, atau permission/RLS ditolak → `blocked` sampai ada perbaikan.
- Konflik versi/data → `blocked` sampai resolusi konflik eksplisit menghasilkan operasi yang dapat diterapkan.
- Klasifikasi harus menggunakan kode error terstruktur, bukan hanya teks pesan atau HTTP status secara membabi buta.

### 3.5 Lease dan crash recovery

Operasi `processing` harus memiliki `lease_owner`, `lease_token`, dan `lease_expires_at`.
- Pengambilan operasi dan pembuatan lease dilakukan secara atomik.
- Worker hanya boleh memperbarui atau menyelesaikan operasi jika `lease_token` masih cocok dengan token yang dimilikinya.
- Lease diperbarui untuk proses yang masih berjalan dan berdurasi panjang.
- Setelah aplikasi restart, operasi `processing` dengan lease kedaluwarsa dapat dikembalikan ke `pending` oleh recovery worker.
- Worker lama yang kehilangan lease tidak boleh menimpa status atau hasil worker pengganti.
- Operasi yang dikirim ulang setelah lease recovery harus menggunakan idempotency key yang sama.

### 3.6 Idempotency

- Setiap operasi memiliki `operation_id` yang stabil dan unik.
- Semua retry dari operasi logis yang sama menggunakan `operation_id` yang sama.
- Server harus menegakkan keunikan `operation_id` dan mencatat hasil idempotency secara atomik dengan penerapan operasi.
- Jika request yang sama diterima lagi setelah server commit tetapi ACK hilang, server mengembalikan hasil sebelumnya tanpa menerapkan efek kedua kali.
- Jika resolusi konflik mengubah makna/payload operasi, buat operasi baru dengan `operation_id` baru dan pertahankan referensi ke operasi yang digantikan.

### 3.7 Retensi operasi synced

- Record `synced` dipertahankan secara lokal setelah ACK; tidak langsung dihapus.
- Cleanup dilakukan melalui kebijakan retensi/kompaksi yang terpisah dan terdokumentasi.
- Cleanup tidak boleh menghapus operasi yang masih diperlukan untuk rekonsiliasi, debugging, atau jaminan sinkronisasi.
- Outbox adalah mekanisme transportasi; bukan pengganti Activity History yang menjadi riwayat aktivitas produk.


## 4. Operation ordering and dependencies

**Approved baseline (D-029): hybrid ordering with no operation coalescing.**

### 4.1 Ordering model
- Apply FIFO ordering per logical entity stream. An entity stream is identified by the stable pair `entity_type` + `entity_id`; do not infer identity from mutable fields or timestamps.
- Operations for the same entity must be applied in their local creation order. A later operation is not eligible while an earlier operation in that stream is unresolved (including `pending`, `processing`, `retry_wait`, or `blocked`).
- Operations for independent entity streams may be processed concurrently, subject to worker capacity and explicit dependencies.
- Cross-entity dependencies must be represented explicitly by referenced prerequisite `operation_id` values. A dependent operation is eligible only after every prerequisite has reached `synced`.
- The dependency relation must be acyclic. Reject dependency cycles before enqueueing or before dispatch; a cycle must never be left to stall silently.
- Use a durable local sequence/order value within each entity stream (or an equivalent transactionally enforced ordering mechanism). Wall-clock timestamps are not a reliable ordering primitive.
- Preserve stable `operation_id` values across retries, as required by D-028.

### 4.2 Dependency examples and domain rules
- Task lifecycle: `task.create -> task.update -> task.complete` remains ordered within the task stream.
- Label lifecycle: `label.create -> label.rename` remains ordered within the label stream.
- Task-label relation creation depends on both the task and label existing remotely; its operation must reference the prerequisite create operations when those entities are not yet confirmed synced.
- Deleting a label must not race with relation changes. Treat label deletion and removal of its task-label relations as one server-atomic domain operation (preferred), or explicitly model and order every affected relation removal before label deletion. The chosen server contract must ensure no dangling relation and must preserve the already-approved rule that tasks and other labels remain.
- Offline task create followed by permanent task delete is not collapsed into a no-op in v1. Preserve both operations in order so the server-side deletion and audit/activity semantics remain explicit. The delete operation depends on the create operation being applied first.
- A `task.deleted` snapshot/activity event remains distinct from transport ordering; outbox cleanup must not erase the product Activity History.

### 4.3 Blocked streams and independent progress
- If an operation becomes `blocked`, later operations in the same entity stream must not overtake it. They remain ineligible until the blocked operation is repaired/resolved and its dependency chain can proceed.
- A dependent operation whose prerequisite is blocked must not be sent. Keep it distinguishable as waiting on a prerequisite; do not automatically classify it as a new permanent failure merely because the prerequisite is blocked.
- A blocked stream must not prevent unrelated entity streams from syncing.
- When an explicit conflict resolution replaces an operation payload, create a new `operation_id` as required by D-028 and update downstream dependency references through a recorded, atomic resolution procedure. Never mutate the identity or payload of an operation already used as an idempotency key.

### 4.4 No operation coalescing in v1
- Do not merge, overwrite, or discard queued operations in the initial sync implementation.
- Each logical domain change retains its own operation identity and order, including create-then-update, repeated updates, complete/reopen, and create-then-delete sequences.
- This increases queue volume and may send intermediate states, but simplifies deterministic recovery, idempotency, debugging, and correspondence with Activity History.
- Any future coalescing requires a separate approved decision defining which operations are semantically safe to combine, how event history is preserved, and how idempotency/dependency references are rewritten.

## 5. Conflict resolution
- Jangan mengandalkan timestamp perangkat semata untuk menentukan pemenang konflik.
- Gunakan revision/version server dan simpan informasi konflik.
- Merge field-level hanya untuk field yang aman digabung.
- Perubahan pada field yang sama oleh dua perangkat memerlukan aturan resolusi eksplisit; jangan diam-diam menimpa data.
- Catat konflik penting agar dapat diaudit atau ditinjau pengguna.

## 5. Belum diputuskan
- Strategi initial sync dan pagination.
- Penghapusan/tombstone propagation.
- Multi-device ownership dan device identity.
- Realtime subscription vs polling.
- Conflict UI dan aturan last-writer/manual merge.
- Kebijakan retensi konkret dan jadwal cleanup record `synced`.
- Telemetry dan observability sync.
- Behavior ketika akun logout atau sesi kedaluwarsa saat offline.


## 6. Server-authoritative revision conflict resolution (D-030)

### 6.1 Authority and acceptance order
- Local SQLite is authoritative for immediate local interaction while a device is offline; the cloud server is authoritative for the shared synchronized state.
- Each syncable domain entity carries a monotonically increasing server revision.
- Every mutation request includes the entity identity, stable `operation_id`, and `base_revision` observed by the client.
- The server checks `base_revision` and applies the mutation in one atomic transaction. The first operation that successfully commits against the current revision becomes the accepted state and advances the revision.
- Do not use device wall-clock timestamps to select a winner. Do not silently overwrite a newer server revision.

### 6.2 Stale operation response
When `base_revision` does not match the current server revision:
1. Reject the stale mutation without applying any part of its domain change.
2. Return a structured revision-conflict result and the canonical current entity state/revision, or a revision-bound fetch token if returning the full state is not appropriate.
3. Preserve the rejected operation identity and diagnostic result locally; do not retry its old payload as if the failure were transient.
4. Reconcile the local entity against the canonical server state in a local transaction. Only after the snapshot is safely stored should the UI present the synchronized state.
5. Other devices receive the canonical state through incremental sync when they reconnect or perform their next sync. Offline devices cannot be updated while disconnected.

### 6.3 Outbox handling and dependencies
- A revision conflict is not a network error and must not enter `retry_wait`.
- Keep the rejected operation in `blocked` with a structured reason such as `revision_conflict`; record the server revision and reconciliation outcome.
- Pause later operations in the same entity stream and operations depending on the rejected operation, consistent with D-029.
- After canonical state is applied, stale downstream operations must not be blindly replayed. For v1, do not automatically merge or rebase queued changes onto the new revision. Any intentional new mutation requires a new operation with a new `operation_id` and the current `base_revision`.
- Keep the existing five Outbox statuses from D-028. A separate terminal `superseded` status is not introduced by this decision; whether blocked records need a dedicated resolved/superseded marker is an implementation detail to settle before schema freeze.
- Reconciliation must be crash-safe. If the app stops midway, it must be safe to fetch/apply the canonical state again without duplicating domain effects or Activity Events.

### 6.4 Entity-level conflict policy for v1
- Use first accepted write wins at the entity-revision boundary.
- Do not perform implicit field-level merging in v1, including when two devices changed different fields. This is intentionally conservative and keeps the server result deterministic.
- A stale operation never reopens a completed Task. Reopening requires an explicit user action that creates a valid operation against the current revision.
- A completed Task is read-only in the product: edit, move, label changes, and delete are unavailable until the user explicitly reopens it. Enforce this in domain services and server validation, not only in the UI.
- The exact user-facing treatment of blocked local edits (quietly discard after reconciliation versus offer a recoverable local draft) remains an open UX/data-retention decision; do not silently present a rejected edit as synchronized.

## 7. Generic tombstone propagation (D-030)

### 7.1 Scope
- Apply tombstones to every domain entity that is both cloud-syncable and deletable and has a stable identity. This is not a requirement for every database table.
- Activity Events remain append-only history and are not tombstoned through ordinary entity deletion.
- Outbox rows are transport records, not domain entities.
- Pure relationship rows are handled atomically by their owning entity lifecycle unless a future decision gives a relationship its own independent lifecycle.
- Initial candidates include Task, Project, Label, Attachment, Reminder, and Note when those features are implemented as independently syncable/deletable entities.

### 7.2 Identity and server contract
- Tombstone identity is account-scoped and entity-scoped; enforce uniqueness on `(account_id, entity_type, entity_id)`.
- Tombstone metadata should include at least deletion time, server revision, deleting operation ID, and enough actor/device context for audit and sync.
- An entity ID that has been tombstoned must not be reused. A deliberate recreation receives a new ID.
- Server-side domain deletion, relationship cleanup required by the domain contract, tombstone creation, and idempotency result recording must commit atomically.
- The server must reject stale create/update operations targeting a tombstoned identity.
- Tombstones must be included in initial sync and incremental sync so devices remove stale local copies and cannot resurrect deleted entities.
- Account ownership and device authorization must be checked on every operation; an entity ID alone is never authorization.

### 7.3 Retention and account erasure
- Tombstone retention must cover the possibility of devices remaining offline for a long period.
- Indefinite retention while the account remains active is the recommended default, but final retention, device revocation/retirement, and account-erasure behavior remain open until explicitly approved.
- Account deletion/privacy erasure is a separate authoritative lifecycle. Tombstones and associated personal data must be purged or retained only as legally permitted under that policy.

## 8. Workspace-aware sync invariants (D-031)
- Inbox is a system-defined Project/workspace per account and the default destination for new Tasks. It cannot be deleted by ordinary user operations.
- Custom Projects are optional and user-created.
- Each Task belongs to exactly one Project. Each Label belongs to exactly one Project.
- A Task may have zero or more Labels; every attached Label must belong to the same Project as the Task.
- Moving an active Task between Projects is one atomic domain operation: preserve Task identity and task fields, detach all old Task-Label relations, retain the old Project's Label records, and do not auto-create or attach destination Labels.
- A completed Task cannot be moved or edited until explicitly reopened.
- Project deletion semantics are not defined here; do not infer cascade behavior from tombstone support.

