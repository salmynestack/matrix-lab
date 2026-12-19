import { useMemo, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { Callout, EmptyState, Section } from '../components/layout/Section';
import { DataPreviewTable } from '../components/tables/DataPreviewTable';
import { FeatureSelector } from '../components/forms/FeatureSelector';
import { COLUMN_INFO } from '../data/columns';
import { GROUP } from '../data/group';
import { useDatasetLoader } from '../hooks/useDatasetLoader';
import { useAppDispatch, useAppState } from '../state/AppState';
import { fmtBytes, fmtInt, fmtMs, fmtNum, fmtPct } from '../utils/format';

function columnSummary(col: Float64Array) {
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  for (let i = 0; i < col.length; i++) {
    const v = col[i];
    if (v < min) min = v;
    if (v > max) max = v;
    sum += v;
  }
  return { min, max, mean: sum / col.length };
}

function UploadPanel() {
  const { dataset } = useAppState();
  const { load, cancel } = useDatasetLoader();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const onFiles = (files: FileList | null) => {
    const f = files?.[0];
    if (f) load(f);
  };

  return (
    <div className="ml-panel p-4">
      <h2 className="h-sub mb-1">Unggah dataset</h2>
      <p className="mt-0 mb-3 text-[0.86rem] text-ink-2">
        File <span className="code-inline">creditcard.csv</span> dibaca di browser ini saja dan tidak dikirim ke server mana pun.
      </p>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          onFiles(e.dataTransfer.files);
        }}
        className={`rounded-md border border-dashed px-4 py-6 text-center ${dragOver ? 'border-green bg-green-soft' : 'border-line-strong bg-bg'}`}
      >
        <Upload size={20} strokeWidth={1.6} aria-hidden="true" className="mx-auto mb-2 text-ink-2" />
        <p className="m-0 text-[0.88rem]">Tarik file CSV ke sini, atau</p>
        <button
          type="button"
          className="ml-btn ml-btn-primary mt-2"
          onClick={() => inputRef.current?.click()}
          disabled={dataset.status === 'loading'}
        >
          Pilih file CSV
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          aria-label="Pilih file creditcard.csv"
          data-testid="dataset-input"
          onChange={(e) => {
            onFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {dataset.status === 'loading' && (
        <div className="mt-3" aria-live="polite">
          <div className="flex justify-between text-[0.82rem] text-ink-2">
            <span>
              Membaca {dataset.fileName} ({fmtBytes(dataset.fileSize ?? 0)})
            </span>
            <span className="num">{fmtInt(dataset.rowsRead)} baris</span>
          </div>
          <div className="ml-progress mt-1">
            <div style={{ width: `${Math.round(dataset.progress * 100)}%` }} />
          </div>
          <button type="button" className="ml-btn ml-btn-sm mt-2" onClick={cancel}>
            Batalkan
          </button>
        </div>
      )}
      {dataset.status === 'error' && (
        <div className="mt-3">
          <Callout tone="error">{dataset.error}</Callout>
        </div>
      )}
      {dataset.status === 'ready' && dataset.report && (
        <p className="mt-3 mb-0 text-[0.86rem]" aria-live="polite">
          <span className="ml-status-ok font-medium">Dataset siap.</span> {fmtInt(dataset.rowCount)} transaksi valid dari {dataset.fileName}
          , dibaca dalam <span className="num">{fmtMs(dataset.report.parseTimeMs)} ms</span>.
        </p>
      )}
      <p className="ml-hint mt-3 mb-0">
        Belum punya file? Unduh dari{' '}
        <a href={GROUP.datasetUrl} target="_blank" rel="noreferrer">
          Kaggle (mlg-ulb/creditcardfraud)
        </a>
        , ekstrak arsip ZIP-nya, lalu unggah <span className="code-inline">creditcard.csv</span> (±144 MB).
      </p>
    </div>
  );
}

function DatasetSummary() {
  const { dataset } = useAppState();
  const summary = useMemo(() => {
    if (!dataset.columns) return null;
    return { time: columnSummary(dataset.columns.Time), amount: columnSummary(dataset.columns.Amount) };
  }, [dataset.columns]);
  if (dataset.status !== 'ready' || !dataset.report || !summary) {
    return (
      <EmptyState>Ringkasan muncul setelah dataset diunggah. Semua angka di bagian ini dihitung dari file yang kamu unggah.</EmptyState>
    );
  }
  const r = dataset.report;
  const total = r.classCounts.normal + r.classCounts.fraud;
  const items: [string, string][] = [
    ['File', `${r.fileName} (${fmtBytes(r.fileSizeBytes)})`],
    ['Baris data dibaca', fmtInt(r.totalDataRows)],
    ['Transaksi valid', fmtInt(dataset.rowCount)],
    ['Baris tidak valid', `${fmtInt(r.invalidRows)} (tidak dimasukkan, tercatat)`],
    ['Jumlah kolom', `${r.header.length} (${r.extraColumns.length} di luar struktur resmi)`],
    ['Transaksi normal (Class = 0)', `${fmtInt(r.classCounts.normal)} (${fmtPct(r.classCounts.normal / total)})`],
    ['Transaksi fraud (Class = 1)', `${fmtInt(r.classCounts.fraud)} (${fmtPct(r.classCounts.fraud / total)})`],
    ['Duplikat persis', `${fmtInt(r.duplicateRows)} baris (tetap disimpan)`],
    ['Amount = 0', `${fmtInt(r.zeroAmountRows)} transaksi`],
    ['Rentang Time', `${fmtInt(summary.time.min)} – ${fmtInt(summary.time.max)} detik (≈ ${fmtNum(summary.time.max / 3600, 1)} jam)`],
    ['Rentang Amount', `${fmtNum(summary.amount.min, 2)} – ${fmtNum(summary.amount.max, 2)}, rata-rata ${fmtNum(summary.amount.mean, 2)}`],
    ['Waktu parsing', `${fmtMs(r.parseTimeMs)} ms (terpisah dari waktu algoritma)`],
  ];
  return (
    <dl className="m-0 grid gap-x-6 gap-y-1.5 text-[0.88rem] sm:grid-cols-[minmax(180px,auto)_1fr]">
      {items.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-ink-2">{k}</dt>
          <dd className="num m-0">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CaseStudy() {
  const { dataset, features, includeClass } = useAppState();
  const dispatch = useAppDispatch();

  return (
    <div>
      <div className="grid gap-8 pt-8 pb-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="prose-ml">
          <h1 className="h-page mb-3">Korelasi dan transformasi data transaksi kartu kredit dengan perkalian matriks</h1>
          <p>
            Bank menganalisis ratusan ribu transaksi kartu kredit untuk memahami pola nominal, waktu, dan karakteristik transaksi. Dua
            operasi dasar dalam analisis itu adalah <strong>matriks korelasi</strong> antar fitur transaksi dan{' '}
            <strong>transformasi data</strong> (pembobotan atau pemilihan fitur). Keduanya bermuara pada perkalian matriks:
          </p>
          <p className="ml-eq">
            R = (Zᵀ × Z) / (m − 1)
            <br />Y = Z × W
          </p>
          <p className="mt-3">
            Matrix Lab mengerjakan kedua operasi tersebut pada{' '}
            <a href={GROUP.datasetUrl} target="_blank" rel="noreferrer">
              Credit Card Fraud Detection Dataset
            </a>{' '}
            memakai dua algoritma: <strong style={{ color: 'var(--ml-green)' }}>Standard Matrix Multiplication</strong> (iteratif, Θ(n³))
            dan <strong style={{ color: 'var(--ml-copper-text)' }}>Strassen</strong> (rekursif, Divide & Conquer, Θ(n^log₂7) ≈ Θ(n²·⁸⁰⁷)),
            lalu mengukur dan membandingkan running time keduanya pada berbagai ukuran masukan.
          </p>
          <p>
            Fokus proyek adalah efisiensi algoritma perkalian matriks. Aplikasi ini tidak membangun model prediksi fraud, dan korelasi yang
            dihasilkan tidak membuktikan sebab-akibat maupun keberadaan fraud.
          </p>
          <h2 className="h-sub mt-6 mb-2">Alur penggunaan</h2>
          <ol>
            <li>
              Unggah <span className="code-inline">creditcard.csv</span> pada panel di samping.
            </li>
            <li>Periksa ringkasan data dan pilih fitur transaksi yang akan dianalisis.</li>
            <li>
              Buka halaman <a href="#/eksperimen">Eksperimen</a>, pilih algoritma dan ukuran masukan, lalu jalankan.
            </li>
            <li>
              Baca matriks korelasi, heatmap, dan analisis kompleksitas di halaman <a href="#/analisis">Analisis</a>.
            </li>
          </ol>
          <a href="#/eksperimen" className="ml-btn ml-btn-primary mt-1" style={{ textDecoration: 'none' }}>
            Buka halaman Eksperimen
          </a>
        </div>
        <div className="grid content-start gap-4">
          <UploadPanel />
        </div>
      </div>

      <Section
        id="dataset"
        title="Informasi dataset"
        description={
          <>
            Sumber:{' '}
            <a href={GROUP.datasetUrl} target="_blank" rel="noreferrer">
              kaggle.com/datasets/mlg-ulb/creditcardfraud
            </a>{' '}
            (Machine Learning Group, Université Libre de Bruxelles).
          </>
        }
      >
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="prose-ml text-[0.92rem]">
            <p>
              Dataset berisi transaksi kartu kredit pemegang kartu di Eropa selama dua hari pada September 2013. Seluruh fitur bernilai
              numerik. Demi kerahasiaan, fitur asli ditransformasi dengan PCA menjadi V1–V28; hanya{' '}
              <span className="code-inline">Time</span> dan <span className="code-inline">Amount</span> yang tidak ditransformasi.
            </p>
            <p>
              Dataset <strong>tidak</strong> memiliki kategori merchant, nama nasabah, nomor rekening, lokasi, atau jenis transaksi.
              Satu-satunya atribut kategori adalah <span className="code-inline">Class</span> (normal/fraud). Karena itu, “kategori” pada
              deskripsi studi kasus dimaknai sebagai Class, dengan keterbatasan bahwa Class adalah label kejadian fraud, bukan kategori
              bisnis transaksi.
            </p>
          </div>
          <div>
            <h3 className="h-sub mb-2">Ringkasan data aktual</h3>
            <DatasetSummary />
          </div>
        </div>
      </Section>

      <Section id="atribut" title="Struktur atribut">
        <div className="ml-table-wrap">
          <table className="ml-table">
            <thead>
              <tr>
                <th scope="col">Atribut</th>
                <th scope="col">Tipe</th>
                <th scope="col">Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {COLUMN_INFO.map((c) => (
                <tr key={c.name}>
                  <td className="mono">{c.name}</td>
                  <td>{c.type}</td>
                  <td style={{ whiteSpace: 'normal' }}>{c.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="pratinjau" title="Pratinjau data" description="Ditampilkan 10 baris per halaman; dataset lengkap tidak dimuat ke tabel.">
        {dataset.status === 'ready' && dataset.columns ? (
          <DataPreviewTable columns={dataset.columns} rowCount={dataset.rowCount} />
        ) : (
          <EmptyState>Unggah creditcard.csv untuk melihat pratinjau baris transaksi.</EmptyState>
        )}
      </Section>

      <Section
        id="fitur"
        title="Pemilihan fitur"
        description="Fitur terpilih membentuk kolom matriks X (m × p). Pilihan ini dipakai pada eksperimen korelasi dan transformasi."
      >
        <FeatureSelector
          value={features}
          onChange={(f) => dispatch({ type: 'features/set', features: f })}
          includeClass={includeClass}
          onIncludeClass={(v) => dispatch({ type: 'features/includeClass', value: v })}
        />
      </Section>

      <Section
        id="preprocessing"
        title="Preprocessing data"
        description="Seluruh tahap dijalankan dengan TypeScript di Web Worker, terpisah dari pengukuran waktu algoritma."
      >
        <div className="grid gap-8 lg:grid-cols-2">
          <ol className="m-0 pl-5 text-[0.9rem] leading-relaxed">
            <li>Membaca CSV secara bertahap (per potongan 4 MB) dengan Papa Parse.</li>
            <li>Memvalidasi struktur 31 kolom: Time, V1–V28, Amount, Class.</li>
            <li>Menandai sel kosong, teks non-numerik, NaN, dan ±Infinity, serta Class selain 0/1.</li>
            <li>Mengonversi seluruh atribut ke angka Float64.</li>
            <li>Menentukan fitur yang dipakai (p kolom).</li>
            <li>Memilih m transaksi: m baris pertama, acak, atau acak berstrata per Class (seed tetap).</li>
            <li>Membentuk matriks fitur X berukuran m × p.</li>
            <li>Menghitung rata-rata μ setiap fitur.</li>
            <li>Menghitung simpangan baku sampel σ (pembagi m − 1).</li>
            <li>Standardisasi Z-score: Z(i, j) = (X(i, j) − μ(j)) / σ(j).</li>
            <li>Mengeluarkan dan menandai fitur dengan varians nol (korelasinya tidak terdefinisi).</li>
            <li>Membentuk transpose Zᵀ untuk perhitungan R = Zᵀ·Z / (m − 1).</li>
          </ol>
          <div>
            <h3 className="h-sub mb-2">Catatan perubahan data</h3>
            {dataset.report ? (
              <ul className="m-0 pl-5 text-[0.9rem]">
                {dataset.report.changes.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            ) : (
              <EmptyState>Catatan perubahan tersedia setelah dataset dibaca.</EmptyState>
            )}
            <h3 className="h-sub mt-5 mb-2">Pengaruh sampling</h3>
            <p className="m-0 text-[0.9rem]">
              Fraud hanya ±0,17% transaksi. Pada sampel acak berukuran 1.000, jumlah fraud yang diharapkan kurang dari dua, dan sampel kecil
              bisa tidak memuat fraud sama sekali sehingga Class bervarians nol. Sampling berstrata menjaga proporsi normal/fraud tetap sama
              dengan dataset, sedangkan “m baris pertama” hanya mewakili awal periode pengamatan.
            </p>
          </div>
        </div>
      </Section>
    </div>
  );
}
