# 06 — Hasil Benchmark

Dokumen ini mencatat hasil pengujian waktu eksekusi yang benar-benar dijalankan dengan aplikasi Matrix Lab. Semua angka diambil dari berkas di folder `results/`, yang diekspor lewat tombol **Ekspor CSV** dan **Ekspor JSON** di halaman Eksperimen. Tidak ada angka yang ditulis tangan.

> Hasil ini berasal dari satu mesin virtual di lingkungan cloud, bukan dari laptop anggota kelompok. Angka absolut akan berbeda di perangkat lain. Kelompok sebaiknya menjalankan ulang eksperimen di laptop sendiri dan memakai hasil itu di laporan akhir (lihat bagian 9).

## 1. Lingkungan pengujian

| Komponen                     | Nilai (dari `env` di berkas JSON)                                             |
| ---------------------------- | ----------------------------------------------------------------------------- |
| Peramban                     | HeadlessChrome 158.0.8127.88 (Chromium headless, dijalankan lewat Playwright) |
| Sistem                       | Linux x86_64 (mesin virtual cloud)                                            |
| CPU logis                    | 4 (`navigator.hardwareConcurrency`)                                           |
| Memori                       | ≥ 16 GB (`navigator.deviceMemory`, nilai dibatasi peramban)                   |
| `crossOriginIsolated`        | `false`                                                                       |
| Resolusi `performance.now()` | ≈ 0,1 ms                                                                      |
| Waktu pengukuran             | 16 Desember 2026, 16:01–16:05 UTC                                             |

Model CPU, frekuensi, dan jumlah RAM pasti tidak tercatat karena peramban tidak membuka informasi itu. Karena itu laporan tidak menyebut spesifikasi perangkat selain yang ada di tabel ini.

## 2. Konfigurasi eksperimen

| Parameter                          | Nilai                                                                                                                                                                  |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dataset                            | `creditcard.csv` penuh, 284.807 baris × 31 kolom, dibaca di Web Worker dalam 2.317,6 ms menurut aplikasi (2.950 ms bila diukur dari skrip uji, termasuk unggah berkas) |
| Fitur                              | 30 kolom (Time, V1–V28, Amount), Class tidak ikut kecuali disebut                                                                                                      |
| Sampling                           | Stratified berdasarkan Class, seed 2026                                                                                                                                |
| Ukuran m (korelasi & transformasi) | 10, 50, 100, 250, 500, 1.000, 2.000, 5.000, 10.000, 50.000, 100.000, 284.807                                                                                           |
| Ukuran n (persegi)                 | 1, 2, 4, 8, 16, 20, 32, 50, 64, 100, 128, 256, 512, 1.024                                                                                                              |
| Warm-up                            | 2 kali per algoritma per ukuran                                                                                                                                        |
| Repetisi                           | 5, urutan algoritma dibalik setiap repetisi (repetisi ke-0, 2, 4 memakai urutan pilihan, repetisi ke-1, 3 urutan terbalik)                                             |
| Batch                              | Dikalibrasi otomatis sampai satu batch ≥ 5 ms, waktu per perkalian = waktu batch ÷ jumlah ulangan                                                                      |
| Statistik utama                    | Median; CV > 0,25 diberi tanda `*`                                                                                                                                     |
| Matriks bobot W                    | Diagonal, Amount = 2, Time = 0,5, fitur lain = 1                                                                                                                       |
| Strassen                           | Murni (basis n = 1); varian hibrida diuji terpisah dan diberi label sendiri                                                                                            |
| Toleransi validasi                 | atol = 1e-9 · max(1, max\|C_ref\|), rtol = 1e-9                                                                                                                        |

## 3. Matriks persegi acak

Sumber: `results/square.json`. Matriks A dan B diisi bilangan acak dari seed tetap. n′ adalah ukuran setelah padding ke pangkat dua.

|     n |    n′ | Iteratif (ms) | Strassen (ms) | Speedup | Pemanggilan rekursif | Galat abs. maks | Validasi |
| ----: | ----: | ------------: | ------------: | ------: | -------------------: | --------------: | -------- |
|     1 |     1 |       4,50e-5 |       9,56e-5 |   0,47× |                    1 |               0 | Valid    |
|     2 |     2 |       6,42e-5 |        0,0011 | 0,06× * |                    8 |         6,9e-17 | Valid    |
|     4 |     4 |       8,33e-4 |        0,0048 | 0,17× * |                   57 |         4,6e-16 | Valid    |
|     8 |     8 |        0,0018 |        0,0222 | 0,08× * |                  400 |         1,1e-15 | Valid    |
|    16 |    16 |        0,0080 |        0,0760 | 0,11× * |                2.801 |         6,4e-15 | Valid    |
|    20 |    32 |        0,0123 |        0,3800 | 0,03× * |               19.608 |         1,2e-14 | Valid    |
|    32 |    32 |        0,0457 |        0,3654 | 0,13× * |               19.608 |         2,6e-14 | Valid    |
|    50 |    64 |        0,1680 |         2,450 | 0,07× * |              137.257 |         7,5e-14 | Valid    |
|    64 |    64 |        0,3538 |         2,450 |   0,14× |              137.257 |         9,5e-14 | Valid    |
|   100 |   128 |         1,375 |        17,300 |   0,08× |              960.800 |         2,5e-13 | Valid    |
|   128 |   128 |         2,750 |        16,700 |   0,16× |              960.800 |         3,6e-13 | Valid    |
|   256 |   256 |        19,900 |         120,3 |   0,17× |            6.725.601 |         1,4e-12 | Valid    |
|   512 |   512 |         187,0 |         885,4 |   0,21× |           47.079.208 |         5,8e-12 | Valid    |
| 1.024 | 1.024 |       1.535,1 |       6.158,8 |   0,25× |          329.554.457 |         1,8e-11 | Valid    |

Speedup = median Iteratif ÷ median Strassen. Nilai di bawah 1 berarti Strassen lebih lambat.

Pengamatan:

- Strassen murni lebih lambat di **semua 14 ukuran**. Rasio membaik dari sekitar 0,1× di n kecil menjadi 0,25× di n = 1.024, tetapi belum melewati 1.
- Ukuran yang bukan pangkat dua membayar padding penuh. n = 20 dan n = 32 memakan waktu Strassen yang hampir sama (0,38 ms vs 0,37 ms), begitu pula n = 50 dan 64, serta n = 100 dan 128.
- Jumlah pemanggilan rekursif sama persis dengan rumus (7^(k+1) − 1)/6 untuk n′ = 2^k, misalnya 400 untuk n′ = 8 dan 329.554.457 untuk n′ = 1.024.
- Galat absolut tumbuh pelan dari 1e-16 ke 1e-11 seiring n, wajar untuk Strassen yang melakukan lebih banyak penjumlahan dan pengurangan, dan tetap jauh di bawah toleransi.

### 3.1 Rasio penggandaan

Jika waktu ∝ n^c, menggandakan n mengalikan waktu dengan 2^c. Teorinya 2³ = 8 untuk Iteratif dan 2^2,807 ≈ 7 untuk Strassen.

| n → 2n      | Iteratif | Strassen |
| ----------- | -------: | -------: |
| 32 → 64     |    7,74× |    6,71× |
| 64 → 128    |    7,77× |    6,82× |
| 128 → 256   |    7,24× |    7,20× |
| 256 → 512   |    9,40× |    7,36× |
| 512 → 1.024 |    8,21× |    6,96× |

Rasio Strassen konsisten di sekitar 7 dan rasio Iteratif di sekitar 8. Lonjakan Iteratif 9,40× pada 256 → 512 kemungkinan dipengaruhi cache (matriks 512 × 512 Float64 sudah 2 MB per matriks), tetapi penyebab itu belum diukur secara langsung.

### 3.2 Fitting log-log

Regresi linear log(waktu) terhadap log(n) pada median:

| Rentang | Iteratif (kemiringan, R²) | Strassen (kemiringan, R²) |
| ------- | ------------------------- | ------------------------- |
| n ≥ 128 | 3,061 (0,9995)            | 2,846 (1,000)             |
| Semua n | 2,557                     | 2,511                     |

Untuk n ≥ 128 kemiringan mendekati 3 dan log₂7 ≈ 2,807. Pada n kecil, overhead pemanggilan fungsi, batch, dan resolusi timer mendominasi sehingga kemiringan semua n jauh di bawah teori. Fitting ini adalah **pengamatan empiris**, bukan bukti matematis kompleksitas. Bukti kompleksitas ada di analisis teoretis (BAB II dan BAB IV laporan).

### 3.3 Jumlah operasi teoretis

Untuk n = 2^k, Iteratif melakukan n³ perkalian dan n³ penjumlahan (total 2n³ di implementasi ini). Strassen murni melakukan 7^k perkalian dan 6(7^k − 4^k) penjumlahan/pengurangan, total 7^(k+1) − 6·4^k.

|     n | Perkalian Iteratif | Perkalian Strassen | Total Iteratif | Total Strassen | Strassen ÷ Iteratif |
| ----: | -----------------: | -----------------: | -------------: | -------------: | ------------------: |
|     2 |                  8 |                  7 |             16 |             25 |                1,56 |
|    16 |              4.096 |              2.401 |          8.192 |         15.271 |                1,86 |
|    64 |            262.144 |            117.649 |        524.288 |        798.967 |                1,52 |
|   128 |          2.097.152 |            823.543 |      4.194.304 |      5.666.497 |                1,35 |
|   256 |         16.777.216 |          5.764.801 |     33.554.432 |     39.960.391 |                1,19 |
|   512 |        134.217.728 |         40.353.607 |    268.435.456 |    280.902.385 |                1,05 |
| 1.024 |      1.073.741.824 |        282.475.249 |  2.147.483.648 |  1.971.035.287 |                0,92 |

Dari hitungan operasi saja, Strassen murni baru unggul di n = 1.024 (0,92×). Dalam praktik ia masih 4× lebih lambat di ukuran itu karena biaya yang tidak terlihat di hitungan operasi: pemanggilan fungsi rekursif, penyalinan blok ke buffer sementara, dan pola akses memori yang kurang ramah cache.

## 4. Korelasi R = (ZᵀZ)/(m − 1)

Sumber: `results/correlation.json`. Z berukuran m × 30, sehingga perkalian yang diukur adalah (30 × m) · (m × 30). Strassen memecah dimensi m menjadi blok t × t dengan t = 32.

|       m | Normal / fraud | Blok Strassen     | Iteratif (ms) | Strassen (ms) | Speedup | Preprocessing (ms) | Galat abs. maks | Validasi |
| ------: | -------------- | ----------------- | ------------: | ------------: | ------: | -----------------: | --------------: | -------- |
|      10 | 10 / 0         | t = 16, 4 blok    |        0,0247 |        0,7000 |   0,04× |                8,1 |         3,2e-14 | Valid    |
|      50 | 50 / 0         | t = 32, 2 blok    |        0,1320 |         1,433 |   0,09× |               13,0 |         1,4e-13 | Valid    |
|     100 | 100 / 0        | t = 32, 4 blok    |        0,1769 |         2,650 |   0,07× |                9,7 |         2,3e-13 | Valid    |
|     250 | 250 / 0        | t = 32, 8 blok    |        0,4350 |         4,800 |   0,09× |                8,3 |         1,1e-12 | Valid    |
|     500 | 499 / 1        | t = 32, 16 blok   |        0,5167 |         5,400 |   0,10× |               10,4 |         1,1e-12 | Valid    |
|   1.000 | 998 / 2        | t = 32, 32 blok   |         1,020 |        11,400 |   0,09× |                7,0 |         1,8e-12 | Valid    |
|   2.000 | 1.997 / 3      | t = 32, 63 blok   |         2,067 |        21,400 |   0,10× |                6,9 |         4,3e-12 | Valid    |
|   5.000 | 4.991 / 9      | t = 32, 157 blok  |         5,200 |        53,700 |   0,10× |               14,8 |         3,5e-11 | Valid    |
|  10.000 | 9.983 / 17     | t = 32, 313 blok  |        10,800 |         109,0 |   0,10× |               23,7 |         1,0e-10 | Valid    |
|  50.000 | 49.914 / 86    | t = 32, 1563 blok |        59,400 |         553,5 |   0,11× |               79,1 |          2,4e-9 | Valid    |
| 100.000 | 99.827 / 173   | t = 32, 3125 blok |         182,4 |       1.104,9 |   0,17× |              205,1 |          3,9e-9 | Valid    |
| 284.807 | 284.315 / 492  | t = 32, 8901 blok |         554,1 |       3.099,3 |   0,18× |              603,0 |          8,6e-8 | Valid    |

Fitting log-log terhadap m: untuk m ≥ 1.000 kemiringan Iteratif 1,119 (R² 0,997) dan Strassen 0,999 (R² 0,9999); untuk semua m 0,961 dan 0,850. Ini sesuai dengan analisis: dengan p = 30 tetap, kedua algoritma linear terhadap m (Iteratif Θ(p²m), Strassen blok Θ(⌈m/t⌉·t^2,807)). Perbedaannya ada di konstanta, dan konstanta Strassen sekitar 6–10× lebih besar pada data ini.

Kolom preprocessing (sampling, standardisasi z-score) tidak termasuk waktu perkalian. Pada data penuh preprocessing butuh 603 ms, lebih lama dari perkalian Iteratif (554 ms).

## 5. Transformasi Y = Z × W

Sumber: `results/transform.json`. Perkaliannya (m × 30) · (30 × 30).

|       m | Iteratif (ms) | Strassen (ms) | Speedup | Galat abs. maks | Validasi |
| ------: | ------------: | ------------: | ------: | --------------: | -------- |
|      10 |        0,0120 |        0,2333 | 0,05× * |         1,7e-14 | Valid    |
|      50 |        0,0637 |        0,7250 |   0,09× |         8,1e-14 | Valid    |
|     100 |        0,1200 |         1,425 |   0,08× |         9,8e-14 | Valid    |
|     250 |        0,3222 |         2,800 | 0,12× * |         1,5e-13 | Valid    |
|     500 |         1,080 |         5,800 | 0,19× * |         1,8e-13 | Valid    |
|   1.000 |         2,775 |        22,400 |   0,12× |         1,8e-13 | Valid    |
|   2.000 |         4,800 |        49,400 | 0,10× * |         2,4e-13 | Valid    |
|   5.000 |         6,600 |        61,200 | 0,11× * |         2,4e-13 | Valid    |
|  10.000 |        12,400 |         108,7 |   0,11× |         2,4e-13 | Valid    |
|  50.000 |        61,000 |         553,5 |   0,11× |         4,0e-13 | Valid    |
| 100.000 |         124,7 |       1.123,0 |   0,11× |         4,5e-13 | Valid    |
| 284.807 |         349,9 |       3.540,0 |   0,10× |         1,2e-12 | Valid    |

Pola sama dengan korelasi: keduanya linear terhadap m, Strassen sekitar 10× lebih lambat. Beberapa ukuran menengah (250–5.000) memiliki CV > 0,25, sehingga rasio di rentang itu kurang stabil. Kemiringan log-log untuk m ≥ 1.000 adalah 0,865 (Iteratif) dan 0,879 (Strassen) dengan R² ≈ 0,985; untuk semua m 0,991 dan 0,953.

## 6. Strassen hibrida (tambahan)

Sumber: `results/square-hybrid64.json`. Varian ini memakai perkalian iteratif untuk blok berukuran ≤ 64, jadi **bukan Strassen murni** dan tidak dipakai sebagai pembanding utama. Diukur dalam sesi terpisah, sehingga kolom Iteratif dan Strassen murni sedikit berbeda dari bagian 3.

|     n | Iteratif (ms) | Strassen murni (ms) | Hibrida t ≤ 64 (ms) | Iteratif ÷ Hibrida |
| ----: | ------------: | ------------------: | ------------------: | -----------------: |
|    32 |        0,0640 |              0,4111 |              0,0610 |              1,05× |
|    50 |        0,2118 |               2,850 |              0,4846 |              0,44× |
|    64 |        0,5063 |               2,750 |              0,4100 |              1,23× |
|   100 |         1,600 |              18,900 |               3,250 |              0,49× |
|   128 |         3,250 |              19,400 |               3,200 |              1,02× |
|   256 |        20,000 |               130,3 |              21,700 |              0,92× |
|   512 |         196,1 |               927,6 |               159,7 |              1,23× |
| 1.024 |       1.796,3 |             6.694,2 |             1.064,8 |              1,69× |

Hibrida mengalahkan Iteratif di n = 512 (1,23×) dan n = 1.024 (1,69×), sementara di ukuran bukan pangkat dua (50, 100) biaya padding masih membuatnya kalah. Hasil ini menunjukkan bahwa kelambatan Strassen murni sebagian besar berasal dari overhead rekursi pada blok kecil, bukan dari gagasan pembagian tujuh perkaliannya.

Antar sesi ada variasi: Strassen murni n = 1.024 tercatat 6.158,8 ms di bagian 3 dan 6.694,2 ms di sini (selisih ≈ 9 %).

## 7. Crossover point

- **Strassen murni:** crossover point **belum teramati**. Strassen lebih lambat di 14 dari 14 ukuran persegi dan 12 dari 12 ukuran m, baik pada korelasi maupun transformasi.
- **Hitungan operasi teoretis:** rasio total operasi Strassen ÷ Iteratif turun di bawah 1 pada n = 1.024 (0,92×), tetapi rasio waktu nyata di ukuran itu masih 0,25×.
- **Strassen hibrida (t ≤ 64):** lebih cepat dari Iteratif mulai n = 512 dalam pengukuran ini. Karena varian ini tidak murni, hasil ini dilaporkan sebagai temuan tambahan.

Implementasi tidak diubah untuk mengejar hasil yang lebih baik bagi Strassen. Perubahan kode selama pengembangan hanya menyangkut ketepatan pengukuran (kalibrasi batch, validasi galat), dan semua tabel di atas berasal dari kode final.

## 8. Hasil korelasi pada data penuh

Diambil dari matriks R pada m = 284.807 (tanpa sampling), yang divalidasi terhadap Pearson langsung dengan galat maksimum 5,7e-13. R simetris, diagonal = 1 (deviasi maks 5,7e-13), dan semua nilai di [−1, 1].

Delapan pasangan dengan |r| terbesar:

| Pasangan     |       r |
| ------------ | ------: |
| V2 × Amount  | −0,5314 |
| Time × V3    | −0,4196 |
| V7 × Amount  |  0,3973 |
| V5 × Amount  | −0,3864 |
| V20 × Amount |  0,3394 |
| Time × V11   | −0,2477 |
| Time × V25   | −0,2331 |
| V1 × Amount  | −0,2277 |

Korelasi antar fitur V1–V28 praktis nol (|r| maks 2,4e-14), konsisten dengan sifat komponen PCA yang saling ortogonal. Korelasi Time × Amount −0,0106.

Dengan opsi **Sertakan Class** (`results/correlation-with-class.json`), korelasi terkuat terhadap Class adalah V17 (−0,3265), V14 (−0,3025), V12 (−0,2606), V10 (−0,2169), V16 (−0,1965), dan V3 (−0,193). Amount (0,0056) dan Time (−0,0123) hampir tidak berkorelasi linear dengan Class. Waktu eksekusi dari run ini lebih berderau (CV tinggi), jadi yang dipakai hanya nilai korelasinya.

Korelasi linear tidak menunjukkan sebab-akibat, dan nilai |r| ≈ 0,3 terhadap Class bukan bukti bahwa fitur tersebut cukup untuk mendeteksi fraud.

## 9. Batasan dan rekomendasi

1. Satu mesin virtual, satu peramban headless, satu sesi utama. Hasil di laptop anggota bisa berbeda, terutama untuk ukuran kecil.
2. `crossOriginIsolated = false` membuat resolusi timer ≈ 0,1 ms. Ukuran kecil diatasi dengan batch, tetapi CV beberapa ukuran tetap > 0,25 (ditandai `*`).
3. Hanya lima repetisi per ukuran. Untuk laporan akhir, kelompok bisa menaikkan repetisi ke 10 di halaman Eksperimen.
4. Strassen diuji dalam versi murni dengan basis n = 1 sesuai definisi. Versi hibrida hanya pelengkap.
5. JavaScript menjalankan JIT dan garbage collector yang tidak bisa dikendalikan. Warm-up dan urutan bergantian mengurangi bias, tetapi tidak menghilangkannya.

Rekomendasi: jalankan ulang ketiga eksperimen (korelasi, transformasi, persegi) di laptop sendiri dengan aplikasi ini, ekspor CSV/JSON, lalu ganti tabel di laporan dengan hasil tersebut dan cantumkan spesifikasi laptop yang dipakai.
