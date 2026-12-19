/**
 * Generator bilangan acak semu Mulberry32 dengan seed tetap.
 * Dipakai agar sampling transaksi dan matriks sintetis dapat direproduksi
 * (seed yang sama selalu menghasilkan urutan yang sama).
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Menggabungkan seed dasar dengan bilangan lain (mis. ukuran n) menjadi seed baru yang deterministik. */
export function deriveSeed(base: number, salt: number): number {
  let h = (base ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (salt >>> 0), 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
