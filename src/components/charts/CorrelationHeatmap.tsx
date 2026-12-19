import { useState } from 'react';
import { fmtNum } from '../../utils/format';

/** Skala warna divergen dengan titik tengah 0 (putih). */
export function correlationColor(r: number): string {
  const t = Math.max(-1, Math.min(1, r));
  const neg = [47, 93, 124]; // #2f5d7c
  const pos = [156, 58, 53]; // #9c3a35
  const white = [255, 255, 255];
  const target = t < 0 ? neg : pos;
  const a = Math.abs(t);
  const mix = white.map((w, i) => Math.round(w + (target[i] - w) * a));
  return `rgb(${mix[0]}, ${mix[1]}, ${mix[2]})`;
}

/**
 * Heatmap matriks korelasi. Fitur yang dikeluarkan karena varians nol tetap digambar
 * sebagai baris/kolom berarsir bertanda "tidak terdefinisi"; tidak ada nilai yang dikarang.
 */
export function CorrelationHeatmap({ names, R, undefinedNames = [] }: { names: string[]; R: number[]; undefinedNames?: string[] }) {
  const [hover, setHover] = useState<{ a: string; b: string; r: number | null } | null>(null);
  const all = [...names, ...undefinedNames];
  const p = names.length;
  const n = all.length;
  const cell = n <= 12 ? 40 : n <= 20 ? 26 : 18;
  const showValues = n <= 12;
  const labelW = 64;
  const width = labelW + n * cell;
  const height = labelW + n * cell;

  const value = (i: number, j: number): number | null => (i < p && j < p ? R[i * p + j] : null);

  return (
    <figure className="m-0">
      <div className="overflow-x-auto">
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Heatmap korelasi ${n} fitur`}
          style={{ display: 'block' }}
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" fill="#f1f2ef" />
              <line x1="0" y1="0" x2="0" y2="6" stroke="#c7cac3" strokeWidth="2" />
            </pattern>
          </defs>
          {all.map((name, i) => (
            <g key={`lbl-${name}`}>
              <text
                x={labelW - 6}
                y={labelW + i * cell + cell / 2}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize={11}
                fontFamily="IBM Plex Mono, monospace"
                fill={i >= p ? '#9b2c2c' : '#202520'}
              >
                {name}
              </text>
              <text
                x={labelW + i * cell + cell / 2}
                y={labelW - 6}
                textAnchor="start"
                dominantBaseline="middle"
                fontSize={11}
                fontFamily="IBM Plex Mono, monospace"
                fill={i >= p ? '#9b2c2c' : '#202520'}
                transform={`rotate(-90 ${labelW + i * cell + cell / 2} ${labelW - 6})`}
              >
                {name}
              </text>
            </g>
          ))}
          {all.map((a, i) =>
            all.map((b, j) => {
              const r = value(i, j);
              return (
                <g key={`${i}-${j}`} onMouseEnter={() => setHover({ a, b, r })}>
                  <rect
                    x={labelW + j * cell}
                    y={labelW + i * cell}
                    width={cell}
                    height={cell}
                    fill={r === null ? 'url(#hatch)' : correlationColor(r)}
                    stroke="#ffffff"
                    strokeWidth={0.5}
                  >
                    <title>{r === null ? `${a} × ${b}: tidak terdefinisi (varians nol)` : `${a} × ${b}: r = ${fmtNum(r, 4)}`}</title>
                  </rect>
                  {showValues && r !== null && (
                    <text
                      x={labelW + j * cell + cell / 2}
                      y={labelW + i * cell + cell / 2}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={10}
                      fontFamily="IBM Plex Mono, monospace"
                      fill={Math.abs(r) > 0.55 ? '#fff' : '#202520'}
                      pointerEvents="none"
                    >
                      {fmtNum(r, 2)}
                    </text>
                  )}
                </g>
              );
            }),
          )}
        </svg>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.8rem] text-ink-2">
        <div className="flex items-center gap-2">
          <span className="num">−1</span>
          <span
            aria-hidden="true"
            style={{
              width: 160,
              height: 10,
              borderRadius: 2,
              background: `linear-gradient(to right, ${correlationColor(-1)}, ${correlationColor(-0.5)}, #fff, ${correlationColor(0.5)}, ${correlationColor(1)})`,
              border: '1px solid var(--ml-border)',
            }}
          />
          <span className="num">+1</span>
          <span>(0 = tidak ada hubungan linear)</span>
        </div>
        {undefinedNames.length > 0 && (
          <div className="flex items-center gap-2">
            <svg width="14" height="14" aria-hidden="true">
              <rect width="14" height="14" fill="url(#hatch)" />
            </svg>
            <span>Tidak terdefinisi (varians nol pada sampel)</span>
          </div>
        )}
      </div>
      <p className="num mt-2 mb-0 min-h-[1.4em] text-[0.82rem]" aria-live="polite">
        {hover
          ? hover.r === null
            ? `${hover.a} × ${hover.b}: tidak terdefinisi`
            : `${hover.a} × ${hover.b}: r = ${fmtNum(hover.r, 4)}`
          : 'Arahkan kursor ke sel untuk melihat nilai korelasi.'}
      </p>
    </figure>
  );
}
