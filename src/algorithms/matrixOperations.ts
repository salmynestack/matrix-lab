import type { Matrix } from '../types/matrix';

/** Kesalahan masukan matriks dengan pesan berbahasa Indonesia. */
export class MatrixError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MatrixError';
  }
}

export function formatDims(m: Pick<Matrix, 'rows' | 'cols'>): string {
  return `${m.rows}×${m.cols}`;
}

/** Membuat matriks nol berukuran rows × cols. */
export function createMatrix(rows: number, cols: number): Matrix {
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) {
    throw new MatrixError(`Ukuran matriks tidak valid: ${rows}×${cols}. Baris dan kolom harus bilangan bulat ≥ 1.`);
  }
  return { rows, cols, data: new Float64Array(rows * cols) };
}

/** Membuat matriks dari array dua dimensi (dipakai pada pengujian dan contoh manual). */
export function fromRows(rows: number[][]): Matrix {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new MatrixError('Matriks tidak boleh kosong.');
  }
  const cols = rows[0].length;
  if (cols === 0) throw new MatrixError('Matriks tidak boleh memiliki 0 kolom.');
  const m = createMatrix(rows.length, cols);
  rows.forEach((row, i) => {
    if (row.length !== cols) {
      throw new MatrixError(`Baris ${i + 1} memiliki ${row.length} kolom, seharusnya ${cols}.`);
    }
    row.forEach((v, j) => {
      m.data[i * cols + j] = v;
    });
  });
  validateMatrix(m);
  return m;
}

export function toRows(m: Matrix): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < m.rows; i++) {
    out.push(Array.from(m.data.subarray(i * m.cols, (i + 1) * m.cols)));
  }
  return out;
}

export function identity(n: number): Matrix {
  const m = createMatrix(n, n);
  for (let i = 0; i < n; i++) m.data[i * n + i] = 1;
  return m;
}

/**
 * Memvalidasi struktur matriks: dimensi konsisten dan seluruh elemen berhingga.
 * NaN dan Infinity ditolak secara eksplisit agar tidak menyebar ke hasil.
 */
export function validateMatrix(m: Matrix, name = 'Matriks'): void {
  if (!m || !(m.data instanceof Float64Array)) {
    throw new MatrixError(`${name} tidak valid: data harus berupa Float64Array.`);
  }
  if (!Number.isInteger(m.rows) || !Number.isInteger(m.cols) || m.rows < 1 || m.cols < 1) {
    throw new MatrixError(`${name} memiliki dimensi tidak valid: ${m.rows}×${m.cols}.`);
  }
  if (m.data.length !== m.rows * m.cols) {
    throw new MatrixError(`${name} tidak konsisten: ${m.rows}×${m.cols} membutuhkan ${m.rows * m.cols} elemen, tersedia ${m.data.length}.`);
  }
  for (let i = 0; i < m.data.length; i++) {
    if (!Number.isFinite(m.data[i])) {
      const r = Math.floor(i / m.cols);
      const c = i % m.cols;
      throw new MatrixError(`${name} berisi nilai tidak berhingga (${m.data[i]}) pada posisi (${r + 1}, ${c + 1}).`);
    }
  }
}

/** Memastikan A (a×b) dan B (b×c) dapat dikalikan. */
export function assertMultipliable(A: Matrix, B: Matrix): void {
  validateMatrix(A, 'Matriks A');
  validateMatrix(B, 'Matriks B');
  if (A.cols !== B.rows) {
    throw new MatrixError(
      `Dimensi tidak kompatibel untuk perkalian: A ${formatDims(A)} dan B ${formatDims(B)} (kolom A harus sama dengan baris B).`,
    );
  }
}

function assertSameShape(A: Matrix, B: Matrix, op: string): void {
  if (A.rows !== B.rows || A.cols !== B.cols) {
    throw new MatrixError(`Dimensi tidak sama untuk ${op}: ${formatDims(A)} dan ${formatDims(B)}.`);
  }
}

/** Penjumlahan matriks C = A + B, Θ(rows × cols). */
export function add(A: Matrix, B: Matrix): Matrix {
  assertSameShape(A, B, 'penjumlahan');
  const C = createMatrix(A.rows, A.cols);
  for (let i = 0; i < C.data.length; i++) C.data[i] = A.data[i] + B.data[i];
  return C;
}

/** Pengurangan matriks C = A − B, Θ(rows × cols). */
export function subtract(A: Matrix, B: Matrix): Matrix {
  assertSameShape(A, B, 'pengurangan');
  const C = createMatrix(A.rows, A.cols);
  for (let i = 0; i < C.data.length; i++) C.data[i] = A.data[i] - B.data[i];
  return C;
}

/** Transpose Aᵀ: elemen (i, j) berpindah ke (j, i). */
export function transpose(A: Matrix): Matrix {
  const T = createMatrix(A.cols, A.rows);
  for (let i = 0; i < A.rows; i++) {
    const rowOffset = i * A.cols;
    for (let j = 0; j < A.cols; j++) {
      T.data[j * A.rows + i] = A.data[rowOffset + j];
    }
  }
  return T;
}

/** Mengalikan setiap elemen dengan skalar s. */
export function scale(A: Matrix, s: number): Matrix {
  const C = createMatrix(A.rows, A.cols);
  for (let i = 0; i < C.data.length; i++) C.data[i] = A.data[i] * s;
  return C;
}

export function isPowerOfTwo(n: number): boolean {
  return Number.isInteger(n) && n >= 1 && (n & (n - 1)) === 0;
}

/** Pangkat dua terkecil yang ≥ n (n ≥ 1). */
export function nextPowerOfTwo(n: number): number {
  if (!Number.isFinite(n) || n < 1) throw new MatrixError(`Nilai tidak valid untuk pangkat dua: ${n}.`);
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

/**
 * Zero-padding: menyalin A ke pojok kiri atas matriks nol berukuran rows × cols.
 * Elemen tambahan bernilai 0 sehingga tidak mengubah hasil perkalian.
 */
export function pad(A: Matrix, rows: number, cols: number): Matrix {
  if (rows < A.rows || cols < A.cols) {
    throw new MatrixError(`Padding tidak bisa memperkecil matriks ${formatDims(A)} menjadi ${rows}×${cols}.`);
  }
  if (rows === A.rows && cols === A.cols) return { rows, cols, data: A.data.slice() };
  const P = createMatrix(rows, cols);
  for (let i = 0; i < A.rows; i++) {
    P.data.set(A.data.subarray(i * A.cols, (i + 1) * A.cols), i * cols);
  }
  return P;
}

/** Cropping: mengambil blok kiri atas berukuran rows × cols (kebalikan dari padding). */
export function crop(A: Matrix, rows: number, cols: number): Matrix {
  if (rows > A.rows || cols > A.cols || rows < 1 || cols < 1) {
    throw new MatrixError(`Tidak bisa memotong matriks ${formatDims(A)} menjadi ${rows}×${cols}.`);
  }
  if (rows === A.rows && cols === A.cols) return A;
  const C = createMatrix(rows, cols);
  for (let i = 0; i < rows; i++) {
    C.data.set(A.data.subarray(i * A.cols, i * A.cols + cols), i * cols);
  }
  return C;
}

/** Mengambil submatriks (salinan) mulai baris r0, kolom c0. Dipakai untuk ilustrasi pembagian kuadran. */
export function subMatrix(A: Matrix, r0: number, c0: number, rows: number, cols: number): Matrix {
  if (r0 < 0 || c0 < 0 || r0 + rows > A.rows || c0 + cols > A.cols) {
    throw new MatrixError(`Submatriks (${r0}, ${c0}) ${rows}×${cols} berada di luar matriks ${formatDims(A)}.`);
  }
  const S = createMatrix(rows, cols);
  for (let i = 0; i < rows; i++) {
    S.data.set(A.data.subarray((r0 + i) * A.cols + c0, (r0 + i) * A.cols + c0 + cols), i * cols);
  }
  return S;
}

/** Membagi matriks persegi berukuran genap menjadi empat kuadran A11, A12, A21, A22. */
export function splitQuadrants(A: Matrix): [Matrix, Matrix, Matrix, Matrix] {
  if (A.rows !== A.cols || A.rows % 2 !== 0) {
    throw new MatrixError(`Pembagian kuadran membutuhkan matriks persegi berukuran genap, diterima ${formatDims(A)}.`);
  }
  const h = A.rows / 2;
  return [subMatrix(A, 0, 0, h, h), subMatrix(A, 0, h, h, h), subMatrix(A, h, 0, h, h), subMatrix(A, h, h, h, h)];
}

/** Menggabungkan empat kuadran berukuran h × h menjadi satu matriks 2h × 2h. */
export function mergeQuadrants(C11: Matrix, C12: Matrix, C21: Matrix, C22: Matrix): Matrix {
  const h = C11.rows;
  for (const q of [C11, C12, C21, C22]) {
    if (q.rows !== h || q.cols !== h) throw new MatrixError('Semua kuadran harus berukuran sama dan persegi.');
  }
  const n = 2 * h;
  const C = createMatrix(n, n);
  for (let i = 0; i < h; i++) {
    C.data.set(C11.data.subarray(i * h, (i + 1) * h), i * n);
    C.data.set(C12.data.subarray(i * h, (i + 1) * h), i * n + h);
    C.data.set(C21.data.subarray(i * h, (i + 1) * h), (i + h) * n);
    C.data.set(C22.data.subarray(i * h, (i + 1) * h), (i + h) * n + h);
  }
  return C;
}
