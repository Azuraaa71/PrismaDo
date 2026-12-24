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
- Kebijakan retensi konkret dan jadwal cleanup record `synced`.
- Ordering/dependency operasi untuk entity yang sama (misalnya create sebelum update/delete), termasuk apakah operasi tertentu boleh dikoaleskan.
- Telemetry dan observability sync.
- Behavior ketika akun logout atau sesi kedaluwarsa saat offline.
