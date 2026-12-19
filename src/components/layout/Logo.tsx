/** Tanda Matrix Lab: matriks 2 × 2 dalam kurung siku, kuadran diagonal mengingatkan pada M1 = (A11 + A22)(B11 + B22). */
export function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden="true" focusable="false">
      <path d="M5 2H2v22h3" fill="none" stroke="#202520" strokeWidth="1.6" />
      <path d="M21 2h3v22h-3" fill="none" stroke="#202520" strokeWidth="1.6" />
      <rect x="6" y="6" width="6" height="6" fill="#365849" />
      <rect x="14" y="6" width="6" height="6" fill="none" stroke="#c7cac3" />
      <rect x="6" y="14" width="6" height="6" fill="none" stroke="#c7cac3" />
      <rect x="14" y="14" width="6" height="6" fill="#b66a38" />
    </svg>
  );
}
