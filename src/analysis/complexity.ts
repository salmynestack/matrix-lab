import { chooseBlockSize } from '../algorithms/strassen';
import { nextPowerOfTwo } from '../algorithms/matrixOperations';

/**
 * Hitungan operasi teoretis (bukan pengukuran) untuk analisis jumlah operasi.
 * Penjumlahan pada Strassen: 10 penjumlahan/pengurangan operand (M1..M7) dan 8 pada
 * penggabungan (C11: 3, C12: 1, C21: 1, C22: 3) → 18 operasi blok berukuran (n/2)² per pemanggilan.
 */
export interface OperationCount {
  multiplications: number;
  additions: number;
  recursiveCalls: number;
}

export function strassenBlockCount(t: number, threshold = 1): OperationCount {
  if (t === 1) return { multiplications: 1, additions: 0, recursiveCalls: 1 };
  if (t <= threshold) return { multiplications: t ** 3, additions: t ** 3, recursiveCalls: 1 };
  const h = t / 2;
  const sub = strassenBlockCount(h, threshold);
  return {
    multiplications: 7 * sub.multiplications,
    additions: 7 * sub.additions + 18 * h * h,
    recursiveCalls: 1 + 7 * sub.recursiveCalls,
  };
}

/** Standard untuk A (a×b) · B (b×c); penjumlahan dihitung seperti pada kode (akumulasi dari 0). */
export function standardCount(a: number, b: number, c: number): OperationCount {
  return { multiplications: a * b * c, additions: a * b * c, recursiveCalls: 0 };
}

/** Strassen (murni atau hibrida) untuk A (a×b) · B (b×c) mengikuti strategi padding/blok aplikasi. */
export function strassenCount(a: number, b: number, c: number, threshold = 1): OperationCount & { blockSize: number; blocks: number } {
  const square = a === b && b === c;
  const t = square ? nextPowerOfTwo(a) : chooseBlockSize(a, b, c);
  const bi = Math.ceil(a / t);
  const bk = Math.ceil(b / t);
  const bj = Math.ceil(c / t);
  const blocks = bi * bk * bj;
  const one = strassenBlockCount(t, threshold);
  const accumulation = bk > 1 ? blocks * t * t : 0;
  return {
    multiplications: blocks * one.multiplications,
    additions: blocks * one.additions + accumulation,
    recursiveCalls: blocks * one.recursiveCalls,
    blockSize: t,
    blocks,
  };
}
