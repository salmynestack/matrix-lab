import type { Matrix } from '../types/matrix';
import { createMatrix } from '../algorithms/matrixOperations';
import { deriveSeed, mulberry32 } from '../utils/random';

/**
 * Matriks SINTETIS untuk benchmark skalabilitas matriks persegi.
 * Elemen berdistribusi seragam pada [−1, 1) dan dibangkitkan dengan seed tetap,
 * sehingga eksperimen dapat diulang. Data ini BUKAN data transaksi asli.
 */
export function generateMatrix(rows: number, cols: number, seed: number): Matrix {
  const m = createMatrix(rows, cols);
  const rand = mulberry32(seed);
  for (let i = 0; i < m.data.length; i++) m.data[i] = rand() * 2 - 1;
  return m;
}

/** Pasangan matriks A, B berukuran n × n untuk ukuran n tertentu. */
export function generateSquarePair(n: number, seed: number): { A: Matrix; B: Matrix } {
  return {
    A: generateMatrix(n, n, deriveSeed(seed, n * 2 + 1)),
    B: generateMatrix(n, n, deriveSeed(seed, n * 2 + 2)),
  };
}
