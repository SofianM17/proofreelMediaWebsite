/** Small text formatters shared by the server markup and the page scripts, so both always print the same thing. */

/** Two digits: 4 → "04". */
export const pad2 = (n: number) => String(n).padStart(2, '0');

/** A "03 / 06" position counter (1-based). */
export const counter = (i: number, n: number) => `${pad2(i)} / ${pad2(n)}`;

/** A reel's m:ss length or play time, whole seconds, never negative. */
export const clock = (s: number) => {
  const t = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(t / 60)}:${pad2(t % 60)}`;
};
