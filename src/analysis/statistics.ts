/** Statistik deskriptif untuk sampel running time. */
export interface SummaryStats {
  n: number;
  min: number;
  max: number;
  mean: number;
  median: number;
  std: number; // simpangan baku sampel (pembagi n − 1); 0 jika n = 1
}

export function summarize(values: number[]): SummaryStats {
  if (values.length === 0) throw new Error('Tidak ada data untuk diringkas.');
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const mean = sorted.reduce((a, b) => a + b, 0) / n;
  const median = n % 2 === 1 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const variance = n > 1 ? sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (n - 1) : 0;
  return { n, min: sorted[0], max: sorted[n - 1], mean, median, std: Math.sqrt(variance) };
}

export interface PowerLawFit {
  exponent: number; // kemiringan garis pada skala log-log
  coefficient: number;
  r2: number;
  points: number;
}

/**
 * Regresi linear kuadrat terkecil pada log(t) = log(c) + k·log(x).
 * k adalah estimasi empiris eksponen pertumbuhan running time. Ini bukan bukti matematis
 * kompleksitas; nilainya dipengaruhi konstanta, cache, JIT, dan rentang ukuran yang dipakai.
 */
export function fitPowerLaw(xs: number[], ys: number[]): PowerLawFit | null {
  const pts = xs.map((x, i) => [x, ys[i]] as const).filter(([x, y]) => x > 0 && y > 0 && Number.isFinite(x) && Number.isFinite(y));
  if (pts.length < 3) return null;
  const lx = pts.map(([x]) => Math.log(x));
  const ly = pts.map(([, y]) => Math.log(y));
  const n = pts.length;
  const mx = lx.reduce((a, b) => a + b, 0) / n;
  const my = ly.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (lx[i] - mx) * (ly[i] - my);
    sxx += (lx[i] - mx) ** 2;
    syy += (ly[i] - my) ** 2;
  }
  if (sxx === 0) return null;
  const k = sxy / sxx;
  const b = my - k * mx;
  const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy);
  return { exponent: k, coefficient: Math.exp(b), r2, points: n };
}
