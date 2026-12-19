import { useId } from 'react';

export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  hint,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  hint?: string;
  step?: number;
}) {
  const id = useId();
  const invalid = !Number.isFinite(value) || value < min || value > max || (step === 1 && !Number.isInteger(value));
  return (
    <div>
      <label className="ml-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type="number"
        className="ml-input num w-full"
        value={Number.isFinite(value) ? value : ''}
        min={min}
        max={max}
        step={step}
        aria-invalid={invalid ? 'true' : 'false'}
        onChange={(e) => onChange(e.target.value === '' ? Number.NaN : Number(e.target.value))}
      />
      <p className={`mt-1 mb-0 text-[0.8rem] ${invalid ? 'text-danger' : 'text-ink-2'}`}>
        {invalid ? `Masukkan nilai ${min}–${max}.` : hint}
      </p>
    </div>
  );
}
