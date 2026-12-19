import { describe, expect, it } from 'vitest';
import { fromRows, identity, toRows, createMatrix, MatrixError } from '../src/algorithms/matrixOperations';
import { standardMultiply, standardOperationCount } from '../src/algorithms/standard';
import { chooseBlockSize, strassenMultiply, strassenMultiplyWithStats, theoreticalRecursiveCalls } from '../src/algorithms/strassen';
import { generateMatrix } from '../src/benchmark/matrixGenerator';
import { compareMatrices } from '../src/benchmark/validation';

const ALGORITHMS = [
  ['Standard', standardMultiply],
  ['Strassen murni', strassenMultiply],
  ['Strassen hibrida (threshold 4)', (A: never, B: never) => strassenMultiply(A, B, { threshold: 4 })],
] as const;

describe.each(ALGORITHMS)('%s — contoh dengan hasil yang diketahui', (_name, multiply) => {
  const mul = multiply as (A: ReturnType<typeof fromRows>, B: ReturnType<typeof fromRows>) => ReturnType<typeof fromRows>;

  it('matriks 1 × 1', () => {
    expect(toRows(mul(fromRows([[3]]), fromRows([[-4]])))).toEqual([[-12]]);
  });

  it('matriks 2 × 2 (contoh manual)', () => {
    // [1 2; 3 4] · [5 6; 7 8] = [19 22; 43 50]
    expect(
      toRows(
        mul(
          fromRows([
            [1, 2],
            [3, 4],
          ]),
          fromRows([
            [5, 6],
            [7, 8],
          ]),
        ),
      ),
    ).toEqual([
      [19, 22],
      [43, 50],
    ]);
  });

  it('matriks 4 × 4', () => {
    const A = fromRows([
      [1, 2, 3, 4],
      [5, 6, 7, 8],
      [9, 10, 11, 12],
      [13, 14, 15, 16],
    ]);
    const B = fromRows([
      [16, 15, 14, 13],
      [12, 11, 10, 9],
      [8, 7, 6, 5],
      [4, 3, 2, 1],
    ]);
    expect(toRows(mul(A, B))).toEqual([
      [80, 70, 60, 50],
      [240, 214, 188, 162],
      [400, 358, 316, 274],
      [560, 502, 444, 386],
    ]);
  });

  it('matriks 3 × 3 (bukan pangkat dua)', () => {
    const A = fromRows([
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ]);
    const B = fromRows([
      [9, 8, 7],
      [6, 5, 4],
      [3, 2, 1],
    ]);
    expect(toRows(mul(A, B))).toEqual([
      [30, 24, 18],
      [84, 69, 54],
      [138, 114, 90],
    ]);
  });

  it('matriks persegi panjang 2 × 3 · 3 × 2', () => {
    const A = fromRows([
      [1, 2, 3],
      [4, 5, 6],
    ]);
    const B = fromRows([
      [7, 8],
      [9, 10],
      [11, 12],
    ]);
    expect(toRows(mul(A, B))).toEqual([
      [58, 64],
      [139, 154],
    ]);
  });

  it('matriks nol', () => {
    const Z = createMatrix(5, 5);
    const A = generateMatrix(5, 5, 7);
    expect(Array.from(mul(A, Z).data).every((v) => v === 0)).toBe(true);
  });

  it('matriks identitas', () => {
    const A = generateMatrix(6, 6, 11);
    const C = mul(A, identity(6));
    expect(compareMatrices(C, A, { atol: 1e-12, rtol: 1e-12 }).passed).toBe(true);
  });

  it('nilai negatif dan desimal', () => {
    const A = fromRows([
      [-1.5, 2.25],
      [0.5, -3],
    ]);
    const B = fromRows([
      [2, -0.5],
      [-1.25, 4],
    ]);
    const C = toRows(mul(A, B));
    expect(C[0][0]).toBeCloseTo(-5.8125, 12);
    expect(C[0][1]).toBeCloseTo(9.75, 12);
    expect(C[1][0]).toBeCloseTo(4.75, 12);
    expect(C[1][1]).toBeCloseTo(-12.25, 12);
  });

  it('dimensi tidak kompatibel ditolak', () => {
    expect(() => mul(fromRows([[1, 2]]), fromRows([[1, 2]]))).toThrow(MatrixError);
  });

  it('input tidak valid (NaN) ditolak', () => {
    const A = createMatrix(2, 2);
    A.data[1] = Number.NaN;
    expect(() => mul(A, identity(2))).toThrow(MatrixError);
  });
});

describe('kesamaan hasil Standard dan Strassen', () => {
  it.each([5, 7, 16, 31, 33, 64, 100, 129])('matriks acak %i × %i', (n) => {
    const A = generateMatrix(n, n, 100 + n);
    const B = generateMatrix(n, n, 200 + n);
    const v = compareMatrices(standardMultiply(A, B), strassenMultiply(A, B), { atol: 1e-10, rtol: 1e-10 });
    expect(v.passed).toBe(true);
  });

  it.each([
    [3, 70, 3],
    [30, 1000, 30],
    [1000, 30, 30],
    [1000, 30, 5],
    [1, 40, 17],
    [9, 2, 13],
  ])('matriks persegi panjang %i×%i · %i×?', (a, b, c) => {
    const A = generateMatrix(a, b, a * 7 + b);
    const B = generateMatrix(b, c, b * 13 + c);
    const v = compareMatrices(standardMultiply(A, B), strassenMultiply(A, B), { atol: 1e-9, rtol: 1e-9 });
    expect(v.passed).toBe(true);
    expect(v.rows).toBe(a);
    expect(v.cols).toBe(c);
  });
});

describe('struktur rekursi Strassen', () => {
  it.each([1, 2, 4, 8, 16, 32])('n = %i memakai tepat (7^(k+1) − 1)/6 pemanggilan dan 7^k perkalian skalar', (n) => {
    const A = generateMatrix(n, n, 1);
    const B = generateMatrix(n, n, 2);
    const { stats } = strassenMultiplyWithStats(A, B);
    const k = Math.log2(n);
    expect(stats.recursiveCalls).toBe(theoreticalRecursiveCalls(n));
    expect(stats.scalarMultiplications).toBe(7 ** k);
    expect(stats.hybridLeafCalls).toBe(0);
  });

  it('matriks bukan pangkat dua di-padding ke pangkat dua berikutnya', () => {
    const { stats } = strassenMultiplyWithStats(generateMatrix(20, 20, 1), generateMatrix(20, 20, 2));
    expect(stats.blockSize).toBe(32);
    expect(stats.paddedDims).toEqual([32, 32, 32]);
    expect(stats.scalarMultiplications).toBe(7 ** 5);
  });

  it('varian hibrida tetap melakukan 7 pemanggilan rekursif di atas threshold', () => {
    const { stats } = strassenMultiplyWithStats(generateMatrix(64, 64, 1), generateMatrix(64, 64, 2), { threshold: 16 });
    // 64 → 32 → 16: 1 + 7 + 49 pemanggilan; 49 base case iteratif berukuran 16.
    expect(stats.recursiveCalls).toBe(1 + 7 + 49);
    expect(stats.hybridLeafCalls).toBe(49);
    expect(stats.scalarMultiplications).toBe(0);
  });

  it('pemilihan ukuran blok untuk Zᵀ·Z (30 × 5000 · 5000 × 30) menghindari padding raksasa', () => {
    expect(chooseBlockSize(30, 5000, 30)).toBe(32);
    // Aturan: pangkat dua terkecil yang ≥ dimensi terkecil.
    expect(chooseBlockSize(30, 10, 30)).toBe(16);
    expect(chooseBlockSize(5000, 30, 5)).toBe(8);
    expect(chooseBlockSize(100, 100, 100)).toBe(128);
    expect(chooseBlockSize(2000, 3000, 2500, 1024)).toBe(1024);
    const { stats } = strassenMultiplyWithStats(generateMatrix(30, 300, 1), generateMatrix(300, 30, 2));
    expect(stats.blockSize).toBe(32);
    expect(stats.blockProducts).toBe(Math.ceil(300 / 32));
  });

  it('threshold tidak valid ditolak', () => {
    expect(() => strassenMultiply(identity(2), identity(2), { threshold: 0 })).toThrow(MatrixError);
  });
});

describe('hitungan operasi Standard', () => {
  it('n³ perkalian dan n²(n−1) penjumlahan matematis', () => {
    expect(standardOperationCount(4, 4, 4)).toEqual({ multiplications: 64, mathematicalAdditions: 48, codeAdditions: 64 });
  });
});
