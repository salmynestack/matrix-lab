import type { ReactNode } from 'react';
import type { BenchmarkRow, CorrelationExtra, ExperimentMode, TransformExtra } from '../benchmark/benchmark';
import { MODE_LABEL } from '../benchmark/benchmark';
import { CorrelationHeatmap } from '../components/charts/CorrelationHeatmap';
import { RunningTimeChart } from '../components/charts/RunningTimeChart';
import { Callout, EmptyState, Section } from '../components/layout/Section';
import { MatrixView } from '../components/matrix/MatrixView';
import { CorrelationTable } from '../components/tables/CorrelationTable';
import { doublingRatios, findCrossover, fitAlgorithm } from '../analysis/empirical';
import { standardCount, strassenCount } from '../analysis/complexity';
import { topCorrelations } from '../analysis/correlation';
import { SAMPLING_LABEL } from '../data/sampling';
import { useAppState, type RunState } from '../state/AppState';
import { ALGORITHM_LABEL, type AlgorithmId, type Matrix } from '../types/matrix';
import { fmtInt, fmtMs, fmtNum, fmtRatio, fmtSci } from '../utils/format';

function CorrelationSection({ run, extra }: { run: RunState; extra: CorrelationExtra }) {
  const p = extra.features.length;
  const R: Matrix = { rows: p, cols: p, data: Float64Array.from(extra.R) };
  const involving = (name: string) => topCorrelations(R, extra.features, 5, (a, b) => a === name || b === name);
  const vPairs = topCorrelations(R, extra.features, 1, (a, b) => /^V\d+$/.test(a) && /^V\d+$/.test(b));
  const config = run.config.mode === 'correlation' ? run.config : null;
  const describe = (pairs: ReturnType<typeof involving>, name: string) =>
    pairs.length === 0
      ? 'tidak termasuk dalam fitur terpilih'
      : pairs.map((x) => `${x.a === name ? x.b : x.a} (r = ${fmtNum(x.r, 3)})`).join(', ');

  return (
    <>
      <div className="mb-5 grid gap-x-8 gap-y-1 text-[0.88rem] md:grid-cols-2">
        <p className="m-0">
          Sampel: <span className="num">m = {fmtInt(extra.m)}</span> transaksi
          {config ? `, ${SAMPLING_LABEL[config.sampling]}, seed ${config.seed}` : ''}
          {extra.sampleClassCounts
            ? ` (${fmtInt(extra.sampleClassCounts.normal)} normal, ${fmtInt(extra.sampleClassCounts.fraud)} fraud)`
            : ''}
          .
        </p>
        <p className="m-0">
          R berukuran{' '}
          <span className="num">
            {p} × {p}
          </span>
          , dihitung dengan {ALGORITHM_LABEL[extra.source]} lalu dibagi (m − 1).
        </p>
        <p className={`m-0 ${extra.check.passed ? 'ml-status-ok' : 'ml-status-bad'}`}>
          Sifat matriks korelasi: {extra.check.symmetric ? 'simetris' : 'tidak simetris'}, diagonal {extra.check.diagonalOk ? '= 1' : '≠ 1'}{' '}
          (deviasi maks {fmtSci(extra.check.maxDiagonalDeviation)}), rentang [{fmtNum(extra.check.minValue, 4)},{' '}
          {fmtNum(extra.check.maxValue, 4)}].
        </p>
        <p className={`m-0 ${extra.vsDirect.passed ? 'ml-status-ok' : 'ml-status-bad'}`}>
          Dibandingkan korelasi Pearson langsung per pasangan: galat absolut maks {fmtSci(extra.vsDirect.maxAbsError)} (
          {extra.vsDirect.passed ? 'sesuai' : 'melampaui toleransi'}).
        </p>
      </div>
      {extra.excludedFeatures.length > 0 && (
        <div className="mb-5">
          <Callout tone="warn">
            Fitur berikut dikeluarkan karena varians nol pada sampel ini, sehingga korelasinya tidak terdefinisi:{' '}
            {extra.excludedFeatures.map((e) => e.name).join(', ')}.
            {extra.excludedFeatures.some((e) => e.name === 'Class') &&
              ' Sampel tidak memuat transaksi fraud; gunakan m lebih besar atau sampling berstrata.'}
          </Callout>
        </div>
      )}
      <div className="grid gap-8 xl:grid-cols-[auto_minmax(0,1fr)]">
        <CorrelationHeatmap names={extra.features} R={extra.R} undefinedNames={extra.excludedFeatures.map((e) => e.name)} />
        <div className="prose-ml text-[0.9rem]">
          <h3 className="h-sub mb-2">Pembacaan hasil</h3>
          <ul>
            <li>Amount paling berkorelasi dengan: {describe(involving('Amount'), 'Amount')}.</li>
            <li>Time paling berkorelasi dengan: {describe(involving('Time'), 'Time')}.</li>
            {vPairs[0] && (
              <li>
                Korelasi terbesar antar sesama fitur PCA: {vPairs[0].a} dan {vPairs[0].b} (r = {fmtNum(vPairs[0].r, 3)}). Komponen PCA
                dirancang saling tidak berkorelasi pada data tempat PCA dihitung, sehingga nilai antar V umumnya mendekati nol; penyimpangan
                pada sampel kecil adalah efek sampling.
              </li>
            )}
            {extra.features.includes('Class') && <li>Class paling berkorelasi dengan: {describe(involving('Class'), 'Class')}.</li>}
          </ul>
          <p>
            Korelasi Pearson hanya mengukur hubungan linear. Nilai r yang besar tidak membuktikan sebab-akibat, dan korelasi fitur dengan
            Class tidak berarti fitur tersebut cukup untuk mendeteksi fraud. Makna bisnis V1–V28 tidak dipublikasikan, sehingga
            interpretasinya terbatas.
          </p>
          <h3 className="h-sub mt-4 mb-2">Pasangan dengan |r| terbesar</h3>
          <ol className="num text-[0.84rem]">
            {extra.topPairs.slice(0, 8).map((x) => (
              <li key={`${x.a}-${x.b}`}>
                {x.a} × {x.b}: {fmtNum(x.r, 4)}
              </li>
            ))}
          </ol>
        </div>
      </div>
      <h3 className="h-sub mt-8 mb-2">Tabel matriks korelasi</h3>
      <CorrelationTable names={extra.features} R={extra.R} />
    </>
  );
}

function TransformSection({ extra }: { extra: TransformExtra }) {
  return (
    <>
      <div className="mb-4 grid gap-x-8 gap-y-1 text-[0.88rem] md:grid-cols-3">
        <p className="m-0">
          Z:{' '}
          <span className="num">
            {fmtInt(extra.zDims[0])} × {extra.zDims[1]}
          </span>
        </p>
        <p className="m-0">
          W:{' '}
          <span className="num">
            {extra.wDims[0]} × {extra.wDims[1]}
          </span>{' '}
          ({extra.description})
        </p>
        <p className="m-0">
          Y = Z·W:{' '}
          <span className="num">
            {fmtInt(extra.yDims[0])} × {extra.yDims[1]}
          </span>
        </p>
      </div>
      {extra.identityExact !== null && (
        <p className={`mt-0 mb-4 text-[0.88rem] ${extra.identityExact ? 'ml-status-ok' : 'ml-status-bad'}`}>
          Validasi identitas: Y {extra.identityExact ? 'sama persis' : 'tidak sama'} dengan Z.
        </p>
      )}
      <div className="flex flex-wrap gap-8">
        <MatrixView
          label="Sebelum transformasi (Z)"
          values={extra.zPreview}
          totalRows={extra.zDims[0]}
          totalCols={extra.zDims[1]}
          colLabels={extra.features}
        />
        <MatrixView label="W" values={extra.wPreview} totalRows={extra.wDims[0]} totalCols={extra.wDims[1]} digits={1} />
        <MatrixView
          label="Sesudah transformasi (Y)"
          values={extra.yPreview}
          totalRows={extra.yDims[0]}
          totalCols={extra.yDims[1]}
          colLabels={extra.outputNames}
        />
      </div>
      <p className="mt-4 mb-0 max-w-[72ch] text-[0.88rem] text-ink-2">
        {extra.spec.kind === 'identity' &&
          'Matriks identitas dipakai untuk memastikan kedua algoritma tidak mengubah data: hasil harus sama dengan masukan.'}
        {extra.spec.kind === 'diagonal' &&
          'Matriks diagonal mengalikan setiap kolom Z dengan bobotnya, misalnya memberi skala lebih besar pada Amount untuk analisis berbasis jarak. Pembobotan ini tidak diuji pengaruhnya terhadap deteksi fraud.'}
        {extra.spec.kind === 'selection' &&
          'Matriks seleksi berisi 0 dan 1 sehingga Y hanya memuat fitur terpilih; ini transformasi dimensi dari p ke q kolom.'}
      </p>
    </>
  );
}

function EmpiricalBlock({ rows, mode }: { rows: BenchmarkRow[]; mode: ExperimentMode }) {
  const ids = (['standard', 'strassen', 'strassen-hybrid'] as AlgorithmId[]).filter((id) => rows.some((r) => r.timings[id]));
  const minX = mode === 'square' ? 32 : 500;
  const theory: Record<AlgorithmId, string> =
    mode === 'square'
      ? { standard: '3 (n³)', strassen: '≈ 2,807 (n^log₂7)', 'strassen-hybrid': 'antara 2,807 dan 3' }
      : { standard: '1 (linear terhadap m)', strassen: '1 (linear terhadap m)', 'strassen-hybrid': '1 (linear terhadap m)' };
  const crossover = findCrossover(rows, 'strassen');
  const hybridCross = ids.includes('strassen-hybrid') ? findCrossover(rows, 'strassen-hybrid') : null;
  const symbol = mode === 'square' ? 'n' : 'm';

  return (
    <div className="grid gap-6">
      <div>
        <h4 className="h-sub mb-2">Estimasi eksponen pertumbuhan (regresi log-log)</h4>
        <div className="ml-table-wrap">
          <table className="ml-table">
            <thead>
              <tr>
                <th scope="col">Algoritma</th>
                <th scope="col" className="num">
                  Semua {symbol}
                </th>
                <th scope="col" className="num">
                  {symbol} ≥ {fmtInt(minX)}
                </th>
                <th scope="col">Teori</th>
              </tr>
            </thead>
            <tbody>
              {ids.map((id) => {
                const all = fitAlgorithm(rows, id, 1);
                const large = fitAlgorithm(rows, id, minX);
                return (
                  <tr key={id}>
                    <td>{ALGORITHM_LABEL[id]}</td>
                    <td className="num">{all ? `${fmtNum(all.exponent, 3)} (R² ${fmtNum(all.r2, 3)})` : '—'}</td>
                    <td className="num">
                      {large ? `${fmtNum(large.exponent, 3)} (R² ${fmtNum(large.r2, 3)}, ${large.points} titik)` : 'data kurang'}
                    </td>
                    <td>{theory[id]}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="ml-hint mt-1 mb-0">
          Estimasi empiris, bukan bukti matematis kompleksitas. Ukuran kecil didominasi overhead tetap sehingga kemiringannya lebih landai.
        </p>
      </div>
      <div>
        <h4 className="h-sub mb-2">Rasio waktu saat ukuran berlipat dua</h4>
        {mode === 'square' ? (
          <div className="ml-table-wrap">
            <table className="ml-table">
              <thead>
                <tr>
                  <th scope="col">n → 2n</th>
                  {ids.map((id) => (
                    <th key={id} scope="col" className="num">
                      {id === 'standard' ? 'Iteratif' : id === 'strassen' ? 'Strassen' : 'Hibrida'}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {doublingRatios(rows, ids[0]).map((d) => (
                  <tr key={d.from}>
                    <td className="mono">
                      {d.from} → {d.to}
                    </td>
                    {ids.map((id) => {
                      const r = doublingRatios(rows, id).find((x) => x.from === d.from);
                      return (
                        <td key={id} className="num">
                          {r ? fmtRatio(r.ratio) : '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="m-0 text-[0.88rem]">
            Untuk Zᵀ·Z dan Z·W, menggandakan m seharusnya kira-kira menggandakan waktu kedua algoritma (rasio ≈ 2×), karena p tetap.
          </p>
        )}
        {mode === 'square' && (
          <p className="ml-hint mt-1 mb-0">Teori: rasio 8× untuk Θ(n³) dan 7× untuk Θ(n^log₂7) pada n yang cukup besar.</p>
        )}
        <h4 className="h-sub mt-5 mb-2">Crossover point</h4>
        <p className="m-0 text-[0.88rem]">
          {crossover.total === 0
            ? 'Perbandingan membutuhkan hasil kedua algoritma.'
            : crossover.x !== null
              ? `Strassen murni lebih cepat dari Standard mulai ${symbol} = ${fmtInt(crossover.x)} dan tetap lebih cepat hingga ${symbol} = ${fmtInt(crossover.testedMax)}.`
              : `Crossover point Strassen murni belum teramati pada rentang ${symbol} = ${fmtInt(crossover.testedMin)}–${fmtInt(crossover.testedMax)}: Strassen lebih cepat pada ${crossover.fasterCount} dari ${crossover.total} ukuran.`}
          {hybridCross &&
            (hybridCross.x !== null
              ? ` Strassen hibrida lebih cepat mulai ${symbol} = ${fmtInt(hybridCross.x)}.`
              : ` Strassen hibrida belum konsisten lebih cepat pada rentang ini (${hybridCross.fasterCount} dari ${hybridCross.total} ukuran).`)}
        </p>
      </div>
    </div>
  );
}

function OperationTable() {
  const sizes = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024];
  return (
    <div className="ml-table-wrap">
      <table className="ml-table">
        <caption className="sr-only">Jumlah operasi teoretis Standard dan Strassen murni</caption>
        <thead>
          <tr>
            <th scope="col" className="num">
              n
            </th>
            <th scope="col" className="num">
              Perkalian Standard (n³)
            </th>
            <th scope="col" className="num">
              Perkalian Strassen (7^k)
            </th>
            <th scope="col" className="num">
              Penjumlahan Standard
            </th>
            <th scope="col" className="num">
              Penjumlahan Strassen
            </th>
            <th scope="col" className="num">
              Pemanggilan rekursif
            </th>
            <th scope="col" className="num">
              Total operasi Strassen / Standard
            </th>
          </tr>
        </thead>
        <tbody>
          {sizes.map((n) => {
            const s = standardCount(n, n, n);
            const r = strassenCount(n, n, n);
            return (
              <tr key={n}>
                <td className="num">{n}</td>
                <td className="num">{fmtInt(s.multiplications)}</td>
                <td className="num">{fmtInt(r.multiplications)}</td>
                <td className="num">{fmtInt(s.additions)}</td>
                <td className="num">{fmtInt(r.additions)}</td>
                <td className="num">{fmtInt(r.recursiveCalls)}</td>
                <td className="num">{fmtRatio((r.multiplications + r.additions) / (s.multiplications + s.additions))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Ukuran n terkecil (pangkat dua) di mana total operasi aritmetika Strassen murni lebih sedikit dari Standard. */
function crossoverOpsText(): string {
  for (let n = 2; n <= 1 << 20; n *= 2) {
    const s = standardCount(n, n, n);
    const r = strassenCount(n, n, n);
    if (r.multiplications + r.additions < s.multiplications + s.additions) {
      return `Berdasarkan hitungan operasi saja, Strassen murni baru memerlukan operasi lebih sedikit mulai n = ${fmtInt(n)}, belum termasuk biaya pemanggilan fungsi dan alokasi memori.`;
    }
  }
  return '';
}

function Formula({ children }: { children: ReactNode }) {
  return <code className="ml-eq my-3">{children}</code>;
}

export function Analysis() {
  const { runs } = useAppState();
  const corr = runs.correlation?.extra?.kind === 'correlation' ? runs.correlation.extra : null;
  const trans = runs.transform?.extra?.kind === 'transform' ? runs.transform.extra : null;
  const perfRuns = (['square', 'correlation', 'transform'] as ExperimentMode[]).filter((m) => (runs[m]?.rows.length ?? 0) > 0);
  const p = corr?.features.length ?? 30;
  const blockCount = strassenCount(p, 5000, p);

  return (
    <div>
      <div className="pt-8 pb-2">
        <h1 className="h-page">Analisis</h1>
        <p className="mt-2 mb-0 max-w-[72ch] text-ink-2">
          Hasil di halaman ini berasal dari eksperimen terakhir yang dijalankan di halaman <a href="#/eksperimen">Eksperimen</a>. Bagian
          teori berlaku umum dan tidak bergantung pada hasil pengukuran.
        </p>
      </div>

      <Section id="korelasi" title="Matriks korelasi">
        {corr && runs.correlation ? (
          <CorrelationSection run={runs.correlation} extra={corr} />
        ) : (
          <EmptyState>
            Belum ada matriks korelasi. Jalankan eksperimen “Pembentukan matriks korelasi” di halaman <a href="#/eksperimen">Eksperimen</a>;
            matriks untuk m terbesar akan ditampilkan di sini.
          </EmptyState>
        )}
      </Section>

      <Section id="transformasi" title="Hasil transformasi data">
        {trans ? (
          <TransformSection extra={trans} />
        ) : (
          <EmptyState>Belum ada hasil transformasi. Jalankan eksperimen “Transformasi data transaksi” terlebih dahulu.</EmptyState>
        )}
      </Section>

      <Section
        id="performa"
        title="Perbandingan performa"
        description="Grafik memakai skala log-log agar pertumbuhan tiap algoritma terlihat sebagai garis lurus."
      >
        {perfRuns.length === 0 ? (
          <EmptyState>Belum ada data running time. Jalankan minimal satu eksperimen.</EmptyState>
        ) : (
          <div className="grid gap-12">
            {perfRuns.map((m) => (
              <div key={m} className="grid gap-5">
                <RunningTimeChart
                  rows={runs[m]!.rows}
                  title={MODE_LABEL[m]}
                  xLabel={m === 'square' ? 'Ukuran matriks n' : 'Jumlah transaksi m'}
                  xSymbol={m === 'square' ? 'n' : 'm'}
                  defaultScale={runs[m]!.rows.length >= 2 ? 'log' : 'linear'}
                />
                <EmpiricalBlock rows={runs[m]!.rows} mode={m} />
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section id="teori" title="Kompleksitas teoretis">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="prose-ml text-[0.92rem]">
            <h3 className="h-sub mb-2" style={{ color: 'var(--ml-green)' }}>
              Standard Matrix Multiplication (iteratif)
            </h3>
            <p>
              Tiga perulangan bersarang masing-masing berjalan n kali, dan operasi dasar (satu perkalian dan satu penjumlahan) berada di
              perulangan terdalam:
            </p>
            <Formula>{'T(n) = Σᵢ₌₁ⁿ Σₖ₌₁ⁿ Σⱼ₌₁ⁿ c = c·n³  ⇒  T(n) = Θ(n³)'}</Formula>
            <p>
              Jumlah perkalian skalar n³ dan penjumlahan matematis n²(n − 1). Implementasi mengakumulasi dari nol sehingga penjumlahan yang
              benar-benar dieksekusi adalah n³. Untuk A (a × b) dan B (b × c), T = Θ(a·b·c). Ruang tambahan Θ(n²) untuk matriks hasil.
            </p>
            <p>
              Running time Standard tidak bergantung pada nilai elemen, sehingga kasus terbaik, rata-rata, dan terburuk sama-sama Θ(n³).
            </p>
          </div>
          <div className="prose-ml text-[0.92rem]">
            <h3 className="h-sub mb-2" style={{ color: 'var(--ml-copper-text)' }}>
              Strassen (rekursif, Divide & Conquer)
            </h3>
            <p>Masalah n × n dibagi menjadi 7 submasalah berukuran n/2, ditambah 18 penjumlahan/pengurangan matriks berukuran (n/2)²:</p>
            <Formula>{'T(1) = Θ(1)\nT(n) = 7·T(n/2) + Θ(n²)'}</Formula>
            <p>Master Theorem dengan a = 7, b = 2, f(n) = Θ(n²):</p>
            <Formula>
              {'n^(log_b a) = n^(log₂7) ≈ n^2,807\nf(n) = O(n^(2,807 − ε)), ε ≈ 0,807  (kasus 1)\n⇒ T(n) = Θ(n^log₂7) ≈ Θ(n^2,807)'}
            </Formula>
            <p>
              Divide & Conquer konvensional memakai 8 perkalian: T(n) = 8T(n/2) + Θ(n²) = Θ(n³), tidak lebih baik dari Standard. Strassen
              menukar satu perkalian rekursif dengan beberapa penjumlahan tambahan; karena penjumlahan hanya Θ(n²) per tingkat, penghematan
              satu perkalian per tingkat menurunkan eksponen dari 3 menjadi log₂7. Ruang tambahan Θ(n²) (buffer per tingkat rekursi, ≈ 3n²
              elemen).
            </p>
          </div>
        </div>

        <h3 className="h-sub mt-8 mb-2">Jumlah operasi teoretis (matriks persegi, Strassen murni)</h3>
        <p className="mt-0 mb-3 max-w-[72ch] text-[0.9rem] text-ink-2">
          Strassen memang mengurangi perkalian, tetapi menambah penjumlahan dan pemanggilan fungsi. Kolom terakhir menunjukkan rasio total
          operasi aritmetika Strassen terhadap Standard. {crossoverOpsText()}
        </p>
        <OperationTable />

        <div className="prose-ml mt-8 text-[0.92rem]">
          <h3 className="h-sub mb-2">Matriks persegi panjang pada studi kasus</h3>
          <p>
            Pada pembentukan korelasi, yang dikalikan adalah Zᵀ (p × m) dan Z (m × p). Standard membutuhkan Θ(p²·m) operasi, yaitu{' '}
            <strong>linear terhadap m</strong> untuk p tetap. Kompleksitas n^2,807 tidak berlaku langsung terhadap jumlah transaksi m.
          </p>
          <p>
            Matrix Lab tidak mem-padding Zᵀ·Z menjadi matriks persegi m′ × m′ (untuk m = 5.000 itu berarti 8.192 × 8.192 ≈ 512 MB per
            matriks). Matriks dibagi menjadi blok t × t dengan t pangkat dua terkecil yang ≥ p (untuk p = {p}, t = {blockCount.blockSize});
            setiap pasangan blok dikalikan dengan Strassen lalu hasilnya dijumlahkan. Biayanya ⌈m/t⌉ · Θ(t^log₂7) = Θ(m · t^1,807), juga
            linear terhadap m. Untuk m = 5.000 dan p = {p} dibutuhkan {fmtInt(blockCount.blocks)} perkalian blok {blockCount.blockSize} ×{' '}
            {blockCount.blockSize}, atau {fmtInt(blockCount.multiplications)} perkalian skalar dibanding{' '}
            {fmtInt(standardCount(p, 5000, p).multiplications)} pada Standard, tetapi dengan {fmtInt(blockCount.additions)} penjumlahan
            dibanding {fmtInt(standardCount(p, 5000, p).additions)}.
          </p>
          <p>
            Zero-padding dari p ke t (mis. 30 ke 32) menambah baris/kolom nol yang tetap ikut dihitung. Padding dan cropping termasuk dalam
            waktu yang diukur.
          </p>
        </div>
      </Section>

      <Section id="empiris" title="Analisis hasil empiris">
        {perfRuns.length === 0 ? (
          <EmptyState>Analisis empiris disusun otomatis dari data setelah eksperimen dijalankan.</EmptyState>
        ) : (
          <div className="prose-ml text-[0.92rem]">
            {perfRuns.map((m) => {
              const rows = [...runs[m]!.rows].sort((a, b) => a.x - b.x);
              const both = rows.filter((r) => r.speedup !== null);
              const strFaster = both.filter((r) => (r.speedup ?? 0) > 1);
              const last = both[both.length - 1];
              const symbol = m === 'square' ? 'n' : 'm';
              return (
                <div key={m} className="mb-5">
                  <h3 className="h-sub mb-1">{MODE_LABEL[m]}</h3>
                  {both.length === 0 ? (
                    <p>Eksperimen ini hanya menjalankan satu algoritma, sehingga tidak ada perbandingan langsung.</p>
                  ) : (
                    <p>
                      Dari {both.length} ukuran yang diuji ({symbol} = {fmtInt(both[0].x)} sampai {fmtInt(last.x)}), Strassen murni lebih
                      cepat pada {strFaster.length} ukuran.{' '}
                      {last && (
                        <>
                          Pada {symbol} = {fmtInt(last.x)}, median Standard {fmtMs(last.timings.standard?.median)} ms dan Strassen{' '}
                          {fmtMs(last.timings.strassen?.median)} ms (speedup {fmtRatio(last.speedup)}).
                        </>
                      )}{' '}
                      {rows.every((r) => r.validation.passed)
                        ? 'Seluruh hasil Strassen tervalidasi sama dengan Standard.'
                        : 'Ada hasil yang tidak lolos validasi.'}
                    </p>
                  )}
                </div>
              );
            })}
            <p>
              Faktor yang menjelaskan perbedaan antara teori asimtotik dan hasil pengukuran: (1) konstanta tersembunyi Strassen lebih besar
              karena 18 penjumlahan matriks per tingkat; (2) dengan base case n = 1, setiap perkalian skalar dibungkus satu pemanggilan
              fungsi rekursif; (3) buffer sementara dan akses memori tidak berurutan menambah beban cache; (4) zero-padding ke pangkat dua
              (mis. n = 520 menjadi 1.024) bisa hampir melipatgandakan pekerjaan; (5) JIT compiler JavaScript, garbage collection, dan
              aktivitas browser lain menambah variasi pengukuran.
            </p>
            <p>
              Varian hibrida memperlihatkan bahwa ide Strassen bermanfaat jika rekursi dihentikan pada blok yang cukup besar, sesuai praktik
              implementasi Strassen pada umumnya. Varian ini dilaporkan terpisah dan tidak menggantikan Strassen murni sebagai algoritma
              rekursif utama.
            </p>
          </div>
        )}
      </Section>

      <Section id="keterbatasan" title="Keterbatasan eksperimen">
        <ul className="prose-ml m-0 pl-5 text-[0.92rem]">
          <li>
            Running time bergantung pada perangkat, browser, dan beban sistem saat pengujian. Lingkungan pengujian dicatat bersama setiap
            hasil.
          </li>
          <li>
            Resolusi performance.now() di browser dibatasi; ukuran sangat kecil diukur dalam batch sehingga hasilnya adalah rata-rata per
            eksekusi.
          </li>
          <li>
            Ukuran matriks persegi dibatasi n ≤ 1.024 karena memori dan waktu eksekusi di browser; contoh ukuran 10.000 pada deskripsi tugas
            tidak layak untuk n × n.
          </li>
          <li>Benchmark matriks persegi memakai data sintetis berlabel, bukan data transaksi.</li>
          <li>Hasil korelasi bergantung pada sampel; fraud hanya ±0,17% sehingga sampel kecil bisa tidak memuat fraud.</li>
          <li>Kemiringan log-log adalah estimasi empiris dan tidak membuktikan kelas kompleksitas.</li>
          <li>
            Implementasi Strassen murni (base case 1) sengaja tidak dioptimasi dengan threshold agar sesuai definisi algoritma rekursif.
          </li>
        </ul>
      </Section>
    </div>
  );
}
