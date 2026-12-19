// @vitest-environment jsdom
/**
 * Integration test antarmuka: navigasi halaman, form, tabel hasil, ekspor CSV, heatmap,
 * grafik, dan state eksperimen (mulai, baris masuk, batal, persistensi).
 * Benchmark di sini memakai ukuran sangat kecil agar cepat; angka waktunya tidak dinilai.
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import Papa from 'papaparse';
import { useState } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { runExperiment, type AlgorithmChoice, type BenchmarkRow, type SquareConfig } from '../src/benchmark/benchmark';
import { CorrelationHeatmap } from '../src/components/charts/CorrelationHeatmap';
import { RunningTimeChart } from '../src/components/charts/RunningTimeChart';
import { AlgorithmSelect } from '../src/components/forms/AlgorithmSelect';
import { SizeSelector } from '../src/components/forms/SizeSelector';
import { ResultsTable } from '../src/components/tables/ResultsTable';
import { AppStateProvider, initialState, reducer, type AppState } from '../src/state/AppState';
import { rowsToCsv } from '../src/utils/csv';

beforeAll(() => {
  // jsdom tidak menyediakan ResizeObserver (dipakai Recharts) dan scrollTo.
  class RO {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (globalThis as unknown as { ResizeObserver: typeof RO }).ResizeObserver = RO;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.location.hash = '';
});

const SQUARE: SquareConfig = {
  mode: 'square',
  algorithm: 'both',
  sizes: [2, 4, 8],
  repetitions: 2,
  warmup: 0,
  seed: 2026,
  includeHybrid: false,
  hybridThreshold: 64,
};

function smallRows(): BenchmarkRow[] {
  return runExperiment(SQUARE, { now: () => performance.now() });
}

describe('Navigasi halaman', () => {
  it('menampilkan empat halaman lewat routing hash', async () => {
    render(
      <AppStateProvider>
        <App />
      </AppStateProvider>,
    );
    const nav = screen.getByRole('navigation', { name: 'Navigasi utama' });
    for (const label of ['Studi Kasus', 'Eksperimen', 'Analisis', 'Dokumentasi']) {
      expect(within(nav).getByRole('link', { name: new RegExp(label) })).toBeTruthy();
    }
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/Studi Kasus|kartu kredit/i);

    for (const [hash, pattern] of [
      ['#/eksperimen', /Eksperimen/],
      ['#/analisis', /Analisis/],
      ['#/dokumentasi', /Dokumentasi/],
    ] as const) {
      await act(async () => {
        window.location.hash = hash;
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      });
      expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(pattern);
    }
  });

  it('rute tidak dikenal kembali ke Studi Kasus', async () => {
    window.location.hash = '#/tidak-ada';
    render(
      <AppStateProvider>
        <App />
      </AppStateProvider>,
    );
    const current = screen.getByRole('navigation', { name: 'Navigasi utama' }).querySelector('[aria-current="page"]');
    expect(current?.textContent).toMatch(/Studi Kasus/);
  });
});

describe('Form eksperimen', () => {
  it('AlgorithmSelect mengganti pilihan algoritma', () => {
    const seen: AlgorithmChoice[] = [];
    function Harness() {
      const [v, setV] = useState<AlgorithmChoice>('both');
      return (
        <AlgorithmSelect
          value={v}
          onChange={(x) => {
            seen.push(x);
            setV(x);
          }}
        />
      );
    }
    render(<Harness />);
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radios).toHaveLength(3);
    expect(radios.find((r) => r.checked)?.value).toBe('both');
    fireEvent.click(screen.getByLabelText(/Rekursif/));
    expect(seen).toEqual(['strassen']);
    expect((screen.getByLabelText(/Rekursif/) as HTMLInputElement).checked).toBe(true);
  });

  it('SizeSelector menolak ukuran di luar rentang dan menerima daftar kustom', () => {
    const onChange = vi.fn();
    render(<SizeSelector label="Ukuran n" symbol="n" presets={[2, 4]} value={[2]} onChange={onChange} min={1} max={1024} />);
    const input = screen.getByLabelText('Tambah ukuran n');

    fireEvent.change(input, { target: { value: '2000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tambah' }));
    expect(screen.getByRole('alert').textContent).toMatch(/di luar rentang/);
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: '96, 48' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith([2, 48, 96]);
    expect(screen.queryByRole('alert')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '4' }));
    expect(onChange).toHaveBeenLastCalledWith([2, 4]);
  });
});

describe('Tabel dan ekspor hasil', () => {
  it('ResultsTable menampilkan satu baris per ukuran dan detail saat diklik', () => {
    const rows = smallRows();
    render(<ResultsTable rows={rows} />);
    const body = screen.getAllByRole('row').slice(1);
    expect(body).toHaveLength(3);
    expect(screen.getAllByText('Valid')).toHaveLength(3);
    fireEvent.click(body[2]);
    expect(screen.getByText('Pemanggilan rekursif')).toBeTruthy();
    // n = 8: 1 + 7 + 49 + 343 = 400 pemanggilan untuk Strassen murni.
    expect(rows[2].strassenStats?.recursiveCalls).toBe(400);
  });

  it('CSV hasil memiliki jumlah kolom konsisten dan dapat diparse ulang', () => {
    const rows = smallRows();
    const csv = rowsToCsv(rows);
    const parsed = Papa.parse<string[]>(csv.trim());
    expect(parsed.errors).toEqual([]);
    const [header, ...data] = parsed.data;
    expect(data).toHaveLength(rows.length);
    for (const line of data) expect(line).toHaveLength(header.length);
    const iMedian = header.indexOf('iteratif_median_ms');
    const sMedian = header.indexOf('strassen_median_ms');
    expect(iMedian).toBeGreaterThan(-1);
    expect(sMedian).toBeGreaterThan(-1);
    data.forEach((line, k) => {
      expect(Number(line[iMedian])).toBeCloseTo(rows[k].timings.standard!.median, 9);
      expect(Number(line[sMedian])).toBeCloseTo(rows[k].timings.strassen!.median, 9);
    });
  });
});

describe('Visualisasi', () => {
  it('heatmap menandai sel fitur bervarians nol sebagai tidak terdefinisi', () => {
    const { container } = render(<CorrelationHeatmap names={['V1', 'V2']} R={[1, 0.5, 0.5, 1]} undefinedNames={['Amount']} />);
    const rects = Array.from(container.querySelectorAll('svg[role="img"] > g > rect'));
    expect(rects).toHaveLength(9);
    const hatched = rects.filter((r) => r.getAttribute('fill') === 'url(#hatch)');
    expect(hatched).toHaveLength(5);
    expect(screen.getByText(/Tidak terdefinisi \(varians nol/)).toBeTruthy();
    expect(hatched[0].querySelector('title')?.textContent).toMatch(/tidak terdefinisi/);
  });

  it('grafik running time dapat berpindah ke skala log-log', () => {
    render(<RunningTimeChart rows={smallRows()} title="Running time" xLabel="Ukuran n" xSymbol="n" />);
    const linear = screen.getByRole('button', { name: 'Linear' });
    const log = screen.getByRole('button', { name: 'Log-log' });
    expect(linear.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(log);
    expect(log.getAttribute('aria-pressed')).toBe('true');
    expect(linear.getAttribute('aria-pressed')).toBe('false');
  });
});

describe('State eksperimen', () => {
  it('pembatalan mempertahankan baris yang sudah selesai dan mengabaikan pesan dari run lama', () => {
    const [row] = smallRows();
    let s: AppState = reducer(initialState, { type: 'run/start', mode: 'square', runId: 1, config: SQUARE, datasetLabel: null });
    s = reducer(s, { type: 'run/row', mode: 'square', runId: 1, row });
    s = reducer(s, { type: 'run/cancelled', mode: 'square', runId: 1 });
    expect(s.runs.square?.status).toBe('cancelled');
    expect(s.runs.square?.rows).toHaveLength(1);

    s = reducer(s, { type: 'run/start', mode: 'square', runId: 2, config: SQUARE, datasetLabel: null });
    const after = reducer(s, { type: 'run/row', mode: 'square', runId: 1, row });
    expect(after).toBe(s);
    expect(after.runs.square?.rows).toHaveLength(0);
  });

  it('hasil disimpan di localStorage dan run yang terputus dimuat sebagai dibatalkan', () => {
    const [row] = smallRows();
    const stored = {
      square: {
        runId: 7,
        config: SQUARE,
        status: 'running',
        progress: { done: 1, total: 3, label: 'n = 2' },
        rows: [row],
        startedAt: '2026-12-16T00:00:00.000Z',
        datasetLabel: null,
      },
    };
    localStorage.setItem('matrix-lab:runs:v1', JSON.stringify(stored));
    window.location.hash = '#/eksperimen';
    render(
      <AppStateProvider>
        <App />
      </AppStateProvider>,
    );
    const saved = JSON.parse(localStorage.getItem('matrix-lab:runs:v1') ?? '{}');
    expect(saved.square.status).toBe('cancelled');
    expect(saved.square.rows).toHaveLength(1);
  });
});
