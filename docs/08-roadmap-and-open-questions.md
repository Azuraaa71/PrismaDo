# Roadmap & Open Questions

## 1. Suggested phases
Urutan berikut adalah rekomendasi kerja, belum menjadi jadwal atau komitmen rilis.

### Phase 0 — Foundation
- Verifikasi kondisi repository dan toolchain lokal.
- Bootstrap Electron dengan batas main/preload/renderer yang aman.
- Proof-of-concept SQLite dan migrasi schema.
- Tentukan build/dev workflow.
- Buat smoke test dan dokumentasi cara menjalankan aplikasi.

### Phase 1 — Core local productivity
- Migrasi task dan label dari localStorage ke SQLite.
- Pertahankan perilaku inti dashboard.
- Implementasi create/edit/detail task.
- Calendar week view.
- Archive dengan lifecycle active/completed yang telah disepakati.
- Activity event log.

### Phase 2 — Account and cloud sync
- Supabase Auth.
- RLS dan skema cloud.
- Transactional outbox.
- Retry, idempotency, revision, dan conflict handling.
- Status sync yang terlihat di UI.

### Phase 3 — Hardening and expansion
- Backup/restore, import/export.
- Security review, test coverage, packaging, signing, update strategy.
- Project Management dan Notes hanya setelah prioritas dan requirement disepakati.

## 2. Open questions — product
- Batas MVP final dan definisi selesai.
- Task fields tambahan: subtasks, recurrence, reminders, attachments.
- Detail tambahan task seperti subtasks, recurrence, reminders, dan attachments.
- Calendar views selain week.
- Search, filters, sorting, bulk actions.
- Account lifecycle: logout, account deletion, export.

## 3. Open questions — technical
- Renderer framework atau tetap vanilla.
- Bundler/build tool final.
- SQLite library dan strategi native rebuild.
- TypeScript migration scope.
- Schema SQL final dan ID strategy.
- Sync protocol, conflict UX, realtime vs polling.
- Automated test framework dan release/update pipeline.

## 4. Gate sebelum implementasi besar
Jangan memulai implementasi sinkronisasi penuh sebelum ownership, revision, deletion/tombstone semantics, ordering/dependency operasi, dan conflict resolution ditetapkan. Lifecycle Archive telah disepakati; implementasinya tetap bergantung pada kesiapan model data dan migration.
