/** Breakpoints for scripts. Keep in sync with breakpoints.css. */
export const breakpoints = {
  phone: '(width <= 760px)',
  tabletUp: '(width > 760px)',
  desktopUp: '(width >= 1100px)',
  motionOk: '(prefers-reduced-motion: no-preference)',
} as const;

/** True when the visitor asked to save data (Save-Data / Lite mode): heavy extras stay off. */
export const saveData = (): boolean =>
  !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
