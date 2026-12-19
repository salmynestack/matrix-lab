import type { AlgorithmChoice } from '../../benchmark/benchmark';

const OPTIONS: { value: AlgorithmChoice; label: string; detail: string; color: string }[] = [
  {
    value: 'standard',
    label: 'Iteratif — Standard Matrix Multiplication',
    detail: 'Tiga perulangan bersarang, Θ(n³)',
    color: 'var(--ml-green)',
  },
  {
    value: 'strassen',
    label: 'Rekursif — Strassen Matrix Multiplication',
    detail: 'Divide & Conquer, 7 perkalian rekursif, Θ(n^log₂7)',
    color: 'var(--ml-copper)',
  },
  { value: 'both', label: 'Bandingkan keduanya', detail: 'Dijalankan bergantian pada masukan yang identik', color: 'var(--ml-text)' },
];

export function AlgorithmSelect({ value, onChange }: { value: AlgorithmChoice; onChange: (v: AlgorithmChoice) => void }) {
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="ml-label">Pilih algoritma</legend>
      <div className="grid gap-1.5">
        {OPTIONS.map((o) => (
          <label
            key={o.value}
            className={`flex cursor-pointer items-start gap-2.5 rounded-md border px-3 py-2 ${
              value === o.value ? 'border-ink bg-surface' : 'border-line bg-surface hover:border-line-strong'
            }`}
          >
            <input
              type="radio"
              name="algorithm"
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="mt-1 accent-[#365849]"
            />
            <span>
              <span className="flex items-center gap-2 text-[0.9rem] font-medium">
                <span className="ml-swatch" style={{ background: o.color }} />
                {o.label}
              </span>
              <span className="block text-[0.8rem] text-ink-2">{o.detail}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
