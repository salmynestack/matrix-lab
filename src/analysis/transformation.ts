import type { Matrix } from '../types/matrix';
import { createMatrix, identity, MatrixError } from '../algorithms/matrixOperations';
import type { MultiplyFn } from './correlation';

/**
 * Transformasi data Y = Z × W.
 * - identity  : W = I (p × p). Y harus sama persis dengan Z; dipakai untuk validasi.
 * - diagonal  : W = diag(w₁ … w_p). Kolom j dari Z dikalikan bobot w_j (pembobotan skala fitur).
 * - selection : W berukuran p × q berisi 0/1; kolom k dari W memilih satu fitur, sehingga
 *               Y berisi q fitur terpilih (transformasi/reduksi dimensi).
 * Pembobotan hanya mengubah skala fitur. Tidak ada klaim bahwa pembobotan meningkatkan
 * kemampuan deteksi fraud; hal itu memerlukan pengujian model yang berada di luar ruang lingkup.
 */
export type TransformKind = 'identity' | 'diagonal' | 'selection';

export const TRANSFORM_LABEL: Record<TransformKind, string> = {
  identity: 'Matriks identitas (validasi)',
  diagonal: 'Matriks diagonal (pembobotan fitur)',
  selection: 'Matriks seleksi fitur (reduksi dimensi)',
};

export interface TransformSpec {
  kind: TransformKind;
  /** Bobot per fitur (diagonal). Panjang = p; fitur tanpa bobot dianggap 1. */
  weights?: Record<string, number>;
  /** Nama fitur yang dipilih (selection), berurutan. */
  selected?: string[];
}

export interface TransformMatrix {
  W: Matrix;
  outputNames: string[];
  description: string;
}

export function buildTransformMatrix(featureNames: string[], spec: TransformSpec): TransformMatrix {
  const p = featureNames.length;
  if (p === 0) throw new MatrixError('Tidak ada fitur untuk ditransformasi.');
  if (spec.kind === 'identity') {
    return { W: identity(p), outputNames: [...featureNames], description: `W = I berukuran ${p} × ${p}` };
  }
  if (spec.kind === 'diagonal') {
    const W = createMatrix(p, p);
    featureNames.forEach((name, j) => {
      const w = spec.weights?.[name] ?? 1;
      if (!Number.isFinite(w)) throw new MatrixError(`Bobot fitur ${name} tidak valid.`);
      W.data[j * p + j] = w;
    });
    return {
      W,
      outputNames: featureNames.map((n) => `${n}·w`),
      description: `W = diag(w) berukuran ${p} × ${p}`,
    };
  }
  const selected = (spec.selected ?? []).filter((n) => featureNames.includes(n));
  if (selected.length === 0) throw new MatrixError('Pilih minimal satu fitur untuk matriks seleksi.');
  const q = selected.length;
  const W = createMatrix(p, q);
  selected.forEach((name, k) => {
    W.data[featureNames.indexOf(name) * q + k] = 1;
  });
  return { W, outputNames: selected, description: `W seleksi berukuran ${p} × ${q}` };
}

export function transformData(Z: Matrix, W: Matrix, multiply: MultiplyFn): Matrix {
  if (Z.cols !== W.rows) {
    throw new MatrixError(`Dimensi W (${W.rows} × ${W.cols}) tidak kompatibel dengan Z (${Z.rows} × ${Z.cols}).`);
  }
  return multiply(Z, W);
}
