import type { ReactNode } from 'react';
import type { IconName } from '../core/types';

interface IconProps {
  name: IconName;
  size?: number;
}

const PATHS: Record<IconName, ReactNode> = {
  home: (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5" />
      <path d="M9.5 21v-6.5h5V21" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <path d="M3 10h18" />
      <circle cx="16.5" cy="14.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  cart: (
    <>
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="17.5" cy="20" r="1.5" />
      <path d="M3 4h2.5l2.2 11.2a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.45-1.15L21 8H6.5" />
    </>
  ),
  checkSquare: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
      <path d="m8.2 12.2 2.6 2.6 5-5.3" />
    </>
  ),
  bubbles: (
    <>
      <circle cx="9" cy="14" r="5" />
      <circle cx="16.5" cy="8.5" r="3.5" />
      <circle cx="17.5" cy="16.5" r="2.2" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M8 3v4" />
      <path d="M16 3v4" />
      <path d="M3.5 10h17" />
      <path d="M8 14h2" />
      <path d="M14 14h2" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16" />
      <path d="M9.5 7V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V7" />
      <path d="M6.5 7l1 12.5a1.5 1.5 0 0 0 1.5 1.5h6a1.5 1.5 0 0 0 1.5-1.5L17.5 7" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11" />
      <path d="m7.5 11 4.5 4.5 4.5-4.5" />
      <path d="M4 19.5h16" />
    </>
  ),
  upload: (
    <>
      <path d="M12 15V4" />
      <path d="m7.5 8.5 4.5-4.5 4.5 4.5" />
      <path d="M4 19.5h16" />
    </>
  ),
  chevronLeft: <path d="m15 6-6 6 6 6" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  refresh: (
    <>
      <path d="M20 11a8 8 0 1 0 2 5.3" />
      <path d="M20 4v7h-7" />
    </>
  ),
  sparkles: (
    <>
      <path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8Z" />
      <path d="M19 16.5 19.9 19 22 19.9l-2.1.9L19 23l-.9-2.2-2.1-.9 2.1-.9Z" />
    </>
  ),
  cloudSun: (
    <>
      <path d="M12 3v2" />
      <path d="m5.6 5.6 1.4 1.4" />
      <path d="M18.4 5.6 17 7" />
      <path d="M16 12a4 4 0 0 0-7.5-1.9" />
      <path d="M7.5 19h9a3.5 3.5 0 0 0 .4-6.98 4.5 4.5 0 0 0-8.6-1.1A3.5 3.5 0 0 0 7.5 19Z" />
    </>
  ),
  piggyBank: (
    <>
      <path d="M19 10c0-3.2-3.1-5.5-7-5.5S5 6.8 5 10c0 1.7.8 3.2 2.2 4.2L7 19h3l.8-2h2.4L14 19h3l-.2-4.4c1.3-.7 2.2-1.8 2.2-3.1h1.5a1 1 0 0 0 1-1v-1a1 1 0 0 0-1-1H19Z" />
      <path d="M10 8h4" />
      <circle cx="15.5" cy="10.5" r="0.8" fill="currentColor" stroke="none" />
    </>
  ),
  chess: (
    <>
      <path d="M7 20h10" />
      <path d="M8.5 17h7l-.9-6h-5.2l-.9 6Z" />
      <path d="M8 11h8V6h-2v2h-1.2V6h-1.6v2H10V6H8v5Z" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
    </>
  ),
  bell: (
    <>
      <path d="M6.5 16.5h11l-1.3-2.2V10a4.2 4.2 0 1 0-8.4 0v4.3l-1.3 2.2Z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </>
  ),
  jar: (
    <>
      <ellipse cx="12" cy="5.5" rx="4.5" ry="1.5" />
      <path d="M8 6.5C5.2 8.2 4 10.9 4 13.8c0 3 1.9 5.5 4.5 6.4h7c2.6-.9 4.5-3.4 4.5-6.4 0-2.9-1.2-5.6-4-7.3" />
      <path d="M8.5 15.5 10.5 14l1.8 1.6-1.5 1.8Z" />
      <path d="M13.2 12.8 15.3 12l.9 2.1-2 .7Z" />
    </>
  ),
  scale: (
    <>
      <path d="M12 3v17.5" />
      <path d="M8 20.5h8" />
      <path d="m4 7 16-1.5" />
      <path d="m5 7-2.5 6.5a2.8 2.8 0 0 0 5 0Z" />
      <path d="m19 5.6-2.5 6.4a2.8 2.8 0 0 0 5 0Z" />
    </>
  ),
  gift: (
    <>
      <rect x="4" y="11" width="16" height="9.5" rx="1.5" />
      <rect x="3" y="7.5" width="18" height="3.8" rx="1" />
      <path d="M12 7.5v13" />
      <path d="M12 7.5C10 3 6 3.5 7 6.2c.4 1 2.6 1.3 5 1.3Z" />
      <path d="M12 7.5c2-4.5 6-4 5-1.3-.4 1-2.6 1.3-5 1.3Z" />
    </>
  ),
  note: (
    <>
      <path d="M5 4h14v11l-5 5H5Z" />
      <path d="M14 20v-5h5" />
      <path d="M8.5 8.5h7" />
      <path d="M8.5 12h4" />
    </>
  ),
  heart: <path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20Z" />,
  star: <path d="M12 3.5l2.7 5.5 6 .9-4.35 4.25 1 6L12 17.3l-5.35 2.85 1-6L3.3 9.9l6-.9Z" />,
  barn: (
    <>
      <path d="M3 11.5 6.5 6 12 3l5.5 3 3.5 5.5" />
      <path d="M5 10v11h14V10" />
      <path d="M9 21v-7h6v7M9 14l6 7M15 14l-6 7" />
    </>
  ),
  pencil: (
    <>
      <path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8 18.5Z" />
      <path d="m14.5 6 3.5 3.5" />
    </>
  ),
  undo: (
    <>
      <path d="M4 9h10a6 6 0 0 1 0 12h-4" />
      <path d="M8 5 4 9l4 4" />
    </>
  ),
  close: (
    <>
      <path d="m6 6 12 12" />
      <path d="M18 6 6 18" />
    </>
  ),
  chevronDown: <path d="m6 9 6 6 6-6" />,
};

export function Icon({ name, size = 19 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}
