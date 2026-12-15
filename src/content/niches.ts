/** Who we work with: the six industries. */
export interface Niche {
  tag: string;
  title: string;
  body: string;
  /** Marks the industry we have real work in. */
  proven?: boolean;
}

export const niches: Niche[] = [
  {
    tag: 'Shot for Baseline Energy',
    title: 'Home energy & home improvement',
    body: 'Solar, heat pumps, windows and roofing. Explain the value before the quote.',
    proven: true,
  },
  { tag: 'Clinics', title: 'Dental & orthodontics', body: 'Answer the questions patients are too nervous to ask.' },
  { tag: 'Clinics', title: 'Med spas & aesthetics', body: 'Show the people and the care behind every treatment.' },
  { tag: 'Professional services', title: 'Law firms', body: 'Plain answers to the questions clients search at midnight.' },
  {
    tag: 'Professional services',
    title: 'Mortgage & financial advisors',
    body: 'Turn your expertise into 30-second answers people save and share.',
  },
  {
    tag: 'Talking-head only',
    title: 'Realtors',
    body: 'Market updates and buyer tips, straight to camera. No house tours needed.',
  },
];
