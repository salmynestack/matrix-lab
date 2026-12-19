import { describe, expect, it } from 'vitest';
import {
  add,
  createMatrix,
  crop,
  fromRows,
  identity,
  isPowerOfTwo,
  mergeQuadrants,
  nextPowerOfTwo,
  pad,
  splitQuadrants,
  subtract,
  toRows,
  transpose,
  validateMatrix,
  MatrixError,
} from '../src/algorithms/matrixOperations';

describe('operasi matriks dasar', () => {
  it('penjumlahan matriks', () => {
    expect(
      toRows(
        add(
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
      [6, 8],
      [10, 12],
    ]);
  });

  it('pengurangan matriks dengan nilai negatif dan desimal', () => {
    expect(toRows(subtract(fromRows([[1.5, -2]]), fromRows([[0.5, 3]])))).toEqual([[1, -5]]);
  });

  it('penjumlahan menolak dimensi berbeda', () => {
    expect(() => add(fromRows([[1, 2]]), fromRows([[1], [2]]))).toThrow(MatrixError);
  });

  it('transpose matriks persegi panjang', () => {
    expect(
      toRows(
        transpose(
          fromRows([
            [1, 2, 3],
            [4, 5, 6],
          ]),
        ),
      ),
    ).toEqual([
      [1, 4],
      [2, 5],
      [3, 6],
    ]);
  });

  it('zero-padding mengisi nol di kanan dan bawah', () => {
    expect(
      toRows(
        pad(
          fromRows([
            [1, 2],
            [3, 4],
          ]),
          3,
          4,
        ),
      ),
    ).toEqual([
      [1, 2, 0, 0],
      [3, 4, 0, 0],
      [0, 0, 0, 0],
    ]);
  });

  it('cropping mengembalikan blok kiri atas', () => {
    const P = pad(
      fromRows([
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ]),
      4,
      4,
    );
    expect(toRows(crop(P, 3, 3))).toEqual([
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ]);
    expect(toRows(crop(P, 2, 1))).toEqual([[1], [4]]);
  });

  it('padding tidak bisa memperkecil, cropping tidak bisa memperbesar', () => {
    expect(() => pad(fromRows([[1, 2]]), 1, 1)).toThrow(MatrixError);
    expect(() => crop(fromRows([[1, 2]]), 2, 2)).toThrow(MatrixError);
  });

  it('pembagian dan penggabungan kuadran bersifat invers', () => {
    const A = fromRows([
      [1, 2, 3, 4],
      [5, 6, 7, 8],
      [9, 10, 11, 12],
      [13, 14, 15, 16],
    ]);
    const [a11, a12, a21, a22] = splitQuadrants(A);
    expect(toRows(a11)).toEqual([
      [1, 2],
      [5, 6],
    ]);
    expect(toRows(a12)).toEqual([
      [3, 4],
      [7, 8],
    ]);
    expect(toRows(a21)).toEqual([
      [9, 10],
      [13, 14],
    ]);
    expect(toRows(a22)).toEqual([
      [11, 12],
      [15, 16],
    ]);
    expect(toRows(mergeQuadrants(a11, a12, a21, a22))).toEqual(toRows(A));
  });

  it('pangkat dua', () => {
    expect([1, 2, 3, 5, 64, 65, 100].map(nextPowerOfTwo)).toEqual([1, 2, 4, 8, 64, 128, 128]);
    expect(isPowerOfTwo(64)).toBe(true);
    expect(isPowerOfTwo(100)).toBe(false);
  });

  it('matriks identitas', () => {
    expect(toRows(identity(3))).toEqual([
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]);
  });

  it('input tidak valid ditolak', () => {
    expect(() => createMatrix(0, 3)).toThrow(MatrixError);
    expect(() => createMatrix(2.5, 3)).toThrow(MatrixError);
    expect(() => fromRows([])).toThrow(MatrixError);
    expect(() => fromRows([[1, 2], [3]])).toThrow(MatrixError);
    expect(() => fromRows([[1, Number.NaN]])).toThrow(MatrixError);
    expect(() => fromRows([[Infinity]])).toThrow(MatrixError);
    expect(() => validateMatrix({ rows: 2, cols: 2, data: new Float64Array(3) })).toThrow(MatrixError);
  });
});
