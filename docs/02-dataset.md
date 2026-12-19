# Dokumentasi Dataset dan Studi Kasus

## 1. Studi kasus

Kelompok 52 mendapat tema **Perkalian Matriks (Standar vs Divide & Conquer)** dengan domain **Perbankan & Transaksi**. Deskripsi kasus pada lembar kelompok: membentuk matriks korelasi antar fitur transaksi (jumlah, waktu, kategori) dari Credit Card Fraud Detection Dataset dan melakukan transformasi data menggunakan perkalian matriks.

Matrix Lab menerjemahkan kasus itu menjadi dua perhitungan yang sama-sama didominasi perkalian matriks:

| Perhitungan       | Rumus              | Operand perkalian      | Dimensi hasil |
| ----------------- | ------------------ | ---------------------- | ------------- |
| Matriks korelasi  | R = Zᵀ·Z / (m − 1) | Zᵀ (p × m) · Z (m × p) | p × p         |
| Transformasi data | Y = Z·W            | Z (m × p) · W (p × q)  | m × q         |

Keterangan: m = jumlah transaksi, p = jumlah fitur, q = jumlah kolom matriks transformasi.

Kedua perkalian dijalankan dengan Standard Matrix Multiplication dan Strassen pada matriks masukan yang sama. Proyek ini tidak membangun model prediksi fraud.

## 2. Sumber

- Nama: Credit Card Fraud Detection
- Penyedia: Machine Learning Group, Université Libre de Bruxelles (ULB), dipublikasikan di Kaggle
- URL: <https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud>
- Berkas: `creditcard.csv`
- Publikasi terkait: A. Dal Pozzolo, O. Caelen, R. A. Johnson, dan G. Bontempi, "Calibrating probability with undersampling for unbalanced classification," Proc. IEEE SSCI, 2015, pp. 159–166, doi: 10.1109/SSCI.2015.33.

Menurut halaman Kaggle, data berisi transaksi kartu kredit pemegang kartu Eropa pada September 2013 yang terjadi dalam dua hari. Penggunaan dataset mengikuti ketentuan lisensi yang tercantum di halaman Kaggle. Karena itu berkas tidak disertakan di repository; pengguna mengunduhnya sendiri lalu mengunggahnya ke aplikasi.

Berkas yang dipakai saat pengembangan diperoleh dari salinan publik dataset yang sama (ukuran 150.828.752 byte, MD5 `e90efcb83d69faf99fcab8b0255024de`). Kelompok dapat membandingkan MD5 berkas unduhan Kaggle masing-masing dengan nilai ini.

## 3. Struktur atribut (diverifikasi dari berkas aktual)

| Kolom  | Tipe              | Keterangan                                                                                                  |
| ------ | ----------------- | ----------------------------------------------------------------------------------------------------------- |
| Time   | numerik (detik)   | Selisih waktu antara transaksi ini dan transaksi pertama dalam dataset                                      |
| V1–V28 | numerik kontinu   | Komponen hasil transformasi PCA terhadap fitur asli yang dirahasiakan; makna bisnisnya tidak dipublikasikan |
| Amount | numerik (nominal) | Nominal transaksi; satuan mata uang tidak disebutkan sumber data                                            |
| Class  | kategori 0/1      | 0 = transaksi normal, 1 = transaksi fraud                                                                   |

Header berkas berisi 31 kolom dengan urutan `Time, V1, …, V28, Amount, Class`. Nilai `Class` ditulis dengan tanda kutip (`"0"`, `"1"`); parser menanganinya.

Dataset **tidak** memiliki kolom merchant, kategori merchant, nama nasabah, nomor rekening, lokasi, atau jenis transaksi. Kata "kategori" pada deskripsi kasus diwujudkan dengan `Class` (normal/fraud). `Class` bukan kategori merchant.

## 4. Kondisi data aktual

Hasil pemeriksaan berkas penuh (parser Matrix Lab dan pemindaian terpisah dengan Node.js memberi angka yang sama):

| Pemeriksaan                        | Hasil                            |
| ---------------------------------- | -------------------------------- |
| Jumlah baris data                  | 284.807                          |
| Jumlah kolom                       | 31                               |
| Sel kosong                         | 0                                |
| Sel tidak numerik / NaN / Infinity | 0                                |
| Baris dengan jumlah kolom salah    | 0                                |
| Class = 0 (normal)                 | 284.315 (99,8273%)               |
| Class = 1 (fraud)                  | 492 (0,1727%)                    |
| Baris duplikat persis              | 1.081                            |
| Rentang Time                       | 0 – 172.792 detik (± 48 jam)     |
| Rentang Amount                     | 0 – 25.691,16; rata-rata 88,3496 |
| Transaksi dengan Amount = 0        | 1.825                            |

## 5. Preprocessing

Semua langkah diimplementasikan dalam TypeScript (`src/data/`) dan tercatat di log perubahan yang ditampilkan di halaman Studi Kasus.

1. **Membaca CSV** bertahap di Web Worker (Papa Parse, potongan 4 MB).
2. **Validasi struktur**: header harus memuat 31 kolom resmi. Kolom hilang menghentikan proses dengan pesan galat; kolom tambahan dilaporkan dan diabaikan.
3. **Nilai kosong dan tidak valid**: setiap sel dikonversi ke angka. Sel kosong, teks, NaN, atau Infinity dihitung per kolom dan contohnya ditampilkan. Baris yang memuat sel tidak valid dikeluarkan dari matriks numerik dan dicatat di log, tidak dihapus diam-diam. Pada berkas aktual tidak ada baris yang dikeluarkan.
4. **Duplikat** dideteksi (hash nilai biner tiap baris) dan hanya dilaporkan. Duplikat tidak dihapus karena dua transaksi berbeda dapat memiliki nilai yang identik setelah PCA.
5. **Pemilihan fitur**: default 30 fitur numerik (Time, V1–V28, Amount). `Class` dapat disertakan secara opsional pada korelasi eksploratif, tetapi tidak pernah dimasukkan otomatis ke transformasi fitur.
6. **Pemilihan jumlah baris m** dengan tiga metode ber-seed (default seed 2026):
   - m baris pertama;
   - acak sederhana;
   - acak berstrata per Class (alokasi proporsional dengan metode sisa terbesar), sehingga proporsi fraud pada sampel mendekati proporsi populasi.
7. **Matriks fitur X** berukuran m × p (`Float64Array`, row-major).
8. **Rata-rata** setiap fitur: μ(j).
9. **Simpangan baku sampel** (pembagi m − 1, dua lintasan): σ(j).
10. **Standardisasi Z-score**: Z(i,j) = (X(i,j) − μ(j)) / σ(j).
11. **Varians nol**: fitur dengan σ(j) = 0 (atau sangat kecil relatif terhadap skalanya) dikeluarkan dari Z dan ditandai "tidak terdefinisi" pada heatmap, karena korelasinya tidak terdefinisi. Contoh: sampel kecil tanpa transaksi fraud membuat `Class` konstan.
12. **Transpose** Zᵀ dibentuk untuk perkalian Zᵀ·Z.

Waktu parsing dan preprocessing dicatat terpisah dari running time algoritma.

## 6. Pengaruh sampling terhadap normal dan fraud

Fraud hanya 0,1727% data. Pada m kecil, sampel acak sederhana sering tidak berisi transaksi fraud sama sekali (harapan 0,17 transaksi fraud untuk m = 100). Sampling berstrata menjaga proporsi: untuk m = 5.000 alokasi proporsionalnya 8,64 fraud, dibulatkan dengan metode sisa terbesar menjadi 9 fraud dan 4.991 normal (tercatat di hasil eksperimen). Akibatnya:

- korelasi yang melibatkan `Class` tidak terdefinisi bila sampel tidak memuat fraud;
- nilai korelasi pada m kecil sangat bervariasi dan tidak mewakili populasi;
- karena fraud sangat jarang, korelasi `Class` dengan fitur lain cenderung bernilai kecil walaupun perbedaan rata-rata antar kelas besar.

Untuk analisis efisiensi algoritma, isi sampel tidak memengaruhi jumlah operasi; yang berpengaruh hanya m dan p.

## 7. Batasan interpretasi

- Korelasi Pearson hanya mengukur hubungan linear. Korelasi tidak membuktikan hubungan sebab-akibat dan tidak membuktikan adanya fraud.
- V1–V28 adalah komponen PCA, sehingga korelasi antar V pada data penuh mendekati nol secara konstruksi. Korelasi yang lebih besar muncul antara V dengan Time dan Amount, yang tidak ikut ditransformasi PCA.
- Amount tidak memiliki satuan mata uang yang diketahui, dan Time hanya waktu relatif.
