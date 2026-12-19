import type { Matrix } from '../types/matrix';
import { createMatrix, MatrixError } from '../algorithms/matrixOperations';

/**
 * Preprocessing studi kasus:
 *   X (m × p)  →  μ, σ (simpangan baku sampel)  →  Z(i, j) = (X(i, j) − μ(j)) / σ(j)
 * Fitur dengan varians nol tidak dapat distandardisasi (pembagian dengan nol) sehingga
 * dikeluarkan dari Z dan ditandai; korelasinya tidak terdefinisi.
 */

export interface StandardizationResult {
  Z: Matrix;
  keptFeatures: string[];
  excludedFeatures: { name: string; reason: string }[];
  means: number[];
  stds: number[];
  log: string[];
}

/** Membentuk matriks fitur X (m × p) dari kolom terpilih dan indeks transaksi. */
export function buildFeatureMatrix(
  columns: Record<string, Float64Array>,
  featureNames: string[],
  indices: ArrayLike<number>,
): Matrix {
  if (featureNames.length === 0) throw new MatrixError('Pilih minimal satu fitur.');
  const m = indices.length;
  const p = featureNames.length;
  const X = createMatrix(m, p);
  featureNames.forEach((name, j) => {
    const col = columns[name];
    if (!col) throw new MatrixError(`Fitur "${name}" tidak ada dalam dataset.`);
    for (let i = 0; i < m; i++) {
      const v = col[indices[i]];
      if (!Number.isFinite(v)) {
        throw new MatrixError(`Nilai tidak valid pada fitur ${name}, transaksi indeks ${indices[i]}.`);
      }
      X.data[i * p + j] = v;
    }
  });
  return X;
}

export function columnMeans(X: Matrix): Float64Array {
  const means = new Float64Array(X.cols);
  for (let i = 0; i < X.rows; i++) {
    for (let j = 0; j < X.cols; j++) means[j] += X.data[i * X.cols + j];
  }
  for (let j = 0; j < X.cols; j++) means[j] /= X.rows;
  return means;
}

/** Simpangan baku sampel (pembagi m − 1), dihitung dua tahap agar stabil secara numerik. */
export function columnSampleStd(X: Matrix, means: Float64Array): Float64Array {
  if (X.rows < 2) throw new MatrixError('Simpangan baku sampel membutuhkan minimal 2 transaksi (m > 1).');
  const ss = new Float64Array(X.cols);
  for (let i = 0; i < X.rows; i++) {
    for (let j = 0; j < X.cols; j++) {
      const d = X.data[i * X.cols + j] - means[j];
      ss[j] += d * d;
    }
  }
  for (let j = 0; j < X.cols; j++) ss[j] = Math.sqrt(ss[j] / (X.rows - 1));
  return ss;
}

/** Ambang varians nol relatif terhadap skala rata-rata fitur. */
export function isZeroVariance(std: number, mean: number): boolean {
  return !(std > 1e-12 * Math.max(1, Math.abs(mean)));
}

export function standardize(X: Matrix, featureNames: string[]): StandardizationResult {
  if (featureNames.length !== X.cols) throw new MatrixError('Jumlah nama fitur tidak sama dengan jumlah kolom X.');
  const m = X.rows;
  const means = columnMeans(X);
  const stds = columnSampleStd(X, means);
  const log: string[] = [];

  const kept: number[] = [];
  const excluded: StandardizationResult['excludedFeatures'] = [];
  for (let j = 0; j < X.cols; j++) {
    if (isZeroVariance(stds[j], means[j])) {
      excluded.push({ name: featureNames[j], reason: 'varians nol pada sampel (σ = 0), korelasi tidak terdefinisi' });
    } else {
      kept.push(j);
    }
  }
  if (kept.length === 0) throw new MatrixError('Semua fitur memiliki varians nol pada sampel ini.');

  const p = kept.length;
  const Z = createMatrix(m, p);
  for (let i = 0; i < m; i++) {
    for (let k = 0; k < p; k++) {
      const j = kept[k];
      Z.data[i * p + k] = (X.data[i * X.cols + j] - means[j]) / stds[j];
    }
  }

  log.push(`Matriks fitur X berukuran ${m} × ${X.cols} dibentuk dari ${m} transaksi dan ${X.cols} fitur.`);
  log.push('Rata-rata μ dan simpangan baku sampel σ (pembagi m − 1) dihitung per fitur.');
  if (excluded.length > 0) {
    log.push(`Fitur dikeluarkan dari Z karena varians nol: ${excluded.map((e) => e.name).join(', ')}.`);
  }
  log.push(`Matriks Z hasil standardisasi Z-score berukuran ${m} × ${p}.`);

  return {
    Z,
    keptFeatures: kept.map((j) => featureNames[j]),
    excludedFeatures: excluded,
    means: kept.map((j) => means[j]),
    stds: kept.map((j) => stds[j]),
    log,
  };
}
