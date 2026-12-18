/** Business facts used across pages, meta tags and structured data. */
export const site = {
  name: 'ProofReel Media',
  url: 'https://proofreelmedia.ca',
  tagline: 'Short videos that turn attention into clients',
  email: 'hello@proofreelmedia.ca',
  instagram: 'https://www.instagram.com/proofreelmedia/',
  instagramHandle: '@proofreelmedia',
  locale: 'en_CA',
  lang: 'en-CA',
  city: 'Calgary',
  region: 'AB',
  country: 'CA',
  areaServed: ['Calgary', 'Airdrie', 'Cochrane', 'Okotoks', 'Chestermere'],
  /** Cal.com page for the free 20-minute discovery call. */
  bookingUrl: 'https://cal.com/proofreel-media/20min',
  defaultDescription:
    'Calgary video production for social media. We script, shoot and edit short-form reels for businesses that sell on trust: dental, law, home improvement and more.',
  defaultOgImage: '/og/default.png',
  /** Public address of the R2 bucket that serves the reel MP4s. Not final until the bucket's domain is connected. */
  mediaUrl: 'https://media.proofreelmedia.ca',
} as const;
