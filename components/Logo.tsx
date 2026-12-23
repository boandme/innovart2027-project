export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#0f766e" />
      <rect x="6" y="18" width="7" height="5" rx="2.5" fill="#cfe9e5" />
      <rect x="15" y="10" width="7" height="5" rx="2.5" fill="#f4a48f" />
      <path d="M5 21 C 10 21, 12 12, 18 12 S 24 18, 27 17" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}
