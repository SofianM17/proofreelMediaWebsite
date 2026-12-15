/** Services: the four steps. The static row uses title and body; the Phase 3 cards use the rest. */
export interface ServiceStep {
  title: string;
  body: string;
  chips: string[];
  spec: { label: string; value: string };
  icon: 'script' | 'camera' | 'timeline' | 'phone';
}

export const services: ServiceStep[] = [
  {
    title: 'Strategy',
    body: 'What to say, how each reel opens, and a monthly plan. We write the scripts, so you just show up.',
    chips: ['Scripts', 'You approve each one'],
    spec: { label: 'Deliverable', value: 'A script for every reel' },
    icon: 'script',
  },
  {
    title: 'Shoot',
    body: 'A shoot at your place, one time or every month. We bring the gear and coach you on camera.',
    chips: ['At your place', 'Gear included'],
    spec: { label: 'Length', value: '1 hour or a half day' },
    icon: 'camera',
  },
  {
    title: 'Edit',
    body: 'Captions, music, sound design and a look built for your brand, not ours.',
    chips: ['Captions', 'Sound design', 'Colour grade'],
    spec: { label: 'Look', value: 'Built for your brand' },
    icon: 'timeline',
  },
  {
    title: 'Deliver',
    body: 'Finished reels, ready to post on Instagram, TikTok and YouTube Shorts. You keep full control of your accounts.',
    chips: ['Ready to post', '1 free revision'],
    spec: { label: 'Turnaround', value: '7 to 10 business days' },
    icon: 'phone',
  },
];
