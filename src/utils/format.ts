/** Format angka berbahasa Indonesia (koma desimal, titik ribuan). */
const nfCache = new Map<string, Intl.NumberFormat>();
function nf(min: number, max: number): Intl.NumberFormat {
  const key = `${min}-${max}`;
  let f = nfCache.get(key);
  if (!f) {
    f = new Intl.NumberFormat('id-ID', { minimumFractionDigits: min, maximumFractionDigits: max });
    nfCache.set(key, f);
  }
  return f;
}

export function fmtInt(v: number): string {
  return nf(0, 0).format(v);
}

/** Waktu dalam milidetik dengan presisi adaptif. */
export function fmtMs(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  if (a >= 100) return nf(1, 1).format(v);
  if (a >= 1) return nf(3, 3).format(v);
  if (a >= 0.001) return nf(4, 4).format(v);
  return v === 0 ? '0' : v.toExponential(2).replace('.', ',');
}

export function fmtNum(v: number, digits = 4): string {
  if (!Number.isFinite(v)) return String(v);
  const s = nf(digits, digits).format(v);
  // Nilai negatif yang dibulatkan menjadi nol ditampilkan tanpa tanda minus.
  return /^-0(,0+)?$/.test(s) ? s.slice(1) : s;
}

export function fmtSci(v: number): string {
  if (!Number.isFinite(v)) return '∞';
  if (v === 0) return '0';
  return v.toExponential(2).replace('.', ',');
}

export function fmtRatio(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return '—';
  return `${nf(2, 2).format(v)}×`;
}

export function fmtBytes(bytes: number): string {
  if (bytes >= 2 ** 20) return `${nf(1, 1).format(bytes / 2 ** 20)} MB`;
  if (bytes >= 2 ** 10) return `${nf(1, 1).format(bytes / 2 ** 10)} KB`;
  return `${bytes} B`;
}

export function fmtPct(v: number, digits = 3): string {
  return `${nf(0, digits).format(v * 100)}%`;
}
