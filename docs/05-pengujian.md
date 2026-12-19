# Hasil Pengujian Perangkat Lunak

Semua hasil di bawah berasal dari eksekusi aktual pada 16 Desember 2026 di lingkungan pengembangan (Linux x86_64, Node.js 22.23, Chromium 158 headless). Perintah dapat dijalankan ulang oleh kelompok.

## 1. Ringkasan

| Pemeriksaan                    | Perintah                        | Hasil                                                              |
| ------------------------------ | ------------------------------- | ------------------------------------------------------------------ |
| Unit test + integration test   | `npm run test`                  | 127 tes lulus di 6 berkas                                          |
| Type check                     | `npx tsc -b`                    | Tanpa galat                                                        |
| Lint                           | `npm run lint`                  | Tanpa galat dan peringatan                                         |
| Format                         | `npm run format:check`          | Semua berkas sesuai Prettier                                       |
| Production build               | `npm run build`                 | Berhasil; bundle utama ± 762 kB (225 kB gzip), dua worker terpisah |
| Pemeriksaan browser end-to-end | `scripts/browser-benchmark.cjs` | Semua langkah berhasil, tanpa galat atau peringatan di konsol      |

## 2. Unit test (Vitest)

Pemetaan daftar uji pada spesifikasi (bagian 22) ke berkas pengujian:

| Kasus uji                           | Berkas dan nama uji                                                                                                                                       |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Matriks 1 × 1, 2 × 2, 4 × 4         | `algorithms.test.ts` — "matriks 1 × 1", "matriks 2 × 2 (contoh manual)", "matriks 4 × 4" (untuk Standard, Strassen murni, dan hibrida)                    |
| Matriks bukan pangkat dua           | "matriks 3 × 3 (bukan pangkat dua)", matriks acak n = 5, 7, 31, 33, 100, 129                                                                              |
| Matriks persegi panjang             | "matriks persegi panjang 2 × 3 · 3 × 2", bentuk 3×70·70×3, 30×1000·1000×30, 1000×30·30×30, 1000×30·30×5, 1×40·40×17, 9×2·2×13                             |
| Matriks nol, identitas              | "matriks nol", "matriks identitas"                                                                                                                        |
| Nilai negatif dan desimal           | "nilai negatif dan desimal", "pengurangan matriks dengan nilai negatif dan desimal"                                                                       |
| Dimensi tidak kompatibel            | "dimensi tidak kompatibel ditolak" (algoritma dan transformasi), "penjumlahan menolak dimensi berbeda"                                                    |
| Input tidak valid                   | "input tidak valid (NaN) ditolak", "input tidak valid ditolak", "threshold tidak valid ditolak"                                                           |
| Penjumlahan, pengurangan, transpose | `matrixOperations.test.ts`                                                                                                                                |
| Zero-padding dan cropping           | "zero-padding mengisi nol di kanan dan bawah", "cropping mengembalikan blok kiri atas", "padding tidak bisa memperkecil, cropping tidak bisa memperbesar" |
| Pembagian/penggabungan kuadran      | "pembagian dan penggabungan kuadran bersifat invers"                                                                                                      |
| Standardisasi data                  | `data.test.ts` — "rata-rata dan simpangan baku sampel", "kolom Z memiliki rata-rata 0 dan simpangan baku 1"                                               |
| Varians nol                         | "fitur dengan varians nol dikeluarkan dan ditandai", "Class tanpa variasi pada sampel dikeluarkan dan ditandai"                                           |
| Pembentukan matriks korelasi        | `analysis.test.ts` — dibandingkan dengan rumus Pearson langsung; sifat simetris, diagonal 1, rentang [−1, 1]                                              |
| Transformasi data                   | "identitas menghasilkan Y = Z", "diagonal membobot kolom", "seleksi fitur mengurangi dimensi"                                                             |
| Kesamaan hasil kedua algoritma      | "kesamaan hasil Standard dan Strassen" (matriks acak dan persegi panjang), "korelasi data acak besar"                                                     |
| Struktur rekursi Strassen           | jumlah pemanggilan = (7^(k+1) − 1)/6 dan perkalian skalar = 7^k untuk n = 1 … 32; hibrida tetap 7 pemanggilan di atas threshold                           |
| Contoh manual                       | "2 × 2: M1..M7 sesuai perhitungan tangan" (M1..M7 = 65, 35, −2, 8, 24, 22, −30)                                                                           |
| Parser CSV                          | struktur kolom, kolom hilang, nilai kosong/teks/Infinity/Class tidak valid dicatat, duplikat, kolom tambahan                                              |
| Sampling                            | seed yang sama → sampel sama, proporsi fraud pada sampling berstrata, alokasi berjumlah tepat m                                                           |
| Protokol pengukuran                 | warm-up, batch, urutan bergantian, kalibrasi batch di bawah resolusi timer (jam tiruan 0,1 ms)                                                            |
| Validasi numerik                    | toleransi absolut + relatif, dimensi berbeda, galat relatif hanya pada elemen > atol                                                                      |

Contoh "hasil yang diketahui" dihitung tangan secara independen, misalnya [1 2; 3 4] · [5 6; 7 8] = [19 22; 43 50].

## 3. Integration test (Vitest + Testing Library, jsdom)

`tests/integration.test.tsx` (10 uji):

| Fitur               | Uji                                                                                                       |
| ------------------- | --------------------------------------------------------------------------------------------------------- |
| Navigasi            | Keempat halaman tampil melalui routing hash; rute tidak dikenal kembali ke Studi Kasus                    |
| Pemilihan algoritma | AlgorithmSelect mengganti pilihan                                                                         |
| Input size          | SizeSelector menolak n = 2.000 (> 1.024) dengan pesan galat, menerima daftar "96, 48" lalu mengurutkannya |
| Tabel running time  | Satu baris per ukuran, status Valid, detail baris (pemanggilan rekursif) muncul saat diklik               |
| Ekspor CSV          | CSV dapat diparse ulang dengan Papa Parse; jumlah kolom konsisten; median sama dengan data                |
| Heatmap             | Sel fitur bervarians nol diarsir dan diberi keterangan "tidak terdefinisi"                                |
| Grafik              | Tombol skala Linear ↔ Log-log berfungsi                                                                   |
| Pembatalan (state)  | Baris yang sudah selesai tetap ada; pesan dari eksekusi lama diabaikan                                    |
| Persistensi         | Hasil tersimpan di localStorage; eksekusi yang terputus dimuat sebagai "dibatalkan"                       |

## 4. Pemeriksaan browser end-to-end (Chromium)

Dijalankan dengan `scripts/browser-benchmark.cjs` terhadap hasil `npm run build` yang disajikan `npm run preview`. Log lengkap: `results/browser-run.log`.

| Fitur             | Hasil                                                                                                                                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Upload dataset    | `creditcard.csv` penuh (143,8 MB) terbaca di Web Worker dalam 2.317,6 ms menurut aplikasi pada run final (2.950 ms bila diukur dari skrip uji, termasuk unggah berkas); ringkasan sesuai pemindaian independen |
| Web Worker        | Ketiga mode eksperimen berjalan di worker; antarmuka tetap responsif (progres diperbarui)                                                                                                                      |
| Pembatalan        | Benchmark persegi dibatalkan setelah 4 detik: "Eksperimen dibatalkan. 12 ukuran yang sudah selesai tetap ditampilkan."; tombol Jalankan aktif kembali                                                          |
| Tabel dan grafik  | Tampil untuk ketiga mode                                                                                                                                                                                       |
| Ekspor            | Berkas CSV dan JSON di `results/` diunduh melalui tombol "Unduh CSV" dan "Unduh JSON lengkap"                                                                                                                  |
| Responsive layout | Viewport 390 × 844: tidak ada scroll horizontal pada keempat halaman (lebar dokumen = lebar layar)                                                                                                             |
| Konsol            | Tidak ada galat atau peringatan                                                                                                                                                                                |

## 5. Masalah yang ditemukan dan diperbaiki selama pengujian

| Temuan                                                                                                         | Perbaikan                                                                                          |
| -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Toleransi awal (berbasis epsilon mesin) gagal pada n = 1.024 (galat 1,85·10⁻¹¹)                                | Toleransi diskalakan dengan nilai terbesar hasil: atol = 10⁻⁹·max(1, max\|C\|), rtol = 10⁻⁹        |
| Kalibrasi batch dari satu eksekusi warm-up memberi median 0 ms untuk n = 2                                     | Batch dinaikkan bertahap sampai satu batch terukur ≥ 5 ms; uji dengan jam tiruan beresolusi 0,1 ms |
| Galat relatif maksimum bernilai ≈ 2 pada korelasi m = 284.807 karena elemen ≈ 0                                | Galat relatif hanya dihitung pada elemen > atol; elemen ≈ 0 dinilai dengan galat absolut           |
| Pemilihan blok berbasis estimasi biaya memilih t = 2 (1.125 blok) untuk m = 10                                 | Aturan blok diganti: t = pangkat dua terkecil ≥ dimensi terkecil                                   |
| Kelas CSS kustom menimpa utility Tailwind (jarak judul hilang, warna tautan navigasi salah)                    | Gaya kustom dipindah ke cascade layer `base`/`components`                                          |
| Tampilan: kolom Validasi tersembunyi karena label ukuran efektif terlalu panjang, "−0,000" pada tabel korelasi | Label dipersingkat (detail padding di baris rinci), nol negatif ditampilkan sebagai 0              |

## 6. Yang belum diuji

- Browser selain Chromium (Firefox, Safari) dan perangkat ponsel fisik.
- Pengujian otomatis unggah berkas di jsdom (Web Worker tidak tersedia di jsdom); unggah diuji di Chromium.
- Kinerja di laptop anggota kelompok.
