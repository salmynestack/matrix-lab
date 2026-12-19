import { useCallback, useEffect, useRef } from 'react';
import { useAppDispatch } from '../state/AppState';
import type { DatasetWorkerResponse } from '../types/messages';

/** Mengelola dataset.worker: memulai parsing, meneruskan progres, dan membatalkan. */
export function useDatasetLoader() {
  const dispatch = useAppDispatch();
  const workerRef = useRef<Worker | null>(null);

  const stop = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  const load = useCallback(
    (file: File) => {
      stop();
      if (!/\.csv$/i.test(file.name)) {
        dispatch({ type: 'dataset/error', error: `File "${file.name}" bukan file CSV.` });
        return;
      }
      dispatch({ type: 'dataset/loading', fileName: file.name, fileSize: file.size });
      const worker = new Worker(new URL('../workers/dataset.worker.ts', import.meta.url), { type: 'module' });
      workerRef.current = worker;
      worker.onmessage = (e: MessageEvent<DatasetWorkerResponse>) => {
        const msg = e.data;
        if (msg.type === 'progress') dispatch({ type: 'dataset/progress', progress: msg.fraction, rowsRead: msg.rowsRead });
        else if (msg.type === 'done') {
          dispatch({ type: 'dataset/ready', columns: msg.columns, rowCount: msg.rowCount, report: msg.report });
          stop();
        } else if (msg.type === 'error') {
          dispatch({ type: 'dataset/error', error: msg.message });
          stop();
        }
      };
      worker.onerror = (e) => {
        dispatch({ type: 'dataset/error', error: e.message || 'Worker dataset gagal dijalankan.' });
        stop();
      };
      worker.postMessage({ type: 'parse', file });
    },
    [dispatch, stop],
  );

  const cancel = useCallback(() => {
    stop();
    dispatch({ type: 'dataset/reset' });
  }, [dispatch, stop]);

  return { load, cancel };
}
