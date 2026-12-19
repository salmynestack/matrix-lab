import type { EnvironmentInfo } from '../types/messages';

/** Estimasi resolusi performance.now(): selisih positif terkecil dari pembacaan berurutan. */
export function estimateTimerResolution(now: () => number = () => performance.now()): number {
  let best = Infinity;
  for (let k = 0; k < 20; k++) {
    const t0 = now();
    let t1 = now();
    let guard = 0;
    while (t1 === t0 && guard++ < 1_000_000) t1 = now();
    if (t1 > t0) best = Math.min(best, t1 - t0);
  }
  return Number.isFinite(best) ? best : 0;
}

type NavigatorLike = { userAgent?: string; platform?: string; hardwareConcurrency?: number; deviceMemory?: number };

export function collectEnvironment(): EnvironmentInfo {
  const nav = (typeof navigator !== 'undefined' ? navigator : {}) as NavigatorLike;
  return {
    userAgent: nav.userAgent ?? 'tidak diketahui',
    platform: nav.platform ?? 'tidak diketahui',
    hardwareConcurrency: nav.hardwareConcurrency ?? null,
    deviceMemoryGB: nav.deviceMemory ?? null,
    crossOriginIsolated: typeof crossOriginIsolated !== 'undefined' ? crossOriginIsolated : false,
    timerResolutionMs: estimateTimerResolution(),
    measuredAt: new Date().toISOString(),
  };
}
