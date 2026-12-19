import type { BenchmarkRow, ExperimentConfig, ExperimentExtra } from '../benchmark/benchmark';
import type { DatasetReport } from '../data/csvParser';

/** Informasi lingkungan pengujian yang dicatat otomatis bersama hasil. */
export interface EnvironmentInfo {
  userAgent: string;
  platform: string;
  hardwareConcurrency: number | null;
  deviceMemoryGB: number | null;
  crossOriginIsolated: boolean;
  timerResolutionMs: number;
  measuredAt: string;
}

/* dataset.worker.ts */
export type DatasetWorkerRequest = { type: 'parse'; file: File };
export type DatasetWorkerResponse =
  | { type: 'progress'; fraction: number; rowsRead: number }
  | {
      type: 'done';
      columnNames: string[];
      columns: Record<string, Float64Array>;
      rowCount: number;
      report: DatasetReport;
    }
  | { type: 'error'; message: string };

/* benchmark.worker.ts */
export type BenchmarkWorkerRequest = {
  type: 'run';
  runId: number;
  config: ExperimentConfig;
  dataset?: { columns: Record<string, Float64Array>; rowCount: number };
};
export type BenchmarkWorkerResponse =
  | { type: 'env'; runId: number; env: EnvironmentInfo }
  | { type: 'progress'; runId: number; done: number; total: number; label: string }
  | { type: 'row'; runId: number; row: BenchmarkRow }
  | { type: 'extra'; runId: number; extra: ExperimentExtra }
  | { type: 'done'; runId: number; totalMs: number }
  | { type: 'error'; runId: number; message: string };
