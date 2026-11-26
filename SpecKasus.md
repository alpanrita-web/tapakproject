# spec.md — AlurKasus: Papan Alur Proyek & Case Method Kelas

## 1. Ringkasan Aplikasi
**AlurKasus** adalah aplikasi web berbasis browser (*client-side*) untuk mengelola dan memantau alur pembelajaran berbasis proyek (*Project-Based Learning*) dan *Case Method* di kelas maupun perkuliahan. Aplikasi memandu kelompok peserta didik bekerja secara bertahap sekaligus memudahkan pendidik memantau progres tiap kelompok, pembagian peran, bukti kerja, dan catatan umpan balik.

## 2. Pengguna & Alur Utama
* **Pendidik (Dosen / Guru):** membuat skenario kasus atau proyek, menetapkan tahapan wajib, memantau progres seluruh kelompok dalam satu papan, memberi catatan umpan balik tiap tahap, dan mengekspor rekapitulasi kemajuan kelas.
* **Kelompok Peserta Didik:** memilih kelompok, mencatat pembagian peran anggota, mengisi hasil kerja pada setiap tahap alur kasus, menandai status tahap, dan mengunduh ringkasan laporan kelompok.

## 3. Kebutuhan Fungsional (*Functional Requirements*)

### FR-01: Manajemen Proyek / Studi Kasus Kelas
* Pengguna dapat membuat, mengedit, dan memilih proyek atau studi kasus aktif (judul kasus/proyek, mata kuliah/mata pelajaran, deskripsi pemicu masalah, target luaran, dan tenggat waktu).
* Menyediakan **dataset contoh bawaan** (misalnya 1 studi kasus kelas lengkap dengan 4 kelompok dan progres berbeda) agar aplikasi langsung terlihat hidup saat pertama kali dibuka.

### FR-02: Tahapan Alur Kerja (*Workflow Stages*) Terstruktur
* Setiap proyek/kasus memiliki tahapan berurutan yang dapat disesuaikan (dengan template bawaan 5 tahap *Case Method / PjBL*):
  1. **Identifikasi & Analisis Masalah** (rumusan masalah utama, fakta kunci dari kasus).
  2. **Pembagian Peran & Rencana Kerja** (daftar anggota, tugas masing-masing, jadwal kerja).
  3. **Eksplorasi Data & Referensi** (sumber rujukan, hasil observasi/wawancara/studi literatur).
  4. **Perumusan Solusi / Rancangan Produk** (alternatif solusi, alasan pemilihan, rancangan tindakan/karya).
  5. **Presentasi & Refleksi Akhir** (ringkasan paparan, kendala yang dihadapi, refleksi pembelajaran).
* Pendidik dapat menambah, mengubah nama/panduan, atau mengurutkan ulang tahapan sesuai kebutuhan kelas.

### FR-03: Manajemen Kelompok & Pembagian Peran
* Pengguna dapat menambah/mengedit kelompok (nama kelompok, daftar nama anggota beserta peran masing-masing seperti *Ketua*, *Pencari Data*, *Analis*, *Penyusun Laporan*).
* Setiap tahap pada tiap kelompok memiliki status:
  * `Belum Mulai`
  * `Sedang Dikerjakan`
  * `Perlu Revisi`
  * `Selesai`

### FR-04: Papan Kanvas Progres & Lembar Kerja Kelompok
* **Tampilan Papan Matriks / Kanban Kelompok:** menampilkan seluruh kelompok beserta indikator progres persentase (`0%–100%`), status tiap tahap dengan kode warna yang jelas, serta peringatan jika ada tahap berstatus `Perlu Revisi`.
* **Panel Detail Kerja Tahap:** saat mengklik suatu tahap pada kelompok tertentu, pengguna dapat mengisi/mengedit:
  * Ringkasan hasil kerja kelompok pada tahap tersebut.
  * Tautan bukti kerja / referensi (opsional).
  * Ubah status tahap (`Belum Mulai`, `Sedang Dikerjakan`, `Perlu Revisi`, `Selesai`).
  * **Catatan Umpan Balik Pendidik:** kolom khusus bagi dosen/guru untuk menulis masukan atau arahan perbaikan pada tahap tersebut.

### FR-05: Filter, Pencarian & Ringkasan Kelas
* Kartu ringkasan di bagian atas: Total Kelompok, Rata-rata Progres Kelas (%), Jumlah Tahap Selesai, dan Jumlah Tahap Perlu Revisi.
* Filter cepat untuk menampilkan semua kelompok atau menyaring kelompok yang memiliki tahap `Perlu Revisi` / `Belum Mulai`.

### FR-06: Penyimpanan Lokal, Impor/Ekspor & Cetak
* **Auto-save ke `localStorage`:** seluruh perubahan proyek, kelompok, isi tahap, dan umpan balik tersimpan otomatis di browser pengguna.
* **Ekspor & Impor JSON (Cadangan Proyek):** pengguna dapat mengekspor seluruh data proyek ke berkas `.json` untuk dipindahkan ke perangkat lain atau diimpor kembali.
* **Ekspor Rekap CSV:** mengunduh tabel rekapitulasi progres seluruh kelompok (nama kelompok, anggota, status tiap tahap, persentase progres, ringkasan umpan balik) dalam format `.csv`.
* **Mode Cetak / Simpan PDF (`@media print`):** mencetak ringkasan progres kelas atau lembar laporan per kelompok dengan tata letak bersih.

## 4. Kebutuhan Non-Fungsional & Arsitektur Teknis
* **Tumpukan teknologi:** React + TypeScript + Vite + Tailwind CSS + ikon Lucide (`lucide-react`).
* **Struktur modular:** pisahkan secara rapi antara `types/` (model data proyek, tahap, kelompok, progres), `data/` (dataset contoh bawaan), `utils/` (kalkulasi progres, storage, ekspor CSV/JSON), dan `components/` (panel proyek, papan matriks/kanban kelompok, modal/drawer lembar kerja tahap, kartu ringkasan).
* **Antarmuka Bahasa Indonesia:** seluruh label, tombol, panduan tahap, dan pesan konfirmasi menggunakan bahasa Indonesia yang jelas, bersih, dan ramah digunakan di layar laptop maupun proyektor kelas.