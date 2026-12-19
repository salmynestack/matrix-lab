import type { ReactNode } from 'react';

/** Bagian halaman: judul + isi, dipisahkan garis horizontal (bukan kartu). */
export function Section({
  id,
  title,
  description,
  actions,
  children,
}: {
  id?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="ml-section" aria-labelledby={id ? `${id}-title` : undefined}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-[72ch]">
          <h2 id={id ? `${id}-title` : undefined} className="h-section">
            {title}
          </h2>
          {description && <div className="mt-1 text-[0.9rem] text-ink-2">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="rounded-md border border-dashed border-line-strong px-4 py-6 text-[0.9rem] text-ink-2">{children}</div>;
}

export function Callout({ tone = 'note', children }: { tone?: 'note' | 'warn' | 'error'; children: ReactNode }) {
  const styles =
    tone === 'error'
      ? 'border-danger bg-danger-soft text-ink'
      : tone === 'warn'
        ? 'border-copper bg-copper-soft text-ink'
        : 'border-line-strong bg-surface text-ink';
  return (
    <div
      role={tone === 'error' ? 'alert' : undefined}
      className={`border-l-[3px] px-4 py-3 text-[0.88rem] ${styles}`}
      style={{ borderRadius: 4 }}
    >
      {children}
    </div>
  );
}
