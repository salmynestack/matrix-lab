import { describe, expect, it } from 'vitest';
import {
  measureInterleaved,
  runExperiment,
  validateConfig,
  type SquareConfig,
  type DatasetExperimentConfig,
} from '../src/benchmark/benchmark';
import { compareMatrices, scaledTolerance } from '../src/benchmark/validation';
import { fromRows } from '../src/algorithms/matrixOperations';
import { generateMatrix, generateSquarePair } from '../src/benchmark/matrixGenerator';
import { EXPECTED_COLUMNS, NUMERIC_FEATURES } from '../src/data/columns';
import { mulberry32 } from '../src/utils/random';

const base = { repetitions: 3, warmup: 1, seed: 2026, includeHybrid: false, hybridThreshold: 32 } as const;

describe('validasi hasil', () => {
  it('mendeteksi galat di atas toleransi', () => {
    const A = fromRows([
      [1, 2],
      [3, 4],
    ]);
    const B = fromRows([
      [1, 2],
      [3, 4.001],
    ]);
    const r = compareMatrices(A, B, { atol: 1e-9, rtol: 1e-9 });
    expect(r.passed).toBe(false);
    expect(r.violations).toBe(1);
    expect(r.maxAbsError).toBeCloseTo(0.001, 9);
  });

  it('dimensi berbeda tidak valid', () => {
    expect(compareMatrices(fromRows([[1]]), fromRows([[1, 2]])).passed).toBe(false);
  });

  it('toleransi mengikuti skala hasil', () => {
    expect(scaledTolerance(5000).atol).toBeCloseTo(5e-6, 12);
    expect(scaledTolerance(0.1).atol).toBe(1e-9);
  });
});

describe('protokol pengukuran', () => {
  it('warm-up, batch, pengulangan, dan urutan bergantian', () => {
    let clock = 0;
    const order: string[] = [];
    const out = measureInterleaved(
      [
        {
          id: 'standard',
          run: () => {
            clock += 1;
            order.push('S');
            return fromRows([[1]]);
          },
        },
        {
          id: 'strassen',
          run: () => {
            clock += 2;
            order.push('R');
            return fromRows([[1]]);
          },
        },
      ],
      { repetitions: 4, warmup: 2, minBatchMs: 1, maxBatch: 10, now: () => clock },
    );
    expect(out.timings.standard!.samples).toEqual([1, 1, 1, 1]);
    expect(out.timings.strassen!.median).toBe(2);
    expect(out.timings.standard!.warmupRuns).toBe(2);
    // setelah 4 warm-up: S R | R S | S R | R S
    expect(order.slice(4).join('')).toBe('SRRSSRRS');
  });

  it('ukuran sangat kecil diukur dalam batch', () => {
    let clock = 0;
    const out = measureInterleaved(
      [
        {
          id: 'standard',
          run: () => {
            clock += 0.01;
            return fromRows([[1]]);
          },
        },
      ],
      {
        repetitions: 2,
        warmup: 1,
        minBatchMs: 1,
        maxBatch: 1000,
        now: () => clock,
      },
    );
    const k = out.timings.standard!.batch;
    expect(k * 0.01).toBeGreaterThanOrEqual(0.99);
    expect(k).toBeLessThanOrEqual(1000);
    expect(out.timings.standard!.median).toBeCloseTo(0.01, 9);
  });

  it('kalibrasi batch tetap benar bila satu eksekusi di bawah resolusi timer', () => {
    let clock = 0;
    const resolution = 0.1; // seperti performance.now() di browser tanpa cross-origin isolation
    const out = measureInterleaved(
      [
        {
          id: 'standard',
          run: () => {
            clock += 0.0001;
            return fromRows([[1]]);
          },
        },
      ],
      {
        repetitions: 5,
        warmup: 2,
        minBatchMs: 5,
        maxBatch: 1_000_000,
        now: () => Math.floor(clock / resolution) * resolution,
      },
    );
    const t = out.timings.standard!;
    expect(t.batch * 0.0001).toBeGreaterThanOrEqual(4.9);
    expect(t.median).toBeGreaterThan(0);
    expect(Math.abs(t.median - 0.0001) / 0.0001).toBeLessThan(0.05);
  });
});

describe('eksperimen matriks persegi', () => {
  it('menghasilkan baris tabel lengkap dan valid', () => {
    const config: SquareConfig = { ...base, mode: 'square', algorithm: 'both', sizes: [16, 3, 20] };
    const rows = runExperiment(config, { now: () => performance.now() });
    expect(rows.map((r) => r.n)).toEqual([3, 16, 20]);
    for (const r of rows) {
      expect(r.validation.passed).toBe(true);
      expect(r.timings.standard!.samples).toHaveLength(3);
      expect(r.timings.strassen!.samples).toHaveLength(3);
      expect(r.speedup).not.toBeNull();
      expect(r.fastest).not.toBeNull();
    }
    expect(rows[2].effective).toBe('n′ = 32');
  });

  it('satu algoritma saja tetap divalidasi terhadap referensi', () => {
    const rows = runExperiment({ ...base, mode: 'square', algorithm: 'strassen', sizes: [8] }, { now: () => performance.now() });
    expect(rows[0].timings.standard).toBeUndefined();
    expect(rows[0].validation.passed).toBe(true);
    expect(rows[0].speedup).toBeNull();
  });

  it('varian hibrida diukur terpisah', () => {
    const rows = runExperiment(
      { ...base, mode: 'square', algorithm: 'both', includeHybrid: true, hybridThreshold: 8, sizes: [32] },
      { now: () => performance.now() },
    );
    expect(rows[0].timings['strassen-hybrid']).toBeDefined();
    expect(rows[0].hybridValidation!.passed).toBe(true);
  });

  it('konfigurasi tidak valid ditolak', () => {
    const errs = validateConfig({ ...base, mode: 'square', algorithm: 'both', sizes: [0, 5000], repetitions: 0 });
    expect(errs.length).toBe(3);
  });

  it('matriks sintetis dapat direproduksi', () => {
    const a = generateSquarePair(10, 1).A;
    const b = generateSquarePair(10, 1).A;
    expect(compareMatrices(a, b, { atol: 0, rtol: 0 }).passed).toBe(true);
    expect(compareMatrices(generateMatrix(3, 3, 1), generateMatrix(3, 3, 2), { atol: 0, rtol: 0 }).passed).toBe(false);
  });
});

describe('eksperimen dataset (data uji berstruktur creditcard.csv)', () => {
  const rowCount = 600;
  const rand = mulberry32(9);
  const columns: Record<string, Float64Array> = {};
  for (const c of EXPECTED_COLUMNS) columns[c] = new Float64Array(rowCount);
  for (let i = 0; i < rowCount; i++) {
    columns.Time[i] = i * 10;
    for (let k = 1; k <= 28; k++) columns[`V${k}`][i] = rand() * 2 - 1;
    columns.Amount[i] = 50 + 30 * columns.V1[i] + rand();
    columns.Class[i] = i % 100 === 0 ? 1 : 0;
  }
  const dataset = { columns, rowCount };

  it('korelasi: kedua algoritma valid, R lolos pemeriksaan sifat', () => {
    const extras: unknown[] = [];
    const config: DatasetExperimentConfig = {
      ...base,
      mode: 'correlation',
      algorithm: 'both',
      mValues: [100, 400],
      features: NUMERIC_FEATURES,
      includeClass: true,
      sampling: 'stratified',
    };
    const rows = runExperiment(config, { now: () => performance.now(), onExtra: (e) => extras.push(e) }, dataset);
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.validation.passed)).toBe(true);
    expect(rows[1].p).toBe(31);
    expect(rows[1].dims).toBe('Zᵀ 31×400 · Z 400×31');
    const extra = extras[0] as {
      kind: string;
      check: { passed: boolean };
      vsDirect: { passed: boolean };
      topPairs: { a: string; b: string }[];
    };
    expect(extra.kind).toBe('correlation');
    expect(extra.check.passed).toBe(true);
    expect(extra.vsDirect.passed).toBe(true);
    expect(extra.topPairs[0]).toMatchObject({ a: 'V1', b: 'Amount' });
  });

  it('Class tanpa variasi pada sampel dikeluarkan dan ditandai', () => {
    const rows = runExperiment(
      { ...base, mode: 'correlation', algorithm: 'both', mValues: [50], features: ['V1', 'V2'], includeClass: true, sampling: 'head' },
      { now: () => performance.now() },
      { columns: { ...columns, Class: new Float64Array(rowCount) }, rowCount },
    );
    expect(rows[0].excludedFeatures).toEqual(['Class']);
    expect(rows[0].p).toBe(2);
  });

  it('transformasi identitas menghasilkan Y = Z persis', () => {
    const extras: { identityExact?: boolean | null; yDims?: number[] }[] = [];
    runExperiment(
      {
        ...base,
        mode: 'transform',
        algorithm: 'both',
        mValues: [200],
        features: NUMERIC_FEATURES,
        includeClass: false,
        sampling: 'random',
        transform: { kind: 'identity' },
      },
      { now: () => performance.now(), onExtra: (e) => extras.push(e as never) },
      dataset,
    );
    expect(extras[0].identityExact).toBe(true);
    expect(extras[0].yDims).toEqual([200, 30]);
  });

  it('m melebihi dataset ditolak', () => {
    const errs = validateConfig(
      { ...base, mode: 'correlation', algorithm: 'both', mValues: [10_000], features: ['V1'], includeClass: false, sampling: 'head' },
      dataset,
    );
    expect(errs[0]).toContain('melebihi');
  });
});

describe('validasi numerik', () => {
  it('menolak selisih di atas toleransi dan menghitung galat relatif hanya pada elemen > atol', () => {
    const ref = fromRows([[1000, 1e-12]]);
    const ok = compareMatrices(ref, fromRows([[1000 + 1e-7, 3e-12]]), { atol: 1e-6, rtol: 1e-9 });
    expect(ok.passed).toBe(true);
    expect(ok.maxAbsError).toBeCloseTo(1e-7, 12);
    // Elemen 1e-12 di bawah atol tidak ikut galat relatif (seharusnya ≈ 0,67 jika ikut).
    expect(ok.maxRelError).toBeLessThan(1e-9);
    const bad = compareMatrices(ref, fromRows([[1001, 1e-12]]), { atol: 1e-6, rtol: 1e-9 });
    expect(bad.passed).toBe(false);
    expect(bad.violations).toBe(1);
    expect(compareMatrices(ref, fromRows([[1000], [0]])).passed).toBe(false);
  });
});
