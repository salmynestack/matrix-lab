import { GROUP } from '../../data/group';

export function Footer() {
  return (
    <footer className="mt-12 border-t border-line">
      <div className="mx-auto grid max-w-[1240px] gap-2 px-4 py-6 text-[0.82rem] text-ink-2 sm:px-6 md:grid-cols-[1fr_auto]">
        <p className="m-0">
          Tugas Besar {GROUP.course}, {GROUP.semester}. Kelompok {GROUP.number}, kelas {GROUP.className}, kode dosen {GROUP.lecturerCode}.
        </p>
        <ul className="m-0 flex list-none flex-wrap gap-x-5 p-0">
          {GROUP.members.map((m) => (
            <li key={m.nim}>
              {m.name} <span className="num">{m.nim}</span>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
