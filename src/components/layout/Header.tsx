import { ROUTES, type RouteId } from '../../hooks/useHashRoute';
import { useAppState } from '../../state/AppState';
import { GROUP } from '../../data/group';
import { fmtInt } from '../../utils/format';
import { Logo } from './Logo';

export function Header({ route }: { route: RouteId }) {
  const { dataset } = useAppState();
  const status =
    dataset.status === 'ready'
      ? `${fmtInt(dataset.rowCount)} transaksi dimuat`
      : dataset.status === 'loading'
        ? `Membaca dataset… ${Math.round(dataset.progress * 100)}%`
        : dataset.status === 'error'
          ? 'Dataset gagal dibaca'
          : 'Dataset belum dimuat';

  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-4 pt-4 pb-3 sm:px-6">
        <a href="#/studi-kasus" className="flex items-center gap-3" style={{ color: 'inherit', textDecoration: 'none' }}>
          <Logo />
          <span>
            <span className="block text-[1.05rem] font-semibold leading-tight">Matrix Lab</span>
            <span className="block text-[0.82rem] leading-tight text-ink-2">
              Analisis Perkalian Matriks pada Data Transaksi Kartu Kredit
            </span>
          </span>
        </a>
        <p className="m-0 text-[0.82rem] leading-tight text-ink-2">
          Kelompok {GROUP.number}, {GROUP.className}
          <br className="hidden sm:block" />
          <span className="sm:hidden">, </span>
          {GROUP.course}
        </p>
      </div>
      <nav aria-label="Navigasi utama" className="mx-auto flex max-w-[1240px] flex-wrap items-end justify-between gap-x-6 px-4 sm:px-6">
        <ul className="m-0 flex list-none gap-1 overflow-x-auto p-0">
          {ROUTES.map((r) => {
            const active = r.id === route;
            return (
              <li key={r.id}>
                <a
                  href={`#/${r.id}`}
                  aria-current={active ? 'page' : undefined}
                  className={`block border-b-2 px-3 py-2 text-[0.92rem] whitespace-nowrap no-underline ${
                    active ? 'border-green font-medium text-ink' : 'border-transparent text-ink-2 hover:text-ink'
                  }`}
                  style={{ textDecoration: 'none' }}
                >
                  {r.label}
                </a>
              </li>
            );
          })}
        </ul>
        <p className="m-0 flex items-center gap-2 py-2 text-[0.82rem] text-ink-2" aria-live="polite">
          <span
            className="ml-swatch"
            style={{
              background:
                dataset.status === 'ready'
                  ? 'var(--ml-green)'
                  : dataset.status === 'error'
                    ? 'var(--ml-danger)'
                    : 'var(--ml-border-strong)',
            }}
          />
          {status}
        </p>
      </nav>
    </header>
  );
}
