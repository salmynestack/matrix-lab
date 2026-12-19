# Arsitektur Aplikasi

Matrix Lab adalah aplikasi satu halaman (SPA) yang seluruhnya berjalan di browser. Tidak ada backend, database, atau layanan eksternal. Dataset dibaca dari berkas lokal pengguna.

## 1. Lapisan dan tanggung jawab

| Lapisan   | Folder                          | Tanggung jawab                                                                                      |
| --------- | ------------------------------- | --------------------------------------------------------------------------------------------------- |
| Algoritma | `src/algorithms/`               | Operasi matriks dasar, Standard Matrix Multiplication, Strassen (murni dan hibrida berlabel)        |
| Data      | `src/data/`                     | Parsing dan validasi CSV, sampling ber-seed, matriks fitur, standardisasi Z-score                   |
| Analisis  | `src/analysis/`                 | Korelasi Pearson, transformasi Y = Z·W, statistik ringkas, hitung operasi teoretis, fitting log-log |
| Benchmark | `src/benchmark/`                | Generator matriks sintetis, protokol pengukuran, validasi numerik, penyusunan baris hasil           |
| Worker    | `src/workers/`                  | `dataset.worker` (parsing CSV), `benchmark.worker` (eksekusi algoritma dan pengukuran waktu)        |
| State     | `src/state/AppState.tsx`        | Reducer + context React; hasil eksperimen disimpan di `localStorage` (`matrix-lab:runs:v1`)         |
| Antarmuka | `src/pages/`, `src/components/` | Empat halaman, form, tabel, grafik Recharts, heatmap SVG, flowchart SVG                             |
| Utilitas  | `src/utils/`, `src/hooks/`      | Format angka id-ID, RNG mulberry32, ekspor CSV/JSON, info lingkungan, routing hash                  |

Logika algoritma tidak bergantung pada React atau DOM, sehingga dapat diuji langsung dengan Vitest di Node.js.

## 2. Alur data

```text
creditcard.csv (berkas lokal)
      │  File object
      ▼
dataset.worker ── Papa Parse per 4 MB ──► DatasetBuilder (validasi header, sel tidak valid,
      │                                   Class ∈ {0,1}, duplikat, ringkasan, log perubahan)
      │  kolom Float64Array (transferable, tanpa salinan)
      ▼
AppState (thread UI) ── pemilihan fitur, konfigurasi eksperimen
      │  postMessage(config, kolom yang dibutuhkan)
      ▼
benchmark.worker
   1. sampling ber-seed (head / acak / berstrata)        ┐
   2. matriks fitur X (m × p)                             │ waktu preprocessing (dicatat terpisah)
   3. standardisasi Z, keluarkan fitur varians nol        │
   4. transpose Zᵀ atau bentuk W                          ┘
   5. warm-up → kalibrasi batch → R pengulangan bergantian
      Standard(Zᵀ, Z) dan Strassen(Zᵀ, Z) pada array yang sama   ◄─ performance.now() di sini
   6. validasi |a − b| ≤ atol + rtol·max(|a|, |b|)
      │  postMessage(baris hasil) per ukuran
      ▼
AppState ── tabel, grafik, heatmap, analisis empiris, ekspor CSV/JSON
```

## 3. Web Workers

- **dataset.worker** membaca berkas secara bertahap (`Papa.parse` dengan `chunkSize` 4 MB). Setiap baris langsung dimasukkan ke kolom `Float64Array`, jadi seluruh teks CSV tidak pernah disimpan sebagai array objek. Kolom dikirim ke thread UI sebagai transferable object.
- **benchmark.worker** menjalankan seluruh eksperimen. Running time diukur dengan `performance.now()` di dalam worker, sehingga biaya komunikasi antar thread dan rendering UI tidak masuk ke waktu algoritma. Kedua algoritma dijalankan berurutan, tidak paralel.
- **Pembatalan**: tombol Batalkan memanggil `worker.terminate()`. Komputasi berhenti seketika, baris yang sudah selesai tetap tersimpan, dan pesan dari worker lama diabaikan karena setiap eksekusi memiliki `runId` sendiri.
- **Batas input**: n ≤ 1.024, pengulangan 1–30, warm-up 0–5, threshold hibrida 2–512, m ≤ jumlah baris dataset, dan estimasi memori puncak ≤ 1.024 MB. Konfigurasi yang melanggar batas tidak dapat dijalankan dan pesan kesalahannya ditampilkan di form.

## 4. Protokol pengukuran (`src/benchmark/benchmark.ts`)

1. Masukan dibentuk sekali per ukuran dan dipakai bersama oleh semua algoritma (input identik).
2. **Warm-up**: setiap algoritma dijalankan `warmup` kali (default 2, minimal 1 karena dipakai untuk kalibrasi) agar JIT compiler mengoptimasi kode. Jika satu eksekusi > 2 detik, warm-up dihentikan setelah satu kali.
3. **Kalibrasi batch**: jika satu eksekusi warm-up < 5 ms, sejumlah k eksekusi dijalankan berturut-turut dan diukur sebagai satu batch. k diperkirakan dari waktu warm-up, lalu dinaikkan (minimal dua kali lipat) sampai satu batch benar-benar terukur ≥ 5 ms (maksimum 1.000.000 eksekusi). Langkah ini perlu karena satu eksekusi kecil (mis. n = 1, ±0,0001 ms) jauh di bawah resolusi timer browser (±0,1 ms). Batch kalibrasi juga berfungsi sebagai warm-up tambahan. Waktu per eksekusi = total waktu batch / k.
4. **Pengulangan bergantian**: R sampel (default 5) per algoritma. Urutan dibalik pada setiap pengulangan (A-B, B-A, …) untuk mengurangi bias urutan.
5. **Statistik**: min, maks, rata-rata, median, simpangan baku sampel. Tabel dan grafik memakai median.
6. **Validasi**: hasil kedua algoritma dibandingkan elemen demi elemen dengan atol = 10⁻⁹ · max(1, max|C|) dan rtol = 10⁻⁹. Galat relatif maksimum dilaporkan hanya untuk elemen dengan |nilai| > atol; elemen yang mendekati nol (mis. korelasi ≈ 0) dinilai dengan galat absolut.
7. **Speedup** = median Iteratif / median Strassen. Jika salah satu median 0, speedup tidak dihitung. Jika koefisien variasi > 0,25, speedup ditandai `*`.
8. Padding, cropping, dan akumulasi blok termasuk dalam waktu Strassen karena merupakan bagian dari algoritma pada masukan yang bukan pangkat dua.
9. Waktu parsing dataset dan preprocessing dicatat terpisah dan tidak termasuk running time algoritma.

## 5. Strategi Strassen pada matriks tidak persegi

Strassen hanya terdefinisi untuk matriks persegi berukuran pangkat dua. Matrix Lab memakai dua strategi:

- **Persegi n × n**: zero-padding ke n′ = 2^⌈log₂ n⌉, jalankan Strassen, lalu crop ke n × n.
- **Persegi panjang a × b · b × c**: pilih blok t = pangkat dua terkecil ≥ min(a, b, c) (maksimum 1.024). Matriks di-zero-padding ke kelipatan t, lalu `C(I,J) = Σ_K Strassen(A(I,K), B(K,J))`. Untuk Zᵀ·Z dengan p = 30 dan m = 5.000, t = 32 dan dibutuhkan 157 perkalian blok 32 × 32, alih-alih satu matriks 8.192 × 8.192 (≈ 512 MB per matriks).

Konsekuensinya, untuk p tetap biaya Strassen berblok menjadi ⌈m/t⌉ · Θ(t^log₂7), yaitu linear terhadap m. Eksponen 2,807 hanya berlaku pada benchmark matriks persegi.

## 6. Implementasi Strassen (`src/algorithms/strassen.ts`)

- Kuadran direpresentasikan sebagai `(array, offset, stride)` sehingga pembagian tidak menyalin data.
- Buffer sementara (dua operand dan M1–M7) dialokasikan sekali per tingkat rekursi sebelum rekursi dimulai. Ruang tambahan ≈ 3n² elemen.
- Strassen murni memakai base case n = 1 dan menghitung `recursiveCalls` serta `scalarMultiplications`. Untuk n pangkat dua, jumlah pemanggilan = (7^(log₂ n + 1) − 1) / 6 dan jumlah perkalian skalar = 7^(log₂ n); keduanya diuji di `tests/algorithms.test.ts`.
- Varian hibrida memakai perulangan iteratif untuk blok ≤ threshold dan mencatat `hybridLeafCalls`. Varian ini selalu diberi label terpisah.

## 7. Routing dan penyimpanan

- Routing berbasis hash (`#/studi-kasus`, `#/eksperimen`, `#/analisis`, `#/dokumentasi`) sehingga hosting statis tidak membutuhkan konfigurasi rewrite.
- Hasil eksperimen terakhir per mode disimpan di `localStorage`. Eksekusi yang terputus karena halaman ditutup dimuat ulang sebagai "dibatalkan".
- Data dataset tidak disimpan di `localStorage` karena ukurannya besar; berkas perlu diunggah ulang setelah halaman dimuat ulang.
