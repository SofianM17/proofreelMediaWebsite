/**
 * Pricing: every number on the page comes from here.
 * Guardrails: founding rates for the first 5 clients only, locked in for 12 months. Scripting is included in every
 * package. One free revision round per reel. No fake urgency.
 */
export const founding = {
  spots: 5,
  spotsWord: 'five',
  lockMonths: 12,
} as const;

/** Motion graphics add-on, per reel. */
export const motionAddon = 40;

export interface Plan {
  id: 'starter' | 'monthly' | 'mini';
  name: string;
  summary: string;
  reels: number;
  /** Founding price per reel. */
  perReel: number;
  /** Regular price per reel after the founding spots fill. Omitted when there is no founding discount. */
  regularPerReel?: number;
  billing: 'one-off' | 'monthly';
  badge?: string;
}

export const plans: Plan[] = [
  {
    id: 'starter',
    name: 'Starter',
    summary: '8 reels from one half-day shoot. Pay once, no commitment.',
    reels: 8,
    perReel: 100,
    regularPerReel: 125,
    billing: 'one-off',
  },
  {
    id: 'monthly',
    name: 'Monthly',
    summary: '12 new reels a month from one half-day shoot. 3-month minimum, then cancel any month.',
    reels: 12,
    perReel: 90,
    regularPerReel: 115,
    billing: 'monthly',
    badge: 'Best rate',
  },
  {
    id: 'mini',
    name: 'Smaller budget',
    summary: 'A 1-hour shoot with 3 reels. A simple way to see how it works.',
    reels: 3,
    perReel: 150,
    billing: 'one-off',
  },
];

/** What every plan includes. */
export const included: string[] = [
  'Scripts written for you',
  'Shoot at your place',
  'Animated captions',
  'Music and sound design',
  'Colour grade',
  'One free revision round per reel',
  'Vertical 9:16, ready to post',
];

export function plan(id: Plan['id']): Plan {
  const found = plans.find((p) => p.id === id);
  if (!found) throw new Error(`Unknown plan: ${id}`);
  return found;
}

export const money = (n: number): string => `$${n.toLocaleString('en-CA')}`;
export const total = (p: Plan): number => p.reels * p.perReel;
export const regularTotal = (p: Plan): number | undefined =>
  p.regularPerReel === undefined ? undefined : p.reels * p.regularPerReel;

/** Lowest and highest package price, for structured data. */
export const priceRange = (): string => {
  const totals = plans.map(total);
  return `${money(Math.min(...totals))} - ${money(Math.max(...totals))}`;
};
