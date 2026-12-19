import type { Matrix } from '../types/matrix';
import { assertMultipliable, createMatrix } from './matrixOperations';

/**
 * ALGORITMA ITERATIF — Standard Matrix Multiplication.
 *
 * C(i, j) = Σ_k A(i, k) × B(k, j)
 *
 * Tiga perulangan bersarang. Urutan perulangan yang dipakai adalah i → k → j
 * (bukan i → j → k). Kedua urutan menghitung penjumlahan yang sama persis dan
 * memiliki jumlah operasi yang sama; urutan i-k-j dipilih karena baris B dan
 * baris C dibaca berurutan di memori (row-major), sehingga tidak ada lompatan
 * sebesar satu baris pada setiap iterasi terdalam.
 *
 * Untuk A berdimensi a × b dan B berdimensi b × c:
 *   - perkalian skalar           : a · b · c
 *   - penjumlahan (akumulasi dari 0): a · b · c  (secara matematis a · c · (b − 1))
 *   - kompleksitas waktu         : Θ(a · b · c), atau Θ(n³) untuk matriks persegi
 *   - ruang tambahan             : Θ(a · c) untuk matriks hasil
 */
export function standardMultiply(A: Matrix, B: Matrix): Matrix {
  assertMultipliable(A, B);
  return standardMultiplyUnchecked(A, B);
}

/** Versi tanpa validasi, dipakai di dalam pengukuran setelah masukan divalidasi sekali. */
export function standardMultiplyUnchecked(A: Matrix, B: Matrix): Matrix {
  const a = A.rows;
  const b = A.cols;
  const c = B.cols;
  const C = createMatrix(a, c); // diinisialisasi dengan 0
  const Ad = A.data;
  const Bd = B.data;
  const Cd = C.data;

  for (let i = 0; i < a; i++) {
    const rowA = i * b;
    const rowC = i * c;
    for (let k = 0; k < b; k++) {
      const aik = Ad[rowA + k]; // A(i, k) dipakai ulang untuk seluruh j
      const rowB = k * c;
      for (let j = 0; j < c; j++) {
        Cd[rowC + j] += aik * Bd[rowB + j]; // C(i, j) += A(i, k) · B(k, j)
      }
    }
  }
  return C;
}

/** Jumlah operasi teoretis Standard untuk A (a×b) · B (b×c). */
export function standardOperationCount(a: number, b: number, c: number) {
  return {
    multiplications: a * b * c,
    mathematicalAdditions: a * c * (b - 1),
    codeAdditions: a * b * c,
  };
}
