# Technical Architecture

## 1. Target stack
| Layer | Arah | Status |
|---|---|---|
| Desktop runtime | Electron | Approved direction |
| Renderer | Existing vanilla HTML/CSS/JS as starting point; framework not decided | Open |
| Local database | SQLite | Proposed architecture |
| Cloud backend | Supabase (PostgreSQL + Auth) | Approved direction |
| Sync | Local outbox + retry + idempotency + conflict handling | Proposed architecture |
| Secure credential storage | Electron safeStorage / OS-backed storage | Proposed |
| Build tooling | Vite was discussed as an option | Proposed, not locked |
| SQLite library | better-sqlite3 was discussed as an option | Proposed, not locked |
| Language migration | Gradual TypeScript for critical modules was discussed | Proposed, not locked |

## 2. Architecture principles
- Offline-first: local database menjadi sumber kebenaran untuk interaksi lokal.
- UI renderer tidak mengakses SQLite, filesystem, atau Node APIs secara langsung.
- Main process memiliki tanggung jawab terhadap operasi native dan database.
- Preload mengekspos API terbatas melalui contextBridge.
- IPC harus memiliki kontrak, validasi input, dan pemeriksaan otorisasi.
- Sinkronisasi cloud berjalan sebagai proses terpisah dari penyimpanan lokal.
- Jangan menaruh Supabase service-role/secret key di aplikasi desktop.

## 3. Process boundaries
### Main process
Tanggung jawab target:
- Lifecycle aplikasi desktop.
- Membuka dan mengelola database lokal.
- Menjalankan operasi filesystem/native yang diperlukan.
- Menjalankan atau mengoordinasikan sync worker.
- Menyediakan handler IPC tervalidasi.

### Preload
- Mengekspos API sempit dan eksplisit ke renderer.
- Tidak mengekspos objek Node/Electron secara luas.
- Memvalidasi bentuk payload dasar dan menjaga kontrak API.

### Renderer
- Menampilkan UI dan mengelola state presentasi.
- Memanggil API preload yang diizinkan.
- Tidak membuka database atau filesystem secara langsung.

## 4. Electron security baseline
Konfigurasi target:
- `nodeIntegration: false`
- `contextIsolation: true`
- `sandbox: true` jika kompatibel dengan kebutuhan runtime
- IPC allowlist dan validasi payload.
- Hindari menjalankan konten remote yang tidak dipercaya di renderer.

## 5. Suggested conceptual structure
Ini rancangan struktur, bukan struktur folder yang sudah ada:
```
src/
  main/
    app/
    database/
    ipc/
    sync/
  preload/
    index.js
    api/
  renderer/
    app/
    pages/
    components/
    styles/
  shared/
    contracts/
    schemas/
database/
  migrations/
docs/
```

## 6. Proposed data flow
Renderer -> preload API -> validated IPC -> main process service -> SQLite transaction.
Sync worker membaca outbox -> Supabase API -> menerima acknowledgement/revision -> memperbarui status sync lokal.

## 7. Sync Outbox baseline
Sync Outbox menggunakan lima status resmi sesuai D-028:
- `pending`: siap diproses.
- `processing`: sedang dikirim/diproses dengan lease aktif.
- `retry_wait`: menunggu jadwal retry setelah kegagalan sementara.
- `synced`: server mengonfirmasi dan ACK tersimpan lokal; status terminal.
- `blocked`: tidak dapat dilanjutkan otomatis dan memerlukan perbaikan atau resolusi eksplisit.

Transisi, lease recovery, klasifikasi error, exponential backoff dengan full jitter, penghormatan terhadap `Retry-After`, dan idempotency mengikuti spesifikasi pada `06-offline-and-sync-strategy.md`. Perubahan domain, activity event, dan outbox harus berada dalam satu transaksi SQLite. Ordering hybrid per-entity FIFO dengan dependency lintas entity, serta larangan coalescing pada v1, mengikuti D-029 dan `06-offline-and-sync-strategy.md`. Kebijakan cleanup synced masih terbuka.

## 8. Implementation cautions
- Native SQLite dependency harus diuji terhadap versi Electron dan proses rebuild.
- Jangan mengunci Vite, better-sqlite3, atau TypeScript sebelum proof-of-concept.
- Migrasi dari localStorage perlu backup, validasi, dan strategi rollback.
- Keputusan teknis baru harus dicatat di Decision Log dan dokumen terkait.


## 9. Domain and synchronization invariants (D-030, D-031)
- Cloud-synchronized, deletable domain entities use a generic account-scoped tombstone protocol. This does not apply indiscriminately to every database table; Activity Events remain append-only and Outbox rows remain transport records.
- Syncable entities carry server revisions. Mutation requests include `base_revision`; the server atomically accepts only a mutation based on the current revision. The first successful commit wins; device timestamps are not conflict authority.
- A stale mutation is rejected with the canonical server state/revision. The client reconciles local state transactionally and does not blindly retry or rebase the stale payload. Other devices converge through incremental sync when connected.
- Revision conflicts are distinct from transient network failures. They do not use `retry_wait`; they are recorded as blocked conflict outcomes and hold the affected entity stream/dependent operations pending reconciliation.
- Inbox is a system-defined workspace per account and the default destination for new Tasks. Custom Projects are optional.
- Every Task belongs to exactly one Project; every Label belongs to exactly one Project. Task-Label relations are optional and only valid within the same Project.
- Moving an active Task between Projects preserves its identity and task fields, detaches its old Labels without deleting those Label entities, and does not automatically attach/create destination Labels. Completed Tasks must be explicitly reopened before editing or moving.
- Project deletion semantics remain open and must be specified separately; tombstone support alone does not imply cascade deletion.

