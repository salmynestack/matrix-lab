/**
 * Representasi matriks numerik yang dipakai oleh SELURUH algoritma.
 * Data disimpan berurutan per baris (row-major) dalam satu Float64Array,
 * sehingga elemen (i, j) berada pada indeks i * cols + j.
 */
export interface Matrix {
  rows: number;
  cols: number;
  data: Float64Array;
}

export type AlgorithmId = 'standard' | 'strassen' | 'strassen-hybrid';

export const ALGORITHM_LABEL: Record<AlgorithmId, string> = {
  standard: 'Iteratif — Standard',
  strassen: 'Rekursif — Strassen',
  'strassen-hybrid': 'Strassen hibrida (analisis tambahan)',
};

/** Statistik pelaksanaan Strassen, dipakai untuk analisis dan verifikasi. */
export interface StrassenStats {
  /** Jumlah pemanggilan fungsi rekursif (termasuk base case). */
  recursiveCalls: number;
  /** Jumlah perkalian skalar pada base case n = 1. */
  scalarMultiplications: number;
  /** Jumlah pemanggilan base case iteratif (hanya varian hibrida). */
  hybridLeafCalls: number;
  /** Ukuran blok persegi (pangkat dua) yang diproses rekursi. */
  blockSize: number;
  /** Jumlah perkalian blok t × t (1 untuk matriks persegi). */
  blockProducts: number;
  /** Dimensi setelah zero-padding: [baris A, kolom A = baris B, kolom B]. */
  paddedDims: [number, number, number];
}
