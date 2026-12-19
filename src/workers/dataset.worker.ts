/// <reference lib="webworker" />
import { parseCsvFile } from '../data/csvParser';
import type { DatasetWorkerRequest, DatasetWorkerResponse } from '../types/messages';

/**
 * Worker pembacaan dataset. Parsing CSV ±150 MB dilakukan di sini agar thread UI tetap
 * responsif. Kolom hasil dikirim sebagai transferable object (tanpa penyalinan).
 */
const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = async (event: MessageEvent<DatasetWorkerRequest>) => {
  if (event.data.type !== 'parse') return;
  const post = (msg: DatasetWorkerResponse, transfer: Transferable[] = []) => ctx.postMessage(msg, transfer);
  const started = performance.now();
  let lastPost = 0;
  try {
    const parsed = await parseCsvFile(event.data.file, (fraction, rowsRead) => {
      const t = performance.now();
      if (t - lastPost > 100 || fraction >= 1) {
        lastPost = t;
        post({ type: 'progress', fraction, rowsRead });
      }
    });
    parsed.report.parseTimeMs = performance.now() - started;
    const transfer = Object.values(parsed.columns).map((c) => c.buffer);
    post(
      { type: 'done', columnNames: parsed.columnNames, columns: parsed.columns, rowCount: parsed.rowCount, report: parsed.report },
      transfer,
    );
  } catch (err) {
    post({ type: 'error', message: err instanceof Error ? err.message : String(err) });
  }
};
