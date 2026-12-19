import { describe, expect, it } from 'vitest';
import { DatasetBuilder, DatasetFormatError, parseCsvText, parseNumericCell } from '../src/data/csvParser';
import { EXPECTED_COLUMNS } from '../src/data/columns';
import { proportionalAllocation, sampleIndices } from '../src/data/sampling';
import { buildFeatureMatrix, columnMeans, columnSampleStd, standardize } from '../src/data/preprocessing';
import { fromRows, toRows, MatrixError } from '../src/algorithms/matrixOperations';

const HEADER = EXPECTED_COLUMNS.map((c) => `"${c}"`).join(',');
function row(time: number, amount: number, cls: number | string, v = 0.5): string {
  return [time, ...Array.from({ length: 28 }, (_, i) => v + i / 100), amount, `"${cls}"`].join(',');
}

describe('pembacaan CSV', () => {
  it('membaca struktur kolom resmi dan kelas', () => {
    const csv = [HEADER, row(0, 149.62, 0), row(1, 2.69, 0), row(2, 378.66, 1)].join('\n');
    const ds = parseCsvText(csv);
    expect(ds.rowCount).toBe(3);
    expect(ds.columnNames).toEqual([...EXPECTED_COLUMNS]);
    expect(Array.from(ds.columns.Amount)).toEqual([149.62, 2.69, 378.66]);
    expect(ds.report.classCounts).toEqual({ normal: 2, fraud: 1 });
    expect(ds.report.invalidRows).toBe(0);
  });

  it('menolak file tanpa kolom wajib', () => {
    expect(() => parseCsvText('Time,Amount\n1,2')).toThrow(DatasetFormatError);
  });

  it('mencatat (tidak menghapus diam-diam) nilai kosong, teks, Infinity, dan Class tidak valid', () => {
    const bad1 = row(3, 10, 0).replace(/^3,/, ',');
    const bad2 = row(4, 10, 0).replace(/,10,/, ',abc,');
    const bad3 = row(5, 10, 0).replace(/^5,/, 'Infinity,');
    const bad4 = row(6, 10, 2);
    const csv = [HEADER, row(0, 1, 0), bad1, bad2, bad3, bad4, '1,2,3'].join('\n');
    const ds = parseCsvText(csv);
    expect(ds.rowCount).toBe(1);
    expect(ds.report.invalidRows).toBe(5);
    expect(ds.report.malformedRows).toBe(1);
    expect(ds.report.invalidByColumn.Time).toBe(2);
    expect(ds.report.invalidByColumn.Amount).toBe(1);
    expect(ds.report.invalidByColumn.Class).toBe(1);
    expect(ds.report.changes.join(' ')).toContain('5 baris tidak dimasukkan');
  });

  it('menghitung duplikat persis tanpa menghapusnya', () => {
    const csv = [HEADER, row(0, 1, 0), row(0, 1, 0), row(1, 1, 0)].join('\n');
    const ds = parseCsvText(csv);
    expect(ds.rowCount).toBe(3);
    expect(ds.report.duplicateRows).toBe(1);
  });

  it('kolom tambahan diabaikan dan dicatat', () => {
    const b = new DatasetBuilder([...EXPECTED_COLUMNS, 'Extra']);
    b.addRow(row(0, 1, 0).split(',').concat('9'));
    const ds = b.finish();
    expect(ds.report.extraColumns).toEqual(['Extra']);
    expect(ds.rowCount).toBe(1);
  });

  it('konversi sel numerik', () => {
    expect(parseNumericCell('"1.5"')).toBe(1.5);
    expect(Number.isNaN(parseNumericCell(''))).toBe(true);
    expect(Number.isNaN(parseNumericCell('NaN'))).toBe(true);
    expect(Number.isNaN(parseNumericCell('-Infinity'))).toBe(true);
  });
});

describe('sampling yang dapat direproduksi', () => {
  const cls = new Float64Array(1000);
  for (let i = 0; i < 1000; i += 100) cls[i] = 1; // 10 fraud

  it('m baris pertama', () => {
    expect(Array.from(sampleIndices(1000, 5, 'head', 1).indices)).toEqual([0, 1, 2, 3, 4]);
  });

  it('acak dengan seed yang sama menghasilkan sampel yang sama', () => {
    const a = sampleIndices(1000, 50, 'random', 42).indices;
    const b = sampleIndices(1000, 50, 'random', 42).indices;
    const c = sampleIndices(1000, 50, 'random', 43).indices;
    expect(Array.from(a)).toEqual(Array.from(b));
    expect(Array.from(a)).not.toEqual(Array.from(c));
    expect(new Set(a).size).toBe(50);
  });

  it('berstrata mempertahankan proporsi fraud', () => {
    const s = sampleIndices(1000, 100, 'stratified', 7, cls);
    expect(s.classCounts).toEqual({ normal: 99, fraud: 1 });
  });

  it('alokasi proporsional berjumlah tepat m', () => {
    expect(proportionalAllocation([284315, 492], 1000)).toEqual([998, 2]);
    expect(proportionalAllocation([3, 1], 2).reduce((a, b) => a + b)).toBe(2);
  });

  it('m tidak valid ditolak', () => {
    expect(() => sampleIndices(10, 1, 'head', 1)).toThrow();
    expect(() => sampleIndices(10, 11, 'head', 1)).toThrow();
  });
});

describe('standardisasi Z-score', () => {
  it('rata-rata dan simpangan baku sampel', () => {
    const X = fromRows([
      [1, 10],
      [2, 20],
      [3, 30],
      [4, 40],
    ]);
    const mu = columnMeans(X);
    const sd = columnSampleStd(X, mu);
    expect(Array.from(mu)).toEqual([2.5, 25]);
    expect(sd[0]).toBeCloseTo(Math.sqrt(5 / 3), 12);
    expect(sd[1]).toBeCloseTo(10 * Math.sqrt(5 / 3), 12);
  });

  it('kolom Z memiliki rata-rata 0 dan simpangan baku 1', () => {
    const X = fromRows([
      [1, 5],
      [2, 3],
      [4, 8],
      [7, 1],
      [9, 2],
    ]);
    const { Z } = standardize(X, ['a', 'b']);
    const mu = columnMeans(Z);
    const sd = columnSampleStd(Z, mu);
    expect(Math.abs(mu[0])).toBeLessThan(1e-12);
    expect(sd[1]).toBeCloseTo(1, 12);
  });

  it('fitur dengan varians nol dikeluarkan dan ditandai', () => {
    const X = fromRows([
      [1, 0, 3],
      [2, 0, 1],
      [3, 0, 2],
    ]);
    const r = standardize(X, ['a', 'konstan', 'c']);
    expect(r.keptFeatures).toEqual(['a', 'c']);
    expect(r.excludedFeatures.map((e) => e.name)).toEqual(['konstan']);
    expect(r.Z.cols).toBe(2);
  });

  it('m = 1 ditolak', () => {
    expect(() => standardize(fromRows([[1, 2]]), ['a', 'b'])).toThrow(MatrixError);
  });

  it('membentuk matriks fitur dari indeks transaksi', () => {
    const cols = { a: new Float64Array([1, 2, 3]), b: new Float64Array([4, 5, 6]) };
    expect(toRows(buildFeatureMatrix(cols, ['b', 'a'], [2, 0]))).toEqual([
      [6, 3],
      [4, 1],
    ]);
  });
});
