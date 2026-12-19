import { useMemo, useState } from 'react';
import { Download, Play, Square } from 'lucide-react';
import {
  estimateMemoryMB,
  LIMITS,
  MODE_LABEL,
  validateConfig,
  type AlgorithmChoice,
  type ExperimentConfig,
  type ExperimentMode,
} from '../benchmark/benchmark';
import { generateSquarePair } from '../benchmark/matrixGenerator';
import { AlgorithmSelect } from '../components/forms/AlgorithmSelect';
import { FeatureSelector } from '../components/forms/FeatureSelector';
import { NumberField } from '../components/forms/NumberField';
import { SizeSelector } from '../components/forms/SizeSelector';
import { Callout, EmptyState, Section } from '../components/layout/Section';
import { MatrixView } from '../components/matrix/MatrixView';
import { ResultsTable } from '../components/tables/ResultsTable';
import { RunningTimeChart } from '../components/charts/RunningTimeChart';
import { buildTransformMatrix, TRANSFORM_LABEL, type TransformKind } from '../analysis/transformation';
import { strassenCount } from '../analysis/complexity';
import { buildFeatureMatrix, standardize } from '../data/preprocessing';
import { sampleIndices, SAMPLING_LABEL, type SamplingMethod } from '../data/sampling';
import { useBenchmarkRunner } from '../hooks/useBenchmarkRunner';
import { useAppDispatch, useAppState, type RunState } from '../state/AppState';
import { downloadText, rowsToCsv, runToJson } from '../utils/csv';
import { fmtInt, fmtMs, fmtNum } from '../utils/format';
import { nextPowerOfTwo } from '../algorithms/matrixOperations';

const SQUARE_PRESETS = [1, 2, 4, 8, 16, 20, 32, 50, 64, 100, 128, 256, 512, 1024];
const SQUARE_DEFAULT = [1, 2, 4, 8, 16, 20, 32, 50, 64, 100, 128, 256, 512];
const M_PRESETS = [10, 50, 100, 250, 500, 1000, 2000, 5000, 10000, 50000, 100000];
const M_DEFAULT = [10, 50, 100, 250, 500, 1000, 2000, 5000];

function RunStatus({ run, onCancel }: { run: RunState; onCancel: () => void }) {
  const pct = run.progress.total > 0 ? Math.round((run.progress.done / run.progress.total) * 100) : 0;
  return (
    <div className="mb-4" aria-live="polite">
      {run.status === 'running' && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[220px] flex-1">
            <div className="mb-1 flex justify-between text-[0.84rem]">
              <span>
                Menjalankan: <span className="num">{run.progress.label}</span>
              </span>
              <span className="num text-ink-2">
                {run.progress.done}/{run.progress.total} ukuran selesai
              </span>
            </div>
            <div className="ml-progress">
              <div style={{ width: `${pct}%` }} />
            </div>
          </div>
          <button type="button" className="ml-btn" onClick={onCancel}>
            <Square size={14} aria-hidden="true" /> Batalkan eksperimen
          </button>
        </div>
      )}
      {run.status === 'done' && (
        <p className="m-0 text-[0.86rem]">
          <span className="ml-status-ok font-medium">Selesai.</span> {run.rows.length} ukuran masukan diuji dalam{' '}
          <span className="num">{fmtMs(run.totalMs ?? 0)} ms</span> (termasuk warm-up, pengulangan, dan validasi).
        </p>
      )}
      {run.status === 'cancelled' && (
        <Callout tone="warn">
          Eksperimen dibatalkan.{' '}
          {run.rows.length > 0 ? `${run.rows.length} ukuran yang sudah selesai tetap ditampilkan.` : 'Belum ada ukuran yang selesai.'}
        </Callout>
      )}
      {run.status === 'error' && <Callout tone="error">{run.error}</Callout>}
    </div>
  );
}

function SizeDefinition({ mode, n, m, p, q }: { mode: ExperimentMode; n?: number; m?: number; p: number; q?: number }) {
  let rows: [string, string, string][] = [];
  if (mode === 'square' && n) {
    rows = [
      ['n', 'Ukuran matriks persegi', `${n} × ${n}`],
      ['n′', 'Ukuran efektif setelah zero-padding (Strassen)', `${nextPowerOfTwo(n)} × ${nextPowerOfTwo(n)}`],
    ];
  } else if (m) {
    const a = mode === 'correlation' ? p : m;
    const b = mode === 'correlation' ? m : p;
    const c = mode === 'correlation' ? p : (q ?? p);
    const sc = strassenCount(a, b, c);
    rows = [
      ['m', 'Jumlah transaksi', fmtInt(m)],
      ['p', 'Jumlah fitur setelah standardisasi', String(p)],
      ...(mode === 'transform' ? ([['q', 'Jumlah kolom W', String(q ?? p)]] as [string, string, string][]) : []),
      [
        'operasi',
        'Perkalian yang diukur',
        mode === 'correlation' ? `Zᵀ (${p}×${fmtInt(m)}) · Z (${fmtInt(m)}×${p})` : `Z (${fmtInt(m)}×${p}) · W (${p}×${q ?? p})`,
      ],
      ['t', 'Ukuran blok Strassen (pangkat dua)', `${sc.blockSize} × ${sc.blockSize}, ${fmtInt(sc.blocks)} perkalian blok`],
    ];
  }
  if (rows.length === 0) return null;
  return (
    <dl className="m-0 grid grid-cols-[3.5rem_1fr_auto] gap-x-3 gap-y-1 text-[0.84rem]">
      {rows.map(([sym, desc, val]) => (
        <div key={sym} className="contents">
          <dt className="num font-medium">{sym}</dt>
          <dd className="m-0 text-ink-2">{desc}</dd>
          <dd className="num m-0 text-right">{val}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Experiment() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const { run, cancel } = useBenchmarkRunner();
  const { dataset, features, includeClass } = state;

  const [mode, setMode] = useState<ExperimentMode>('correlation');
  const [algorithm, setAlgorithm] = useState<AlgorithmChoice>('both');
  const [squareSizes, setSquareSizes] = useState<number[]>(SQUARE_DEFAULT);
  const [mValues, setMValues] = useState<number[]>(M_DEFAULT);
  const [repetitions, setRepetitions] = useState(5);
  const [warmup, setWarmup] = useState(2);
  const [seed, setSeed] = useState(2026);
  const [sampling, setSampling] = useState<SamplingMethod>('stratified');
  const [includeHybrid, setIncludeHybrid] = useState(false);
  const [hybridThreshold, setHybridThreshold] = useState(64);
  const [transformKind, setTransformKind] = useState<TransformKind>('diagonal');
  const [weights, setWeights] = useState<Record<string, number>>({ Amount: 2, Time: 0.5 });
  const [selected, setSelected] = useState<string[]>(['Time', 'Amount', 'V1', 'V2', 'V3']);

  const currentRun = state.runs[mode];
  const running = Object.values(state.runs).some((r) => r?.status === 'running');

  const config: ExperimentConfig = useMemo(() => {
    const base = { algorithm, repetitions, warmup, seed, includeHybrid, hybridThreshold };
    if (mode === 'square') return { ...base, mode, sizes: squareSizes };
    return {
      ...base,
      mode,
      mValues,
      features,
      includeClass: mode === 'correlation' ? includeClass : false,
      sampling,
      transform:
        mode === 'transform' ? { kind: transformKind, weights, selected: selected.filter((s) => features.includes(s)) } : undefined,
    };
  }, [
    algorithm,
    repetitions,
    warmup,
    seed,
    includeHybrid,
    hybridThreshold,
    mode,
    squareSizes,
    mValues,
    features,
    includeClass,
    sampling,
    transformKind,
    weights,
    selected,
  ]);

  const datasetInput = dataset.columns ? { columns: dataset.columns, rowCount: dataset.rowCount } : undefined;
  const errors = validateConfig(config, datasetInput);
  const p = mode === 'square' ? 0 : features.length + (mode === 'correlation' && includeClass ? 1 : 0);
  const largest = mode === 'square' ? Math.max(0, ...squareSizes) : Math.max(0, ...mValues);
  const memoryMB = largest > 0 ? estimateMemoryMB(config, largest, p) : 0;

  /* Pratinjau matriks masukan untuk ukuran terkecil yang dipilih. */
  const preview = useMemo(() => {
    try {
      if (mode === 'square') {
        const n = Math.min(...squareSizes);
        if (!Number.isFinite(n) || n < 1 || n > LIMITS.maxSquareN) return null;
        const { A, B } = generateSquarePair(n, seed);
        const take = (M: typeof A) =>
          Array.from({ length: Math.min(6, n) }, (_, i) => Array.from(M.data.subarray(i * n, i * n + Math.min(6, n))));
        return { kind: 'square' as const, n, A: take(A), B: take(B) };
      }
      if (!dataset.columns || features.length === 0) return null;
      const m = Math.min(...mValues);
      if (!Number.isInteger(m) || m < 2 || m > dataset.rowCount) return null;
      const feats = mode === 'correlation' && includeClass ? [...features, 'Class'] : features;
      const s = sampleIndices(dataset.rowCount, m, sampling, seed, dataset.columns.Class);
      const X = buildFeatureMatrix(dataset.columns, feats, s.indices);
      const std = standardize(X, feats);
      const take = (M: typeof X, cols = 7) =>
        Array.from({ length: Math.min(6, M.rows) }, (_, i) => Array.from(M.data.subarray(i * M.cols, i * M.cols + Math.min(cols, M.cols))));
      let W: number[][] | null = null;
      let q = std.Z.cols;
      if (mode === 'transform') {
        const tm = buildTransformMatrix(std.keptFeatures, {
          kind: transformKind,
          weights,
          selected: selected.filter((f) => std.keptFeatures.includes(f)),
        });
        q = tm.W.cols;
        W = take(tm.W, 7);
      }
      return {
        kind: 'dataset' as const,
        m,
        X: take(X),
        Z: take(std.Z),
        names: feats,
        kept: std.keptFeatures,
        excluded: std.excludedFeatures,
        p: std.Z.cols,
        q,
        W,
        classCounts: s.classCounts,
      };
    } catch {
      return null;
    }
  }, [
    mode,
    squareSizes,
    seed,
    dataset.columns,
    dataset.rowCount,
    features,
    mValues,
    includeClass,
    sampling,
    transformKind,
    weights,
    selected,
  ]);

  const start = () => {
    if (errors.length === 0) run(config);
  };

  const xSymbol = mode === 'square' ? 'n' : 'm';
  const fileBase = `matrix-lab_${mode}_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}`;

  return (
    <div>
      <div className="pt-8 pb-6">
        <h1 className="h-page">Eksperimen</h1>
        <p className="mt-2 mb-0 max-w-[72ch] text-ink-2">
          Atur jenis eksperimen, algoritma, dan ukuran masukan. Kedua algoritma menerima matriks masukan yang identik dan dijalankan
          bergantian di Web Worker; running time diukur dengan <span className="code-inline">performance.now()</span> di dalam worker.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[400px_minmax(0,1fr)]">
        {/* Kolom kiri: konfigurasi */}
        <form
          className="ml-panel grid content-start gap-5 p-4"
          aria-label="Konfigurasi eksperimen"
          onSubmit={(e) => {
            e.preventDefault();
            start();
          }}
        >
          <div>
            <span className="ml-label">Jenis eksperimen</span>
            <div className="grid gap-1.5" role="radiogroup" aria-label="Jenis eksperimen">
              {(['correlation', 'transform', 'square'] as ExperimentMode[]).map((m) => (
                <label key={m} className="flex items-center gap-2 text-[0.9rem]">
                  <input type="radio" name="mode" checked={mode === m} onChange={() => setMode(m)} className="accent-[#365849]" />
                  {MODE_LABEL[m]}
                  {m === 'square' && <span className="text-[0.78rem] text-ink-2">(data sintetis)</span>}
                </label>
              ))}
            </div>
          </div>

          <AlgorithmSelect value={algorithm} onChange={setAlgorithm} />

          {mode === 'square' ? (
            <SizeSelector
              label="Ukuran matriks n (n × n)"
              symbol="n"
              presets={SQUARE_PRESETS}
              value={squareSizes}
              onChange={setSquareSizes}
              min={1}
              max={LIMITS.maxSquareN}
              hint={`Matriks sintetis acak [−1, 1) dengan seed tetap. Maksimum n = ${LIMITS.maxSquareN}.`}
            />
          ) : (
            <>
              <SizeSelector
                label="Jumlah transaksi m"
                symbol="m"
                presets={dataset.rowCount > 0 ? [...M_PRESETS.filter((v) => v <= dataset.rowCount), dataset.rowCount] : M_PRESETS}
                value={mValues}
                onChange={setMValues}
                min={2}
                max={dataset.rowCount || 284807}
                hint="m adalah jumlah baris matriks Z; jumlah fitur p ditentukan di bawah."
              />
              <details>
                <summary className="cursor-pointer text-[0.9rem] font-medium">
                  Fitur: p = {features.length + (mode === 'correlation' && includeClass ? 1 : 0)}
                  {mode === 'correlation' && includeClass ? ' (termasuk Class)' : ''}
                </summary>
                <div className="mt-3">
                  <FeatureSelector
                    value={features}
                    onChange={(f) => dispatch({ type: 'features/set', features: f })}
                    includeClass={includeClass}
                    onIncludeClass={(v) => dispatch({ type: 'features/includeClass', value: v })}
                    allowClass={mode === 'correlation'}
                  />
                </div>
              </details>
              <div>
                <label className="ml-label" htmlFor="sampling">
                  Metode sampling transaksi
                </label>
                <select
                  id="sampling"
                  className="ml-select w-full"
                  value={sampling}
                  onChange={(e) => setSampling(e.target.value as SamplingMethod)}
                >
                  {(Object.keys(SAMPLING_LABEL) as SamplingMethod[]).map((s) => (
                    <option key={s} value={s}>
                      {SAMPLING_LABEL[s]}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {mode === 'transform' && (
            <fieldset className="m-0 border-0 p-0">
              <legend className="ml-label">Matriks transformasi W</legend>
              <div className="grid gap-1.5">
                {(Object.keys(TRANSFORM_LABEL) as TransformKind[]).map((k) => (
                  <label key={k} className="flex items-center gap-2 text-[0.88rem]">
                    <input
                      type="radio"
                      name="transform"
                      checked={transformKind === k}
                      onChange={() => setTransformKind(k)}
                      className="accent-[#365849]"
                    />
                    {TRANSFORM_LABEL[k]}
                  </label>
                ))}
              </div>
              {transformKind === 'diagonal' && (
                <div className="mt-3">
                  <p className="ml-hint mt-0 mb-2">Bobot w per fitur (default 1). Bobot hanya mengubah skala kolom Z.</p>
                  <div className="grid max-h-48 grid-cols-2 gap-x-3 gap-y-1.5 overflow-y-auto pr-1">
                    {features.map((f) => (
                      <label key={f} className="flex items-center justify-between gap-2 text-[0.82rem]">
                        <span className="num">{f}</span>
                        <input
                          type="number"
                          step="0.1"
                          className="ml-input num w-20 py-0.5"
                          value={weights[f] ?? 1}
                          onChange={(e) => setWeights({ ...weights, [f]: e.target.value === '' ? 1 : Number(e.target.value) })}
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}
              {transformKind === 'selection' && (
                <div className="mt-3">
                  <p className="ml-hint mt-0 mb-2">Fitur yang dipertahankan (q = {selected.filter((s) => features.includes(s)).length}).</p>
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(68px,1fr))] gap-x-2 gap-y-1">
                    {features.map((f) => (
                      <label key={f} className="flex items-center gap-1.5 text-[0.82rem]">
                        <input
                          type="checkbox"
                          className="accent-[#365849]"
                          checked={selected.includes(f)}
                          onChange={() => setSelected(selected.includes(f) ? selected.filter((s) => s !== f) : [...selected, f])}
                        />
                        <span className="num">{f}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </fieldset>
          )}

          <div className="grid grid-cols-3 gap-3">
            <NumberField
              label="Pengulangan"
              value={repetitions}
              onChange={setRepetitions}
              min={1}
              max={LIMITS.maxRepetitions}
              hint="Minimal 5 dianjurkan"
            />
            <NumberField label="Warm-up" value={warmup} onChange={setWarmup} min={0} max={LIMITS.maxWarmup} hint="Per algoritma" />
            <NumberField label="Seed" value={seed} onChange={setSeed} min={0} max={4294967295} hint="Reproducible" />
          </div>

          <div>
            <label className="flex items-start gap-2 text-[0.86rem]">
              <input
                type="checkbox"
                checked={includeHybrid}
                onChange={(e) => setIncludeHybrid(e.target.checked)}
                className="mt-1 accent-[#365849]"
              />
              <span>
                Tambahkan Strassen hibrida (analisis tambahan)
                <span className="block text-[0.8rem] text-ink-2">
                  Blok berukuran ≤ threshold dihitung iteratif. Bukan pengganti Strassen murni; ditampilkan sebagai kolom terpisah.
                </span>
              </span>
            </label>
            {includeHybrid && (
              <div className="mt-2 max-w-[160px]">
                <NumberField
                  label="Threshold"
                  value={hybridThreshold}
                  onChange={setHybridThreshold}
                  min={2}
                  max={512}
                  hint="Mis. 32 atau 64"
                />
              </div>
            )}
          </div>

          <div className="border-t border-line pt-4">
            <p className="ml-hint mt-0 mb-2">
              Estimasi memori puncak untuk ukuran terbesar: <span className="num">{fmtNum(memoryMB, 1)} MB</span> (batas{' '}
              {LIMITS.maxMemoryMB} MB).
            </p>
            {errors.length > 0 && (
              <ul className="mt-0 mb-3 pl-5 text-[0.82rem] text-danger" role="alert">
                {errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="ml-btn ml-btn-primary" disabled={errors.length > 0 || running}>
                <Play size={14} aria-hidden="true" /> Jalankan eksperimen
              </button>
              <button type="button" className="ml-btn" onClick={cancel} disabled={!running}>
                <Square size={14} aria-hidden="true" /> Batalkan
              </button>
            </div>
          </div>
        </form>

        {/* Kolom kanan: pratinjau */}
        <div className="grid content-start gap-6">
          <div>
            <h2 className="h-section mb-3">Pratinjau masukan</h2>
            {mode !== 'square' && !dataset.columns ? (
              <EmptyState>
                Dataset belum dimuat. Unggah <span className="code-inline">creditcard.csv</span> di halaman{' '}
                <a href="#/studi-kasus">Studi Kasus</a>, atau pilih{' '}
                <button
                  type="button"
                  className="underline"
                  style={{ color: 'var(--ml-green)', background: 'none', border: 0, padding: 0, font: 'inherit', cursor: 'pointer' }}
                  onClick={() => setMode('square')}
                >
                  benchmark matriks persegi
                </button>{' '}
                yang memakai data sintetis.
              </EmptyState>
            ) : preview?.kind === 'square' ? (
              <div className="grid gap-4">
                <p className="m-0 text-[0.86rem] text-ink-2">
                  Matriks sintetis untuk n = {preview.n} (ukuran terkecil yang dipilih). Data ini bukan data transaksi.
                </p>
                <div className="flex flex-wrap gap-6">
                  <MatrixView label="A" values={preview.A} totalRows={preview.n} totalCols={preview.n} />
                  <MatrixView label="B" values={preview.B} totalRows={preview.n} totalCols={preview.n} />
                </div>
                <SizeDefinition mode="square" n={Math.max(...squareSizes)} p={0} />
              </div>
            ) : preview?.kind === 'dataset' ? (
              <div className="grid gap-4">
                <p className="m-0 text-[0.86rem] text-ink-2">
                  Sampel m = {fmtInt(preview.m)} transaksi ({SAMPLING_LABEL[sampling]}
                  {preview.classCounts ? `: ${fmtInt(preview.classCounts.normal)} normal, ${fmtInt(preview.classCounts.fraud)} fraud` : ''}
                  ).
                  {preview.excluded.length > 0 && ` Fitur varians nol dikeluarkan: ${preview.excluded.map((e) => e.name).join(', ')}.`}
                </p>
                <div className="grid gap-5 xl:grid-cols-2">
                  <MatrixView
                    label="X (data asli)"
                    values={preview.X}
                    totalRows={preview.m}
                    totalCols={preview.names.length}
                    colLabels={preview.names}
                    digits={2}
                  />
                  <MatrixView
                    label="Z (standardisasi)"
                    values={preview.Z}
                    totalRows={preview.m}
                    totalCols={preview.p}
                    colLabels={preview.kept}
                  />
                  {preview.W && (
                    <MatrixView label="W (transformasi)" values={preview.W} totalRows={preview.p} totalCols={preview.q} digits={1} />
                  )}
                </div>
                <SizeDefinition mode={mode} m={Math.max(...mValues)} p={preview.p} q={preview.q} />
                <p className="ml-hint m-0">Definisi ukuran di atas berlaku untuk m terbesar yang dipilih.</p>
              </div>
            ) : (
              <EmptyState>Pilih minimal satu ukuran masukan yang valid untuk melihat pratinjau matriks.</EmptyState>
            )}
          </div>
        </div>
      </div>

      {/* Bagian bawah: hasil */}
      <Section
        id="hasil"
        title={`Hasil pengujian: ${MODE_LABEL[mode].toLowerCase()}`}
        description="Waktu eksekusi dalam milidetik (median dari seluruh pengulangan). Klik baris tabel untuk statistik lengkap."
        actions={
          currentRun && currentRun.rows.length > 0 ? (
            <>
              <button
                type="button"
                className="ml-btn ml-btn-sm"
                onClick={() => downloadText(`${fileBase}.csv`, rowsToCsv(currentRun.rows), 'text/csv;charset=utf-8')}
              >
                <Download size={14} aria-hidden="true" /> Unduh CSV
              </button>
              <button
                type="button"
                className="ml-btn ml-btn-sm"
                onClick={() => downloadText(`${fileBase}.json`, runToJson(currentRun), 'application/json')}
              >
                <Download size={14} aria-hidden="true" /> Unduh JSON lengkap
              </button>
            </>
          ) : undefined
        }
      >
        {currentRun ? (
          <>
            <RunStatus run={currentRun} onCancel={cancel} />
            {currentRun.rows.length > 0 ? (
              <div className="grid gap-8">
                <ResultsTable rows={currentRun.rows} />
                <RunningTimeChart
                  rows={currentRun.rows}
                  title={`Running time ${MODE_LABEL[mode].toLowerCase()} terhadap ${mode === 'square' ? 'ukuran matriks n' : 'jumlah transaksi m'}`}
                  xLabel={mode === 'square' ? 'Ukuran matriks n' : 'Jumlah transaksi m'}
                  xSymbol={xSymbol}
                />
                <ValidationSummary run={currentRun} />
              </div>
            ) : (
              currentRun.status === 'running' && <EmptyState>Menunggu ukuran pertama selesai diukur…</EmptyState>
            )}
          </>
        ) : (
          <EmptyState>Belum ada hasil untuk jenis eksperimen ini. Atur konfigurasi lalu pilih Jalankan eksperimen.</EmptyState>
        )}
      </Section>
    </div>
  );
}

function ValidationSummary({ run }: { run: RunState }) {
  const allValid = run.rows.every((r) => r.validation.passed && (!r.hybridValidation || r.hybridValidation.passed));
  const maxAbs = Math.max(...run.rows.map((r) => r.validation.maxAbsError));
  const env = run.env;
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <h3 className="h-sub mb-2">Validasi hasil</h3>
        <p className={`m-0 text-[0.9rem] ${allValid ? 'ml-status-ok' : 'ml-status-bad'}`}>
          {allValid
            ? `Semua ${run.rows.length} ukuran valid: hasil Strassen sama dengan Standard dalam toleransi.`
            : 'Ada ukuran dengan hasil yang melampaui toleransi. Lihat kolom Validasi.'}
        </p>
        <p className="mt-1 mb-0 text-[0.84rem] text-ink-2">
          Galat absolut terbesar di seluruh ukuran: <span className="num">{maxAbs.toExponential(2).replace('.', ',')}</span>. Kriteria: |a −
          b| ≤ atol + rtol·max(|a|, |b|) dengan atol = 10⁻⁹·max(1, max|C|) dan rtol = 10⁻⁹.
        </p>
        {run.extra && (
          <p className="mt-2 mb-0 text-[0.84rem]">
            Hasil {run.extra.kind === 'correlation' ? 'matriks korelasi dan heatmap' : 'transformasi'} untuk m = {fmtInt(run.extra.m)}{' '}
            tersedia di halaman <a href="#/analisis">Analisis</a>.
          </p>
        )}
      </div>
      <div>
        <h3 className="h-sub mb-2">Lingkungan pengujian</h3>
        {env ? (
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[0.8rem]">
            <dt className="text-ink-2">Browser</dt>
            <dd className="num m-0 break-all">{env.userAgent}</dd>
            <dt className="text-ink-2">Platform</dt>
            <dd className="m-0">{env.platform}</dd>
            <dt className="text-ink-2">Inti CPU logis</dt>
            <dd className="num m-0">{env.hardwareConcurrency ?? 'tidak diketahui'}</dd>
            <dt className="text-ink-2">Memori perangkat</dt>
            <dd className="num m-0">
              {env.deviceMemoryGB ? `≥ ${env.deviceMemoryGB} GB (dibulatkan browser)` : 'tidak dilaporkan browser'}
            </dd>
            <dt className="text-ink-2">Resolusi timer</dt>
            <dd className="num m-0">≈ {fmtMs(env.timerResolutionMs)} ms</dd>
            <dt className="text-ink-2">Waktu uji</dt>
            <dd className="num m-0">{new Date(env.measuredAt).toLocaleString('id-ID')}</dd>
            {run.datasetLabel && (
              <>
                <dt className="text-ink-2">Dataset</dt>
                <dd className="m-0">{run.datasetLabel}</dd>
              </>
            )}
          </dl>
        ) : (
          <p className="m-0 text-[0.84rem] text-ink-2">Dicatat otomatis saat eksperimen dijalankan.</p>
        )}
      </div>
    </div>
  );
}
