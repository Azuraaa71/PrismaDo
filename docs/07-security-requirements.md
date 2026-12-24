# Security Requirements

**Status:** baseline arsitektur keamanan telah disepakati sebagai arah; detail implementasi perlu ditinjau.

## 1. Electron boundary
- Renderer tidak diberi akses Node.js langsung.
- Gunakan `contextIsolation: true` dan `nodeIntegration: false`.
- Aktifkan sandbox bila kompatibel.
- Preload hanya mengekspos API minimum yang diperlukan.
- Validasi semua input IPC di main process.
- Jangan menerima perintah IPC arbitrer dari renderer.

## 2. Supabase
- Gunakan publishable/anon key yang memang dirancang untuk klien, bersama Row Level Security (RLS).
- Jangan pernah menyertakan service-role key atau secret key di binary desktop.
- RLS harus memastikan pengguna hanya mengakses data yang berhak diakses.
- Kebijakan tabel, fungsi, dan storage harus diuji dengan role pengguna berbeda.

## 3. Session and secrets
- Token sesi tidak boleh disimpan sebagai plaintext biasa jika dapat dihindari.
- Gunakan OS credential storage melalui mekanisme seperti Electron `safeStorage` untuk material sensitif yang perlu disimpan lokal.
- Tangani logout, token expiry, dan pemulihan sesi secara eksplisit.
- Jangan mencatat token, secret, atau isi sensitif ke log.

## 4. Threat-model work still required
- XSS/renderer compromise.
- IPC abuse.
- Local database exposure dan backup leakage.
- Device theft dan OS account compromise.
- Token theft/session replay.
- Supply-chain/native dependency risk.
- Account deletion dan data export.
- Update/signing pipeline.

Security review dan threat model formal belum dilakukan. Jangan menandai requirement keamanan sebagai Implemented tanpa pengujian.
