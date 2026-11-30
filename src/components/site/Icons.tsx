import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 24, children, ...rest }: IconProps & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {children}
    </svg>
  );
}

/** Brand mark: a house whose doorway is a price tag hole. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--brand)" />
      <path d="M8 15.2 16 8.5l8 6.7V24a1 1 0 0 1-1 1h-4.5v-5.2a2.5 2.5 0 0 0-5 0V25H9a1 1 0 0 1-1-1z" fill="#fff" />
      <circle cx="16" cy="15.4" r="1.6" fill="var(--brand)" />
    </svg>
  );
}

export const IconTrain = (p: IconProps) => (
  <Svg {...p}>
    <rect x="5" y="3" width="14" height="14" rx="3" />
    <path d="M5 10h14M9 21l1.5-4M15 21l-1.5-4" />
    <circle cx="9" cy="13.5" r=".8" fill="currentColor" />
    <circle cx="15" cy="13.5" r=".8" fill="currentColor" />
  </Svg>
);

export const IconLandmark = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 9.5 12 4l9 5.5M4.5 20h15M6 10.5v7M10 10.5v7M14 10.5v7M18 10.5v7" />
  </Svg>
);

export const IconCar = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 16.5V12l2-5.2A1.5 1.5 0 0 1 7.4 6h9.2a1.5 1.5 0 0 1 1.4.8L20 12v4.5" />
    <path d="M3 12h18v4.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
    <path d="M6 17.5V19M18 17.5V19" />
    <circle cx="7.5" cy="14.5" r=".8" fill="currentColor" />
    <circle cx="16.5" cy="14.5" r=".8" fill="currentColor" />
  </Svg>
);

export const IconShield = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3 5 6v5.5c0 4.2 3 7.8 7 9.5 4-1.7 7-5.3 7-9.5V6z" />
    <path d="m9 12 2 2 4-4" />
  </Svg>
);

export const IconBox = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3.5 8 12 4l8.5 4v8L12 20l-8.5-4z" />
    <path d="M3.5 8 12 12l8.5-4M12 12v8" />
  </Svg>
);

export const IconBasket = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 10h16l-1.6 8.4a2 2 0 0 1-2 1.6H7.6a2 2 0 0 1-2-1.6z" />
    <path d="m8 10 3-6M16 10l-3-6M9.5 14v2.5M14.5 14v2.5" />
  </Svg>
);

export const IconHome = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 11 12 4l8 7v8.5a.5.5 0 0 1-.5.5H15v-5.5h-6V20H4.5a.5.5 0 0 1-.5-.5z" />
  </Svg>
);

export const IconPin = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </Svg>
);

export const IconBriefcase = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="7" width="18" height="13" rx="2" />
    <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18" />
  </Svg>
);

export const IconArrowRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Svg>
);

export const IconCompare = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 7h11M11 3l4 4-4 4M20 17H9M13 13l-4 4 4 4" />
  </Svg>
);

export const IconChart = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 20V4M4 20h16" />
    <rect x="7.5" y="11" width="3" height="6" rx=".5" />
    <rect x="12.5" y="7" width="3" height="10" rx=".5" />
    <rect x="17.5" y="13" width="2" height="4" rx=".5" />
  </Svg>
);

export const IconInfo = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5.5M12 7.6v.1" />
  </Svg>
);

export const IconSpark = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3.5 13.8 9a1 1 0 0 0 .7.7L20 11.5l-5.5 1.8a1 1 0 0 0-.7.7L12 19.5 10.2 14a1 1 0 0 0-.7-.7L4 11.5 9.5 9.7a1 1 0 0 0 .7-.7z" />
  </Svg>
);
