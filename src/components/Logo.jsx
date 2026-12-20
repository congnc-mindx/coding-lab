// Monogram "C_" — chữ C của Công và con trỏ dòng lệnh.
export default function Logo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="14" fill="#16181D" />
      <path d="M39 22.5a12 12 0 1 0 0 19" fill="none" stroke="#fff" strokeWidth="6.5" strokeLinecap="round" />
      <rect x="40" y="40" width="12" height="5.5" rx="1.5" fill="#E8590C">
        <animate attributeName="opacity" values="1;0;1" dur="1.2s" repeatCount="indefinite" />
      </rect>
    </svg>
  );
}
