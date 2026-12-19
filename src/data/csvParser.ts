import Papa from 'papaparse';
import { EXPECTED_COLUMNS } from './columns';

/**
 * Pembacaan creditcard.csv. Data disimpan per kolom (Float64Array) agar hemat memori
 * dan dapat dikirim antar thread sebagai transferable object.
 *
 * Kebijakan data tidak valid (tidak ada penghapusan diam-diam):
 * - Sel kosong, teks non-numerik, NaN, dan ±Infinity ditandai tidak valid.
 * - Nilai Class selain 0 atau 1 ditandai tidak valid.
 * - Baris dengan jumlah kolom berbeda dari header ditandai tidak valid.
 * - Baris tidak valid TIDAK dimasukkan ke matriks, tetapi dihitung per kolom dan
 *   contohnya dicatat dalam laporan serta log perubahan.
 * - Baris duplikat persis dihitung dan dilaporkan, tetapi TETAP disimpan.
 */

export interface InvalidCellSample {
  row: number; // nomor baris data (1 = baris pertama setelah header)
  column: string;
  raw: string;
}

export interface DatasetReport {
  fileName: string;
  fileSizeBytes: number;
  header: string[];
  missingColumns: string[];
  extraColumns: string[];
  totalDataRows: number;
  validRows: number;
  invalidRows: number;
  invalidByColumn: Record<string, number>;
  invalidSamples: InvalidCellSample[];
  malformedRows: number;
  duplicateRows: number;
  classCounts: { normal: number; fraud: number };
  zeroAmountRows: number;
  parseTimeMs: number;
  changes: string[];
}

export interface ParsedDataset {
  columnNames: string[];
  columns: Record<string, Float64Array>;
  rowCount: number;
  report: DatasetReport;
}

export class DatasetFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DatasetFormatError';
  }
}

function cleanHeader(name: string): string {
  return name.replace(/^\uFEFF/, '').trim().replace(/^"|"$/g, '');
}

/** Konversi teks sel menjadi angka; mengembalikan NaN untuk sel yang tidak valid. */
export function parseNumericCell(raw: string | undefined): number {
  if (raw === undefined) return Number.NaN;
  const s = raw.trim().replace(/^"|"$/g, '');
  if (s === '') return Number.NaN; // Number('') = 0, maka sel kosong ditangani eksplisit
  const v = Number(s);
  return Number.isFinite(v) ? v : Number.NaN;
}

/**
 * Pembangun dataset kolomnar. Dipisahkan dari PapaParse agar dapat diuji langsung
 * dengan array baris.
 */
export class DatasetBuilder {
  private readonly indexOf: number[];
  private readonly headerLength: number;
  private capacity = 4096;
  private size = 0;
  private buffers: Float64Array[];
  private readonly rowValues: Float64Array;
  private readonly hashBits: Uint32Array;
  private readonly seen = new Map<string, number>();
  private readonly startedAt: number;
  readonly report: DatasetReport;

  constructor(header: string[], fileName = 'creditcard.csv', fileSizeBytes = 0) {
    const cleaned = header.map(cleanHeader);
    const missing = EXPECTED_COLUMNS.filter((c) => !cleaned.includes(c));
    if (missing.length > 0) {
      throw new DatasetFormatError(
        `Struktur kolom tidak sesuai creditcard.csv. Kolom yang tidak ditemukan: ${missing.join(', ')}.`,
      );
    }
    this.indexOf = EXPECTED_COLUMNS.map((c) => cleaned.indexOf(c));
    this.headerLength = cleaned.length;
    this.buffers = EXPECTED_COLUMNS.map(() => new Float64Array(this.capacity));
    this.rowValues = new Float64Array(EXPECTED_COLUMNS.length);
    this.hashBits = new Uint32Array(this.rowValues.buffer);
    this.startedAt = now();
    const extra = cleaned.filter((c) => !(EXPECTED_COLUMNS as readonly string[]).includes(c));
    this.report = {
      fileName,
      fileSizeBytes,
      header: cleaned,
      missingColumns: [],
      extraColumns: extra,
      totalDataRows: 0,
      validRows: 0,
      invalidRows: 0,
      invalidByColumn: Object.fromEntries(EXPECTED_COLUMNS.map((c) => [c, 0])),
      invalidSamples: [],
      malformedRows: 0,
      duplicateRows: 0,
      classCounts: { normal: 0, fraud: 0 },
      zeroAmountRows: 0,
      parseTimeMs: 0,
      changes: [],
    };
  }

  addRow(fields: string[]): void {
    const report = this.report;
    report.totalDataRows++;
    const rowNumber = report.totalDataRows;

    if (fields.length !== this.headerLength) {
      report.malformedRows++;
      report.invalidRows++;
      if (report.invalidSamples.length < 20) {
        report.invalidSamples.push({ row: rowNumber, column: '(baris)', raw: `${fields.length} kolom, seharusnya ${this.headerLength}` });
      }
      return;
    }

    let valid = true;
    for (let c = 0; c < EXPECTED_COLUMNS.length; c++) {
      const raw = fields[this.indexOf[c]];
      let v = parseNumericCell(raw);
      if (EXPECTED_COLUMNS[c] === 'Class' && v !== 0 && v !== 1) v = Number.NaN;
      if (Number.isNaN(v)) {
        valid = false;
        report.invalidByColumn[EXPECTED_COLUMNS[c]]++;
        if (report.invalidSamples.length < 20) {
          report.invalidSamples.push({ row: rowNumber, column: EXPECTED_COLUMNS[c], raw: String(raw ?? '') });
        }
      }
      this.rowValues[c] = v;
    }
    if (!valid) {
      report.invalidRows++;
      return;
    }

    if (this.size === this.capacity) this.grow();
    for (let c = 0; c < EXPECTED_COLUMNS.length; c++) this.buffers[c][this.size] = this.rowValues[c];
    this.size++;
    report.validRows++;

    const cls = this.rowValues[EXPECTED_COLUMNS.length - 1];
    if (cls === 1) report.classCounts.fraud++;
    else report.classCounts.normal++;
    if (this.rowValues[EXPECTED_COLUMNS.length - 2] === 0) report.zeroAmountRows++;

    // Deteksi duplikat persis menggunakan dua hash 32-bit atas representasi biner nilai.
    const key = this.hashRow();
    const count = this.seen.get(key) ?? 0;
    if (count > 0) report.duplicateRows++;
    this.seen.set(key, count + 1);
  }

  private hashRow(): string {
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    const bits = this.hashBits;
    for (let i = 0; i < bits.length; i++) {
      h1 = Math.imul(h1 ^ bits[i], 0x01000193);
      h2 = Math.imul(h2 ^ bits[i] ^ (i * 0x9e3779b1), 0x5bd1e995);
      h2 ^= h2 >>> 15;
    }
    return `${(h1 >>> 0).toString(36)}:${(h2 >>> 0).toString(36)}`;
  }

  private grow(): void {
    this.capacity *= 2;
    this.buffers = this.buffers.map((b) => {
      const next = new Float64Array(this.capacity);
      next.set(b);
      return next;
    });
  }

  finish(): ParsedDataset {
    const report = this.report;
    report.parseTimeMs = now() - this.startedAt;
    const columns: Record<string, Float64Array> = {};
    EXPECTED_COLUMNS.forEach((name, c) => {
      columns[name] = this.buffers[c].slice(0, this.size);
    });
    this.seen.clear();

    const changes: string[] = [];
    if (report.extraColumns.length > 0) {
      changes.push(`Kolom di luar struktur resmi diabaikan: ${report.extraColumns.join(', ')}.`);
    }
    if (report.invalidRows > 0) {
      const perColumn = Object.entries(report.invalidByColumn)
        .filter(([, n]) => n > 0)
        .map(([c, n]) => `${c}: ${n}`)
        .join(', ');
      changes.push(
        `${report.invalidRows} baris tidak dimasukkan ke matriks karena berisi nilai tidak valid` +
          (report.malformedRows > 0 ? ` (${report.malformedRows} baris dengan jumlah kolom tidak sesuai)` : '') +
          (perColumn ? `. Sel tidak valid per kolom: ${perColumn}.` : '.'),
      );
    } else {
      changes.push('Tidak ada nilai kosong, NaN, Infinity, atau teks non-numerik. Tidak ada baris yang dikeluarkan.');
    }
    changes.push(
      report.duplicateRows > 0
        ? `${report.duplicateRows} baris merupakan duplikat persis dari baris sebelumnya. Baris duplikat tetap disimpan (tidak dihapus).`
        : 'Tidak ditemukan baris duplikat persis.',
    );
    report.changes = changes;

    return { columnNames: [...EXPECTED_COLUMNS], columns, rowCount: this.size, report };
  }
}

function now(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

/** Parsing CSV dari teks (dipakai pada pengujian dan file kecil). */
export function parseCsvText(text: string, fileName = 'creditcard.csv'): ParsedDataset {
  const parsed = Papa.parse<string[]>(text, { header: false, skipEmptyLines: true });
  const rows = parsed.data;
  if (rows.length === 0) throw new DatasetFormatError('File CSV kosong.');
  const builder = new DatasetBuilder(rows[0], fileName, text.length);
  for (let i = 1; i < rows.length; i++) builder.addRow(rows[i]);
  return builder.finish();
}

/**
 * Parsing CSV secara bertahap (per potongan) dari File. Dijalankan di dataset.worker.ts
 * sehingga thread UI tidak terblokir walaupun file berukuran ±150 MB.
 */
export function parseCsvFile(
  file: File,
  onProgress: (fraction: number, rowsRead: number) => void,
): Promise<ParsedDataset> {
  return new Promise((resolve, reject) => {
    let builder: DatasetBuilder | null = null;
    let failed = false;
    Papa.parse<string[]>(file, {
      header: false,
      skipEmptyLines: true,
      chunkSize: 1024 * 1024 * 4,
      chunk: (results, parser) => {
        try {
          let start = 0;
          if (!builder) {
            if (results.data.length === 0) return;
            builder = new DatasetBuilder(results.data[0], file.name, file.size);
            start = 1;
          }
          for (let i = start; i < results.data.length; i++) builder.addRow(results.data[i]);
          const cursor = results.meta.cursor ?? 0;
          onProgress(file.size > 0 ? Math.min(1, cursor / file.size) : 1, builder.report.totalDataRows);
        } catch (err) {
          failed = true;
          parser.abort();
          reject(err);
        }
      },
      complete: () => {
        if (failed) return;
        if (!builder) {
          reject(new DatasetFormatError('File CSV kosong atau tidak dapat dibaca.'));
          return;
        }
        resolve(builder.finish());
      },
      error: (err) => reject(new DatasetFormatError(`Gagal membaca CSV: ${err.message}`)),
    });
  });
}
