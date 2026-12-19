import type { Matrix } from '../types/matrix';
import { createMatrix, MatrixError, scale, transpose } from '../algorithms/matrixOperations';

export type MultiplyFn = (A: Matrix, B: Matrix) => Matrix;

/**
 * Matriks korelasi Pearson melalui perkalian matriks:
 *   R = (Zᵀ × Z) / (m − 1)
 * dengan Z hasil standardisasi memakai simpangan baku sampel. Operasi Zᵀ × Z
 * (p × m dikali m × p) dikerjakan oleh algoritma yang diberikan (Standard atau Strassen).
 */
export function correlationFromStandardized(Z: Matrix, multiply: MultiplyFn): Matrix {
  if (Z.rows < 2) throw new MatrixError('Matriks korelasi membutuhkan m > 1 transaksi.');
  const G = multiply(transpose(Z), Z);
  return scale(G, 1 / (Z.rows - 1));
}

/**
 * Korelasi Pearson langsung per pasangan fitur (tanpa perkalian matriks).
 * Dipakai sebagai pembanding independen untuk memvalidasi hasil R.
 */
export function pearsonDirect(X: Matrix): Matrix {
  const { rows: m, cols: p } = X;
  if (m < 2) throw new MatrixError('Korelasi membutuhkan m > 1 transaksi.');
  const means = new Float64Array(p);
  for (let i = 0; i < m; i++) for (let j = 0; j < p; j++) means[j] += X.data[i * p + j];
  for (let j = 0; j < p; j++) means[j] /= m;
  const R = createMatrix(p, p);
  for (let a = 0; a < p; a++) {
    for (let b = a; b < p; b++) {
      let sab = 0;
      let saa = 0;
      let sbb = 0;
      for (let i = 0; i < m; i++) {
        const da = X.data[i * p + a] - means[a];
        const db = X.data[i * p + b] - means[b];
        sab += da * db;
        saa += da * da;
        sbb += db * db;
      }
      const r = saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : Number.NaN;
      R.data[a * p + b] = r;
      R.data[b * p + a] = r;
    }
  }
  return R;
}

export interface CorrelationCheck {
  symmetric: boolean;
  maxAsymmetry: number;
  diagonalOk: boolean;
  maxDiagonalDeviation: number;
  inRange: boolean;
  minValue: number;
  maxValue: number;
  tolerance: number;
  passed: boolean;
}

/** Memeriksa sifat matriks korelasi: simetris, diagonal ≈ 1, dan nilai dalam [−1, 1] (± toleransi). */
export function checkCorrelationMatrix(R: Matrix, tolerance = 1e-9): CorrelationCheck {
  const p = R.rows;
  let maxAsym = 0;
  let maxDiag = 0;
  let minV = Infinity;
  let maxV = -Infinity;
  for (let i = 0; i < p; i++) {
    maxDiag = Math.max(maxDiag, Math.abs(R.data[i * p + i] - 1));
    for (let j = 0; j < p; j++) {
      const v = R.data[i * p + j];
      minV = Math.min(minV, v);
      maxV = Math.max(maxV, v);
      if (j > i) maxAsym = Math.max(maxAsym, Math.abs(v - R.data[j * p + i]));
    }
  }
  const symmetric = maxAsym <= tolerance;
  const diagonalOk = maxDiag <= tolerance;
  const inRange = minV >= -1 - tolerance && maxV <= 1 + tolerance;
  return {
    symmetric,
    maxAsymmetry: maxAsym,
    diagonalOk,
    maxDiagonalDeviation: maxDiag,
    inRange,
    minValue: minV,
    maxValue: maxV,
    tolerance,
    passed: symmetric && diagonalOk && inRange,
  };
}

export interface CorrelationPair {
  a: string;
  b: string;
  r: number;
}

/** Pasangan fitur dengan |r| terbesar (tanpa diagonal). */
export function topCorrelations(R: Matrix, names: string[], k = 10, filter?: (a: string, b: string) => boolean): CorrelationPair[] {
  const pairs: CorrelationPair[] = [];
  for (let i = 0; i < R.rows; i++) {
    for (let j = i + 1; j < R.cols; j++) {
      if (filter && !filter(names[i], names[j])) continue;
      pairs.push({ a: names[i], b: names[j], r: R.data[i * R.cols + j] });
    }
  }
  return pairs.sort((x, y) => Math.abs(y.r) - Math.abs(x.r)).slice(0, k);
}
