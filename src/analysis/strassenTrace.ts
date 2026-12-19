import type { Matrix } from '../types/matrix';
import { add, mergeQuadrants, splitQuadrants, subtract } from '../algorithms/matrixOperations';
import { standardMultiply } from '../algorithms/standard';

/**
 * Jejak SATU tingkat Strassen untuk contoh perhitungan manual (halaman Dokumentasi).
 * Menggunakan operasi eksplisit (split, add, subtract, merge) agar setiap langkah dapat ditampilkan.
 * Perkalian submatriks pada tingkat ini dihitung dengan Standard karena hanya untuk ilustrasi.
 */
export interface StrassenTrace {
  A: [Matrix, Matrix, Matrix, Matrix];
  B: [Matrix, Matrix, Matrix, Matrix];
  M: Matrix[];
  C: [Matrix, Matrix, Matrix, Matrix];
  result: Matrix;
}

export function traceStrassenOneLevel(A: Matrix, B: Matrix): StrassenTrace {
  const [A11, A12, A21, A22] = splitQuadrants(A);
  const [B11, B12, B21, B22] = splitQuadrants(B);
  const mul = standardMultiply;
  const M1 = mul(add(A11, A22), add(B11, B22));
  const M2 = mul(add(A21, A22), B11);
  const M3 = mul(A11, subtract(B12, B22));
  const M4 = mul(A22, subtract(B21, B11));
  const M5 = mul(add(A11, A12), B22);
  const M6 = mul(subtract(A21, A11), add(B11, B12));
  const M7 = mul(subtract(A12, A22), add(B21, B22));
  const C11 = add(subtract(add(M1, M4), M5), M7);
  const C12 = add(M3, M5);
  const C21 = add(M2, M4);
  const C22 = add(add(subtract(M1, M2), M3), M6);
  return {
    A: [A11, A12, A21, A22],
    B: [B11, B12, B21, B22],
    M: [M1, M2, M3, M4, M5, M6, M7],
    C: [C11, C12, C21, C22],
    result: mergeQuadrants(C11, C12, C21, C22),
  };
}
