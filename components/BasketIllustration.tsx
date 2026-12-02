export function BasketIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 140" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="basketBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2FA173" />
          <stop offset="1" stopColor="#1B7B55" />
        </linearGradient>
        <linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9FDC9B" />
          <stop offset="1" stopColor="#5FBE79" />
        </linearGradient>
      </defs>

      {/* 麵包 / 法包 */}
      <g transform="rotate(-18 62 42)">
        <rect x="38" y="28" width="46" height="17" rx="8.5" fill="#F2C879" />
        <path d="M46 31.5v9M54 31.5v9M62 31.5v9M70 31.5v9" stroke="#D9A64F" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* 牛奶 */}
      <g>
        <path d="M92 22h15v30H92z" fill="#FDFBF4" />
        <path d="M92 22l7.5-8.5 7.5 8.5z" fill="#EFE7D5" />
        <rect x="92" y="34" width="15" height="11" fill="#7FBFE8" />
        <path d="M95 40.5c2-2.6 4-2.6 6 0" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </g>

      {/* 紅蘿蔔 */}
      <g transform="rotate(14 44 68)">
        <path d="M40 58l9 2-7 20-5-16z" fill="#F4914B" />
        <path d="M49 60l6-9M49 60l-1-11M49 60l9-4" stroke="#67B96C" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* 葉菜 */}
      <g>
        <path d="M64 58c-10-4-14-13-11-21 8 1 15 7 17 16z" fill="url(#leaf)" />
        <path d="M66 58c9-5 12-15 8-22-8 2-14 9-15 18z" fill="#78C88A" />
        <path d="M66 70V55" stroke="#4E9E68" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* 番茄 */}
      <circle cx="112" cy="62" r="12" fill="#E7564C" />
      <path d="M112 50l-4-5 4 2 3-3 1 6z" fill="#5DAE64" />
      <ellipse cx="107.5" cy="57" rx="3" ry="2" fill="#fff" opacity="0.35" />

      {/* 橙 */}
      <circle cx="128" cy="78" r="8.5" fill="#F0A63C" />
      <circle cx="125.5" cy="75.5" r="2.4" fill="#fff" opacity="0.3" />

      {/* 籃 */}
      <g>
        <path d="M28 66h104l-10 56a8 8 0 0 1-8 7H46a8 8 0 0 1-8-7z" fill="url(#basketBody)" />
        <path d="M32 78h96M34 92h92M37 106h86M40 118h80" stroke="#0F6845" strokeWidth="2.4" opacity="0.55" strokeLinecap="round" />
        <path d="M56 66 70 95M78 66l6 29M100 66l-6 29M120 66l-12 29" stroke="#146C48" strokeWidth="2.2" opacity="0.5" strokeLinecap="round" />
        <rect x="24" y="60" width="112" height="12" rx="6" fill="#2FA173" />
        <rect x="24" y="60" width="112" height="6" rx="3" fill="#4BC08C" opacity="0.6" />
      </g>
    </svg>
  );
}
