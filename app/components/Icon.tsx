import type { ReactNode } from "react";

const artwork = {
  bottle: <><rect x="9" y="2" width="6" height="3" rx="1" /><path d="M10 5v3c0 1-3 2-3 5v7a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-7c0-3-3-4-3-5V5" /><path d="M7 13h10M7 18h10M10 9h4" /></>,
  recycle: <><path d="m7 7 3-5 3 5M10 2l4 7M17 8l5 1-2 5M22 9l-6 3M17 19l-3 3-3-4M14 22l-1-7M6 18H3l-2-4 3-5M1 14h6" /></>,
  truck: <><path d="M3 5h11v12H3zM14 9h4l3 4v4h-7M14 13h7" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></>,
  bag: <><path d="M5 7h14l1 14H4L5 7Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
  dashboard: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  history: <><path d="M3 11a9 9 0 1 1 2.6 7M3 4v7h7M12 7v5l3 2" /></>,
  users: <><circle cx="9" cy="7" r="3" /><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M21 21v-3a6 6 0 0 0-4-5.6" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18M8 15h2M14 15h2M8 18h2" /></>,
  chart: <><path d="M3 3v18h18M7 16v-5M12 16V7M17 16v-8" /></>,
  shield: <><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" /><path d="m8 12 3 3 5-6" /></>,
  file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6ZM14 2v6h6M8 13h8M8 17h5" /></>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" /></>,
  print: <><path d="M6 9V3h12v6M6 18H3v-8h18v8h-3M6 14h12v7H6zM17 11h.01" /></>,
  edit: <><path d="m16 3 5 5L9 20l-6 1 1-6L16 3ZM13 6l5 5" /></>,
  trash: <><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  check: <path d="m5 12 4 4L19 6" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  "arrow-left": <path d="M20 12H4m7-7-7 7 7 7" />,
  "arrow-right": <path d="M4 12h16m-7-7 7 7-7 7" />,
  "chevron-right": <path d="m9 5 7 7-7 7" />,
  refresh: <><path d="M20 8a8 8 0 0 0-14-3L3 8M3 3v5h5M4 16a8 8 0 0 0 14 3l3-3M16 16h5v5" /></>,
  logout: <><path d="M10 4H4v16h6M9 12h12m-5-5 5 5-5 5" /></>,
  lock: <><rect x="4" y="10" width="16" height="12" rx="2" /><path d="M8 10V6a4 4 0 0 1 8 0v4M12 15v2" /></>,
  eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7h.01" /></>,
  warning: <><path d="m12 3 10 18H2L12 3ZM12 9v5M12 18h.01" /></>,
  search: <><circle cx="10.5" cy="10.5" r="7.5" /><path d="m16 16 5 5" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  "credit-card": <><rect x="2" y="4" width="20" height="16" rx="3" /><path d="M2 9h20M6 15h4" /></>,
  mail: <><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m2 5 10 8L22 5" /></>,
  desktop: <><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" /></>,
  smartphone: <><rect x="6" y="2" width="12" height="20" rx="2" /><path d="M10 5h4M12 18h.01" /></>,
  tablet: <><rect x="3" y="2" width="18" height="20" rx="2" /><path d="M12 18h.01" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a17 17 0 0 1 0 18 17 17 0 0 1 0-18Z" /></>,
  settings: <><path d="m9 3-1 3-3 1-2 5 2 5 3 1 1 3h6l1-3 3-1 2-5-2-5-3-1-1-3H9Z" /><circle cx="12" cy="12" r="3" /></>,
  "external-link": <><path d="M15 3h6v6M10 14 21 3M10 3H3v18h18v-7" /></>,
  save: <><path d="M19 21H5a2 2 0 0 1-2-2V3h14l4 4v12a2 2 0 0 1-2 2ZM7 3v6h9V3M7 21v-8h10v8" /></>,
  clipboard: <><path d="M9 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-4" /><rect x="8" y="2" width="8" height="5" rx="1.5" /><path d="M8 12h8M8 16h5" /></>,
  layers: <><path d="m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5" /></>,
  "map-pin": <><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="3" /></>,
  activity: <path d="M2 12h5l3-9 4 18 3-9h5" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof artwork;

export default function Icon({ name, size = 20, className = "", strokeWidth = 2 }: {
  name: IconName;
  size?: number;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false" className={`bw-icon ${className}`}>
      {artwork[name]}
    </svg>
  );
}
