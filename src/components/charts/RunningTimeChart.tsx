import { useMemo, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { BenchmarkRow } from '../../benchmark/benchmark';
import { ALGORITHM_LABEL, type AlgorithmId } from '../../types/matrix';
import { fmtInt, fmtMs } from '../../utils/format';

/**
 * Grafik running time (Fitur 5). Setiap seri dibedakan oleh warna, pola garis, DAN bentuk
 * penanda, sehingga tetap terbaca tanpa mengandalkan warna (mis. dicetak hitam putih).
 */
const SERIES: { id: AlgorithmId; color: string; dash?: string; marker: 'circle' | 'square' | 'diamond' }[] = [
  { id: 'standard', color: '#365849', marker: 'circle' },
  { id: 'strassen', color: '#b66a38', dash: '7 4', marker: 'square' },
  { id: 'strassen-hybrid', color: '#686d67', dash: '2 3', marker: 'diamond' },
];

type DotProps = { cx?: number; cy?: number; index?: number; value?: unknown };

function makeDot(marker: 'circle' | 'square' | 'diamond', color: string) {
  function Dot({ cx, cy, index, value }: DotProps) {
    if (cx === undefined || cy === undefined || value === null || value === undefined) return <g key={`e-${index}`} />;
    if (marker === 'square')
      return <rect key={index} x={cx - 3.5} y={cy - 3.5} width={7} height={7} fill="#fff" stroke={color} strokeWidth={1.6} />;
    if (marker === 'diamond')
      return (
        <polygon
          key={index}
          points={`${cx},${cy - 4.5} ${cx + 4.5},${cy} ${cx},${cy + 4.5} ${cx - 4.5},${cy}`}
          fill="#fff"
          stroke={color}
          strokeWidth={1.6}
        />
      );
    return <circle key={index} cx={cx} cy={cy} r={3.5} fill={color} stroke={color} />;
  }
  return Dot;
}

interface TooltipEntry {
  dataKey?: string | number;
  value?: number;
  color?: string;
}

function ChartTooltip({
  active,
  payload,
  label,
  xSymbol,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: number;
  xSymbol: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded border border-line bg-surface px-3 py-2 text-[0.8rem] shadow-sm">
      <p className="num m-0 mb-1 font-medium">
        {xSymbol} = {fmtInt(Number(label))}
      </p>
      {payload.map((p) => (
        <p key={String(p.dataKey)} className="m-0 flex justify-between gap-4">
          <span style={{ color: p.color }}>{ALGORITHM_LABEL[p.dataKey as AlgorithmId]}</span>
          <span className="num">{fmtMs(p.value)} ms</span>
        </p>
      ))}
    </div>
  );
}

export function RunningTimeChart({
  rows,
  title,
  xLabel,
  xSymbol,
  defaultScale = 'linear',
}: {
  rows: BenchmarkRow[];
  title: string;
  xLabel: string;
  xSymbol: string;
  defaultScale?: 'linear' | 'log';
}) {
  const [scale, setScale] = useState<'linear' | 'log'>(defaultScale);
  const present = SERIES.filter((s) => rows.some((r) => r.timings[s.id]));
  const data = useMemo(
    () =>
      [...rows]
        .sort((a, b) => a.x - b.x)
        .map((r) => {
          const point: Record<string, number | null> = { x: r.x };
          for (const s of present) {
            const v = r.timings[s.id]?.median;
            point[s.id] = v !== undefined && (scale === 'linear' || v > 0) ? v : null;
          }
          return point;
        }),
    [rows, present, scale],
  );
  const canLog = rows.length >= 2 && rows.every((r) => r.x > 0);

  return (
    <figure className="m-0">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <figcaption className="h-sub">{title}</figcaption>
        <div className="ml-seg" role="group" aria-label="Skala sumbu">
          <button type="button" aria-pressed={scale === 'linear'} onClick={() => setScale('linear')}>
            Linear
          </button>
          <button type="button" aria-pressed={scale === 'log'} onClick={() => setScale('log')} disabled={!canLog}>
            Log-log
          </button>
        </div>
      </div>
      <div
        className="h-[360px] w-full rounded-md border border-line bg-surface p-2"
        role="img"
        aria-label={`${title}. Sumbu X ${xLabel}, sumbu Y running time dalam milidetik.`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 12, right: 20, bottom: 28, left: 16 }}>
            <CartesianGrid stroke="#eceee9" vertical={false} />
            <XAxis
              dataKey="x"
              type="number"
              scale={scale === 'log' ? 'log' : 'linear'}
              domain={scale === 'log' ? ['dataMin', 'dataMax'] : [0, 'dataMax']}
              allowDataOverflow
              ticks={scale === 'log' ? data.map((d) => d.x as number) : undefined}
              tickFormatter={(v: number) => fmtInt(v)}
              tick={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 11, fill: '#686d67' }}
              stroke="#c7cac3"
              label={{ value: xLabel, position: 'insideBottom', offset: -16, fill: '#202520', fontSize: 12 }}
            />
            <YAxis
              type="number"
              scale={scale === 'log' ? 'log' : 'linear'}
              domain={scale === 'log' ? ['auto', 'auto'] : [0, 'auto']}
              allowDataOverflow
              tickFormatter={(v: number) => fmtMs(v)}
              tick={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 11, fill: '#686d67' }}
              stroke="#c7cac3"
              width={72}
              label={{
                value: 'Running time (ms)',
                angle: -90,
                position: 'insideLeft',
                offset: 4,
                fill: '#202520',
                fontSize: 12,
                style: { textAnchor: 'middle' },
              }}
            />
            <Tooltip content={<ChartTooltip xSymbol={xSymbol} />} />
            <Legend
              verticalAlign="top"
              align="left"
              height={28}
              wrapperStyle={{ fontSize: 12 }}
              formatter={(v: string) => ALGORITHM_LABEL[v as AlgorithmId]}
            />
            {present.map((s) => (
              <Line
                key={s.id}
                dataKey={s.id}
                name={s.id}
                type="linear"
                stroke={s.color}
                strokeWidth={1.8}
                strokeDasharray={s.dash}
                dot={makeDot(s.marker, s.color)}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
                connectNulls
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="ml-hint mt-1 mb-0">
        Nilai yang digambar adalah median running time per eksekusi dari data pengujian aktual. Skala log-log menampilkan pertumbuhan
        sebagai garis lurus dengan kemiringan ≈ eksponen.
      </p>
    </figure>
  );
}
