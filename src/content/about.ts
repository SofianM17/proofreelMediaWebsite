/** About: founder facts. Guardrail: a full-time web developer and videographer. Never "turned", never a side gig. No photo. */
export const aboutBody =
  "ProofReel's founder is a full-time web developer and videographer based in Calgary, so every reel is built the way a good website is: a clear structure, strong visuals and nothing wasted. It started with more than five years of event photography and video, and short-form became the focus because it's where clients see a direct return. Every reel is framed, shot and cut with a designer's eye, to earn attention and turn it into enquiries.";

export interface Fact {
  label: string;
  value: string;
}

export const founderFacts: Fact[] = [
  { label: 'Based in', value: 'Calgary, Alberta' },
  { label: 'Serving', value: 'Calgary, Airdrie, Cochrane, Okotoks, Chestermere' },
  { label: 'We handle', value: 'Strategy, scripts, shoot and edit' },
  { label: 'Scripts', value: 'You approve every one before we shoot' },
];
