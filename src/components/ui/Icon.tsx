import type { ReactNode } from "react";

export type IconName =
  | "arrow"
  | "calendar"
  | "chat"
  | "check"
  | "close"
  | "food"
  | "history"
  | "layers"
  | "leaf"
  | "map"
  | "menu"
  | "minus"
  | "plus"
  | "route"
  | "send"
  | "spark"
  | "walk"
  | "wand";

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  const paths: Record<IconName, ReactNode> = {
    arrow: (
      <>
        <path d="M5 12h14M13 6l6 6-6 6" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    chat: (
      <>
        <path d="M20 15a4 4 0 0 1-4 4H8l-5 3 1.6-4.6A7 7 0 0 1 3 13V8a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4Z" />
        <path d="M8 10h.01M12 10h.01M16 10h.01" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    food: (
      <>
        <path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 2-3 5-3 8h5V3h-2ZM17 11v10" />
      </>
    ),
    history: (
      <>
        <path d="M3 21h18M5 18h14M6 9v9M10 9v9M14 9v9M18 9v9M4 9h16L12 3Z" />
      </>
    ),
    layers: (
      <>
        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
        <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
      </>
    ),
    leaf: (
      <>
        <path d="M20 4C10 4 5 9 5 16c0 2 1 4 3 5 1-8 5-12 12-17Z" />
        <path d="M5 20c3-5 7-8 12-11" />
      </>
    ),
    map: (
      <>
        <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" />
        <path d="M9 3v15M15 6v15" />
      </>
    ),
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    minus: <path d="M5 12h14" />,
    plus: <path d="M12 5v14M5 12h14" />,
    route: (
      <>
        <circle cx="6" cy="18" r="2" />
        <circle cx="18" cy="6" r="2" />
        <path d="M8 18h3a3 3 0 0 0 3-3V9a3 3 0 0 1 3-3" />
      </>
    ),
    send: (
      <>
        <path d="m22 2-7 20-4-9-9-4Z" />
        <path d="M22 2 11 13" />
      </>
    ),
    spark: (
      <>
        <path d="m12 3 1.3 4.7L18 9l-4.7 1.3L12 15l-1.3-4.7L6 9l4.7-1.3L12 3Z" />
        <path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z" />
      </>
    ),
    walk: (
      <>
        <circle cx="13" cy="4" r="2" />
        <path d="m10 22 2-7-3-3 2-5 4 3 4 1M12 15l4 3 1 4M9 12l-4 3" />
      </>
    ),
    wand: (
      <>
        <path d="m15 4 5 5L8 21l-5-5L15 4Z" />
        <path d="m6 4 .5-2L7 4l2 .5-2 .5-.5 2L6 5l-2-.5L6 4ZM19 16l.5-2 .5 2 2 .5-2 .5-.5 2-.5-2-2-.5 2-.5Z" />
      </>
    ),
  };
  return <svg {...common}>{paths[name]}</svg>;
}
