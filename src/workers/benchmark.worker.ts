/// <reference lib="webworker" />
import { runExperiment } from '../benchmark/benchmark';
import { collectEnvironment } from '../utils/environment';
import type { BenchmarkWorkerRequest, BenchmarkWorkerResponse } from '../types/messages';

/**
 * Worker eksekusi algoritma dan benchmark. Seluruh pengukuran memakai performance.now()
 * DI DALAM worker ini, sehingga biaya komunikasi antar thread dan rendering UI tidak
 * termasuk dalam running time. Algoritma dijalankan berurutan (tidak paralel).
 * Pembatalan dilakukan oleh thread UI dengan worker.terminate().
 */
const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = (event: MessageEvent<BenchmarkWorkerRequest>) => {
  const msg = event.data;
  if (msg.type !== 'run') return;
  const { runId } = msg;
  const post = (m: BenchmarkWorkerResponse) => ctx.postMessage(m);
  const started = performance.now();
  try {
    post({ type: 'env', runId, env: collectEnvironment() });
    runExperiment(
      msg.config,
      {
        now: () => performance.now(),
        onProgress: (done, total, label) => post({ type: 'progress', runId, done, total, label }),
        onRow: (row) => post({ type: 'row', runId, row }),
        onExtra: (extra) => post({ type: 'extra', runId, extra }),
      },
      msg.dataset,
    );
    post({ type: 'done', runId, totalMs: performance.now() - started });
  } catch (err) {
    post({ type: 'error', runId, message: err instanceof Error ? err.message : String(err) });
  }
};
