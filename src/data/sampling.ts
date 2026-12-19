import { mulberry32 } from '../utils/random';

/**
 * Pemilihan m transaksi dari dataset.
 * - head       : m baris pertama (urutan waktu). Deterministik, tetapi bias ke awal periode.
 * - random     : acak sederhana tanpa pengembalian dengan seed tetap (Fisher–Yates parsial).
 * - stratified : acak berstrata per Class dengan seed tetap; proporsi normal/fraud dalam
 *                sampel mengikuti proporsi dataset (alokasi sisa terbesar).
 * Indeks dikembalikan terurut naik agar urutan transaksi tetap mengikuti urutan waktu.
 */
export type SamplingMethod = 'head' | 'random' | 'stratified';

export const SAMPLING_LABEL: Record<SamplingMethod, string> = {
  head: 'm baris pertama',
  random: 'Acak sederhana (seed tetap)',
  stratified: 'Acak berstrata per Class (seed tetap)',
};

export interface SampleResult {
  indices: Uint32Array;
  method: SamplingMethod;
  seed: number;
  classCounts: { normal: number; fraud: number } | null;
}

function partialShuffle(pool: Uint32Array, take: number, rand: () => number): Uint32Array {
  for (let i = 0; i < take; i++) {
    const j = i + Math.floor(rand() * (pool.length - i));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, take);
}

/** Alokasi proporsional dengan metode sisa terbesar sehingga jumlahnya tepat m. */
export function proportionalAllocation(counts: number[], m: number): number[] {
  const total = counts.reduce((a, b) => a + b, 0);
  const raw = counts.map((c) => (c / total) * m);
  const alloc = raw.map((r, i) => Math.min(counts[i], Math.floor(r)));
  let remaining = m - alloc.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => ({ i, frac: r - Math.floor(r) })).sort((x, y) => y.frac - x.frac);
  for (let k = 0; remaining > 0 && k < order.length * 2; k++) {
    const { i } = order[k % order.length];
    if (alloc[i] < counts[i]) {
      alloc[i]++;
      remaining--;
    }
  }
  return alloc;
}

export function sampleIndices(
  total: number,
  m: number,
  method: SamplingMethod,
  seed: number,
  classColumn?: Float64Array,
): SampleResult {
  if (!Number.isInteger(m) || m < 2) throw new Error(`Jumlah transaksi m harus bilangan bulat ≥ 2, diterima ${m}.`);
  if (m > total) throw new Error(`Jumlah transaksi m = ${m} melebihi jumlah baris dataset (${total}).`);

  let indices: Uint32Array;
  if (method === 'head') {
    indices = new Uint32Array(m);
    for (let i = 0; i < m; i++) indices[i] = i;
  } else if (method === 'random') {
    const pool = new Uint32Array(total);
    for (let i = 0; i < total; i++) pool[i] = i;
    indices = partialShuffle(pool, m, mulberry32(seed));
  } else {
    if (!classColumn) throw new Error('Sampling berstrata membutuhkan kolom Class.');
    const groups: number[][] = [[], []];
    for (let i = 0; i < total; i++) groups[classColumn[i] === 1 ? 1 : 0].push(i);
    const alloc = proportionalAllocation([groups[0].length, groups[1].length], m);
    const rand = mulberry32(seed);
    const parts = groups.map((g, k) => partialShuffle(Uint32Array.from(g), alloc[k], rand));
    indices = new Uint32Array(m);
    indices.set(parts[0], 0);
    indices.set(parts[1], parts[0].length);
  }
  indices.sort();

  let classCounts: SampleResult['classCounts'] = null;
  if (classColumn) {
    let fraud = 0;
    for (let i = 0; i < indices.length; i++) if (classColumn[indices[i]] === 1) fraud++;
    classCounts = { normal: indices.length - fraud, fraud };
  }
  return { indices, method, seed, classCounts };
}
