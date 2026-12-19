# Matrix Lab

Analisis Perkalian Matriks pada Data Transaksi Kartu Kredit.

Matrix Lab adalah aplikasi web untuk Tugas Besar mata kuliah Analisis Kompleksitas Algoritma. Aplikasi ini membandingkan dua algoritma perkalian matriks yang menyelesaikan masalah yang sama:

| Jenis    | Algoritma                                                               | Kompleksitas waktu (matriks n × n) |
| -------- | ----------------------------------------------------------------------- | ---------------------------------- |
| Iteratif | Standard Matrix Multiplication (tiga perulangan bersarang)              | Θ(n³)                              |
| Rekursif | Strassen Matrix Multiplication (Divide & Conquer, 7 perkalian rekursif) | Θ(n^log₂7) ≈ Θ(n^2,807)            |

Studi kasusnya adalah pembentukan matriks korelasi Pearson `R = Zᵀ·Z / (m − 1)` dan transformasi data `Y = Z·W` dari dataset Credit Card Fraud Detection. Running time diukur langsung di browser pengguna, ditampilkan dalam tabel dan grafik, lalu dianalisis terhadap kompleksitas teoretis.

Judul laporan: **Analisis Perbandingan Kompleksitas Algoritma Standard Matrix Multiplication dan Strassen pada Pembentukan Matriks Korelasi dan Transformasi Data Transaksi Kartu Kredit**.

## Identitas kelompok

- Mata kuliah: Analisis Kompleksitas Algoritma
- Semester: Ganjil 2026/2027
- Kelompok 52, kelas IF-49-11, kode dosen OAS
- Tema: Perkalian Matriks (Standar vs Divide & Conquer)
- Domain: Perbankan & Transaksi

| No. | Nama                 | NIM          |
| --- | -------------------- | ------------ |
| 1   | Salmin Zakki Bisyir  | 103012530037 |
| 2   | Dennis Hernian Majid | 103012500115 |
| 3   | Muhamad Sahruwardi   | 103012500194 |

## Studi kasus

Bank dan penerbit kartu kredit memproses sangat banyak transaksi. Dua operasi dasar dalam analisis data transaksi adalah:

1. **Matriks korelasi antar fitur.** Data X (m transaksi × p fitur) distandardisasi menjadi Z dengan Z-score, lalu `R = Zᵀ·Z / (m − 1)`. Operasi intinya adalah perkalian matriks p × m dengan m × p.
2. **Transformasi data.** `Y = Z·W`, dengan W matriks identitas (validasi), diagonal (pembobotan fitur), atau seleksi fitur (reduksi dimensi).

Kedua operasi dijalankan dengan Standard dan Strassen pada masukan yang identik. Hasilnya divalidasi satu sama lain sebelum running time dibandingkan.

Batasan: proyek ini tidak membangun model prediksi fraud. Korelasi antar fitur tidak menunjukkan hubungan sebab-akibat dan tidak membuktikan adanya fraud.

## Dataset dan sumber

- Nama: Credit Card Fraud Detection (ULB Machine Learning Group)
- Sumber: <https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud>
- Berkas: `creditcard.csv`
- Hasil pemeriksaan berkas aktual: 284.807 baris, 31 kolom (`Time`, `V1`–`V28`, `Amount`, `Class`), tidak ada sel kosong atau tidak valid, `Class` = 0 sebanyak 284.315 dan `Class` = 1 sebanyak 492 (0,173%), 1.081 baris duplikat persis (tidak dihapus, hanya dilaporkan).
- Dataset tidak memiliki kolom merchant, lokasi, atau jenis transaksi. Satu-satunya kategori adalah `Class` (0 = normal, 1 = fraud).

Rincian lengkap ada di [docs/02-dataset.md](docs/02-dataset.md).

## Technology stack

React 19, Vite, TypeScript, Tailwind CSS 4 + CSS kustom, Recharts, Papa Parse, Web Workers, Performance API (`performance.now()`), Vitest + Testing Library, ESLint, Prettier, npm. Matriks direpresentasikan sebagai `Float64Array` row-major untuk kedua algoritma. Ikon dari Lucide dipakai secukupnya. Font IBM Plex Sans dan IBM Plex Mono dibundel lewat `@fontsource`, sehingga aplikasi tidak memerlukan koneksi internet setelah dibuka.

Tidak ada backend, database, atau layanan berbayar. Semua komputasi berjalan di browser.

## Struktur folder

```text
matrix-lab/
├── public/                  favicon
├── src/
│   ├── algorithms/          standard.ts, strassen.ts, matrixOperations.ts
│   ├── data/                csvParser.ts, preprocessing.ts, sampling.ts, columns.ts, group.ts, references.ts
│   ├── analysis/            correlation.ts, transformation.ts, statistics.ts, complexity.ts, empirical.ts, strassenTrace.ts
│   ├── benchmark/           benchmark.ts, validation.ts, matrixGenerator.ts
│   ├── workers/             benchmark.worker.ts, dataset.worker.ts
│   ├── components/          layout/, forms/, tables/, charts/, matrix/
│   ├── pages/               CaseStudy.tsx, Experiment.tsx, Analysis.tsx, Documentation.tsx
│   ├── hooks/               useHashRoute, useDatasetLoader, useBenchmarkRunner
│   ├── state/               AppState.tsx (reducer + penyimpanan hasil di localStorage)
│   ├── types/               tipe matriks dan pesan worker
│   ├── utils/               format angka, RNG ber-seed, ekspor CSV/JSON, info lingkungan
│   ├── styles/              tokens.css, global.css
│   ├── App.tsx
│   └── main.tsx
├── tests/                   unit test dan integration test (Vitest)
├── scripts/                 skrip pemeriksaan browser dan benchmark otomatis (opsional, Playwright)
├── data/                    tempat creditcard.csv lokal (diabaikan Git)
├── results/                 hasil benchmark aktual (CSV + JSON) dan screenshot aplikasi
├── docs/                    analisis kebutuhan, dataset, arsitektur, design system, pengujian, hasil, checklist rubrik
├── .github/workflows/       konfigurasi deployment GitHub Pages
├── netlify.toml             konfigurasi deployment Netlify
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## Instalasi

Prasyarat: Node.js 20.19 atau lebih baru (diuji dengan Node.js 22) dan npm.

```bash
npm install
```

## Menjalankan aplikasi

```bash
npm run dev       # server pengembangan, buka URL yang ditampilkan (biasanya http://localhost:5173)
npm run build     # type check + production build ke folder dist/
npm run preview   # menyajikan hasil build (biasanya http://localhost:4173)
```

## Mengunduh dataset

1. Masuk ke Kaggle, buka <https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud>, lalu unduh arsipnya.
2. Ekstrak `creditcard.csv` (±144 MB). Simpan di folder `data/` atau di mana saja di komputer.

Dataset tidak disertakan di repository karena ukurannya besar dan penggunaannya mengikuti ketentuan lisensi di halaman Kaggle. `data/*.csv` sudah diabaikan oleh `.gitignore`.

## Mengunggah dataset

1. Buka halaman **Studi Kasus**.
2. Pilih **Pilih file CSV** atau seret `creditcard.csv` ke area unggah.
3. Berkas dibaca bertahap (per 4 MB) di Web Worker. Progres ditampilkan. Berkas tidak dikirim ke server mana pun.
4. Setelah selesai, halaman menampilkan validasi kolom, ringkasan data (jumlah baris, nilai tidak valid, duplikat, distribusi Class), pratinjau 10 baris per halaman, dan pemilihan fitur.

Pada uji coba di Chromium (Linux, 4 vCPU), pembacaan berkas penuh memerlukan sekitar 2–3 detik.

## Menjalankan eksperimen

1. Buka halaman **Eksperimen**.
2. Pilih jenis eksperimen:
   - **Pembentukan matriks korelasi**: `Zᵀ·Z` dengan ukuran masukan m (jumlah transaksi) dan p fitur.
   - **Transformasi data transaksi**: `Z·W` dengan W identitas, diagonal, atau seleksi fitur.
   - **Benchmark matriks persegi**: matriks sintetis n × n dengan seed tetap (diberi label data sintetis).
3. Pilih algoritma: Iteratif, Rekursif (Strassen), atau Bandingkan keduanya.
4. Pilih beberapa ukuran masukan (n atau m), jumlah pengulangan (default 5), warm-up (default 2), seed, dan metode sampling.
5. Pilih **Jalankan eksperimen**. Benchmark berjalan di Web Worker. **Batalkan eksperimen** menghentikan worker; ukuran yang sudah selesai tetap ditampilkan.
6. Unduh hasil dengan **Unduh CSV** atau **Unduh JSON lengkap** (termasuk seluruh sampel waktu dan spesifikasi lingkungan).

Varian **Strassen hibrida** (blok ≤ threshold dihitung iteratif) dapat ditambahkan sebagai analisis tambahan. Varian ini selalu ditampilkan di kolom terpisah dan bukan pengganti Strassen murni.

## Membaca hasil

| Kolom                     | Arti                                                                                                      |
| ------------------------- | --------------------------------------------------------------------------------------------------------- |
| Ukuran input              | n (persegi) atau m (dataset)                                                                              |
| Dimensi matriks           | Dimensi operand, misalnya `30 × 5.000 · 5.000 × 30`                                                       |
| Ukuran efektif (Strassen) | n′ setelah zero-padding ke pangkat dua, atau ukuran blok t dan jumlah perkalian blok                      |
| Iteratif / Strassen (ms)  | **Median** running time per eksekusi dari seluruh pengulangan                                             |
| Selisih (ms)              | Median Strassen − median Iteratif. Positif berarti Strassen lebih lambat                                  |
| Speedup                   | Waktu Iteratif / waktu Strassen. Nilai > 1 berarti Strassen lebih cepat. Tanda `*` berarti variasi tinggi |
| Tercepat                  | Algoritma dengan median terkecil                                                                          |
| Validasi                  | Valid jika setiap elemen memenuhi `                                                                       | a − b | ≤ atol + rtol·max( | a   | ,   | b   | )`  |

Klik baris tabel untuk melihat minimum, maksimum, rata-rata, simpangan baku, sampel mentah, galat maksimum, dan jumlah pemanggilan rekursif. Halaman **Analisis** menampilkan heatmap korelasi, hasil transformasi, kemiringan log-log, rasio penggandaan, dan perbandingan dengan teori.

Hasil benchmark aktual yang dijalankan saat pengembangan ada di [results/](results/) dan diringkas di [docs/06-hasil-benchmark.md](docs/06-hasil-benchmark.md). Angka tersebut berasal dari satu lingkungan uji (Chromium headless di Linux, 4 vCPU). **Kelompok sebaiknya menjalankan ulang eksperimen di laptop sendiri** dan memakai hasil itu di laporan, lengkap dengan spesifikasi perangkatnya.

## Menjalankan pengujian

```bash
npm run test          # seluruh unit test dan integration test (Vitest)
npm run lint          # ESLint
npm run format:check  # Prettier
```

Hasil pengujian terakhir dicatat di [docs/05-pengujian.md](docs/05-pengujian.md).

Pemeriksaan browser end-to-end (unggah dataset, tiga mode eksperimen, pembatalan, ekspor, tampilan ponsel) dapat diulang dengan skrip Playwright opsional:

```bash
npm install --no-save playwright
npx playwright install chromium
npm run build && npm run preview          # biarkan berjalan di terminal lain
node scripts/browser-benchmark.cjs data/creditcard.csv results results/screenshots
```

## Deployment

Aplikasi berupa situs statis (`dist/`) dengan routing berbasis hash, jadi dapat disajikan dari subfolder mana pun.

- **GitHub Pages**: workflow `.github/workflows/deploy-pages.yml` membangun dan menerbitkan `dist/` setiap push ke `main`. Aktifkan di Settings → Pages → Source: GitHub Actions.
- **Netlify**: `netlify.toml` sudah berisi perintah build dan folder publikasi.
- **Vercel**: impor repository; Vercel mendeteksi Vite secara otomatis (build `npm run build`, output `dist`).

Aplikasi ini belum di-deploy. Konfigurasi di atas disiapkan agar kelompok dapat melakukannya sendiri.

## Keterbatasan

- Running time bergantung pada perangkat, browser, JIT compiler JavaScript, garbage collection, dan aktivitas lain di komputer. Resolusi `performance.now()` di browser dibatasi (sekitar 0,1 ms tanpa cross-origin isolation), sehingga ukuran kecil diukur dalam batch.
- Strassen murni (base case n = 1) melakukan sangat banyak pemanggilan rekursif dan operasi penjumlahan. Pada rentang ukuran yang diuji, Strassen murni lebih lambat daripada Standard; crossover point tidak teramati.
- Ukuran persegi dibatasi n ≤ 1.024 dan estimasi memori ≤ 1.024 MB agar tab browser tidak kehabisan memori.
- Untuk Zᵀ·Z dan Z·W yang sangat tidak persegi, Strassen dijalankan per blok t × t (t pangkat dua terkecil ≥ dimensi terkecil). Kompleksitasnya terhadap m menjadi linear, bukan m^2,807.
- `Class` hanya label normal/fraud. Dataset tidak memiliki kategori merchant, dan fitur V1–V28 adalah hasil PCA yang tidak dapat diinterpretasikan secara langsung.
- Hasil eksperimen disimpan di `localStorage` browser. Menghapus data situs akan menghapus hasil yang belum diunduh.

## Referensi utama

Daftar lengkap (format IEEE) ada di halaman Dokumentasi dan di `src/data/references.ts`.

1. T. H. Cormen, C. E. Leiserson, R. L. Rivest, and C. Stein, _Introduction to Algorithms_, 4th ed. Cambridge, MA, USA: MIT Press, 2022.
2. V. Strassen, "Gaussian elimination is not optimal," _Numerische Mathematik_, vol. 13, pp. 354–356, 1969, doi: 10.1007/BF02165411.
3. A. Dal Pozzolo, O. Caelen, R. A. Johnson, and G. Bontempi, "Calibrating probability with undersampling for unbalanced classification," in _Proc. IEEE Symp. Series on Computational Intelligence (SSCI)_, 2015, pp. 159–166, doi: 10.1109/SSCI.2015.33.
