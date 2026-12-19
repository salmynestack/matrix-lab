import type { BenchmarkRow } from '../benchmark/benchmark';
import type { RunState } from '../state/AppState';
import type { AlgorithmId } from '../types/matrix';

const ALGOS: { id: AlgorithmId; key: string }[] = [
  { id: 'standard', key: 'iteratif' },
  { id: 'strassen', key: 'strassen' },
  { id: 'strassen-hybrid', key: 'strassen_hibrida' },
];

function esc(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV hasil benchmark (satu baris per ukuran masukan, satuan waktu milidetik, titik desimal). */
export function rowsToCsv(rows: BenchmarkRow[]): string {
  const present = ALGOS.filter((a) => rows.some((r) => r.timings[a.id]));
  const header = ['mode', 'ukuran_input', 'label', 'dimensi', 'ukuran_efektif', 'm', 'p', 'q'];
  for (const a of present) {
    header.push(
      `${a.key}_median_ms`,
      `${a.key}_mean_ms`,
      `${a.key}_min_ms`,
      `${a.key}_max_ms`,
      `${a.key}_std_ms`,
      `${a.key}_batch`,
      `${a.key}_sampel_ms`,
    );
  }
  header.push(
    'selisih_strassen_minus_iteratif_ms',
    'speedup_iteratif_per_strassen',
    'catatan_speedup',
    'tercepat',
    'validasi',
    'max_abs_error',
    'max_rel_error',
    'pemanggilan_rekursif_strassen',
    'dimensi_setelah_padding',
    'preprocessing_ms',
  );
  const lines = [header.join(',')];
  for (const r of rows) {
    const cells: unknown[] = [r.mode, r.x, r.sizeLabel, r.dims, r.effective, r.m ?? '', r.p ?? '', r.q ?? ''];
    for (const a of present) {
      const t = r.timings[a.id];
      cells.push(t?.median, t?.mean, t?.min, t?.max, t?.std, t?.batch, t?.samples.map((s) => s.toPrecision(6)).join(' '));
    }
    cells.push(
      r.diffMs,
      r.speedup,
      r.speedupNote ?? '',
      r.fastest ?? '',
      r.validation.passed ? 'valid' : 'tidak valid',
      r.validation.maxAbsError,
      r.validation.maxRelError,
      r.strassenStats?.recursiveCalls ?? '',
      r.strassenStats
        ? `${r.strassenStats.paddedDims[0]}x${r.strassenStats.paddedDims[1]} · ${r.strassenStats.paddedDims[1]}x${r.strassenStats.paddedDims[2]}`
        : '',
      r.preprocessMs ?? '',
    );
    lines.push(cells.map(esc).join(','));
  }
  return lines.join('\n') + '\n';
}

export function runToJson(run: RunState): string {
  return JSON.stringify({ aplikasi: 'Matrix Lab', ...run }, null, 2);
}

export function downloadText(filename: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
