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
| D-008 | Archive halaman terpisah | Lifecycle detail masih terbuka |
| D-009 | Task Detail berupa modal |  |
| D-010 | Create Task berupa halaman/form penuh |  |
| D-011 | Calendar default week view |  |
| D-012 | Karakter visual balanced | Detail design tokens belum diputuskan |
| D-013 | Electron sebagai desktop runtime | Arah stack yang disepakati |
| D-014 | Supabase sebagai cloud backend | Auth/Postgres; kebijakan final perlu dirinci |

## Proposed architecture decisions
| ID | Rancangan | Status/Catatan |
|---|---|---|
| P-001 | SQLite sebagai local database | Proposed; validasi library dan migrasi |
| P-002 | Transactional outbox untuk sync | Proposed |
| P-003 | Append-only activity event log | Rekomendasi desain untuk memenuhi permanent history |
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
3. Ubah status keputusan lama menjadi Superseded (jangan hapus).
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
