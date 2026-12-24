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

## 3. Retry and idempotency
- Retry harus memiliki backoff dan batas/aturan yang terdokumentasi.
- Operasi yang dikirim ulang tidak boleh menggandakan efek di server.
- Error sementara dibedakan dari error permanen yang perlu intervensi pengguna.
- Outbox harus dapat dipulihkan setelah aplikasi crash.

## 4. Conflict resolution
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
- Batas retry, backoff, dan telemetry.
- Behavior ketika akun logout atau sesi kedaluwarsa saat offline.
