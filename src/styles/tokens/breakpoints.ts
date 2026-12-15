/** Breakpoints for scripts. Keep in sync with breakpoints.css. */
export const breakpoints = {
  phone: '(width <= 760px)',
  tabletUp: '(width > 760px)',
  desktopUp: '(width >= 1100px)',
  motionOk: '(prefers-reduced-motion: no-preference)',
} as const;

/** Read a CSS custom property (token) at runtime, e.g. for WebGL colours. */
export function token(name: `--${string}`, el: Element = document.documentElement): string {
  return getComputedStyle(el).getPropertyValue(name).trim();
}
