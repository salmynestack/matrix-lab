# Design System — Scientific Research Workspace

Matrix Lab dirancang sebagai alat kerja eksperimen, bukan dashboard produk. Tabel, grafik, dan matriks menjadi pusat perhatian. Elemen lain mengikuti hierarki yang tenang supaya angka mudah dibaca dan dibandingkan.

## 1. Prinsip

1. **Data lebih dulu.** Setiap elemen visual membawa informasi. Tidak ada ilustrasi, statistik contoh, atau grafik sebelum eksperimen dijalankan; keadaan kosong hanya berisi petunjuk langkah berikutnya.
2. **Warna fungsional.** Hijau selalu berarti algoritma iteratif (Standard), tembaga selalu berarti algoritma rekursif (Strassen). Warna lain hanya untuk status (valid, galat) dan skala korelasi.
3. **Bagian dipisah garis, bukan kartu.** Halaman tersusun dari bagian yang dipisah garis horizontal tipis. Panel berbingkai hanya dipakai untuk area kerja (form konfigurasi, upload) dan tidak pernah bersarang.
4. **Angka memakai font monospace dengan tabular numerals** agar kolom angka sejajar.
5. **Tidak bergantung pada warna saja.** Seri grafik dibedakan juga oleh marker dan pola garis; status validasi ditulis sebagai teks.

## 2. Token warna (`src/styles/tokens.css`)

| Token              | Nilai     | Peran                                               | Kontras pada #FFFFFF |
| ------------------ | --------- | --------------------------------------------------- | -------------------: |
| `--ml-bg`          | `#F7F7F5` | Latar halaman                                       |                    — |
| `--ml-surface`     | `#FFFFFF` | Panel, tabel, area grafik                           |                    — |
| `--ml-text`        | `#202520` | Teks utama                                          |              15,59:1 |
| `--ml-text-2`      | `#686D67` | Teks sekunder, keterangan                           |               5,29:1 |
| `--ml-green`       | `#365849` | Aksen utama, tombol utama, seri Iteratif, status OK |               7,93:1 |
| `--ml-copper`      | `#B66A38` | Seri Strassen pada grafik (garis dan marker)        |    4,11:1 (non-teks) |
| `--ml-copper-text` | `#8A4C22` | Teks berwarna tembaga (judul kolom Strassen)        |               6,69:1 |
| `--ml-border`      | `#DDDFDA` | Garis pemisah, bingkai tabel dan input              |                    — |
| `--ml-danger`      | `#9B2C2C` | Pesan galat, validasi gagal                         |               7,53:1 |
| `--ml-corr-neg`    | `#2F5D7C` | Ujung negatif skala korelasi (−1)                   |                    — |
| `--ml-corr-pos`    | `#9C3A35` | Ujung positif skala korelasi (+1)                   |                    — |

Teks sekunder pada latar halaman `#F7F7F5` memiliki kontras 4,93:1. Tembaga `#B66A38` (4,11:1) hanya dipakai untuk elemen grafis non-teks, yang menurut WCAG 2.1 (1.4.11) membutuhkan ≥ 3:1. Untuk teks dipakai varian gelap `#8A4C22`.

Skala heatmap korelasi sengaja memakai biru–putih–merah bata, berbeda dari pasangan hijau–tembaga, agar nilai korelasi tidak tertukar dengan identitas algoritma. Titik tengah 0 berwarna putih.

## 3. Tipografi

| Peran                       | Font          | Ukuran / berat                             |
| --------------------------- | ------------- | ------------------------------------------ |
| Judul halaman (`.h-page`)   | IBM Plex Sans | 1,5rem / 600                               |
| Judul bagian (`.h-section`) | IBM Plex Sans | 1,15rem / 600                              |
| Subjudul (`.h-sub`)         | IBM Plex Sans | 1rem / 600                                 |
| Teks isi                    | IBM Plex Sans | 15px / 400, line-height 1,55, lebar ≤ 72ch |
| Label form (`.ml-label`)    | IBM Plex Sans | 0,85rem / 500                              |
| Angka, matriks, kode, hasil | IBM Plex Mono | tabular-nums                               |

Font dibundel lokal melalui `@fontsource` (berat 400, 500, 600). Fallback: Segoe UI / system-ui untuk sans, ui-monospace / Menlo / Consolas untuk mono. Judul tidak dibuat besar; ukuran judul halaman hanya 1,6× teks isi.

## 4. Layout dan spacing

- Lebar konten maksimum 1.240px, padding horizontal 16px (ponsel) dan 24px (≥ 640px).
- Spacing memakai kelipatan 4/8px (skala Tailwind).
- Header ringkas: logo, nama, subjudul, identitas kelompok, lalu navigasi horizontal dengan penanda halaman aktif berupa garis bawah hijau.
- **Halaman Eksperimen** pada desktop: kolom kiri 400px untuk konfigurasi, kolom kanan untuk pratinjau matriks dan definisi ukuran; tabel dan grafik hasil berada di bawah, selebar konten. Pada layar < 1.024px semua menjadi satu kolom.
- Radius 4–8px. Bayangan tidak dipakai; pemisahan memakai garis 1px.

## 5. Komponen

| Komponen               | Kelas / berkas                               | Catatan                                                                                                                                                 |
| ---------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bagian halaman         | `.ml-section`                                | Garis atas 1px, jarak vertikal 32px                                                                                                                     |
| Panel kerja            | `.ml-panel`                                  | Latar putih, garis 1px, radius 8px; tidak boleh bersarang                                                                                               |
| Tombol                 | `.ml-btn`, `.ml-btn-primary`, `.ml-btn-sm`   | Tombol utama hijau solid; label kata kerja ("Jalankan eksperimen", "Unduh CSV")                                                                         |
| Input / select         | `.ml-input`, `.ml-select`                    | `aria-invalid` memberi garis merah; pesan galat memakai `role="alert"`                                                                                  |
| Pilihan ukuran         | `.ml-chip` (`SizeSelector`)                  | Tombol toggle dengan `aria-pressed`, plus input ukuran kustom                                                                                           |
| Kontrol segmen         | `.ml-seg`                                    | Mis. skala Linear / Log-log                                                                                                                             |
| Tabel                  | `.ml-table`, `.ml-table-wrap`                | Header lengket, angka rata kanan, baris dapat dibuka untuk detail; scroll horizontal di ponsel                                                          |
| Matriks                | `.ml-matrix` (`MatrixView`)                  | Kurung siku digambar dengan CSS, angka mono                                                                                                             |
| Blok kode / pseudocode | `.ml-code`, `.is-iterative`, `.is-recursive` | Garis kiri hijau atau tembaga sesuai algoritma                                                                                                          |
| Persamaan              | `.ml-eq`                                     | Mono, latar netral                                                                                                                                      |
| Progres                | `.ml-progress`                               | Batang tipis hijau, disertai teks "x/y ukuran selesai"                                                                                                  |
| Grafik running time    | `RunningTimeChart`                           | Iteratif: hijau, garis penuh, marker lingkaran. Strassen: tembaga, garis putus 7-4, marker persegi. Hibrida: abu-abu, garis titik, marker belah ketupat |
| Heatmap korelasi       | `CorrelationHeatmap`                         | SVG kustom, nilai di sel bila ≤ 12 fitur, tooltip `<title>`, sel tak terdefinisi diarsir                                                                |
| Flowchart              | `Flowchart`                                  | SVG kustom, bentuk standar (terminator, proses, keputusan)                                                                                              |
| Logo                   | `Logo`                                       | Glyph 2×2 dalam kurung siku, mewakili pembagian kuadran Strassen                                                                                        |

## 6. Aksesibilitas

- Fokus keyboard terlihat (`outline` hijau 2px) pada semua elemen interaktif; tautan "Lewati ke konten" di awal halaman.
- Navigasi memakai `<nav aria-label>` dan `aria-current="page"`.
- Baris tabel yang dapat dibuka dapat diakses dengan Enter/Spasi dan memiliki `aria-expanded`.
- Grafik dan heatmap memiliki `role="img"` dengan `aria-label` deskriptif; nilai heatmap dapat dibaca dari tooltip dan tabel korelasi di bawahnya.
- Status eksperimen diumumkan melalui `aria-live="polite"`.
- Tidak ada animasi dekoratif. Satu-satunya transisi adalah lebar batang progres, dan transisi itu dimatikan bila pengguna mengaktifkan `prefers-reduced-motion`.

## 7. Yang sengaja tidak dipakai

Gradient dekoratif, glassmorphism, neon, blur, hero besar, bento grid, kartu bersarang, ikon pada setiap judul, badge dekoratif, emoji, ilustrasi stok, statistik contoh, dan teks promosi. Satu-satunya gradasi warna di aplikasi adalah legenda skala heatmap, karena legenda itu memang mewakili skala nilai kontinu −1 sampai +1.
