# Analisis Kebutuhan dan Requirement Traceability Matrix

Proyek: **Matrix Lab** — Tugas Besar Analisis Kompleksitas Algoritma, Kelompok 52 (IF-49-11, kode dosen OAS), Semester Ganjil 2026/2027.

| No. | Nama                 | NIM          |
| --- | -------------------- | ------------ |
| 1   | Salmin Zakki Bisyir  | 103012530037 |
| 2   | Dennis Hernian Majid | 103012500115 |
| 3   | Muhamad Sahruwardi   | 103012500194 |

## 1. Sumber kebutuhan

| Kode | Sumber                                   | Isi yang dipakai                                                                                               |
| ---- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| PDF  | `_AKA__Deskripsi_Tugas_Besar 2627_1.pdf` | Deskripsi tugas (5 butir), penulisan laporan (7 komponen), application requirement (5 fitur), rubrik penilaian |
| XLS  | Screenshot Excel baris kelompok 52       | Tema, kompleksitas, domain, dataset, deskripsi kasus, kelas, kode dosen                                        |
| PRM  | Prompt proyek dari kelompok              | Identitas anggota terkoreksi, stack, desain, metodologi benchmark, struktur laporan                            |

Catatan konflik yang ditemukan:

1. Identitas anggota pada screenshot Excel berbeda dengan prompt (NIM `1012500194`, `1012500115`, `10125037`, nama `salmin zakky bisyir`). Sesuai instruksi, dipakai identitas terkoreksi pada prompt bagian 3.
2. Prompt bagian 25 menulis "Salmin **Zakky** Bisyir", sedangkan bagian 3 dan 29 menulis "Salmin **Zakki** Bisyir". Dipakai **Zakki** (tabel identitas terkoreksi). Perlu dikonfirmasi oleh kelompok.
3. PDF memberi contoh ukuran masukan 1, 10, 20, …, 10000. Untuk perkalian matriks, ukuran 10000 × 10000 membutuhkan 800 MB per matriks (Float64) dan sekitar 10¹² operasi, sehingga tidak layak di browser. Ukuran masukan didefinisikan ulang secara eksplisit (bagian 3 dokumen ini).

## 2. Ringkasan kebutuhan

### 2.1 Kebutuhan fungsional (PDF: Application Requirement)

| ID  | Fitur wajib                             | Realisasi di Matrix Lab                                                                                                  |
| --- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| F1  | Antarmuka utama                         | Header berisi nama aplikasi, tema, identitas kelompok, navigasi 4 halaman; halaman Studi Kasus sebagai titik masuk       |
| F2  | Pilih iteratif / rekursif               | Pilihan "Iteratif — Standard", "Rekursif — Strassen", "Bandingkan keduanya" di halaman Eksperimen                        |
| F3  | Tentukan input size                     | Input n (matriks persegi), m (jumlah transaksi), pemilihan fitur p, daftar ukuran benchmark, jumlah pengulangan          |
| F4  | Tabel running time iteratif vs rekursif | Tabel: ukuran, dimensi, ukuran efektif, waktu iteratif, waktu Strassen, selisih, speedup, tercepat, status validasi (ms) |
| F5  | Grafik running time                     | Line chart Recharts, sumbu X ukuran input, sumbu Y ms, skala linear/log, legenda, tooltip, marker berbeda                |

### 2.2 Kebutuhan studi kasus (XLS + PRM)

| ID  | Kebutuhan                                                 | Realisasi                                                          |
| --- | --------------------------------------------------------- | ------------------------------------------------------------------ |
| K1  | Matriks fitur X (m × p) dari creditcard.csv               | Upload CSV lokal, validasi kolom, pemilihan fitur dan jumlah baris |
| K2  | Standardisasi Z-score dengan simpangan baku sampel        | `src/data/preprocessing.ts`                                        |
| K3  | Matriks korelasi R = Zᵀ·Z / (m − 1)                       | `src/analysis/correlation.ts`, dihitung dengan kedua algoritma     |
| K4  | Transformasi Y = Z·W (identitas, diagonal, seleksi fitur) | `src/analysis/transformation.ts`                                   |
| K5  | Validasi hasil numerik kedua algoritma                    | `src/benchmark/validation.ts` (atol + rtol, max abs/rel error)     |
| K6  | Benchmark matriks persegi (data sintetis berlabel)        | `src/benchmark/matrixGenerator.ts` dengan seed tetap               |

## 3. Definisi ukuran masukan

| Simbol | Arti                                                    | Dipakai pada                          |
| ------ | ------------------------------------------------------- | ------------------------------------- |
| n      | Ukuran matriks persegi n × n                            | Mode benchmark matriks persegi        |
| m      | Jumlah transaksi (baris)                                | Mode korelasi dan transformasi        |
| p      | Jumlah fitur terpilih (kolom)                           | Mode korelasi dan transformasi        |
| q      | Jumlah kolom matriks transformasi W                     | Mode transformasi                     |
| n′     | Ukuran efektif setelah zero-padding ke pangkat dua      | Strassen pada matriks persegi         |
| t      | Ukuran blok persegi (pangkat dua) pada Strassen berblok | Strassen pada matriks persegi panjang |

Untuk Zᵀ·Z (p × m dikali m × p) dengan m jauh lebih besar dari p, padding ke matriks persegi m′ × m′ tidak layak (m = 5.000 → 8.192² × 8 byte ≈ 512 MB per matriks). Strassen diterapkan per blok t × t dan hasil blok dijumlahkan; strategi ini didokumentasikan dan diukur sebagai bagian dari biaya algoritma.

## 4. Requirement Traceability Matrix

| ID  | Ketentuan                                                          | Sumber                 | Implementasi (aplikasi / kode)                                   | Bagian laporan  | Verifikasi                                            |
| --- | ------------------------------------------------------------------ | ---------------------- | ---------------------------------------------------------------- | --------------- | ----------------------------------------------------- |
| R01 | Topik sesuai kelompok 52                                           | PDF D1, XLS            | Seluruh aplikasi (tema perkalian matriks, domain transaksi)      | Judul, Bab I    | Audit akademik                                        |
| R02 | Algoritma iteratif                                                 | PDF D2, XLS            | `algorithms/standard.ts` (tiga perulangan bersarang)             | 2.4, 3.8        | Unit test standard                                    |
| R03 | Algoritma rekursif                                                 | PDF D2, XLS            | `algorithms/strassen.ts` (7 perkalian rekursif, base case n = 1) | 2.6, 3.9        | Unit test strassen + hitung jumlah panggilan rekursif |
| R04 | Alasan pemilihan algoritma relevan dengan kasus                    | PDF D2                 | Halaman Dokumentasi                                              | 1.2, 3.5–3.6    | Review                                                |
| R05 | Aplikasi sederhana (website)                                       | PDF D3                 | React + Vite + TypeScript                                        | 3.7, 4.1        | `npm run build`                                       |
| R06 | Kelas kompleksitas waktu                                           | PDF D4                 | Halaman Analisis (Master Theorem)                                | 3.10            | Review                                                |
| R07 | Running time berbagai ukuran masukan                               | PDF D4, rubrik 15%     | Benchmark persegi n ∈ {1 … 512}, korelasi m ∈ {10 … 5.000+}      | 3.11, 4.6       | Hasil benchmark tersimpan di `results/`               |
| R08 | Grafik running time                                                | PDF D4, F5, rubrik 10% | `components/charts/RunningTimeChart.tsx`                         | 4.7             | Uji komponen + pemeriksaan visual                     |
| R09 | Analisis efisiensi                                                 | PDF D4–D5, rubrik 15%  | Halaman Analisis (estimasi kemiringan log-log)                   | 4.8–4.12        | Review                                                |
| R10 | Laporan 7 komponen                                                 | PDF Penulisan Laporan  | Dokumen laporan                                                  | Seluruh laporan | Checklist rubrik                                      |
| R11 | F1 Antarmuka utama                                                 | PDF AR1                | `components/layout/Header.tsx`, `pages/CaseStudy.tsx`            | 4.1             | Uji navigasi                                          |
| R12 | F2 Pilih algoritma                                                 | PDF AR2                | `components/forms/AlgorithmSelect.tsx`                           | 4.1             | Uji integrasi                                         |
| R13 | F3 Input size                                                      | PDF AR3                | `components/forms/SizeSelector.tsx`                              | 4.1             | Uji validasi input                                    |
| R14 | F4 Tabel running time                                              | PDF AR4                | `components/tables/ResultsTable.tsx`                             | 4.6             | Uji komponen                                          |
| R15 | F5 Grafik                                                          | PDF AR5                | `components/charts/RunningTimeChart.tsx`                         | 4.7             | Pemeriksaan visual                                    |
| R16 | Dataset Kaggle creditcard.csv                                      | XLS, PRM 7             | Upload CSV, validasi 31 kolom                                    | 3.1–3.2         | Uji parser                                            |
| R17 | Preprocessing tercatat, tanpa penghapusan diam-diam                | PRM 9                  | `data/preprocessing.ts` + log perubahan                          | 3.3, 4.2        | Unit test                                             |
| R18 | Korelasi Pearson via perkalian matriks                             | XLS, PRM 10            | `analysis/correlation.ts`                                        | 3.5, 4.3        | Unit test vs perhitungan langsung                     |
| R19 | Transformasi data                                                  | XLS, PRM 11            | `analysis/transformation.ts`                                     | 3.6, 4.4        | Unit test                                             |
| R20 | Validasi kesamaan hasil                                            | PRM 21                 | `benchmark/validation.ts`                                        | 3.13, 4.5       | Unit test                                             |
| R21 | Web Worker + pembatalan                                            | PRM 20                 | `workers/*.worker.ts`                                            | 3.7             | Pengujian di Chromium                                 |
| R22 | Protokol pengukuran (warm-up, ≥5 ulangan, seed, urutan bergantian) | PRM 19                 | `benchmark/benchmark.ts`                                         | 3.11            | Review kode + unit test statistik                     |
| R23 | Ekspor CSV hasil                                                   | PRM 16, 18             | `utils/csv.ts`                                                   | Lampiran        | Uji ekspor                                            |
| R24 | Desain orisinal (Scientific Research Workspace)                    | PRM 17                 | `styles/tokens.css`, `styles/global.css`                         | 3.7             | Audit desain                                          |
| R25 | Unit testing Vitest                                                | PRM 22                 | `tests/`                                                         | Lampiran        | `npm run test`                                        |
| R26 | README dan dokumentasi                                             | PRM 29                 | `README.md`, `docs/`                                             | Lampiran        | Review                                                |

## 5. Risiko dan mitigasi

| Risiko                                                                                    | Mitigasi                                                                                                               |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Strassen murni (base case 1) jauh lebih lambat dari Standard pada semua ukuran yang diuji | Dilaporkan apa adanya. Varian hibrida (threshold) disediakan terpisah dan diberi label jelas sebagai analisis tambahan |
| Resolusi `performance.now()` di browser dibatasi (≈0,1 ms tanpa cross-origin isolation)   | Eksekusi berulang dalam satu batch untuk ukuran kecil, waktu per eksekusi = total / jumlah batch                       |
| Dataset 150 MB berat untuk browser                                                        | Parsing bertahap (PapaParse streaming) di Web Worker, penyimpanan kolom Float64Array, pratinjau terbatas               |
| Fraud hanya 0,172% data                                                                   | Opsi sampling berstrata dengan seed tetap, jumlah fraud ditampilkan pada ringkasan sampel                              |
| Hasil benchmark bergantung perangkat                                                      | Spesifikasi lingkungan dicatat otomatis; kelompok dianjurkan mengulang benchmark di laptop sendiri                     |
