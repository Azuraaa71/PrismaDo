# UI/UX Guidelines

## 1. Arah visual
**Approved:** karakter visual keseluruhan diarahkan seimbang (balanced). Ini berarti desain tidak terlalu minimal/dingin dan tidak terlalu dekoratif/ramai.

Detail visual final seperti palet warna, tipografi, spacing scale, radius, elevation, icon set, motion, dan komponen belum disahkan (**Proposed/Open**).

## 2. Prinsip interaksi yang disepakati
- Task Detail dibuka dalam modal.
- Create Task menggunakan halaman/form penuh.
- Calendar dibuka pada week view secara default.
- Archive memiliki halaman tersendiri.
- Project Management dan Notes tidak menjadi bagian dari tahap awal.

## 3. Semantik visual prioritas yang disepakati
Priority harus selalu menampilkan kode dan warna, bukan warna saja:
- P1 Critical: merah `#DC2626`.
- P2 Medium: kuning `#EAB308`.
- P3 Low: biru `#2563EB`.
- P4 Lowest: putih `#FFFFFF`.

Warna dan kode bersifat tetap/tidak dapat dikustomisasi. Pastikan P4 tetap terbaca pada light/dark theme dengan treatment kontras di sekeliling indikator, tanpa mengubah warna semantik putihnya.

## 4. Prinsip UX target
- Berikan feedback jelas setelah create/update/delete.
- Jangan mengandalkan warna saja untuk menyampaikan status.
- Tampilkan status offline dan sync secara eksplisit.
- Sediakan empty state yang menjelaskan tindakan berikutnya.
- Validasi form dekat dengan field terkait.
- Hindari kehilangan input ketika modal/halaman tertutup secara tidak sengaja.
- Dialog konfirmasi digunakan untuk aksi destruktif atau sulit dipulihkan.

Prinsip pada bagian ini adalah panduan desain yang diusulkan dan perlu disetujui saat spesifikasi UI dibuat.

## 5. Spesifikasi yang masih diperlukan
- Design tokens: color, typography, spacing, radius, shadow.
- Layout desktop: ukuran minimum window, responsive breakpoints, sidebar behavior.
- Komponen: button, input, select, modal, toast, dropdown, calendar cell, task card.
- Aksesibilitas: keyboard navigation, focus management, contrast, screen reader labels.
- Motion dan reduced-motion behavior.
- Screenshot/wireframe per halaman dan state.
