import { fmtNum } from '../../utils/format';

/** Pratinjau matriks bergaya notasi matematika (kurung siku), dengan tanda elipsis jika terpotong. */
export function MatrixView({
  values,
  totalRows,
  totalCols,
  digits = 3,
  colLabels,
  label,
}: {
  values: number[][];
  totalRows: number;
  totalCols: number;
  digits?: number;
  colLabels?: string[];
  label?: string;
}) {
  const shownCols = values[0]?.length ?? 0;
  const moreCols = totalCols > shownCols;
  const moreRows = totalRows > values.length;
  return (
    <figure className="m-0">
      {label && (
        <figcaption className="mb-1 text-[0.82rem] text-ink-2">
          {label}{' '}
          <span className="num">
            ({totalRows} × {totalCols})
          </span>
        </figcaption>
      )}
      <div className="overflow-x-auto">
        <div className="ml-matrix">
          <table>
            {colLabels && (
              <thead>
                <tr>
                  {colLabels.slice(0, shownCols).map((c) => (
                    <td key={c} style={{ color: 'var(--ml-text-2)', fontSize: '0.7rem' }}>
                      {c}
                    </td>
                  ))}
                  {moreCols && <td />}
                </tr>
              </thead>
            )}
            <tbody>
              {values.map((row, i) => (
                <tr key={i}>
                  {row.map((v, j) => (
                    <td key={j}>{fmtNum(v, digits)}</td>
                  ))}
                  {moreCols && <td style={{ color: 'var(--ml-text-2)' }}>⋯</td>}
                </tr>
              ))}
              {moreRows && (
                <tr>
                  {Array.from({ length: shownCols }, (_, j) => (
                    <td key={j} style={{ color: 'var(--ml-text-2)', textAlign: 'center' }}>
                      ⋮
                    </td>
                  ))}
                  {moreCols && <td style={{ color: 'var(--ml-text-2)' }}>⋱</td>}
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </figure>
  );
}
