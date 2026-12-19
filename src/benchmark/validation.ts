import type { Matrix } from '../types/matrix';

/**
 * Validasi kesamaan numerik dua matriks hasil:
 *   |a − b| ≤ atol + rtol · max(|a|, |b|)
 * Strassen melakukan lebih banyak penjumlahan/pengurangan sehingga galat pembulatan
 * floating-point dapat sedikit berbeda dari Standard; karena itu dipakai toleransi.
 */
export interface Tolerance {
  atol: number;
  rtol: number;
}

export const DEFAULT_TOLERANCE: Tolerance = { atol: 1e-9, rtol: 1e-9 };

export interface ValidationResult {
  passed: boolean;
  maxAbsError: number;
  /**
   * Galat relatif maksimum |a − b| / max(|a|, |b|), dihitung hanya pada elemen dengan
   * max(|a|, |b|) > atol. Elemen yang lebih kecil dari atol (mis. korelasi ≈ 0) dinilai
   * dengan galat absolut saja, karena galat relatifnya tidak bermakna.
   */
  maxRelError: number;
  violations: number;
  rows: number;
  cols: number;
  tolerance: Tolerance;
  message: string;
}

export function compareMatrices(A: Matrix, B: Matrix, tol: Tolerance = DEFAULT_TOLERANCE): ValidationResult {
  if (A.rows !== B.rows || A.cols !== B.cols) {
    return {
      passed: false,
      maxAbsError: Infinity,
      maxRelError: Infinity,
      violations: Math.max(A.data.length, B.data.length),
      rows: A.rows,
      cols: A.cols,
      tolerance: tol,
      message: `Dimensi hasil berbeda: ${A.rows}×${A.cols} dan ${B.rows}×${B.cols}.`,
    };
  }
  let maxAbs = 0;
  let maxRel = 0;
  let violations = 0;
  for (let i = 0; i < A.data.length; i++) {
    const a = A.data[i];
    const b = B.data[i];
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      violations++;
      maxAbs = Infinity;
      continue;
    }
    const diff = Math.abs(a - b);
    const scale = Math.max(Math.abs(a), Math.abs(b));
    maxAbs = Math.max(maxAbs, diff);
    if (scale > tol.atol) maxRel = Math.max(maxRel, diff / scale);
    if (diff > tol.atol + tol.rtol * scale) violations++;
  }
  const passed = violations === 0;
  return {
    passed,
    maxAbsError: maxAbs,
    maxRelError: maxRel,
    violations,
    rows: A.rows,
    cols: A.cols,
    tolerance: tol,
    message: passed
      ? `Valid: ${A.rows}×${A.cols} elemen sesuai dalam toleransi.`
      : `Tidak valid: ${violations} elemen melampaui toleransi.`,
  };
}

/**
 * Toleransi yang disesuaikan dengan skala hasil. Galat pembulatan Strassen tumbuh lebih cepat
 * daripada Standard karena operasi penjumlahan/pengurangan tambahan, sehingga toleransi absolut
 * dibuat sebanding dengan nilai absolut terbesar matriks hasil referensi:
 *   atol = 10⁻⁹ · max(1, max|C_ref|),  rtol = 10⁻⁹.
 * Pada matriks acak 1024 × 1024 galat absolut terbesar yang teramati ≈ 2·10⁻¹¹, jauh di bawah
 * batas ini, sedangkan kesalahan implementasi menghasilkan galat berorde nilai elemen itu sendiri.
 */
export function scaledTolerance(maxAbsReference: number): Tolerance {
  return { atol: 1e-9 * Math.max(1, maxAbsReference), rtol: 1e-9 };
}
