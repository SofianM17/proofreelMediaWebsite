/**
 * FAQ: the page and the FAQPage schema both read this list, so they can never disagree.
 * Guardrails: we deliver, we do not post; never promise results or timelines for results.
 */
import { founding, money, motionAddon, plan, total } from './pricing';
import type { TextLink } from './types';

export type FaqTopic = 'Pricing' | 'Process' | 'Delivery';

export interface FaqItem {
  topic: FaqTopic;
  question: string;
  /** Plain text: used as-is in the schema. */
  answer: string;
  /** Optional link shown after the answer on the page. */
  link?: TextLink;
}

const starter = plan('starter');
const monthly = plan('monthly');
const mini = plan('mini');

export const faqTopics: FaqTopic[] = ['Pricing', 'Process', 'Delivery'];

export const faq: FaqItem[] = [
  {
    topic: 'Pricing',
    question: 'How much do reels cost?',
    answer: `Our first ${founding.spots} clients get founding rates: ${money(total(starter))} for ${starter.reels} reels with a half-day shoot, or ${money(total(monthly))} a month for ${monthly.reels} reels (${money(monthly.perReel)} a reel). After that, the regular rate is ${money(starter.regularPerReel ?? 0)} a reel (${money(monthly.regularPerReel ?? 0)} on Monthly). Motion graphics are ${money(motionAddon)} extra per reel. On a smaller budget, a 1-hour shoot with ${mini.reels} reels is ${money(total(mini))}.`,
    link: { label: 'See pricing', href: '/#pricing' },
  },
  {
    topic: 'Pricing',
    question: 'How many reels do I get each month?',
    answer: `On the Monthly plan, ${monthly.reels} reels from one half-day shoot. After the first three months you can pause or cancel any month.`,
  },
  {
    topic: 'Process',
    question: 'Do I need to be on camera?',
    answer: 'Not always. Many reels work with you on camera, but we can also feature your team or your customers.',
  },
  {
    topic: 'Process',
    question: 'Do you write the scripts?',
    answer:
      'Yes. We plan and script every reel, and you approve each script before we shoot, so a shoot takes half a day, not a week.',
  },
  {
    topic: 'Process',
    question: "What if a reel isn't quite right?",
    answer: "Every reel includes one round of revisions, free. Tell us what to change and we'll recut it.",
  },
  {
    topic: 'Delivery',
    question: 'Which areas do you serve?',
    answer: 'Calgary, Airdrie, Cochrane, Okotoks, Chestermere and the surrounding area.',
  },
  {
    topic: 'Delivery',
    question: 'When do I get my reels?',
    answer: `We aim to deliver ${starter.reels} reels within 7 business days of the shoot, or ${monthly.reels} reels within 10 business days.`,
  },
  {
    topic: 'Delivery',
    question: 'What happens on the free call?',
    answer:
      'We ask about your business, your customers and who you want to reach. Then we tell you honestly whether reels make sense and which plan fits. Nothing to prepare.',
  },
];

