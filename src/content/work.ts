import type { ImageMetadata } from 'astro';
import { site } from '../lib/site';
import timingGap from '../assets/reels/baseline-energy/timing-gap.webp';
import restaurantOwners from '../assets/reels/baseline-energy/restaurant-owners.webp';
import mythsAndFacts from '../assets/reels/baseline-energy/myths-and-facts.webp';
import bookACall from '../assets/reels/baseline-energy/book-a-call.webp';
import runway from '../assets/reels/lucid/runway.webp';
import investmentsAreStaged from '../assets/reels/lucid/investments-are-staged.webp';
import investorsBuyTheExit from '../assets/reels/lucid/investors-buy-the-exit.webp';
import bankFinancing from '../assets/reels/lucid/bank-financing.webp';
import buyExistingBusiness from '../assets/reels/lucid/buy-existing-business.webp';
import preapprovedFunding from '../assets/reels/lucid/preapproved-funding.webp';

export interface Reel {
  /** File name on the media host and the reel's anchor id, e.g. "timing-gap". */
  slug: string;
  /** One-line note on what the reel covers: our words, not a transcript (see the SEO plan). */
  caption: string;
  /** Length in whole seconds, for the player label and VideoObject data. */
  seconds: number;
  /** Poster: the reel's frame at 1.5 s, as WebP (resized at build time). */
  poster: ImageMetadata;
  /** When the edit was delivered (VideoObject uploadDate). */
  delivered: string;
}

export interface CaseStudy {
  /** URL slug and the media host folder. */
  slug: string;
  brand: string;
  agency: string;
  credit: string;
  industry: string;
  path: string;
  reels: Reel[];
  /** Landing Work row: what the reels cover, in our words (not a claim about scripting or strategy). */
  summary?: string;
  /** Landing Work row: the client's effort, as Sofian gave it. */
  effort?: { shootDays: string; shootDaysSpoken: string; reelsDelivered: number };
}

/**
 * Selected proof: Baseline Energy.
 * Guardrail: ProofReel shot and edited these reels with Digital Hive Solutions. Never claim scripting,
 * strategy, a direct client relationship or leads. The result is 5x page visits on Instagram in one month.
 */
export const baseline = {
  slug: 'baseline-energy',
  brand: 'Baseline Energy',
  agency: 'Digital Hive Solutions',
  credit: 'Shot and edited with Digital Hive Solutions',
  industry: 'Energy advisory, Alberta',
  reelCount: 20,
  batchCount: 4,
  path: '/work/baseline-energy/',
  caseStudyPath: '/work/baseline-energy/',
  summary: 'Electricity explained for Alberta business owners: rates, timing and the myths that cost them.',
  effort: { shootDays: '1', shootDaysSpoken: '1', reelsDelivered: 20 },
  reels: [
    {
      slug: 'timing-gap',
      caption: 'Why when a business buys electricity matters as much as the rate.',
      seconds: 32,
      poster: timingGap,
      delivered: '2026-10-23',
    },
    {
      slug: 'restaurant-owners',
      caption: 'Restaurant and grocery owners know when they are overcharged. For power too?',
      seconds: 26,
      poster: restaurantOwners,
      delivered: '2026-10-23',
    },
    {
      slug: 'myths-and-facts',
      caption: 'Three electricity myths, answered fact by fact.',
      seconds: 41,
      poster: mythsAndFacts,
      delivered: '2026-10-24',
    },
    {
      slug: 'book-a-call',
      caption: 'What happens on a Baseline call, in under 30 seconds.',
      seconds: 23,
      poster: bookACall,
      delivered: '2026-10-23',
    },
  ],
} satisfies CaseStudy & Record<string, unknown>;

/**
 * Lucid Strategic Intelligence. Guardrail: also through Digital Hive Solutions, so the same credit rules as
 * Baseline: shot and edited only, no scripting, strategy, client-relationship or lead claims. No results yet
 * (only one reel posted so far), so the page shows the reels and nothing else.
 */
export const lucid = {
  slug: 'lucid-strategic-intelligence',
  brand: 'Lucid Strategic Intelligence',
  agency: 'Digital Hive Solutions',
  credit: 'Shot and edited with Digital Hive Solutions',
  industry: 'Capital raising and project finance advisory',
  path: '/work/lucid-strategic-intelligence/',
  summary: 'Capital raising made plain for founders: what banks and investors look for before they fund.',
  effort: { shootDays: '1/2', shootDaysSpoken: 'half a', reelsDelivered: 12 },
  reels: [
    {
      slug: 'runway',
      caption: 'Why promising startups run out of cash, and how staged funding prevents it.',
      seconds: 43,
      poster: runway,
      delivered: '2026-11-28',
    },
    {
      slug: 'bank-financing',
      caption: 'The six things a bank wants to see before it finances a project.',
      seconds: 40,
      poster: bankFinancing,
      delivered: '2026-11-24',
    },
    {
      slug: 'investors-buy-the-exit',
      caption: 'Investors look at year five: showing them the path to an exit.',
      seconds: 44,
      poster: investorsBuyTheExit,
      delivered: '2026-11-28',
    },
    {
      slug: 'buy-existing-business',
      caption: 'Why a bank may say no to buying a business, even a profitable one.',
      seconds: 35,
      poster: buyExistingBusiness,
      delivered: '2026-11-28',
    },
    {
      slug: 'investments-are-staged',
      caption: 'Raise what your stage justifies: why investment comes in steps.',
      seconds: 35,
      poster: investmentsAreStaged,
      delivered: '2026-11-28',
    },
    {
      slug: 'preapproved-funding',
      caption: 'Lenders fund well-structured projects, not wish lists.',
      seconds: 35,
      poster: preapprovedFunding,
      delivered: '2026-11-24',
    },
  ],
} satisfies CaseStudy;

export const caseStudies: CaseStudy[] = [baseline, lucid];

/** The landing page's reels: Baseline's. */
export const reels: Reel[] = baseline.reels;

/** Baseline's result on the landing Work row. Lucid has none yet, so it shows none. */
export const baselineProof = { value: '5x', spoken: '5 times', label: 'Instagram page growth, month over month' };

export interface Stat {
  /** What is shown, e.g. "20+". */
  value: string;
  /** What a screen reader hears in place of the value, e.g. "20 plus". */
  spoken: string;
  label: string;
  accent?: boolean;
}

export const workStats: Stat[] = [
  { value: '50+', spoken: '50 plus', label: 'Reels shot and edited' },
  { value: '5+', spoken: '5 plus', label: 'Years filming & editing' },
  { value: '100+', spoken: '100 plus', label: 'Leads generated' },
];

/**
 * The reel's files on the media host (the R2 bucket), one folder per case:
 * - `<slug>.mp4`: 1080p H.264, plays everywhere; what phones get.
 * - `<slug>-4k-av1.mp4` / `<slug>-4k-hevc.mp4`: 4K for larger screens, AV1 first, HEVC for Safari.
 */
/**
 * Audio version suffix. `-v2` files have their sound normalized to -16 LUFS with peaks under -1 dBTP, so every reel
 * plays at the same volume (E:/ProofreelMedia/web/reels/normalize.sh). Files are cached as immutable, so a change to
 * a reel's file always gets a new name instead of overwriting the old one.
 */
const AUDIO_V = '-v2';

export function reelSources(cs: CaseStudy, reel: Reel) {
  const base = `${site.mediaUrl}/${cs.slug}/${reel.slug}`;
  return {
    av1: `${base}-4k-av1${AUDIO_V}.mp4`,
    hevc: `${base}-4k-hevc${AUDIO_V}.mp4`,
    h264: `${base}${AUDIO_V}.mp4`,
  };
}

/** The `<source>` list for a reel: 4K only where the screen is wide enough to show it. */
export function reelSourceList(cs: CaseStudy, reel: Reel) {
  const s = reelSources(cs, reel);
  const big = '(min-width: 1024px)';
  return [
    { src: s.av1, type: 'video/mp4; codecs="av01.0.12M.08, mp4a.40.2"', media: big },
    { src: s.hevc, type: 'video/mp4; codecs="hvc1.1.6.L150.B0, mp4a.40.2"', media: big },
    { src: s.h264, type: 'video/mp4', media: undefined },
  ];
}

/** "0:32" */
export function reelLength(reel: Reel): string {
  return `${Math.floor(reel.seconds / 60)}:${String(reel.seconds % 60).padStart(2, '0')}`;
}
