# Checklist Rubrik dan Audit Akhir

Status per 16 Desember 2026. Tanda ✓ berarti sudah dikerjakan dan diperiksa; ☐ berarti masih harus dilakukan kelompok. Penilaian akhir tetap kewenangan dosen.

## 1. Rubrik penilaian resmi

| Komponen (bobot)                       | Bukti di proyek                                                                                                                                   | Status |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Implementasi algoritma iteratif (25%)  | `src/algorithms/standard.ts` (tiga perulangan, urutan i-k-j), pseudocode + flowchart di halaman Dokumentasi, unit test hasil diketahui            | ✓      |
| Implementasi algoritma rekursif (25%)  | `src/algorithms/strassen.ts` (7 perkalian rekursif, base case n = 1, padding, crop, blok), jumlah pemanggilan rekursif diuji, contoh manual M1–M7 | ✓      |
| Penggunaan berbagai ukuran input (15%) | n = 1 … 1.024 (14 ukuran), m = 10 … 284.807 (12 ukuran) pada korelasi dan transformasi, hasil di `results/`                                       | ✓      |
| Grafik running time (10%)              | Line chart dengan judul, sumbu, satuan ms, legenda, tooltip, marker dan pola garis berbeda, skala linear/log-log                                  | ✓      |
| Analisis perbandingan (15%)            | Halaman Analisis + `docs/06-hasil-benchmark.md`: Master Theorem, rasio penggandaan, kemiringan log-log, hitung operasi, crossover, keterbatasan   | ✓      |
| Kualitas presentasi (10%)              | Laporan, slide, dan presentasi oleh kelompok                                                                                                      | ☐      |

## 2. Lima fitur wajib aplikasi

| Fitur                  | Realisasi                                                                                               | Diuji                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| 1. Antarmuka utama     | Header: nama, subjudul, kelompok, kelas, mata kuliah; navigasi 4 halaman; Studi Kasus                   | ✓ integration test navigasi             |
| 2. Pilih algoritma     | Iteratif, Rekursif, Bandingkan keduanya                                                                 | ✓ integration test AlgorithmSelect      |
| 3. Input size          | n, m, pilihan fitur p, pengulangan, warm-up, seed, beberapa ukuran sekaligus, validasi rentang          | ✓ integration test SizeSelector         |
| 4. Tabel running time  | Ukuran, dimensi, ukuran efektif, waktu iteratif dan Strassen (ms), selisih, speedup, tercepat, validasi | ✓ integration test ResultsTable         |
| 5. Grafik running time | Recharts line chart dari data aktual                                                                    | ✓ integration test + pemeriksaan visual |

## 3. Tujuh komponen laporan (PDF)

| Komponen                                  | Lokasi di draf laporan | Status                                                              |
| ----------------------------------------- | ---------------------- | ------------------------------------------------------------------- |
| Judul berisi masalah dan algoritma        | Halaman sampul         | ✓                                                                   |
| Nama anggota                              | Halaman sampul         | ✓                                                                   |
| Deskripsi studi kasus                     | 1.2, 3.1–3.6           | ✓                                                                   |
| Deskripsi algoritma iteratif dan rekursif | 2.4–2.6, 3.8–3.9       | ✓                                                                   |
| Grafik perbandingan running time          | 4.7                    | ✓ (dari hasil uji pengembangan; ganti dengan hasil laptop kelompok) |
| Analisis perbandingan                     | 4.8–4.12               | ✓                                                                   |
| Referensi                                 | Daftar Pustaka (IEEE)  | ✓                                                                   |

Draf laporan lengkap ada di Claude Doc: https://claude.ai/artifact/Kb7uQiJkvgZ1pXV9nbRaFE. Ekspor ke PDF setelah identitas institusi dan hasil benchmark laptop kelompok dilengkapi.

## 4. Audit fungsional

| Pemeriksaan                         | Hasil                                                                         |
| ----------------------------------- | ----------------------------------------------------------------------------- |
| Antarmuka utama tersedia            | ✓                                                                             |
| Algoritma iteratif dapat dijalankan | ✓ (pilihan Iteratif saja juga tersedia)                                       |
| Algoritma Strassen dapat dijalankan | ✓                                                                             |
| Input size dapat diubah             | ✓                                                                             |
| Dataset dapat diproses              | ✓ 284.807 baris dalam sekitar 2–3 detik di Chromium                           |
| Matriks korelasi dapat dihitung     | ✓ simetris, diagonal 1, nilai dalam [−1, 1] (diuji)                           |
| Transformasi data dapat dijalankan  | ✓ identitas, diagonal, seleksi fitur                                          |
| Running time diukur aktual          | ✓ `performance.now()` di Web Worker                                           |
| Tabel dan grafik berfungsi          | ✓                                                                             |
| Validasi hasil berfungsi            | ✓ semua baris hasil uji berstatus Valid                                       |
| Pembatalan eksperimen               | ✓ diuji di Chromium; baris yang sudah selesai tetap tampil                    |
| Ekspor CSV dan JSON                 | ✓ berkas di `results/` diunduh melalui tombol aplikasi                        |
| Tampilan ponsel 390 px              | ✓ tidak ada scroll horizontal halaman; tabel lebar bergulir di dalam wadahnya |

## 5. Audit desain

| Pemeriksaan                                             | Hasil                                                     |
| ------------------------------------------------------- | --------------------------------------------------------- |
| Tidak menyerupai template SaaS                          | ✓ bagian dipisah garis, tanpa kartu statistik, tanpa hero |
| Tanpa gradient dekoratif                                | ✓ satu-satunya gradasi = legenda skala heatmap            |
| Tidak ada kartu bersarang                               | ✓                                                         |
| Tipografi konsisten (IBM Plex Sans/Mono)                | ✓                                                         |
| Warna fungsional (hijau = iteratif, tembaga = Strassen) | ✓                                                         |
| Kontras teks ≥ 4,5:1                                    | ✓ lihat `docs/04-design-system.md`                        |
| Navigasi jelas, fokus keyboard terlihat                 | ✓                                                         |
| Responsif                                               | ✓                                                         |

## 6. Audit akademik

| Pemeriksaan                                           | Hasil                                                                                                  |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Tema sesuai kelompok 52                               | ✓                                                                                                      |
| Dataset sesuai lembar kelompok (Kaggle mlg-ulb)       | ✓                                                                                                      |
| Algoritma rekursif = Strassen (bukan D&C 8 perkalian) | ✓                                                                                                      |
| Kompleksitas sesuai teori dan dikonfirmasi empiris    | ✓ rasio penggandaan Strassen ± 7, Standard ± 8                                                         |
| Domain perbankan & transaksi                          | ✓                                                                                                      |
| Hasil pengujian tidak fiktif                          | ✓ semua angka berasal dari `results/*.json`                                                            |
| Referensi dapat diverifikasi                          | ✓ judul, penulis, tahun, DOI/URL diperiksa                                                             |
| Kesimpulan didukung data                              | ✓                                                                                                      |
| Nama dan NIM terbaru                                  | ✓ Salmin Zakki Bisyir 103012530037, Dennis Hernian Majid 103012500115, Muhamad Sahruwardi 103012500194 |

## 7. Yang masih harus dilakukan kelompok

- ☐ Konfirmasi ejaan nama "Zakki" (prompt bagian 25 menulis "Zakky").
- ☐ Jalankan ulang eksperimen di laptop sendiri, unduh CSV/JSON, lalu ganti tabel dan grafik di laporan dengan hasil tersebut beserta spesifikasi laptop (CPU, RAM, OS, versi browser).
- ☐ Ambil screenshot aplikasi di laptop sendiri untuk bagian 4.1 laporan (screenshot dari lingkungan pengembangan ada di `results/screenshots/`).
- ☐ Lengkapi identitas institusi, program studi, fakultas, dan logo pada sampul bila diwajibkan.
- ☐ Bila ingin dipublikasikan: buat repository Git, push, dan aktifkan GitHub Pages / Netlify / Vercel. Aplikasi belum di-deploy.
- ☐ Ikuti aturan dosen mengenai penggunaan AI dan cantumkan pernyataannya bila diminta.
