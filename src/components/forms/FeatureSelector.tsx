import { NUMERIC_FEATURES, PCA_COLUMNS } from '../../data/columns';

export function FeatureSelector({
  value,
  onChange,
  includeClass,
  onIncludeClass,
  allowClass = true,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  includeClass: boolean;
  onIncludeClass: (v: boolean) => void;
  allowClass?: boolean;
}) {
  const toggle = (f: string) => {
    const next = value.includes(f) ? value.filter((v) => v !== f) : [...value, f];
    onChange(NUMERIC_FEATURES.filter((n) => next.includes(n)));
  };
  const presets: { label: string; features: string[] }[] = [
    { label: 'Semua (30)', features: NUMERIC_FEATURES },
    { label: 'Time, Amount, V1–V5', features: ['Time', 'V1', 'V2', 'V3', 'V4', 'V5', 'Amount'] },
    { label: 'Time dan Amount', features: ['Time', 'Amount'] },
  ];
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="ml-label">Pilih fitur (p = {value.length + (allowClass && includeClass ? 1 : 0)})</legend>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {presets.map((p) => (
          <button key={p.label} type="button" className="ml-btn ml-btn-sm" onClick={() => onChange(p.features)}>
            {p.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(68px,1fr))] gap-x-2 gap-y-1">
        {['Time', ...PCA_COLUMNS, 'Amount'].map((f) => (
          <label key={f} className="flex items-center gap-1.5 text-[0.84rem]">
            <input type="checkbox" checked={value.includes(f)} onChange={() => toggle(f)} className="accent-[#365849]" />
            <span className="num">{f}</span>
          </label>
        ))}
      </div>
      {allowClass && (
        <label className="mt-3 flex items-start gap-2 text-[0.84rem]">
          <input
            type="checkbox"
            checked={includeClass}
            onChange={(e) => onIncludeClass(e.target.checked)}
            className="mt-1 accent-[#365849]"
          />
          <span>
            Sertakan <span className="num">Class</span> sebagai variabel kategori (0 = normal, 1 = fraud) dalam korelasi eksploratif.
            <span className="block text-ink-2">
              Class tidak pernah ikut otomatis dan tidak dipakai pada transformasi fitur. Korelasi dengan Class adalah korelasi
              titik-biserial, bukan bukti sebab-akibat.
            </span>
          </span>
        </label>
      )}
    </fieldset>
  );
}
