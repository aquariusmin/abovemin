/** Recharts needs literal colours: these mirror the light tokens in `globals.css` — move them together. */
export const LAB_SURFACE = "#f1f0f5";  /* --surface, the chart surface */
export const LAB_GRID = "#e1dfe8";     /* recessive: 1.16:1 off the surface */
export const LAB_BORDER = "#dedde6";   /* --border */
export const LAB_PLANE = "#f8f8fa";    /* --background, the paper canvas */

export const LAB_INK = {
  primary: "#262a35",    /* 12.6:1 on the surface — console-specific */
  secondary: "#2c303c",  /* 11.6:1 — mirrors --ink-body */
  muted: "#535868",      /*  6.2:1 — mirrors --slate */
} as const;

/** Only where colour MEANS good/bad, always beside a label. Status colours are their own set, not the site palette. */
export const LAB_STATUS = {
  good: "#386641",      /* status green (no longer --forest) 5.97:1 */
  warning: "#8a6410",   /*           4.80:1 */
  serious: "#a85222",   /*           4.82:1 */
  critical: "#bc4749",  /* status red (no longer --brick) 4.54:1 */
} as const;

/** Fixed order is a colour-blind safety choice (forest/teal non-adjacent); the palette stops, never cycles. */
export const LAB_SERIES = [
  "#146a2d", // forest   L 0.46
  "#2086cd", // sky      L 0.60
  "#b53715", // brick    L 0.52
  "#0798a4", // teal     L 0.62
] as const;

export const LAB_TOOLTIP = {
  backgroundColor: LAB_SURFACE,
  border: `1px solid ${LAB_BORDER}`,
  color: LAB_INK.primary,
  fontSize: 11,
  fontVariantNumeric: "tabular-nums",
  padding: "8px 10px",
} as const;

export const LAB_AXIS = {
  stroke: LAB_INK.muted,
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const;
