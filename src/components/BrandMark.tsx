interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Official AKKEDHA Brand Mark from Akkedha-Brand-Guidelines.pdf:
 * #00A651 rounded square, white speech bubble with checkmark,
 * and #E30613 top-right Tunisian crescent & star badge.
 */
export function BrandMark({ size = 44, className = '' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="AKKEDHA أكدها"
    >
      <rect x="4" y="8" width="68" height="68" rx="18" fill="#00A651" />
      <path
        d="M38 22C25.85 22 16 30.6 16 41.2C16 46.15 18.15 50.65 21.7 54.05L19.5 62.5L28.7 58.3C31.6 59.65 34.75 60.4 38 60.4C50.15 60.4 60 51.8 60 41.2C60 30.6 50.15 22 38 22Z"
        stroke="#FFFFFF"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M29.5 41.5L35.2 47.2L47 35.4"
        stroke="#FFFFFF"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Top-right Tunisian flag badge */}
      <rect x="52" y="4" width="24" height="16" rx="4" fill="#E30613" />
      <circle cx="64" cy="12" r="4.8" fill="#FFFFFF" />
      <circle cx="65" cy="12" r="3.4" fill="#E30613" />
      <circle cx="65.7" cy="12" r="1.4" fill="#FFFFFF" />
    </svg>
  );
}
