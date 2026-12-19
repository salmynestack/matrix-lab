import { describe, expect, it } from 'vitest';
import { fmtNum } from '../src/utils/format';
import { fromRows, toRows, identity } from '../src/algorithms/matrixOperations';
import { standardMultiply } from '../src/algorithms/standard';
import { strassenMultiply } from '../src/algorithms/strassen';
import { checkCorrelationMatrix, correlationFromStandardized, pearsonDirect, topCorrelations } from '../src/analysis/correlation';
import { buildTransformMatrix, transformData } from '../src/analysis/transformation';
import { fitPowerLaw, summarize } from '../src/analysis/statistics';
import { standardize } from '../src/data/preprocessing';
import { generateMatrix } from '../src/benchmark/matrixGenerator';
import { compareMatrices } from '../src/benchmark/validation';

describe('matriks korelasi R = Zᵀ·Z / (m − 1)', () => {
  const X = fromRows([
    [1, 2, 10],
    [2, 4, 7],
    [3, 6, 9],
    [4, 8, 1],
    [5, 10, 3],
  ]);
  const { Z } = standardize(X, ['a', 'b', 'c']);

  it.each([
    ['Standard', standardMultiply],
    ['Strassen', strassenMultiply],
  ])('%s menghasilkan korelasi yang sama dengan perhitungan langsung', (_n, mul) => {
    const R = correlationFromStandardized(Z, mul);
    const direct = pearsonDirect(X);
    expect(compareMatrices(R, direct, { atol: 1e-12, rtol: 1e-12 }).passed).toBe(true);
    // a dan b berkorelasi sempurna (b = 2a)
    expect(R.data[1]).toBeCloseTo(1, 12);
  });

  it('memenuhi sifat simetris, diagonal 1, dan rentang [−1, 1]', () => {
    const R = correlationFromStandardized(Z, strassenMultiply);
    const check = checkCorrelationMatrix(R);
    expect(check.passed).toBe(true);
  });

  it('pemeriksaan mendeteksi matriks yang bukan korelasi', () => {
    const bad = fromRows([
      [1, 0.5],
      [0.2, 1.3],
    ]);
    const check = checkCorrelationMatrix(bad);
    expect(check.symmetric).toBe(false);
    expect(check.inRange).toBe(false);
    expect(check.diagonalOk).toBe(false);
  });

  it('pasangan korelasi terbesar', () => {
    const R = correlationFromStandardized(Z, standardMultiply);
    const top = topCorrelations(R, ['a', 'b', 'c'], 1);
    expect(top[0]).toMatchObject({ a: 'a', b: 'b' });
  });

  it('korelasi data acak besar: Standard dan Strassen setara', () => {
    const big = generateMatrix(700, 12, 5);
    const { Z: Zb } = standardize(
      big,
      Array.from({ length: 12 }, (_, i) => `f${i}`),
    );
    const R1 = correlationFromStandardized(Zb, standardMultiply);
    const R2 = correlationFromStandardized(Zb, strassenMultiply);
    expect(compareMatrices(R1, R2, { atol: 1e-10, rtol: 1e-10 }).passed).toBe(true);
  });
});

describe('transformasi Y = Z·W', () => {
  const names = ['Time', 'Amount', 'V1'];
  const Z = fromRows([
    [1, -1, 0.5],
    [0, 2, -0.5],
  ]);

  it('identitas menghasilkan Y = Z', () => {
    const { W } = buildTransformMatrix(names, { kind: 'identity' });
    expect(toRows(transformData(Z, W, strassenMultiply))).toEqual(toRows(Z));
  });

  it('diagonal membobot kolom', () => {
    const { W } = buildTransformMatrix(names, { kind: 'diagonal', weights: { Amount: 2, V1: 0 } });
    expect(toRows(transformData(Z, W, standardMultiply))).toEqual([
      [1, -2, 0],
      [0, 4, 0],
    ]);
  });

  it('seleksi fitur mengurangi dimensi', () => {
    const { W, outputNames } = buildTransformMatrix(names, { kind: 'selection', selected: ['V1', 'Time'] });
    expect(W.rows).toBe(3);
    expect(W.cols).toBe(2);
    expect(outputNames).toEqual(['V1', 'Time']);
    expect(toRows(transformData(Z, W, strassenMultiply))).toEqual([
      [0.5, 1],
      [-0.5, 0],
    ]);
  });

  it('dimensi tidak kompatibel ditolak', () => {
    expect(() => transformData(Z, identity(2), standardMultiply)).toThrow();
  });
});

describe('statistik', () => {
  it('ringkasan min, maks, rata-rata, median, simpangan baku', () => {
    const s = summarize([4, 1, 3, 2]);
    expect(s).toMatchObject({ min: 1, max: 4, mean: 2.5, median: 2.5 });
    expect(s.std).toBeCloseTo(Math.sqrt(5 / 3), 12);
  });

  it('estimasi eksponen pada skala log-log', () => {
    const xs = [8, 16, 32, 64];
    const fit = fitPowerLaw(
      xs,
      xs.map((x) => 2 * x ** 3),
    );
    expect(fit!.exponent).toBeCloseTo(3, 10);
    expect(fit!.r2).toBeCloseTo(1, 10);
    expect(fitPowerLaw([1, 2], [1, 2])).toBeNull();
  });
});

import { standardCount, strassenBlockCount, strassenCount } from '../src/analysis/complexity';
import { traceStrassenOneLevel } from '../src/analysis/strassenTrace';

describe('hitungan operasi teoretis', () => {
  it('Strassen n = 2: 7 perkalian, 18 penjumlahan, 8 pemanggilan', () => {
    expect(strassenBlockCount(2)).toEqual({ multiplications: 7, additions: 18, recursiveCalls: 8 });
  });
  it('Strassen n = 2^k: 7^k perkalian', () => {
    expect(strassenBlockCount(64).multiplications).toBe(7 ** 6);
  });
  it('Standard n³', () => {
    expect(standardCount(10, 10, 10).multiplications).toBe(1000);
  });
  it('Zᵀ·Z berblok: 157 blok 32 × 32 untuk p = 30, m = 5000', () => {
    const c = strassenCount(30, 5000, 30);
    expect(c.blockSize).toBe(32);
    expect(c.blocks).toBe(157);
    expect(c.multiplications).toBe(157 * 7 ** 5);
  });
});

describe('jejak satu tingkat Strassen (contoh manual)', () => {
  it('2 × 2: M1..M7 sesuai perhitungan tangan', () => {
    const t = traceStrassenOneLevel(
      fromRows([
        [1, 2],
        [3, 4],
      ]),
      fromRows([
        [5, 6],
        [7, 8],
      ]),
    );
    expect(t.M.map((m) => m.data[0])).toEqual([65, 35, -2, 8, 24, 22, -30]);
    expect(toRows(t.result)).toEqual([
      [19, 22],
      [43, 50],
    ]);
  });
  it('4 × 4: hasil sama dengan Standard', () => {
    const A = generateMatrix(4, 4, 3);
    const B = generateMatrix(4, 4, 4);
    expect(compareMatrices(traceStrassenOneLevel(A, B).result, standardMultiply(A, B), { atol: 1e-12, rtol: 1e-12 }).passed).toBe(true);
  });
});

describe('format angka', () => {
  it('nilai negatif yang dibulatkan ke nol tidak menampilkan tanda minus', () => {
    expect(fmtNum(-0.0001, 3)).toBe('0,000');
    expect(fmtNum(-0.5314, 3)).toBe('-0,531');
    expect(fmtNum(1234.5, 1)).toBe('1.234,5');
  });
});
