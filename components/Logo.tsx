/** Two notes on a staff, a minor third apart: the shape of every Intone melody. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      {[8, 13, 18, 23, 28].map((y) => <line key={y} x1="1" x2="31" y1={y} y2={y} stroke="#16181d" strokeWidth="1.2" />)}
      <ellipse cx="10" cy="20.5" rx="4" ry="3" fill="#23408e" transform="rotate(-20 10 20.5)" />
      <ellipse cx="22" cy="13" rx="4" ry="3" fill="#a3195b" transform="rotate(-20 22 13)" />
    </svg>
  );
}
