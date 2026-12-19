import { useId, useState } from 'react';
import { fmtInt } from '../../utils/format';

/**
 * Pemilihan beberapa ukuran masukan untuk benchmarking: ukuran preset (toggle) dan ukuran kustom.
 */
export function SizeSelector({
  label,
  symbol,
  presets,
  value,
  onChange,
  min,
  max,
  hint,
}: {
  label: string;
  symbol: string;
  presets: number[];
  value: number[];
  onChange: (v: number[]) => void;
  min: number;
  max: number;
  hint?: string;
}) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const id = useId();
  const all = Array.from(new Set([...presets, ...value])).sort((a, b) => a - b);

  const toggle = (n: number) => {
    onChange(value.includes(n) ? value.filter((v) => v !== n) : [...value, n].sort((a, b) => a - b));
  };

  const addCustom = () => {
    const parts = draft
      .split(/[,;\s]+/)
      .map((s) => s.replace(/\./g, ''))
      .filter(Boolean);
    const nums: number[] = [];
    for (const p of parts) {
      const n = Number(p);
      if (!Number.isInteger(n) || n < min || n > max) {
        setError(`${symbol} = ${p} di luar rentang ${fmtInt(min)}–${fmtInt(max)}.`);
        return;
      }
      nums.push(n);
    }
    setError(null);
    setDraft('');
    onChange(Array.from(new Set([...value, ...nums])).sort((a, b) => a - b));
  };

  return (
    <div>
      <span className="ml-label" id={`${id}-label`}>
        {label}
      </span>
      <div className="flex flex-wrap gap-1.5" role="group" aria-labelledby={`${id}-label`}>
        {all.map((n) => (
          <button key={n} type="button" className="ml-chip" aria-pressed={value.includes(n)} onClick={() => toggle(n)}>
            {fmtInt(n)}
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input
          className="ml-input num w-full"
          inputMode="numeric"
          placeholder={`Tambah ${symbol}, mis. 48, 96`}
          value={draft}
          aria-label={`Tambah ukuran ${symbol}`}
          aria-invalid={error ? 'true' : 'false'}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addCustom();
            }
          }}
        />
        <button type="button" className="ml-btn ml-btn-sm" onClick={addCustom} disabled={!draft.trim()}>
          Tambah
        </button>
      </div>
      {error ? (
        <p className="mt-1 mb-0 text-[0.8rem] text-danger" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="ml-hint mt-1 mb-0">{hint}</p>
      )}
      <p className="ml-hint mt-1 mb-0">
        {value.length} ukuran dipilih{value.length > 0 ? `: ${value.map(fmtInt).join(', ')}` : ''}
      </p>
    </div>
  );
}
