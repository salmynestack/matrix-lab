import { Section } from '../components/layout/Section';
import { MatrixView } from '../components/matrix/MatrixView';
import { StandardFlowchart, StrassenFlowchart, StrassenWrapperFlowchart } from '../components/matrix/Flowchart';
import { fromRows, toRows } from '../algorithms/matrixOperations';
import { traceStrassenOneLevel } from '../analysis/strassenTrace';
import { GROUP } from '../data/group';
import { REFERENCES } from '../data/references';

const STANDARD_PSEUDOCODE = `function STANDARD-MULTIPLY(A, B)
    // A berukuran a × b, B berukuran b × c
    if kolom(A) ≠ baris(B) then
        error "dimensi tidak kompatibel"
    C ← matriks nol berukuran a × c
    for i ← 0 to a − 1 do
        for k ← 0 to b − 1 do
            aik ← A[i][k]
            for j ← 0 to c − 1 do
                C[i][j] ← C[i][j] + aik · B[k][j]
    return C`;

const STRASSEN_PSEUDOCODE = `function STRASSEN-MULTIPLY(A, B)          // pembungkus
    validasi dimensi dan nilai
    if A dan B persegi n × n then
        t ← 2^⌈log₂ n⌉                      // zero-padding ke pangkat dua
    else
        t ← 2^⌈log₂ min(a, b, c)⌉           // blok: pangkat dua ≥ dimensi terkecil
    A′, B′ ← ZERO-PAD(A, B) ke kelipatan t
    for setiap blok (I, J) dari C′ do
        C′[I][J] ← Σ_K STRASSEN(A′[I][K], B′[K][J], t)
    return CROP(C′, baris(A), kolom(B))

function STRASSEN(A, B, n)                  // n pangkat dua
    if n = 1 then
        return A[0][0] · B[0][0]            // base case
    bagi A menjadi A11, A12, A21, A22 dan B menjadi B11, B12, B21, B22
    M1 ← STRASSEN(A11 + A22, B11 + B22, n/2)
    M2 ← STRASSEN(A21 + A22, B11,       n/2)
    M3 ← STRASSEN(A11,       B12 − B22, n/2)
    M4 ← STRASSEN(A22,       B21 − B11, n/2)
    M5 ← STRASSEN(A11 + A12, B22,       n/2)
    M6 ← STRASSEN(A21 − A11, B11 + B12, n/2)
    M7 ← STRASSEN(A12 − A22, B21 + B22, n/2)
    C11 ← M1 + M4 − M5 + M7
    C12 ← M3 + M5
    C21 ← M2 + M4
    C22 ← M1 − M2 + M3 + M6
    return GABUNG(C11, C12, C21, C22)`;

const TOC = [
  ['algoritma', 'Penjelasan algoritma'],
  ['pseudocode', 'Pseudocode'],
  ['flowchart', 'Flowchart'],
  ['contoh', 'Contoh perhitungan manual'],
  ['perbandingan', 'Kelebihan dan kekurangan'],
  ['metodologi', 'Metodologi pengujian'],
  ['penggunaan', 'Cara penggunaan aplikasi'],
  ['referensi', 'Referensi'],
  ['anggota', 'Identitas kelompok'],
];

function ManualExample() {
  const A = fromRows([
    [1, 2],
    [3, 4],
  ]);
  const B = fromRows([
    [5, 6],
    [7, 8],
  ]);
  const t = traceStrassenOneLevel(A, B);
  const m = t.M.map((x) => x.data[0]);
  const A4 = fromRows([
    [1, 2, 3, 4],
    [5, 6, 7, 8],
    [9, 10, 11, 12],
    [13, 14, 15, 16],
  ]);
  const B4 = fromRows([
    [16, 15, 14, 13],
    [12, 11, 10, 9],
    [8, 7, 6, 5],
    [4, 3, 2, 1],
  ]);
  const t4 = traceStrassenOneLevel(A4, B4);
  const q = ['A11', 'A12', 'A21', 'A22'];

  return (
    <div className="grid gap-8">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="prose-ml text-[0.9rem]">
          <h3 className="h-sub mb-2" style={{ color: 'var(--ml-green)' }}>
            Standard, A = [1 2; 3 4], B = [5 6; 7 8]
          </h3>
          <p className="ml-eq">
            {`C11 = 1·5 + 2·7 = 19     C12 = 1·6 + 2·8 = 22
C21 = 3·5 + 4·7 = 43     C22 = 3·6 + 4·8 = 50`}
          </p>
          <p className="mt-3">
            Delapan perkalian (2³) dan empat penjumlahan matematis (2²·(2 − 1)). Dengan akumulasi dari nol, kode menjalankan delapan
            penjumlahan.
          </p>
        </div>
        <div className="prose-ml text-[0.9rem]">
          <h3 className="h-sub mb-2" style={{ color: 'var(--ml-copper-text)' }}>
            Strassen, matriks yang sama
          </h3>
          <p className="ml-eq">
            {`M1 = (1 + 4)(5 + 8) = ${m[0]}     M5 = (1 + 2)·8       = ${m[4]}
M2 = (3 + 4)·5       = ${m[1]}     M6 = (3 − 1)(5 + 6)  = ${m[5]}
M3 = 1·(6 − 8)       = ${m[2]}     M7 = (2 − 4)(7 + 8)  = ${m[6]}
M4 = 4·(7 − 5)       = ${m[3]}

C11 = M1 + M4 − M5 + M7 = ${toRows(t.result)[0][0]}
C12 = M3 + M5           = ${toRows(t.result)[0][1]}
C21 = M2 + M4           = ${toRows(t.result)[1][0]}
C22 = M1 − M2 + M3 + M6 = ${toRows(t.result)[1][1]}`}
          </p>
          <p className="mt-3">
            Tujuh perkalian dan delapan belas penjumlahan/pengurangan. Hasilnya sama dengan Standard. Nilai di atas dihitung langsung oleh
            kode aplikasi.
          </p>
        </div>
      </div>
      <div>
        <h3 className="h-sub mb-2">Ilustrasi pembagian submatriks (4 × 4 → empat kuadran 2 × 2)</h3>
        <div className="flex flex-wrap items-start gap-8">
          <MatrixView label="A" values={toRows(A4)} totalRows={4} totalCols={4} digits={0} />
          <div className="grid grid-cols-2 gap-3">
            {t4.A.map((Q, i) => (
              <MatrixView key={q[i]} label={q[i]} values={toRows(Q)} totalRows={2} totalCols={2} digits={0} />
            ))}
          </div>
          <MatrixView label="C = A·B (Strassen satu tingkat)" values={toRows(t4.result)} totalRows={4} totalCols={4} digits={0} />
        </div>
        <p className="mt-3 mb-0 max-w-[72ch] text-[0.88rem] text-ink-2">
          Setiap kuadran berukuran n/2. Dalam implementasi, kuadran tidak disalin: fungsi rekursif menerima posisi awal (offset) dan lebar
          baris (stride) dari matriks induk, sehingga pembagian berbiaya Θ(1).
        </p>
      </div>
    </div>
  );
}

export function Documentation() {
  return (
    <div className="grid gap-8 pt-8 lg:grid-cols-[200px_minmax(0,1fr)]">
      <nav aria-label="Daftar isi dokumentasi" className="hidden lg:block">
        <div className="sticky top-6">
          <p className="mt-0 mb-2 text-[0.82rem] font-medium text-ink-2">Daftar isi</p>
          <ul className="m-0 list-none p-0 text-[0.86rem]">
            {TOC.map(([id, label]) => (
              <li key={id} className="mb-1.5">
                <a
                  href={`#/dokumentasi`}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  style={{ textDecoration: 'none' }}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>
      <div>
        <h1 className="h-page">Dokumentasi</h1>
        <p className="mt-2 mb-0 max-w-[72ch] text-ink-2">{GROUP.title}.</p>

        <Section id="algoritma" title="Penjelasan algoritma">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="prose-ml text-[0.92rem]">
              <h3 className="h-sub mb-2" style={{ color: 'var(--ml-green)' }}>
                Iteratif: Standard Matrix Multiplication
              </h3>
              <p>
                Untuk A berukuran a × b dan B berukuran b × c, setiap elemen hasil C(i, j) adalah jumlah perkalian baris i dari A dengan
                kolom j dari B: C(i, j) = Σₖ A(i, k)·B(k, j). Algoritma ini memakai tiga perulangan bersarang tanpa rekursi.
              </p>
              <p>
                Implementasi memakai urutan perulangan i → k → j. Urutan ini menghitung penjumlahan yang sama dengan urutan i → j → k,
                tetapi membaca baris B dan C secara berurutan di memori sehingga lebih ramah cache.
              </p>
              <p>
                Relevansi: Zᵀ·Z dan Z·W pada studi kasus adalah perkalian matriks persegi panjang dengan dimensi dalam besar (m transaksi).
                Standard menanganinya langsung tanpa padding, dengan biaya Θ(p²·m).
              </p>
            </div>
            <div className="prose-ml text-[0.92rem]">
              <h3 className="h-sub mb-2" style={{ color: 'var(--ml-copper-text)' }}>
                Rekursif: Strassen Matrix Multiplication
              </h3>
              <p>
                Strassen (1969) menerapkan Divide & Conquer: matriks dibagi menjadi empat kuadran, lalu hasil dihitung dari tujuh perkalian
                rekursif M1–M7 (bukan delapan seperti Divide & Conquer biasa) dan beberapa penjumlahan/pengurangan. Base case adalah n = 1.
              </p>
              <p>
                Matriks yang ukurannya bukan pangkat dua di-zero-padding lalu hasilnya di-crop. Untuk Zᵀ·Z yang sangat tidak persegi,
                perkalian dipecah menjadi blok t × t, dengan t pangkat dua terkecil yang ≥ dimensi terkecil, lalu setiap pasangan blok
                dikalikan dengan Strassen. Dengan cara ini tidak perlu membentuk matriks persegi raksasa.
              </p>
              <p>
                Relevansi: pembentukan matriks korelasi dan transformasi data didominasi perkalian matriks. Strassen dipilih sebagai
                algoritma rekursif karena menurunkan kompleksitas asimtotik perkalian matriks, sehingga dapat diuji apakah keunggulan
                teoretis itu terlihat pada data transaksi.
              </p>
            </div>
          </div>
        </Section>

        <Section id="pseudocode" title="Pseudocode">
          <div className="grid gap-6 xl:grid-cols-2">
            <div>
              <h3 className="h-sub mb-2">Standard Matrix Multiplication</h3>
              <pre className="ml-code is-iterative">{STANDARD_PSEUDOCODE}</pre>
            </div>
            <div>
              <h3 className="h-sub mb-2">Strassen Matrix Multiplication</h3>
              <pre className="ml-code is-recursive">{STRASSEN_PSEUDOCODE}</pre>
            </div>
          </div>
          <p className="mt-3 mb-0 max-w-[72ch] text-[0.88rem] text-ink-2">
            Kode sumber lengkap: <span className="code-inline">src/algorithms/standard.ts</span> dan{' '}
            <span className="code-inline">src/algorithms/strassen.ts</span>. Varian hibrida memakai fungsi yang sama dengan base case
            iteratif untuk n ≤ threshold dan selalu diberi label terpisah.
          </p>
        </Section>

        <Section id="flowchart" title="Flowchart">
          <div className="grid gap-8">
            <StandardFlowchart />
            <div className="grid gap-8 xl:grid-cols-[auto_minmax(0,1fr)]">
              <StrassenWrapperFlowchart />
              <StrassenFlowchart />
            </div>
          </div>
        </Section>

        <Section id="contoh" title="Contoh perhitungan manual">
          <ManualExample />
        </Section>

        <Section id="perbandingan" title="Kelebihan dan kekurangan">
          <div className="ml-table-wrap">
            <table className="ml-table">
              <thead>
                <tr>
                  <th scope="col">Aspek</th>
                  <th scope="col">Standard (iteratif)</th>
                  <th scope="col">Strassen (rekursif)</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Kompleksitas waktu', 'Θ(n³); Θ(a·b·c) untuk persegi panjang', 'Θ(n^log₂7) ≈ Θ(n^2,807)'],
                  ['Kompleksitas ruang tambahan', 'Θ(1) selain matriks hasil', 'Θ(n²) untuk buffer per tingkat dan padding'],
                  ['Perkalian skalar (n = 2^k)', 'n³ = 8^k', '7^k'],
                  ['Penjumlahan', 'n³ (akumulasi)', 'Lebih banyak: 18 operasi matriks (n/2)² per pemanggilan'],
                  ['Bentuk masukan', 'Sembarang a×b · b×c tanpa padding', 'Butuh pangkat dua: padding atau pemrosesan blok'],
                  [
                    'Stabilitas numerik',
                    'Galat pembulatan kecil dan mudah dianalisis',
                    'Galat sedikit lebih besar karena operasi tambahan',
                  ],
                  ['Kemudahan implementasi', 'Sederhana, mudah diverifikasi', 'Lebih kompleks (rekursi, buffer, padding)'],
                  ['Kinerja praktis', 'Unggul pada ukuran kecil–menengah', 'Berpotensi unggul pada n besar, terutama dengan threshold'],
                ].map(([a, s, r]) => (
                  <tr key={a}>
                    <td>{a}</td>
                    <td style={{ whiteSpace: 'normal' }}>{s}</td>
                    <td style={{ whiteSpace: 'normal' }}>{r}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section id="metodologi" title="Metodologi pengujian">
          <ol className="prose-ml m-0 pl-5 text-[0.92rem]">
            <li>
              Kedua algoritma dijalankan di Web Worker yang sama secara berurutan, tidak paralel, dengan matriks masukan yang identik
              (Float64Array).
            </li>
            <li>
              Running time diukur dengan performance.now() di dalam worker. Waktu parsing CSV, preprocessing, komunikasi antar thread, dan
              rendering UI tidak termasuk.
            </li>
            <li>Setiap algoritma menjalani warm-up (default 2 kali) agar kompilasi JIT tidak ikut terukur.</li>
            <li>Ukuran sangat kecil dijalankan berulang dalam satu batch hingga ≥ 5 ms; waktu per eksekusi = total / jumlah batch.</li>
            <li>Pengukuran diulang R kali (default 5) dengan urutan algoritma dibalik setiap pengulangan (A-B, B-A, …).</li>
            <li>Dilaporkan minimum, maksimum, rata-rata, median, dan simpangan baku; tabel dan grafik memakai median.</li>
            <li>
              Speedup = median Iteratif / median Strassen. Nilai di atas 1 berarti Strassen lebih cepat. Pembagian dengan nol dicegah dan
              variasi tinggi ditandai.
            </li>
            <li>Padding dan cropping Strassen termasuk dalam waktu yang diukur.</li>
            <li>Hasil kedua algoritma dibandingkan dengan kriteria |a − b| ≤ atol + rtol·max(|a|, |b|) di luar pengukuran waktu.</li>
            <li>Matriks sintetis dan sampling transaksi memakai seed tetap; spesifikasi browser dan perangkat dicatat otomatis.</li>
          </ol>
        </Section>

        <Section id="penggunaan" title="Cara penggunaan aplikasi">
          <ol className="prose-ml m-0 pl-5 text-[0.92rem]">
            <li>
              Unduh <span className="code-inline">creditcard.csv</span> dari{' '}
              <a href={GROUP.datasetUrl} target="_blank" rel="noreferrer">
                Kaggle
              </a>{' '}
              dan unggah di halaman <a href="#/studi-kasus">Studi Kasus</a>.
            </li>
            <li>Periksa ringkasan dataset dan pilih fitur (default: Time, V1–V28, Amount).</li>
            <li>
              Di halaman <a href="#/eksperimen">Eksperimen</a>, pilih jenis eksperimen, algoritma, ukuran masukan, pengulangan, dan seed.
            </li>
            <li>Pilih Jalankan eksperimen. Progres tampil per ukuran; Batalkan menghentikan worker seketika.</li>
            <li>Baca tabel dan grafik. Klik baris tabel untuk statistik lengkap. Unduh CSV atau JSON untuk laporan.</li>
            <li>
              Buka halaman <a href="#/analisis">Analisis</a> untuk heatmap korelasi, hasil transformasi, estimasi eksponen, dan crossover
              point.
            </li>
          </ol>
        </Section>

        <Section id="referensi" title="Referensi">
          <ol className="m-0 pl-6 text-[0.88rem] leading-relaxed">
            {REFERENCES.map((r) => (
              <li key={r.id} className="mb-1.5 max-w-[90ch]">
                {r.text}
                {r.url && (
                  <>
                    {' '}
                    <a href={r.url} target="_blank" rel="noreferrer" className="break-all">
                      {r.url}
                    </a>
                  </>
                )}
              </li>
            ))}
          </ol>
        </Section>

        <Section id="anggota" title="Identitas kelompok">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="ml-table-wrap">
              <table className="ml-table">
                <thead>
                  <tr>
                    <th scope="col">No.</th>
                    <th scope="col">Nama</th>
                    <th scope="col">NIM</th>
                  </tr>
                </thead>
                <tbody>
                  {GROUP.members.map((m, i) => (
                    <tr key={m.nim}>
                      <td className="num">{i + 1}</td>
                      <td>{m.name}</td>
                      <td className="num">{m.nim}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[0.9rem]">
              <dt className="text-ink-2">Mata kuliah</dt>
              <dd className="m-0">{GROUP.course}</dd>
              <dt className="text-ink-2">Semester</dt>
              <dd className="m-0">{GROUP.semester}</dd>
              <dt className="text-ink-2">Kelompok</dt>
              <dd className="m-0">{GROUP.number}</dd>
              <dt className="text-ink-2">Kelas</dt>
              <dd className="m-0">{GROUP.className}</dd>
              <dt className="text-ink-2">Kode dosen</dt>
              <dd className="m-0">{GROUP.lecturerCode}</dd>
              <dt className="text-ink-2">Tema</dt>
              <dd className="m-0">{GROUP.topic}</dd>
              <dt className="text-ink-2">Domain</dt>
              <dd className="m-0">{GROUP.domain}</dd>
            </dl>
          </div>
        </Section>
      </div>
    </div>
  );
}
