import type { BenchmarkRow } from '../benchmark/benchmark';
import type { AlgorithmId } from '../types/matrix';
import { fitPowerLaw, type PowerLawFit } from './statistics';

/** Rasio waktu ketika ukuran masukan berlipat dua (teori: 8 untuk n³, 7 untuk n^log₂7). */
export function doublingRatios(rows: BenchmarkRow[], id: AlgorithmId): { from: number; to: number; ratio: number }[] {
  const sorted = [...rows].sort((a, b) => a.x - b.x);
  const out: { from: number; to: number; ratio: number }[] = [];
  for (const r of sorted) {
    const twice = sorted.find((s) => s.x === r.x * 2);
    const t1 = r.timings[id]?.median;
    const t2 = twice?.timings[id]?.median;
    if (twice && t1 && t2 && t1 > 0) out.push({ from: r.x, to: twice.x, ratio: t2 / t1 });
  }
  return out;
}

export function fitAlgorithm(rows: BenchmarkRow[], id: AlgorithmId, minX = 1): PowerLawFit | null {
  const pts = rows.filter((r) => r.x >= minX && r.timings[id]);
  return fitPowerLaw(
    pts.map((r) => r.x),
    pts.map((r) => r.timings[id]!.median),
  );
}

export interface CrossoverResult {
  /** Ukuran pertama di mana algoritma pembanding lebih cepat dari Standard dan tetap lebih cepat setelahnya. */
  x: number | null;
  testedMin: number;
  testedMax: number;
  fasterCount: number;
  total: number;
}

export function findCrossover(rows: BenchmarkRow[], id: AlgorithmId): CrossoverResult {
  const sorted = [...rows].filter((r) => r.timings.standard && r.timings[id]).sort((a, b) => a.x - b.x);
  const faster = sorted.map((r) => r.timings[id]!.median < r.timings.standard!.median);
  let x: number | null = null;
  for (let i = 0; i < sorted.length; i++) {
    if (faster.slice(i).every(Boolean)) {
      x = sorted[i].x;
      break;
    }
  }
  return {
    x,
    testedMin: sorted[0]?.x ?? 0,
    testedMax: sorted[sorted.length - 1]?.x ?? 0,
    fasterCount: faster.filter(Boolean).length,
    total: sorted.length,
  };
}
