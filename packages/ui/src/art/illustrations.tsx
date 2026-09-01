import * as React from 'react';

type SvgProps = React.SVGProps<SVGSVGElement>;

/* ============================================================================
   Logo — Edoko Foods cloche mark
   ============================================================================ */
export function LogoMark({ className, ...props }: SvgProps) {
  /* Gradient id must be unique per instance: duplicate ids resolve to the first
     match in the document, and if that copy sits in a display:none subtree
     (e.g. a hidden mobile drawer) the fill silently fails everywhere. */
  const gradientId = React.useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden {...props}>
      <rect width="48" height="48" rx="13" fill={`url(#${gradientId})`} />
      {/* serving cloche */}
      <path
        d="M11 31c0-7.7 5.8-13 13-13s13 5.3 13 13H11Z"
        fill="#FFFFFF"
        fillOpacity="0.96"
      />
      <rect x="9" y="31" width="30" height="3.6" rx="1.8" fill="#FFFFFF" fillOpacity="0.96" />
      <circle cx="24" cy="14.5" r="2.6" fill="#FFD27A" />
      {/* steam */}
      <path
        d="M24 11.2c1.6-1.4 1.6-3 0-4.4"
        stroke="#FFFFFF"
        strokeOpacity="0.55"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient id={gradientId} x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#D2592A" />
          <stop offset="1" stopColor="#A23413" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function Logo({
  className,
  textClassName,
  showText = true,
}: {
  className?: string;
  textClassName?: string;
  showText?: boolean;
}) {
  return (
    <span className={'inline-flex items-center gap-2.5 ' + (className ?? '')}>
      <LogoMark className="h-9 w-9 shrink-0" />
      {showText && (
        <span
          className={
            'font-display text-xl font-semibold leading-none tracking-tight ' + (textClassName ?? '')
          }
        >
          Edoko Foods
        </span>
      )}
    </span>
  );
}
