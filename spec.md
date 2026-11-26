# Spesifikasi Teknis Tapak Project

## Gambaran umum

Tapak Project adalah aplikasi web sisi klien untuk memantau progres tugas Project-Based Learning (PjBL) mahasiswa. Aplikasi menggunakan HTML5, Tailwind CSS melalui CDN, Font Awesome 6, dan JavaScript ES6+ tanpa dependensi npm; jalankan `index.html` melalui Live Server.

## Struktur berkas

- `index.html`: antarmuka papan proyek, statistik, filter, modal tambah/ubah proyek, serta kontrol impor dan ekspor.
- `style.css`: komponen visual khusus, transisi, tampilan responsif, dan scrollbar.
- `app.js`: model data, kompatibilitas penyimpanan, kalkulasi, rendering, dan ekspor/impor.

## Penyimpanan dan kompatibilitas data

Data disimpan sebagai array JSON pada `localStorage` dengan kunci `tapak_project_data_v1`. Setiap objek proyek mendukung `id`, `studentName`, `courseClass`, `projectTitle`, `deadline`, `evidenceUrl`, `lecturerNote`, dan `milestones`. Properti lama yang tidak dikenal dipertahankan saat normalisasi.

Setiap tahap memiliki `text`, `done`, `weight`, dan `rubricLevel`. Bobot yang tidak tersedia atau tidak lengkap diisi merata; bobot valid dinormalisasi agar berjumlah 100%. Level rubrik yang tidak tersedia mengikuti status tahap: tahap selesai mendapat level 4 dan tahap lain level 0. Level rubrik yang valid selalu berada pada rentang 0–4.

## Kalkulasi penilaian

Skor rubrik dihitung sebagai jumlah `weight × rubricLevel ÷ 4` untuk tahap yang ditandai selesai, dibulatkan ke bilangan bulat pada skala 0–100. Dengan demikian, perubahan level rubrik maupun status selesai langsung memengaruhi skor. Predikat: 86–100 *Sangat Baik*, 76–85 *Baik*, 61–75 *Cukup*, dan 0–60 *Perlu Bimbingan*. Progres proyek dihitung dari jumlah bobot tahap yang ditandai selesai.

Statistik pendampingan menghitung proyek dengan predikat *Perlu Bimbingan* atau tenggat yang terlewati ketika progres belum 100%. Filter dan statistik diperbarui ketika proyek atau tahap berubah.

## Tautan bukti kerja dan keamanan

Tautan bukti kerja hanya dapat dibuka jika URL valid menggunakan protokol `http:` atau `https:`. Tautan dibuka dengan `target="_blank"` dan `rel="noopener noreferrer"`. Nilai yang berasal dari pengguna ditampilkan melalui `textContent` atau properti DOM yang aman, bukan sebagai HTML.

## Ekspor dan pemulihan

Ekspor CSV mencakup identitas proyek, progres, skor dan predikat rubrik, tautan bukti kerja, catatan dosen, dan data tiap tahap. Berkas menggunakan BOM UTF-8, pemisah koma, kutip ganda yang di-escape, dan perlindungan terhadap formula spreadsheet. Cadangan JSON dapat diunduh dan dipulihkan melalui kontrol antarmuka; pemulihan meminta konfirmasi sebelum mengganti data yang tersimpan.
