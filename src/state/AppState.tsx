import { createContext, useContext, useEffect, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';
import type { BenchmarkRow, ExperimentConfig, ExperimentExtra, ExperimentMode } from '../benchmark/benchmark';
import type { DatasetReport } from '../data/csvParser';
import { NUMERIC_FEATURES } from '../data/columns';
import type { EnvironmentInfo } from '../types/messages';

export interface DatasetState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  fileName?: string;
  fileSize?: number;
  progress: number;
  rowsRead: number;
  columns?: Record<string, Float64Array>;
  rowCount: number;
  report?: DatasetReport;
  error?: string;
}

export interface RunState {
  runId: number;
  config: ExperimentConfig;
  status: 'running' | 'done' | 'cancelled' | 'error';
  progress: { done: number; total: number; label: string };
  rows: BenchmarkRow[];
  extra?: ExperimentExtra;
  env?: EnvironmentInfo;
  error?: string;
  startedAt: string;
  totalMs?: number;
  /** Ringkasan dataset saat eksperimen dijalankan (null untuk data sintetis). */
  datasetLabel: string | null;
}

export interface AppState {
  dataset: DatasetState;
  features: string[];
  includeClass: boolean;
  runs: Partial<Record<ExperimentMode, RunState>>;
}

export type Action =
  | { type: 'dataset/loading'; fileName: string; fileSize: number }
  | { type: 'dataset/progress'; progress: number; rowsRead: number }
  | { type: 'dataset/ready'; columns: Record<string, Float64Array>; rowCount: number; report: DatasetReport }
  | { type: 'dataset/error'; error: string }
  | { type: 'dataset/reset' }
  | { type: 'features/set'; features: string[] }
  | { type: 'features/includeClass'; value: boolean }
  | { type: 'run/start'; mode: ExperimentMode; runId: number; config: ExperimentConfig; datasetLabel: string | null }
  | { type: 'run/progress'; mode: ExperimentMode; runId: number; done: number; total: number; label: string }
  | { type: 'run/env'; mode: ExperimentMode; runId: number; env: EnvironmentInfo }
  | { type: 'run/row'; mode: ExperimentMode; runId: number; row: BenchmarkRow }
  | { type: 'run/extra'; mode: ExperimentMode; runId: number; extra: ExperimentExtra }
  | { type: 'run/done'; mode: ExperimentMode; runId: number; totalMs: number }
  | { type: 'run/cancelled'; mode: ExperimentMode; runId: number }
  | { type: 'run/error'; mode: ExperimentMode; runId: number; error: string }
  | { type: 'run/clear'; mode: ExperimentMode };

const STORAGE_KEY = 'matrix-lab:runs:v1';

function loadRuns(): AppState['runs'] {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (!raw) return {};
    const parsed = JSON.parse(raw) as AppState['runs'];
    // Eksperimen yang terputus saat halaman ditutup ditandai dibatalkan.
    for (const run of Object.values(parsed)) if (run && run.status === 'running') run.status = 'cancelled';
    return parsed;
  } catch {
    return {};
  }
}

export const initialState: AppState = {
  dataset: { status: 'idle', progress: 0, rowsRead: 0, rowCount: 0 },
  features: NUMERIC_FEATURES,
  includeClass: false,
  runs: {},
};

function updateRun(state: AppState, mode: ExperimentMode, runId: number, fn: (r: RunState) => RunState): AppState {
  const run = state.runs[mode];
  if (!run || run.runId !== runId) return state;
  return { ...state, runs: { ...state.runs, [mode]: fn(run) } };
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'dataset/loading':
      return {
        ...state,
        dataset: { status: 'loading', fileName: action.fileName, fileSize: action.fileSize, progress: 0, rowsRead: 0, rowCount: 0 },
      };
    case 'dataset/progress':
      return { ...state, dataset: { ...state.dataset, progress: action.progress, rowsRead: action.rowsRead } };
    case 'dataset/ready':
      return {
        ...state,
        dataset: {
          ...state.dataset,
          status: 'ready',
          progress: 1,
          columns: action.columns,
          rowCount: action.rowCount,
          report: action.report,
        },
      };
    case 'dataset/error':
      return { ...state, dataset: { ...state.dataset, status: 'error', error: action.error, columns: undefined } };
    case 'dataset/reset':
      return { ...state, dataset: initialState.dataset };
    case 'features/set':
      return { ...state, features: action.features };
    case 'features/includeClass':
      return { ...state, includeClass: action.value };
    case 'run/start':
      return {
        ...state,
        runs: {
          ...state.runs,
          [action.mode]: {
            runId: action.runId,
            config: action.config,
            status: 'running',
            progress: { done: 0, total: 1, label: 'Menyiapkan' },
            rows: [],
            startedAt: new Date().toISOString(),
            datasetLabel: action.datasetLabel,
          },
        },
      };
    case 'run/progress':
      return updateRun(state, action.mode, action.runId, (r) => ({
        ...r,
        progress: { done: action.done, total: action.total, label: action.label },
      }));
    case 'run/env':
      return updateRun(state, action.mode, action.runId, (r) => ({ ...r, env: action.env }));
    case 'run/row':
      return updateRun(state, action.mode, action.runId, (r) => ({ ...r, rows: [...r.rows, action.row] }));
    case 'run/extra':
      return updateRun(state, action.mode, action.runId, (r) => ({ ...r, extra: action.extra }));
    case 'run/done':
      return updateRun(state, action.mode, action.runId, (r) => ({ ...r, status: 'done', totalMs: action.totalMs }));
    case 'run/cancelled':
      return updateRun(state, action.mode, action.runId, (r) => ({ ...r, status: 'cancelled' }));
    case 'run/error':
      return updateRun(state, action.mode, action.runId, (r) => ({ ...r, status: 'error', error: action.error }));
    case 'run/clear': {
      const runs = { ...state.runs };
      delete runs[action.mode];
      return { ...state, runs };
    }
    default:
      return state;
  }
}

const StateContext = createContext<AppState | null>(null);
const DispatchContext = createContext<Dispatch<Action> | null>(null);

export function AppStateProvider({ children, initial }: { children: ReactNode; initial?: Partial<AppState> }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({ ...initialState, runs: loadRuns(), ...initial }));

  // Hasil eksperimen disimpan di localStorage agar tidak hilang saat halaman dimuat ulang.
  const runsSnapshot = useMemo(() => JSON.stringify(state.runs), [state.runs]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, runsSnapshot);
    } catch {
      /* penyimpanan penuh atau diblokir: hasil tetap ada selama sesi */
    }
  }, [runsSnapshot]);

  return (
    <StateContext.Provider value={state}>
      <DispatchContext.Provider value={dispatch}>{children}</DispatchContext.Provider>
    </StateContext.Provider>
  );
}

export function useAppState(): AppState {
  const s = useContext(StateContext);
  if (!s) throw new Error('useAppState harus dipakai di dalam AppStateProvider');
  return s;
}

export function useAppDispatch(): Dispatch<Action> {
  const d = useContext(DispatchContext);
  if (!d) throw new Error('useAppDispatch harus dipakai di dalam AppStateProvider');
  return d;
}
