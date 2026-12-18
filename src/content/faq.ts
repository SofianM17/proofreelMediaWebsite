/**
 * FAQ: the page and the FAQPage schema both read this list, so they can never disagree.
 * Guardrails: we deliver, we do not post; never promise results or timelines for results.
 */
import { founding, money, motionAddon, plan, regularTotal, total } from './pricing';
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

export const faq: FaqItem[] = [
  {
    topic: 'Pricing',
    question: 'How much does social media video production cost in Calgary?',
    answer: `Every price includes scripts, the shoot and the edit. Our first ${founding.spots} clients pay founding rates: ${money(total(starter))} for ${starter.reels} reels from a half-day shoot, or ${money(total(monthly))} a month for ${monthly.reels} reels (${money(monthly.perReel)} a reel). After that, ${starter.name} is ${money(regularTotal(starter) ?? 0)} and ${monthly.name} is ${money(regularTotal(monthly) ?? 0)} a month. Motion graphics are ${money(motionAddon)} extra per reel. On a smaller budget, ${mini.reels} reels from a 1-hour shoot is ${money(total(mini))}.`,
    link: { label: 'See pricing', href: '/#pricing' },
  },
  {
    topic: 'Pricing',
    question: 'Can you edit video we already have?',
    answer:
      'Yes. If you already have footage, we can edit it into reels. Pricing depends on the footage and how many reels you need, so get in touch for a quote.',
  },
  {
    topic: 'Pricing',
    question: 'How many reels do I get each month?',
    answer: `On the Monthly plan, ${monthly.reels} reels from one half-day shoot. After the first three months, you can cancel any month.`,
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
      'Yes, every plan includes them. We write each script, you approve it, and only then do we shoot.',
  },
  {
    topic: 'Process',
    question: "What if a reel isn't quite right?",
    answer: "Every reel includes one round of revisions, free. Tell us what to change and we'll recut it.",
  },
  {
    topic: 'Process',
    question: 'Are you a social media agency?',
    answer:
      "We're a Calgary video production studio focused on social media. We script, shoot and edit short-form reels and deliver them ready to post. We don't run your accounts, so you or your team stay in control of posting.",
  },
  {
    topic: 'Process',
    question: 'What kind of videos do you make?',
    answer:
      'Short vertical videos for Instagram Reels, TikTok, YouTube Shorts and Facebook. Most are talking-head reels where you or your team answer the questions customers really ask, plus team and customer features.',
  },
  {
    topic: 'Process',
    question: 'Which industries do you work with?',
    answer:
      'Businesses that sell on trust: dental clinics and orthodontists, law firms, home energy and home improvement (solar, heat pumps, windows, roofing), med spas, mortgage and financial advisors, and realtors (market updates and buyer tips, not house tours).',
  },
  {
    topic: 'Delivery',
    question: 'Which areas do you serve?',
    answer: 'We film on location across Calgary, Airdrie, Cochrane, Okotoks, Chestermere and the surrounding area.',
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

