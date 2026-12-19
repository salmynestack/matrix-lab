import { Fragment, useState } from 'react';
import type { BenchmarkRow, TimingStats } from '../../benchmark/benchmark';
import { ALGORITHM_LABEL, type AlgorithmId } from '../../types/matrix';
import { fmtInt, fmtMs, fmtRatio, fmtSci } from '../../utils/format';

const SHORT: Record<AlgorithmId, string> = { standard: 'Iteratif', strassen: 'Strassen', 'strassen-hybrid': 'Hibrida' };
const COLOR: Record<AlgorithmId, string> = {
  standard: 'var(--ml-green)',
  strassen: 'var(--ml-copper-text)',
  'strassen-hybrid': 'var(--ml-text-2)',
};

function TimeCell({ t }: { t?: TimingStats }) {
  return <td className="num">{t ? fmtMs(t.median) : '—'}</td>;
}

function StatsList({ id, t }: { id: AlgorithmId; t: TimingStats }) {
  return (
    <div>
      <p className="m-0 mb-1 font-medium" style={{ color: COLOR[id] }}>
        {ALGORITHM_LABEL[id]}
      </p>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 text-[0.8rem]">
        <dt className="text-ink-2">Median</dt>
        <dd className="num m-0">{fmtMs(t.median)} ms</dd>
        <dt className="text-ink-2">Rata-rata</dt>
        <dd className="num m-0">{fmtMs(t.mean)} ms</dd>
        <dt className="text-ink-2">Min – maks</dt>
        <dd className="num m-0">
          {fmtMs(t.min)} – {fmtMs(t.max)} ms
        </dd>
        <dt className="text-ink-2">Simpangan baku</dt>
        <dd className="num m-0">{fmtMs(t.std)} ms</dd>
        <dt className="text-ink-2">Pengulangan</dt>
        <dd className="num m-0">
          {t.n} × (batch {fmtInt(t.batch)}), warm-up {t.warmupRuns}
        </dd>
        <dt className="text-ink-2">Sampel</dt>
        <dd className="num m-0 whitespace-normal">{t.samples.map((s) => fmtMs(s)).join('; ')}</dd>
      </dl>
    </div>
  );
}

/**
 * Tabel perbandingan running time (Fitur 4). Nilai waktu adalah MEDIAN dari seluruh pengulangan.
 * Klik baris untuk melihat statistik lengkap, jumlah pemanggilan rekursif, dan galat validasi.
 */
export function ResultsTable({ rows }: { rows: BenchmarkRow[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const hasHybrid = rows.some((r) => r.timings['strassen-hybrid']);
  const sorted = [...rows].sort((a, b) => a.x - b.x);
  const cols = 9 + (hasHybrid ? 1 : 0);

  return (
    <div className="ml-table-wrap">
      <table className="ml-table">
        <caption className="sr-only">Tabel perbandingan running time iteratif dan rekursif dalam milidetik</caption>
        <thead>
          <tr>
            <th scope="col">Ukuran input</th>
            <th scope="col">Dimensi matriks</th>
            <th scope="col">Ukuran efektif (Strassen)</th>
            <th scope="col" className="num" style={{ color: 'var(--ml-green)' }}>
              Iteratif (ms)
            </th>
            <th scope="col" className="num" style={{ color: 'var(--ml-copper-text)' }}>
              Strassen (ms)
            </th>
            {hasHybrid && (
              <th scope="col" className="num">
                Hibrida (ms)
              </th>
            )}
            <th scope="col" className="num" title="Median Strassen dikurangi median Iteratif. Positif berarti Strassen lebih lambat.">
              Selisih (ms)
            </th>
            <th scope="col" className="num" title="Speedup = waktu Iteratif / waktu Strassen. Nilai > 1 berarti Strassen lebih cepat.">
              Speedup
            </th>
            <th scope="col">Tercepat</th>
            <th scope="col">Validasi</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r, i) => {
            const isOpen = open === i;
            return (
              <Fragment key={`${r.mode}-${r.x}`}>
                <tr
                  onClick={() => setOpen(isOpen ? null : i)}
                  style={{ cursor: 'pointer' }}
                  aria-expanded={isOpen}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setOpen(isOpen ? null : i);
                    }
                  }}
                >
                  <td className="mono">{r.sizeLabel}</td>
                  <td className="mono">{r.dims}</td>
                  <td className="mono">{r.effective}</td>
                  <TimeCell t={r.timings.standard} />
                  <TimeCell t={r.timings.strassen} />
                  {hasHybrid && <TimeCell t={r.timings['strassen-hybrid']} />}
                  <td className="num">{r.diffMs === null ? '—' : `${r.diffMs > 0 ? '+' : ''}${fmtMs(r.diffMs)}`}</td>
                  <td className="num" title={r.speedupNote ?? undefined}>
                    {fmtRatio(r.speedup)}
                    {r.speedupNote ? ' *' : ''}
                  </td>
                  <td style={{ color: r.fastest ? COLOR[r.fastest] : undefined }}>{r.fastest ? SHORT[r.fastest] : '—'}</td>
                  <td className={r.validation.passed ? 'ml-status-ok' : 'ml-status-bad'}>
                    {r.validation.passed ? 'Valid' : 'Tidak valid'}
                    {r.hybridValidation && !r.hybridValidation.passed ? ' (hibrida tidak valid)' : ''}
                  </td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={cols} style={{ background: '#fbfbf9', whiteSpace: 'normal' }}>
                      <div className="grid gap-5 py-2 md:grid-cols-3">
                        {(Object.entries(r.timings) as [AlgorithmId, TimingStats][]).map(([id, t]) => (
                          <StatsList key={id} id={id} t={t} />
                        ))}
                        <div className="text-[0.8rem]">
                          <p className="m-0 mb-1 font-medium">Validasi dan struktur</p>
                          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3">
                            <dt className="text-ink-2">Galat absolut maks</dt>
                            <dd className="num m-0">{fmtSci(r.validation.maxAbsError)}</dd>
                            <dt
                              className="text-ink-2"
                              title="Dihitung pada elemen dengan |nilai| > atol; elemen mendekati nol dinilai dengan galat absolut."
                            >
                              Galat relatif maks
                            </dt>
                            <dd className="num m-0">{fmtSci(r.validation.maxRelError)}</dd>
                            <dt className="text-ink-2">Toleransi</dt>
                            <dd className="num m-0">
                              atol {fmtSci(r.validation.tolerance.atol)}, rtol {fmtSci(r.validation.tolerance.rtol)}
                            </dd>
                            {r.strassenStats && (
                              <>
                                <dt className="text-ink-2">Pemanggilan rekursif</dt>
                                <dd className="num m-0">{fmtInt(r.strassenStats.recursiveCalls)}</dd>
                                <dt className="text-ink-2">Perkalian skalar</dt>
                                <dd className="num m-0">{fmtInt(r.strassenStats.scalarMultiplications)}</dd>
                                <dt className="text-ink-2">Setelah padding</dt>
                                <dd className="num m-0">
                                  {r.strassenStats.paddedDims[0]}×{r.strassenStats.paddedDims[1]} · {r.strassenStats.paddedDims[1]}×
                                  {r.strassenStats.paddedDims[2]}
                                  {r.strassenStats.blockProducts > 1
                                    ? `, ${fmtInt(r.strassenStats.blockProducts)} perkalian blok ${r.strassenStats.blockSize} × ${r.strassenStats.blockSize}`
                                    : ''}
                                </dd>
                              </>
                            )}
                            {r.preprocessMs !== undefined && (
                              <>
                                <dt className="text-ink-2">Preprocessing</dt>
                                <dd className="num m-0">{fmtMs(r.preprocessMs)} ms (tidak termasuk)</dd>
                              </>
                            )}
                            {r.sampleClassCounts && (
                              <>
                                <dt className="text-ink-2">Isi sampel</dt>
                                <dd className="num m-0">
                                  {fmtInt(r.sampleClassCounts.normal)} normal, {fmtInt(r.sampleClassCounts.fraud)} fraud
                                </dd>
                              </>
                            )}
                            {r.excludedFeatures && r.excludedFeatures.length > 0 && (
                              <>
                                <dt className="text-ink-2">Fitur varians nol</dt>
                                <dd className="m-0">{r.excludedFeatures.join(', ')} (dikeluarkan)</dd>
                              </>
                            )}
                          </dl>
                          {r.speedupNote && <p className="mt-2 mb-0 text-ink-2">* {r.speedupNote}</p>}
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
