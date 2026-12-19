import type { Matrix, StrassenStats } from '../types/matrix';
import { assertMultipliable, createMatrix, crop, MatrixError, nextPowerOfTwo, pad } from './matrixOperations';

/**
 * ALGORITMA REKURSIF — Strassen Matrix Multiplication (Divide & Conquer).
 *
 * Untuk matriks persegi n × n (n pangkat dua), A dan B dibagi menjadi empat kuadran:
 *
 *   A = | A11 A12 |   B = | B11 B12 |
 *       | A21 A22 |       | B21 B22 |
 *
 * lalu dihitung TUJUH perkalian rekursif (bukan delapan):
 *
 *   M1 = (A11 + A22)(B11 + B22)      M5 = (A11 + A12) B22
 *   M2 = (A21 + A22) B11             M6 = (A21 − A11)(B11 + B12)
 *   M3 = A11 (B12 − B22)             M7 = (A12 − A22)(B21 + B22)
 *   M4 = A22 (B21 − B11)
 *
 * dan digabung:
 *
 *   C11 = M1 + M4 − M5 + M7          C12 = M3 + M5
 *   C21 = M2 + M4                    C22 = M1 − M2 + M3 + M6
 *
 * Rekurensi: T(n) = 7 T(n/2) + Θ(n²)  ⇒  T(n) = Θ(n^log₂7) ≈ Θ(n^2,807).
 *
 * Catatan implementasi:
 * - Strassen MURNI memakai base case n = 1 (satu perkalian skalar). Ini adalah varian utama.
 * - Varian HIBRIDA (threshold > 1) menghitung blok berukuran ≤ threshold dengan perulangan
 *   iteratif. Varian ini hanya dipakai sebagai analisis tambahan dan selalu diberi label.
 * - "Pembagian" kuadran dilakukan tanpa menyalin data: setiap kuadran direpresentasikan oleh
 *   (array, offset, stride). Kuadran kanan atas dimulai pada offset + h, kuadran kiri bawah
 *   pada offset + h·stride, dan seterusnya.
 * - Buffer sementara (dua operand dan M1..M7) dialokasikan SEKALI per tingkat rekursi sebelum
 *   rekursi dimulai, lalu dipakai ulang. Total ruang tambahan ≈ 3n² elemen, yaitu Θ(n²).
 * - Matriks yang bukan pangkat dua di-zero-padding ke pangkat dua berikutnya dan hasilnya
 *   di-crop kembali. Biaya padding dan cropping termasuk dalam waktu yang diukur.
 * - Matriks persegi panjang (misalnya Zᵀ·Z berukuran p×m · m×p) diproses per blok t × t;
 *   lihat chooseBlockSize().
 */

export interface StrassenOptions {
  /** 1 = Strassen murni (default). Nilai > 1 = varian hibrida. */
  threshold?: number;
  /** Batas ukuran blok untuk matriks persegi panjang. */
  maxBlockSize?: number;
}

export interface StrassenResult {
  result: Matrix;
  stats: StrassenStats;
}

interface Counters {
  calls: number;
  scalarMultiplications: number;
  hybridLeafCalls: number;
}

/** Buffer kerja untuk satu tingkat rekursi (ukuran h × h, h = setengah ukuran tingkat itu). */
interface LevelBuffers {
  t1: Float64Array; // operand kiri sementara, mis. (A11 + A22)
  t2: Float64Array; // operand kanan sementara, mis. (B11 + B22)
  m: Float64Array[]; // M1..M7
}

/** D = X + Y untuk blok h × h. Hasil D disimpan rapat (stride h). */
// prettier-ignore
function addBlock(
  X: Float64Array, xOff: number, xStride: number,
  Y: Float64Array, yOff: number, yStride: number,
  D: Float64Array, h: number,
): void {
  let d = 0;
  for (let i = 0; i < h; i++) {
    const xi = xOff + i * xStride;
    const yi = yOff + i * yStride;
    for (let j = 0; j < h; j++) D[d++] = X[xi + j] + Y[yi + j];
  }
}

/** D = X − Y untuk blok h × h. */
// prettier-ignore
function subtractBlock(
  X: Float64Array, xOff: number, xStride: number,
  Y: Float64Array, yOff: number, yStride: number,
  D: Float64Array, h: number,
): void {
  let d = 0;
  for (let i = 0; i < h; i++) {
    const xi = xOff + i * xStride;
    const yi = yOff + i * yStride;
    for (let j = 0; j < h; j++) D[d++] = X[xi + j] - Y[yi + j];
  }
}

/** Base case varian hibrida: perkalian iteratif blok s × s (C ditimpa, bukan diakumulasi). */
// prettier-ignore
function iterativeBlock(
  A: Float64Array, aOff: number, aStride: number,
  B: Float64Array, bOff: number, bStride: number,
  C: Float64Array, cOff: number, cStride: number,
  s: number,
): void {
  for (let i = 0; i < s; i++) {
    const ci = cOff + i * cStride;
    for (let j = 0; j < s; j++) C[ci + j] = 0;
    const ai = aOff + i * aStride;
    for (let k = 0; k < s; k++) {
      const aik = A[ai + k];
      const bk = bOff + k * bStride;
      for (let j = 0; j < s; j++) C[ci + j] += aik * B[bk + j];
    }
  }
}

function createWorkspace(size: number, threshold: number): LevelBuffers[] {
  const levels: LevelBuffers[] = [];
  let s = size;
  while (s > 1 && s > threshold) {
    const h = s / 2;
    const len = h * h;
    levels.push({
      t1: new Float64Array(len),
      t2: new Float64Array(len),
      m: Array.from({ length: 7 }, () => new Float64Array(len)),
    });
    s = h;
  }
  return levels;
}

/**
 * Membuat fungsi rekursif Strassen untuk blok persegi berukuran `size` (pangkat dua).
 * C[cOff..] = A[aOff..] × B[bOff..], masing-masing dengan stride baris sendiri.
 */
function createKernel(size: number, threshold: number, counters: Counters) {
  const levels = createWorkspace(size, threshold);

  // prettier-ignore
  function multiplyRecursive(
    A: Float64Array, aOff: number, aStride: number,
    B: Float64Array, bOff: number, bStride: number,
    C: Float64Array, cOff: number, cStride: number,
    n: number, depth: number,
  ): void {
    counters.calls++;

    // BASE CASE Strassen murni: matriks 1 × 1.
    if (n === 1) {
      C[cOff] = A[aOff] * B[bOff];
      counters.scalarMultiplications++;
      return;
    }
    // BASE CASE varian hibrida (hanya jika threshold > 1): dihitung iteratif.
    if (n <= threshold) {
      counters.hybridLeafCalls++;
      iterativeBlock(A, aOff, aStride, B, bOff, bStride, C, cOff, cStride, n);
      return;
    }

    // DIVIDE: offset awal tiap kuadran (tanpa menyalin data).
    const h = n >> 1;
    const a11 = aOff, a12 = aOff + h, a21 = aOff + h * aStride, a22 = a21 + h;
    const b11 = bOff, b12 = bOff + h, b21 = bOff + h * bStride, b22 = b21 + h;

    const { t1, t2, m } = levels[depth];
    const [M1, M2, M3, M4, M5, M6, M7] = m;
    const next = depth + 1;

    // CONQUER: tujuh perkalian rekursif.
    // M1 = (A11 + A22)(B11 + B22)
    addBlock(A, a11, aStride, A, a22, aStride, t1, h);
    addBlock(B, b11, bStride, B, b22, bStride, t2, h);
    multiplyRecursive(t1, 0, h, t2, 0, h, M1, 0, h, h, next);

    // M2 = (A21 + A22) B11
    addBlock(A, a21, aStride, A, a22, aStride, t1, h);
    multiplyRecursive(t1, 0, h, B, b11, bStride, M2, 0, h, h, next);

    // M3 = A11 (B12 − B22)
    subtractBlock(B, b12, bStride, B, b22, bStride, t2, h);
    multiplyRecursive(A, a11, aStride, t2, 0, h, M3, 0, h, h, next);

    // M4 = A22 (B21 − B11)
    subtractBlock(B, b21, bStride, B, b11, bStride, t2, h);
    multiplyRecursive(A, a22, aStride, t2, 0, h, M4, 0, h, h, next);

    // M5 = (A11 + A12) B22
    addBlock(A, a11, aStride, A, a12, aStride, t1, h);
    multiplyRecursive(t1, 0, h, B, b22, bStride, M5, 0, h, h, next);

    // M6 = (A21 − A11)(B11 + B12)
    subtractBlock(A, a21, aStride, A, a11, aStride, t1, h);
    addBlock(B, b11, bStride, B, b12, bStride, t2, h);
    multiplyRecursive(t1, 0, h, t2, 0, h, M6, 0, h, h, next);

    // M7 = (A12 − A22)(B21 + B22)
    subtractBlock(A, a12, aStride, A, a22, aStride, t1, h);
    addBlock(B, b21, bStride, B, b22, bStride, t2, h);
    multiplyRecursive(t1, 0, h, t2, 0, h, M7, 0, h, h, next);

    // COMBINE: menggabungkan M1..M7 ke empat kuadran C.
    for (let i = 0; i < h; i++) {
      const r = i * h;
      const c11 = cOff + i * cStride;
      const c12 = c11 + h;
      const c21 = cOff + (i + h) * cStride;
      const c22 = c21 + h;
      for (let j = 0; j < h; j++) {
        const k = r + j;
        const m1 = M1[k], m2 = M2[k], m3 = M3[k], m4 = M4[k];
        const m5 = M5[k], m6 = M6[k], m7 = M7[k];
        C[c11 + j] = m1 + m4 - m5 + m7; // C11
        C[c12 + j] = m3 + m5; //           C12
        C[c21 + j] = m2 + m4; //           C21
        C[c22 + j] = m1 - m2 + m3 + m6; // C22
      }
    }
  }

  return multiplyRecursive;
}

/**
 * Memilih ukuran blok t (pangkat dua) untuk A (a×b) · B (b×c) yang tidak persegi.
 * Aturan: t = pangkat dua terkecil yang ≥ dimensi terkecil, min(a, b, c), dibatasi maxBlockSize.
 * Dengan aturan ini setiap blok sudah "sepenuh" mungkin pada dimensi terkecil, dan jumlah
 * blok ⌈a/t⌉·⌈b/t⌉·⌈c/t⌉ tumbuh linear terhadap dimensi yang panjang.
 * Contoh: Zᵀ·Z dengan p = 30 dan m = 5.000 menghasilkan t = 32 (1 · 157 · 1 = 157 perkalian
 * blok 32 × 32), bukan padding menjadi satu matriks 8.192 × 8.192.
 * Untuk matriks persegi n × n aturan ini sama dengan t = nextPow2(n), yaitu Strassen biasa.
 */
export function chooseBlockSize(a: number, b: number, c: number, maxBlockSize = 1024): number {
  return Math.min(nextPowerOfTwo(Math.min(a, b, c)), nextPowerOfTwo(maxBlockSize));
}

/** Strassen dengan statistik pelaksanaan. */
export function strassenMultiplyWithStats(A: Matrix, B: Matrix, options: StrassenOptions = {}): StrassenResult {
  assertMultipliable(A, B);
  return strassenUnchecked(A, B, options);
}

/** Strassen (murni secara default). Mengembalikan matriks hasil berukuran A.rows × B.cols. */
export function strassenMultiply(A: Matrix, B: Matrix, options: StrassenOptions = {}): Matrix {
  return strassenMultiplyWithStats(A, B, options).result;
}

/** Versi tanpa validasi masukan, dipakai di dalam pengukuran setelah masukan divalidasi sekali. */
export function strassenUnchecked(A: Matrix, B: Matrix, options: StrassenOptions = {}): StrassenResult {
  const threshold = options.threshold ?? 1;
  if (!Number.isInteger(threshold) || threshold < 1) {
    throw new MatrixError(`Threshold Strassen harus bilangan bulat ≥ 1, diterima ${threshold}.`);
  }
  const a = A.rows;
  const b = A.cols;
  const c = B.cols;
  const isSquare = a === b && b === c;

  // Ukuran blok rekursi: matriks persegi → satu blok berukuran pangkat dua berikutnya.
  const t = isSquare ? nextPowerOfTwo(a) : chooseBlockSize(a, b, c, options.maxBlockSize);
  const aP = Math.ceil(a / t) * t;
  const bP = Math.ceil(b / t) * t;
  const cP = Math.ceil(c / t) * t;

  // ZERO-PADDING (dilewati jika dimensi sudah sesuai).
  const Ap = aP === a && bP === b ? A : pad(A, aP, bP);
  const Bp = bP === b && cP === c ? B : pad(B, bP, cP);
  const Cp = createMatrix(aP, cP);

  const counters: Counters = { calls: 0, scalarMultiplications: 0, hybridLeafCalls: 0 };
  const multiplyRecursive = createKernel(t, threshold, counters);

  const blocksI = aP / t;
  const blocksK = bP / t;
  const blocksJ = cP / t;

  if (blocksK === 1) {
    // Setiap blok C ditulis langsung oleh rekursi.
    for (let bi = 0; bi < blocksI; bi++) {
      for (let bj = 0; bj < blocksJ; bj++) {
        multiplyRecursive(Ap.data, bi * t * bP, bP, Bp.data, bj * t, cP, Cp.data, bi * t * cP + bj * t, cP, t, 0);
      }
    }
  } else {
    // C(bi, bj) = Σ_bk A(bi, bk) · B(bk, bj); tiap suku dihitung dengan Strassen lalu dijumlahkan.
    const blockResult = new Float64Array(t * t);
    for (let bi = 0; bi < blocksI; bi++) {
      for (let bj = 0; bj < blocksJ; bj++) {
        const cOff = bi * t * cP + bj * t;
        for (let bk = 0; bk < blocksK; bk++) {
          multiplyRecursive(Ap.data, bi * t * bP + bk * t, bP, Bp.data, bk * t * cP + bj * t, cP, blockResult, 0, t, t, 0);
          for (let i = 0; i < t; i++) {
            const row = cOff + i * cP;
            const src = i * t;
            for (let j = 0; j < t; j++) Cp.data[row + j] += blockResult[src + j];
          }
        }
      }
    }
  }

  // CROPPING: membuang baris/kolom hasil padding.
  const result = crop(Cp, a, c);
  return {
    result,
    stats: {
      recursiveCalls: counters.calls,
      scalarMultiplications: counters.scalarMultiplications,
      hybridLeafCalls: counters.hybridLeafCalls,
      blockSize: t,
      blockProducts: blocksI * blocksJ * blocksK,
      paddedDims: [aP, bP, cP],
    },
  };
}

/** Jumlah pemanggilan rekursif teoretis Strassen murni untuk satu blok n = 2^k: (7^(k+1) − 1) / 6. */
export function theoreticalRecursiveCalls(n: number): number {
  const k = Math.round(Math.log2(n));
  return (Math.pow(7, k + 1) - 1) / 6;
}
