import { fmtNum } from '../../utils/format';

/** Matriks korelasi dalam bentuk tabel (nilai dibulatkan 3 desimal). */
export function CorrelationTable({ names, R }: { names: string[]; R: number[] }) {
  const p = names.length;
  return (
    <div className="ml-table-wrap" style={{ maxHeight: 480 }}>
      <table className="ml-table">
        <caption className="sr-only">Matriks korelasi Pearson antar fitur</caption>
        <thead>
          <tr>
            <th scope="col" style={{ position: 'sticky', left: 0, zIndex: 2 }}>
              Fitur
            </th>
            {names.map((n) => (
              <th key={n} scope="col" className="num">
                {n}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {names.map((rowName, i) => (
            <tr key={rowName}>
              <th scope="row" className="num" style={{ position: 'sticky', left: 0, background: '#fafaf8' }}>
                {rowName}
              </th>
              {names.map((colName, j) => {
                const v = R[i * p + j];
                return (
                  <td
                    key={colName}
                    className="num"
                    style={{ color: i === j ? 'var(--ml-text-2)' : Math.abs(v) >= 0.3 ? 'var(--ml-text)' : '#8a8f88' }}
                  >
                    {fmtNum(v, 3)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
