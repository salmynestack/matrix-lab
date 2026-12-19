import { useState } from 'react';
import { EXPECTED_COLUMNS } from '../../data/columns';
import { fmtInt, fmtNum } from '../../utils/format';

/** Pratinjau dataset berhalaman. Hanya baris pada halaman aktif yang dirender ke DOM. */
export function DataPreviewTable({
  columns,
  rowCount,
  pageSize = 10,
}: {
  columns: Record<string, Float64Array>;
  rowCount: number;
  pageSize?: number;
}) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(rowCount / pageSize));
  const start = page * pageSize;
  const end = Math.min(rowCount, start + pageSize);
  const rows = Array.from({ length: end - start }, (_, k) => start + k);

  return (
    <div>
      <div className="ml-table-wrap" style={{ maxHeight: 420 }}>
        <table className="ml-table">
          <caption className="sr-only">Pratinjau baris dataset creditcard.csv</caption>
          <thead>
            <tr>
              <th scope="col" className="num">
                #
              </th>
              {EXPECTED_COLUMNS.map((c) => (
                <th key={c} scope="col" className="num">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((i) => (
              <tr key={i}>
                <td className="num text-ink-2">{fmtInt(i + 1)}</td>
                {EXPECTED_COLUMNS.map((c) => (
                  <td key={c} className="num">
                    {c === 'Class' || c === 'Time' ? fmtInt(columns[c][i]) : fmtNum(columns[c][i], c === 'Amount' ? 2 : 4)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[0.84rem] text-ink-2">
        <span className="num">
          Baris {fmtInt(start + 1)}–{fmtInt(end)} dari {fmtInt(rowCount)}
        </span>
        <span className="flex items-center gap-2">
          <button type="button" className="ml-btn ml-btn-sm" onClick={() => setPage(0)} disabled={page === 0}>
            Awal
          </button>
          <button type="button" className="ml-btn ml-btn-sm" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>
            Sebelumnya
          </button>
          <span className="num">
            {fmtInt(page + 1)} / {fmtInt(pages)}
          </span>
          <button
            type="button"
            className="ml-btn ml-btn-sm"
            onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
            disabled={page >= pages - 1}
          >
            Berikutnya
          </button>
        </span>
      </div>
    </div>
  );
}
