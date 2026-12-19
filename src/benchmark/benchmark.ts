import type { AlgorithmId, Matrix, StrassenStats } from '../types/matrix';
import { assertMultipliable, formatDims, transpose, scale } from '../algorithms/matrixOperations';
import { standardMultiplyUnchecked } from '../algorithms/standard';
import { strassenUnchecked } from '../algorithms/strassen';
import { summarize, type SummaryStats } from '../analysis/statistics';
import {
  checkCorrelationMatrix,
  pearsonDirect,
  topCorrelations,
  type CorrelationCheck,
  type CorrelationPair,
} from '../analysis/correlation';
import { buildTransformMatrix, type TransformSpec } from '../analysis/transformation';
import { buildFeatureMatrix, standardize } from '../data/preprocessing';
import { sampleIndices, type SamplingMethod } from '../data/sampling';
import { compareMatrices, scaledTolerance, type ValidationResult } from './validation';
import { generateSquarePair } from './matrixGenerator';

/* ------------------------------------------------------------------ */
/* Konfigurasi eksperimen                                              */
/* ------------------------------------------------------------------ */

export type ExperimentMode = 'correlation' | 'transform' | 'square';
export type AlgorithmChoice = 'standard' | 'strassen' | 'both';

export const MODE_LABEL: Record<ExperimentMode, string> = {
  correlation: 'Pembentukan matriks korelasi',
  transform: 'Transformasi data transaksi',
  square: 'Benchmark matriks persegi',
};

export interface BaseExperimentConfig {
  algorithm: AlgorithmChoice;
  repetitions: number;
  warmup: number;
  seed: number;
  /** Tambahkan Strassen hibrida sebagai analisis tambahan (selalu diberi label terpisah). */
  includeHybrid: boolean;
  hybridThreshold: number;
}

export interface SquareConfig extends BaseExperimentConfig {
  mode: 'square';
  sizes: number[];
}

export interface DatasetExperimentConfig extends BaseExperimentConfig {
  mode: 'correlation' | 'transform';
  mValues: number[];
  features: string[];
  includeClass: boolean;
  sampling: SamplingMethod;
  transform?: TransformSpec;
}

export type ExperimentConfig = SquareConfig | DatasetExperimentConfig;

export const LIMITS = {
  maxSquareN: 1024,
  maxRepetitions: 30,
  maxWarmup: 5,
  /** Batas estimasi memori satu eksperimen (MB). */
  maxMemoryMB: 1024,
};

/* ------------------------------------------------------------------ */
/* Protokol pengukuran                                                 */
/* ------------------------------------------------------------------ */

export interface TimingStats extends SummaryStats {
  /** Running time per eksekusi (ms) untuk setiap pengulangan. */
  samples: number[];
  /** Jumlah eksekusi dalam satu batch pengukuran (untuk ukuran sangat kecil). */
  batch: number;
  warmupRuns: number;
}

export interface MeasureOptions {
  repetitions: number;
  warmup: number;
  /** Durasi minimum satu batch (ms) agar resolusi timer memadai. */
  minBatchMs: number;
  maxBatch: number;
  now: () => number;
  /** Dipanggil sebelum setiap pengukuran; dapat dipakai untuk pembatalan. */
  onStep?: () => void;
}

export const DEFAULT_MEASURE: Omit<MeasureOptions, 'now'> = {
  repetitions: 5,
  warmup: 2,
  minBatchMs: 5,
  maxBatch: 1_000_000,
};

export interface MeasureTask {
  id: AlgorithmId;
  run: () => Matrix;
}

export interface MeasureOutput {
  timings: Partial<Record<AlgorithmId, TimingStats>>;
  outputs: Partial<Record<AlgorithmId, Matrix>>;
}

/**
 * Mengukur beberapa algoritma secara BERGANTIAN (tidak paralel):
 * 1. Warm-up setiap algoritma (memberi kesempatan JIT mengoptimasi kode).
 * 2. Kalibrasi ukuran batch: ukuran kecil dieksekusi berkali-kali dalam satu pengukuran
 *    sehingga waktu total ≥ minBatchMs; waktu per eksekusi = total / batch. Ukuran batch
 *    dinaikkan bertahap sampai satu batch benar-benar terukur ≥ minBatchMs, karena satu
 *    eksekusi kecil bisa jauh di bawah resolusi timer (≈ 0,1 ms di browser).
 * 3. R pengulangan; urutan algoritma dibalik setiap pengulangan (A,B lalu B,A, …) untuk
 *    mengurangi bias urutan (cache, GC, frekuensi CPU).
 */
export function measureInterleaved(tasks: MeasureTask[], options: MeasureOptions): MeasureOutput {
  const { now } = options;
  const outputs: MeasureOutput['outputs'] = {};
  const batch: Partial<Record<AlgorithmId, number>> = {};
  const warmupDone: Partial<Record<AlgorithmId, number>> = {};

  for (const task of tasks) {
    let last = 0;
    let runs = 0;
    const warmups = Math.max(1, options.warmup);
    for (let w = 0; w < warmups; w++) {
      options.onStep?.();
      const t0 = now();
      outputs[task.id] = task.run();
      last = now() - t0;
      runs++;
      if (last > 2000) break; // eksekusi sangat lama: satu warm-up sudah cukup
    }
    warmupDone[task.id] = runs;

    let k = 1;
    if (last < options.minBatchMs) {
      // Perkiraan awal dari waktu warm-up; 0 berarti di bawah resolusi timer.
      k = last > 0 ? Math.min(options.maxBatch, Math.max(2, Math.ceil(options.minBatchMs / last))) : 10;
      for (let c = 0; c < 40; c++) {
        options.onStep?.();
        const t0 = now();
        for (let b = 0; b < k; b++) outputs[task.id] = task.run();
        const elapsed = now() - t0;
        if (elapsed >= options.minBatchMs || k >= options.maxBatch) break;
        const next = elapsed > 0 ? Math.ceil((k * options.minBatchMs * 1.2) / elapsed) : k * 10;
        k = Math.min(options.maxBatch, Math.max(k * 2, next));
      }
    }
    batch[task.id] = k;
  }

  const samples: Partial<Record<AlgorithmId, number[]>> = {};
  for (const task of tasks) samples[task.id] = [];

  for (let r = 0; r < options.repetitions; r++) {
    const order = r % 2 === 0 ? tasks : [...tasks].reverse();
    for (const task of order) {
      options.onStep?.();
      const k = batch[task.id] ?? 1;
      let out: Matrix | undefined;
      const t0 = now();
      for (let b = 0; b < k; b++) out = task.run();
      const elapsed = now() - t0;
      outputs[task.id] = out;
      samples[task.id]!.push(elapsed / k);
    }
  }

  const timings: MeasureOutput['timings'] = {};
  for (const task of tasks) {
    const s = samples[task.id]!;
    timings[task.id] = { ...summarize(s), samples: s, batch: batch[task.id] ?? 1, warmupRuns: warmupDone[task.id] ?? 0 };
  }
  return { timings, outputs };
}

/* ------------------------------------------------------------------ */
/* Hasil per ukuran masukan                                            */
/* ------------------------------------------------------------------ */

export interface BenchmarkRow {
  mode: ExperimentMode;
  /** Ukuran masukan pada sumbu X grafik: n (persegi) atau m (dataset). */
  x: number;
  sizeLabel: string;
  dims: string;
  effective: string;
  n?: number;
  m?: number;
  p?: number;
  q?: number;
  timings: Partial<Record<AlgorithmId, TimingStats>>;
  strassenStats?: StrassenStats;
  hybridStats?: StrassenStats;
  /** Median Strassen − median Iteratif (ms). Positif berarti Strassen lebih lambat. */
  diffMs: number | null;
  /** Speedup = median Iteratif / median Strassen. */
  speedup: number | null;
  speedupNote: string | null;
  fastest: AlgorithmId | null;
  validation: ValidationResult;
  hybridValidation?: ValidationResult;
  /** Waktu sampling + pembentukan X + standardisasi + transpose (ms), di luar waktu algoritma. */
  preprocessMs?: number;
  sampleClassCounts?: { normal: number; fraud: number } | null;
  excludedFeatures?: string[];
}

export interface CorrelationExtra {
  kind: 'correlation';
  m: number;
  features: string[];
  excludedFeatures: { name: string; reason: string }[];
  R: number[];
  source: AlgorithmId;
  check: CorrelationCheck;
  vsDirect: ValidationResult;
  topPairs: CorrelationPair[];
  sampleClassCounts: { normal: number; fraud: number } | null;
  log: string[];
}

export interface TransformExtra {
  kind: 'transform';
  m: number;
  features: string[];
  outputNames: string[];
  description: string;
  spec: TransformSpec;
  zDims: [number, number];
  wDims: [number, number];
  yDims: [number, number];
  zPreview: number[][];
  wPreview: number[][];
  yPreview: number[][];
  identityExact: boolean | null;
  log: string[];
}

export type ExperimentExtra = CorrelationExtra | TransformExtra;

export interface ExperimentCallbacks {
  now: () => number;
  onProgress?: (done: number, total: number, label: string) => void;
  onRow?: (row: BenchmarkRow) => void;
  onExtra?: (extra: ExperimentExtra) => void;
  onStep?: () => void;
}

export interface DatasetInput {
  columns: Record<string, Float64Array>;
  rowCount: number;
}

/* ------------------------------------------------------------------ */
/* Validasi konfigurasi                                                */
/* ------------------------------------------------------------------ */

export function selectedAlgorithms(config: BaseExperimentConfig): AlgorithmId[] {
  const ids: AlgorithmId[] = [];
  if (config.algorithm !== 'strassen') ids.push('standard');
  if (config.algorithm !== 'standard') ids.push('strassen');
  if (config.includeHybrid) ids.push('strassen-hybrid');
  return ids;
}

/** Estimasi memori puncak (MB) untuk satu ukuran masukan. */
export function estimateMemoryMB(config: ExperimentConfig, size: number, p = 0): number {
  const bytes = 8;
  if (config.mode === 'square') {
    let np = 1;
    while (np < size) np *= 2;
    // A, B, C Standard + A', B', C' Strassen + buffer kerja ≈ 3n'² + referensi validasi.
    return ((4 * size * size + 6 * np * np) * bytes) / 2 ** 20;
  }
  const cols = Math.max(1, p);
  // X, Z, Zᵀ, salinan padding dan matriks hasil.
  return (6 * size * cols * bytes) / 2 ** 20;
}

export function validateConfig(config: ExperimentConfig, dataset?: DatasetInput): string[] {
  const errors: string[] = [];
  const intIn = (v: number, lo: number, hi: number) => Number.isInteger(v) && v >= lo && v <= hi;
  if (!intIn(config.repetitions, 1, LIMITS.maxRepetitions)) errors.push(`Jumlah pengulangan harus 1–${LIMITS.maxRepetitions}.`);
  if (!intIn(config.warmup, 0, LIMITS.maxWarmup)) errors.push(`Jumlah warm-up harus 0–${LIMITS.maxWarmup}.`);
  if (config.includeHybrid && !intIn(config.hybridThreshold, 2, 512)) errors.push('Threshold Strassen hibrida harus 2–512.');
  if (config.mode === 'square') {
    if (config.sizes.length === 0) errors.push('Pilih minimal satu ukuran matriks n.');
    for (const n of config.sizes) {
      if (!intIn(n, 1, LIMITS.maxSquareN)) errors.push(`Ukuran matriks n = ${n} tidak valid (1–${LIMITS.maxSquareN}).`);
      else if (estimateMemoryMB(config, n) > LIMITS.maxMemoryMB) errors.push(`n = ${n} melampaui batas memori.`);
    }
  } else {
    if (!dataset) errors.push('Dataset belum dimuat. Unggah creditcard.csv di halaman Studi Kasus.');
    if (config.features.length === 0) errors.push('Pilih minimal satu fitur.');
    if (config.mValues.length === 0) errors.push('Pilih minimal satu jumlah transaksi m.');
    const p = config.features.length + (config.includeClass ? 1 : 0);
    for (const m of config.mValues) {
      if (!Number.isInteger(m) || m < 2) errors.push(`Jumlah transaksi m = ${m} tidak valid (minimal 2).`);
      else if (dataset && m > dataset.rowCount) errors.push(`m = ${m} melebihi jumlah transaksi valid (${dataset.rowCount}).`);
      else if (estimateMemoryMB(config, m, p) > LIMITS.maxMemoryMB) errors.push(`m = ${m} melampaui batas memori.`);
    }
    if (config.mode === 'transform' && !config.transform) errors.push('Pilih jenis matriks transformasi W.');
  }
  return errors;
}

/* ------------------------------------------------------------------ */
/* Eksekusi eksperimen                                                 */
/* ------------------------------------------------------------------ */

function makeTasks(
  config: BaseExperimentConfig,
  A: Matrix,
  B: Matrix,
  stats: { strassen?: StrassenStats; hybrid?: StrassenStats },
): MeasureTask[] {
  return selectedAlgorithms(config).map((id) => {
    if (id === 'standard') return { id, run: () => standardMultiplyUnchecked(A, B) };
    if (id === 'strassen') {
      return {
        id,
        run: () => {
          const r = strassenUnchecked(A, B, { threshold: 1 });
          stats.strassen = r.stats;
          return r.result;
        },
      };
    }
    return {
      id,
      run: () => {
        const r = strassenUnchecked(A, B, { threshold: config.hybridThreshold });
        stats.hybrid = r.stats;
        return r.result;
      },
    };
  });
}

function effectiveLabel(stats: StrassenStats | undefined, square: boolean): string {
  if (!stats) return '—';
  if (square) return `n′ = ${stats.blockSize}`;
  return `t = ${stats.blockSize}, ${stats.blockProducts} blok`;
}

/** Menyusun baris hasil, termasuk validasi silang Standard vs Strassen. */
function buildRow(
  base: Omit<BenchmarkRow, 'timings' | 'diffMs' | 'speedup' | 'speedupNote' | 'fastest' | 'validation' | 'effective'>,
  A: Matrix,
  B: Matrix,
  measured: MeasureOutput,
  stats: { strassen?: StrassenStats; hybrid?: StrassenStats },
  square: boolean,
): BenchmarkRow {
  const { timings, outputs } = measured;
  // Referensi dihitung di luar pengukuran jika hanya satu algoritma dipilih.
  if (!outputs.standard) outputs.standard = standardMultiplyUnchecked(A, B);
  if (!outputs.strassen) {
    const r = strassenUnchecked(A, B, { threshold: 1 });
    outputs.strassen = r.result;
    stats.strassen = r.stats;
  }

  let magnitude = 0;
  for (let i = 0; i < outputs.standard.data.length; i++) magnitude = Math.max(magnitude, Math.abs(outputs.standard.data[i]));
  const tol = scaledTolerance(magnitude);
  const validation = compareMatrices(outputs.standard, outputs.strassen, tol);
  const hybridValidation = outputs['strassen-hybrid'] ? compareMatrices(outputs.standard, outputs['strassen-hybrid'], tol) : undefined;

  const std = timings.standard?.median;
  const str = timings.strassen?.median;
  let diffMs: number | null = null;
  let speedup: number | null = null;
  let speedupNote: string | null = null;
  if (std !== undefined && str !== undefined) {
    diffMs = str - std;
    if (str <= 0 || std <= 0) {
      speedupNote = 'Waktu terlalu kecil untuk rasio yang stabil.';
    } else {
      speedup = std / str;
      const cv = Math.max(timings.standard!.std / std, timings.strassen!.std / str);
      if (cv > 0.25) speedupNote = `Variasi pengukuran tinggi (CV ${(cv * 100).toFixed(0)}%).`;
    }
  }
  let fastest: AlgorithmId | null = null;
  let best = Infinity;
  for (const [id, t] of Object.entries(timings) as [AlgorithmId, TimingStats][]) {
    if (t.median < best) {
      best = t.median;
      fastest = id;
    }
  }

  return {
    ...base,
    timings,
    strassenStats: stats.strassen,
    hybridStats: stats.hybrid,
    effective: effectiveLabel(stats.strassen, square),
    diffMs,
    speedup,
    speedupNote,
    fastest,
    validation,
    hybridValidation,
  };
}

function previewRows(M: Matrix, rows = 6, cols = 8): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < Math.min(rows, M.rows); i++) {
    const r: number[] = [];
    for (let j = 0; j < Math.min(cols, M.cols); j++) r.push(M.data[i * M.cols + j]);
    out.push(r);
  }
  return out;
}

export function runExperiment(config: ExperimentConfig, cb: ExperimentCallbacks, dataset?: DatasetInput): BenchmarkRow[] {
  const errors = validateConfig(config, dataset);
  if (errors.length > 0) throw new Error(errors.join(' '));
  const measure: MeasureOptions = {
    ...DEFAULT_MEASURE,
    repetitions: config.repetitions,
    warmup: config.warmup,
    now: cb.now,
    onStep: cb.onStep,
  };
  const rows: BenchmarkRow[] = [];

  if (config.mode === 'square') {
    const sizes = [...config.sizes].sort((a, b) => a - b);
    sizes.forEach((n, idx) => {
      cb.onProgress?.(idx, sizes.length, `n = ${n}`);
      const { A, B } = generateSquarePair(n, config.seed);
      assertMultipliable(A, B);
      const stats: { strassen?: StrassenStats; hybrid?: StrassenStats } = {};
      const measured = measureInterleaved(makeTasks(config, A, B, stats), measure);
      const row = buildRow({ mode: 'square', x: n, n, sizeLabel: `n = ${n}`, dims: `${n}×${n} · ${n}×${n}` }, A, B, measured, stats, true);
      rows.push(row);
      cb.onRow?.(row);
    });
    cb.onProgress?.(sizes.length, sizes.length, 'Selesai');
    return rows;
  }

  // Mode dataset: korelasi atau transformasi.
  const data = dataset!;
  const features = config.includeClass
    ? [...config.features.filter((f) => f !== 'Class'), 'Class']
    : config.features.filter((f) => f !== 'Class');
  const mValues = [...config.mValues].sort((a, b) => a - b);
  const classCol = data.columns.Class;

  mValues.forEach((m, idx) => {
    cb.onProgress?.(idx, mValues.length, `m = ${m}`);
    const isLast = idx === mValues.length - 1;

    // Preprocessing (diukur terpisah, tidak termasuk waktu algoritma).
    const p0 = cb.now();
    const sample = sampleIndices(data.rowCount, m, config.sampling, config.seed, classCol);
    const X = buildFeatureMatrix(data.columns, features, sample.indices);
    const std = standardize(X, features);
    const Z = std.Z;
    const p = Z.cols;
    let A: Matrix;
    let B: Matrix;
    let transformInfo: ReturnType<typeof buildTransformMatrix> | null = null;
    if (config.mode === 'correlation') {
      A = transpose(Z); // Zᵀ (p × m)
      B = Z; //            Z  (m × p)
    } else {
      transformInfo = buildTransformMatrix(std.keptFeatures, config.transform!);
      A = Z; //                 Z (m × p)
      B = transformInfo.W; //   W (p × q)
    }
    assertMultipliable(A, B);
    const preprocessMs = cb.now() - p0;

    const stats: { strassen?: StrassenStats; hybrid?: StrassenStats } = {};
    const measured = measureInterleaved(makeTasks(config, A, B, stats), measure);
    const dims = config.mode === 'correlation' ? `Zᵀ ${formatDims(A)} · Z ${formatDims(B)}` : `Z ${formatDims(A)} · W ${formatDims(B)}`;
    const row = buildRow(
      {
        mode: config.mode,
        x: m,
        m,
        p,
        q: B.cols,
        sizeLabel: `m = ${m.toLocaleString('id-ID')}`,
        dims,
        preprocessMs,
        sampleClassCounts: sample.classCounts,
        excludedFeatures: std.excludedFeatures.map((e) => e.name),
      },
      A,
      B,
      measured,
      stats,
      false,
    );
    rows.push(row);
    cb.onRow?.(row);

    if (isLast) {
      const sourceId: AlgorithmId = config.algorithm === 'strassen' ? 'strassen' : 'standard';
      const product =
        measured.outputs[sourceId] ?? (sourceId === 'standard' ? standardMultiplyUnchecked(A, B) : strassenUnchecked(A, B).result);
      if (config.mode === 'correlation') {
        const R = scale(product, 1 / (m - 1));
        const keptIdx = std.keptFeatures.map((f) => features.indexOf(f));
        const Xkept = buildFeatureMatrix(
          data.columns,
          keptIdx.map((j) => features[j]),
          sample.indices,
        );
        const direct = pearsonDirect(Xkept);
        cb.onExtra?.({
          kind: 'correlation',
          m,
          features: std.keptFeatures,
          excludedFeatures: std.excludedFeatures,
          R: Array.from(R.data),
          source: sourceId,
          check: checkCorrelationMatrix(R, 1e-9),
          vsDirect: compareMatrices(R, direct, { atol: 1e-9, rtol: 1e-9 }),
          topPairs: topCorrelations(R, std.keptFeatures, 12),
          sampleClassCounts: sample.classCounts,
          log: std.log,
        });
      } else if (transformInfo) {
        let identityExact: boolean | null = null;
        if (config.transform!.kind === 'identity') {
          identityExact = product.data.every((v, i) => v === Z.data[i]);
        }
        cb.onExtra?.({
          kind: 'transform',
          m,
          features: std.keptFeatures,
          outputNames: transformInfo.outputNames,
          description: transformInfo.description,
          spec: config.transform!,
          zDims: [Z.rows, Z.cols],
          wDims: [B.rows, B.cols],
          yDims: [product.rows, product.cols],
          zPreview: previewRows(Z),
          wPreview: previewRows(B, 8, 8),
          yPreview: previewRows(product),
          identityExact,
          log: std.log,
        });
      }
    }
  });
  cb.onProgress?.(mValues.length, mValues.length, 'Selesai');
  return rows;
}
