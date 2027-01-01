import { useId } from 'react';

interface AtelierLogoProps {
  size?: number;
  className?: string;
}

export function AtelierLogo({ size = 28, className = '' }: AtelierLogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `atelier-bg-${uid}`;
  const sheenGradId = `atelier-sheen-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Atelier logo"
    >
      <defs>
        <linearGradient id={bgGradId} x1="6" y1="4" x2="58" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF6B2B" />
          <stop offset="55%" stopColor="#FF4D00" />
          <stop offset="100%" stopColor="#C83200" />
        </linearGradient>
        <radialGradient
          id={sheenGradId}
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(18 12) rotate(48) scale(46)"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Sculpted Studio Squircle */}
      <rect x="1" y="1" width="62" height="62" rx="16" fill={`url(#${bgGradId})`} />
      <rect x="1" y="1" width="62" height="62" rx="16" fill={`url(#${sheenGradId})`} />
      <rect
        x="1.75"
        y="1.75"
        width="60.5"
        height="60.5"
        rx="15.25"
        stroke="white"
        strokeOpacity="0.24"
        strokeWidth="1.5"
      />

      {/* Subtle Viewfinder Crop Marks */}
      <path
        d="M11 17V11H17M53 47V53H47"
        stroke="white"
        strokeOpacity="0.34"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Architectural Folded-Aperture 'A' — Left Blade */}
      <path d="M32 13L35.8 21L23 49H15L32 13Z" fill="white" />

      {/* Architectural Folded-Aperture 'A' — Right Blade */}
      <path d="M37.7 25L49 49H41L33.4 33L37.7 25Z" fill="white" fillOpacity="0.86" />

      {/* Precision Focal Aperture Dot */}
      <circle cx="32" cy="43.5" r="4" fill="white" />
    </svg>
  );
}