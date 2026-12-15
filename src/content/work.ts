/**
 * Selected proof: Baseline Energy.
 * Guardrail: ProofReel shot and edited these reels with Digital Hive Solutions. Never claim scripting,
 * strategy, a direct client relationship or leads. The result is 5x page visits on Instagram in one month.
 */
export const baseline = {
  brand: 'Baseline Energy',
  agency: 'Digital Hive Solutions',
  credit: 'Shot and edited with Digital Hive Solutions',
  industry: 'Energy advisory, Alberta',
  reelCount: 20,
  batchCount: 4,
  caseStudyPath: '/work/baseline-energy/',
} as const;

export interface Stat {
  /** What is shown, e.g. "20+". */
  value: string;
  /** What a screen reader hears in place of the value, e.g. "20 plus". */
  spoken: string;
  label: string;
  accent?: boolean;
}

export const workStats: Stat[] = [
  { value: '30+', spoken: '30 plus', label: 'Reels shot and edited' },
  { value: '5+', spoken: '5 plus', label: 'Years filming & editing' },
  { value: '5x', spoken: '5 times', label: 'Instagram page visits in one month', accent: true },
];

export interface Reel {
  /** One-line caption. Null until the reel is picked and captioned (Phase 4). */
  caption: string | null;
  /** Stand-in poster colour until the real WebP poster lands (Phase 4). */
  tone: 1 | 2 | 3 | 4;
}

/** The first four show on the landing page; the case study shows them all. */
export const reels: Reel[] = [
  { caption: 'How much of your energy bill is fees, explained in 30 seconds.', tone: 1 },
  { caption: null, tone: 2 },
  { caption: null, tone: 3 },
  { caption: null, tone: 4 },
  { caption: null, tone: 4 },
];

export function reelLabel(reel: Reel, index: number): string {
  return reel.caption ?? `${baseline.brand} reel ${index + 1}`;
}
