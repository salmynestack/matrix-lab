 import { useCallback, useEffect, useRef } from 'react';
import type { ExperimentConfig } from '../benchmark/benchmark';
import { useAppDispatch, useAppState } from '../state/AppState';
import type { BenchmarkWorkerRequest, BenchmarkWorkerResponse } from '../types/messages';
import { fmtInt } from '../utils/format';

let nextRunId = 1;

/**
 * Menjalankan eksperimen di benchmark.worker. Satu worker per eksekusi; pembatalan
 * memakai worker.terminate() sehingga komputasi berat langsung dihentikan.
 * Baris hasil yang sudah selesai sebelum pembatalan tetap disimpan.
 */
export function useBenchmarkRunner() {
  const dispatch = useAppDispatch();
  const { dataset } = useAppState();
  const workerRef = useRef<{ worker: Worker; runId: number; mode: ExperimentConfig['mode'] } | null>(null);

  useEffect(() => () => workerRef.current?.worker.terminate(), []);

  const run = useCallback(
    (config: ExperimentConfig) => {
      workerRef.current?.worker.terminate();
      const runId = nextRunId++;
      const mode = config.mode;
      let payloadDataset: BenchmarkWorkerRequest['dataset'];
      let datasetLabel: string | null = null;
      if (config.mode !== 'square') {
        if (!dataset.columns) {
          dispatch({ type: 'run/start', mode, runId, config, datasetLabel: null });
          dispatch({ type: 'run/error', mode, runId, error: 'Dataset belum dimuat. Unggah creditcard.csv di halaman Studi Kasus.' });
          return;
        }
        // Hanya kolom yang dibutuhkan yang disalin ke worker.
        const needed = new Set([...config.features, 'Class']);
        const columns: Record<string, Float64Array> = {};
        for (const name of needed) if (dataset.columns[name]) columns[name] = dataset.columns[name];
        payloadDataset = { columns, rowCount: dataset.rowCount };
        datasetLabel = `${dataset.fileName ?? 'creditcard.csv'} (${fmtInt(dataset.rowCount)} transaksi valid)`;
      }
      dispatch({ type: 'run/start', mode, runId, config, datasetLabel });

      const worker = new Worker(new URL('../workers/benchmark.worker.ts', import.meta.url), { type: 'module' });
      workerRef.current = { worker, runId, mode };
      const finish = () => {
        if (workerRef.current?.runId === runId) {
          workerRef.current.worker.terminate();
          workerRef.current = null;
        }
      };
      worker.onmessage = (e: MessageEvent<BenchmarkWorkerResponse>) => {
        const msg = e.data;
        switch (msg.type) {
          case 'env':
            dispatch({ type: 'run/env', mode, runId, env: msg.env });
            break;
          case 'progress':
            dispatch({ type: 'run/progress', mode, runId, done: msg.done, total: msg.total, label: msg.label });
            break;
          case 'row':
            dispatch({ type: 'run/row', mode, runId, row: msg.row });
            break;
          case 'extra':
            dispatch({ type: 'run/extra', mode, runId, extra: msg.extra });
            break;
          case 'done':
            dispatch({ type: 'run/done', mode, runId, totalMs: msg.totalMs });
            finish();
            break;
          case 'error':
            dispatch({ type: 'run/error', mode, runId, error: msg.message });
            finish();
            break;
        }
      };
      worker.onerror = (e) => {
        dispatch({
          type: 'run/error',
          mode,
          runId,
          error: e.message || 'Worker berhenti tanpa pesan. Kemungkinan memori browser tidak cukup untuk ukuran ini.',
        });
        finish();
      };
      const request: BenchmarkWorkerRequest = { type: 'run', runId, config, dataset: payloadDataset };
      worker.postMessage(request);
    },
    [dataset.columns, dataset.fileName, dataset.rowCount, dispatch],
  );

  const cancel = useCallback(() => {
    const current = workerRef.current;
    if (!current) return;
    current.worker.terminate();
    workerRef.current = null;
    dispatch({ type: 'run/cancelled', mode: current.mode, runId: current.runId });
  }, [dispatch]);

  return { run, cancel };
}
