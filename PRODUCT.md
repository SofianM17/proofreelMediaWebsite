# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro 7, static output (no server rendering), three.js for the 3D hero only. Hosted as a Cloudflare Worker with Git builds (wrangler.jsonc), not Cloudflare Pages. Source: github.com/SofianM17/proofreelMediaWebsite, local clone on Sofian's PC. Domain proofreelmedia.ca is live on Cloudflare. Reel video files are hosted on Cloudflare R2 at media.proofreelmedia.ca (bucket "proofreel-media"); all other assets live in the repo. Quality gates: astro check, stylelint, Playwright + axe tests, Lighthouse CI (mobile and desktop) via `npm run verify`. Token-based design system.

## Users

Owners of small, high-margin service businesses in Calgary, Alberta and nearby towns (Airdrie, Cochrane, Okotoks, Chestermere). The owner is the buyer and usually the one on camera. They sell on trust: people pick a provider they feel they already know. They are budget-conscious and have not hired a video team before.

They arrive wanting to know: what will I get, what does it cost, is the work good, and is this a real local person I can trust. Their job is to decide whether to book a free 20-minute call.

Target niches shown on the site (six): home energy and home improvement (solar, heat pumps, windows, roofing; the one with real work); dental and orthodontics; med spas and aesthetics; law firms; mortgage and financial advisors; realtors (talking-head only, never house tours).

## Product Purpose

ProofReel Media scripts, shoots and edits short vertical videos (reels) for local businesses so the right people trust them before the first call: attention turned into enquiries and clients. Success for the website is booked discovery calls from qualified local businesses.

## Positioning

A one-person Calgary studio whose founder is a full-time web developer and videographer (never "turned", never implied as a side gig), with 5+ years of event photo and video work before focusing on short-form. Talking-head reels are edited through the founder's own Claude-assisted motion pipeline, which delivers agency-level kinetic typography and custom motion graphics (charts, maps, screens, diagrams on a per-client design system) at small-business prices. Each client's reels get their own look; ProofReel never brands client work.

## Operating Context

- Discovery: a free 20-minute call booked through Cal.com (linked, not embedded, with screening questions on industry, budget and goals).
- Plan: ProofReel writes the scripts; the client approves every script before the shoot.
- Shoot: at the client's place; ProofReel brings the gear and coaches the client on camera. Shoots are scheduled as needed; never state fixed shoot days or times.
- Edit and deliver: finished 9:16 reels with animated captions, music, sound design and a colour grade, delivered ready to post. One free revision round per reel. ProofReel does NOT post, manage accounts or send reports; clients keep full control of their accounts.

## Capabilities and Constraints

- Services: scripts, shoot, edit, deliver. Scripting is included in every package price.
- Pricing (no GST collected for now; small supplier). Source of truth in code: src/content/pricing.ts.
  - Founding rate, first 5 clients only, locked in for the client's first 12 months: Starter $800 (8 reels + half-day shoot, $100/reel); Monthly $1,080/month (12 reels + monthly half-day shoot, $90/reel, 3-month minimum then month to month, badge "Best rate").
  - Regular rate after that: Starter $1,000; Monthly $1,380/month.
  - Smaller budget: 1-hour shoot with 3 reels, $450.
  - Motion graphics add-on: +$40 per reel on any plan.
  - Larger jobs (full-day shoot) quoted on request.
- Urgency must be real: use the 5-client cap, never "limited time" without an end date (Competition Act).
- Contact: Instagram @proofreelmedia, email hello@proofreelmedia.ca. No phone number on the site.
- Pages: a single landing page with anchor navigation, case study pages /work/baseline-energy and /work/lucid-strategic-intelligence, a 404, and a video sitemap.
- Local SEO is a priority: LocalBusiness (service area), FAQPage and VideoObject structured data; target keyword "social media reels Calgary". Preview hosts (workers.dev) must not be indexed.
- Performance: Lighthouse 100 for Accessibility, Best Practices and SEO; Performance at least 95 on mobile (floor 90). Critical CSS inlined, fonts self-hosted and subset, raster images WebP (SVG logo, favicon and PNG/JPG social images excepted).
- Video: reels load on hover, focus or tap; only one video plays at a time; videos pause when scrolled out of view; no visible pause buttons on hero or background motion; no transcripts or caption files for portfolio reels. Source files are compressed with ffmpeg (4K AV1 + HEVC for desktop, 1080p for phones), audio normalized to -16 LUFS.
- Motion: premium motion is welcome, but no scroll-jacking.
- Open: the real Cal.com booking URL (src/lib/site.ts still points to https://cal.com/).

## Brand Commitments

- Name: ProofReel Media. Tagline: "Short videos that turn attention into clients."
- Logo: hand-drawn Play-P + lowercase "roofreel" + red record dot. Do not change unless Sofian asks.
- Brand guide v1.7 is the visual authority: https://claude.ai/artifact/BwbhTEHPfx5dnKg91zwSKn (source /mnt/project-files/brand-guide/proofreel-brand-guide.html).
- Voice: short sentences, plain words, real numbers, no hype, honest about scope. Lead message: Calgary businesses that sell on trust, not volume. Do not frame value as "one client is worth thousands".
- No personal photo of the founder on the site; the About section uses a facts list. Bio is written in the third person without a name.

## Evidence on Hand

- Baseline Energy (knowyourbaseline.ca), an Alberta energy advisory: 20 talking-head reels from 1 shoot day, shot and edited by Sofian. Result: Baseline's Instagram page visits went 5x within one month, and the page gained social proof it didn't have before (one reel reached almost 5k views; their best before was about 1k). The reels did NOT bring in many leads: never make lead claims. No analytics screenshot exists or can be obtained; do not ask for one.
- Lucid Strategic Intelligence: 12 reels from a half shoot day, shot and edited by Sofian. No results yet; show the videos only, with no result stat.
- Both were clients of Digital Hive Solutions, which hired Sofian to shoot and edit. Never claim scripting or strategy on them, and never call them direct clients. Sofian's contract with Digital Hive permits showing the reels on the site.
- Featured Baseline reels: E:\VideographyProjects\BaselineEnergy\batch4_* finals (timing gap, restaurant owners, myths and facts, book a call). Baseline's reel design system: E:\VideographyProjects\BaselineEnergy\CLAUDE.md.
- A further business was filmed (not edited) for Digital Hive.
- 5+ years of filming and editing experience.
- NOT on hand, never fabricate: testimonials or quotes, Google reviews, lead or revenue results, delivery dates, other client names or logos. Never claim referrals or retention (those depend on the business).

## Product Principles

1. Honest proof over impressive claims. Show only real work, credit it accurately, and leave gaps empty rather than inventing.
2. Sell trust, not volume: reels let people meet the owner before the first call. Make the cost easy to see and never promise returns.
3. Local and personal. A real Calgary studio that comes to your business, not a faceless agency.
4. Clear and fair pricing in public, with no fake urgency.
5. The site proves the craft: fast, accessible and polished, because the founder is also a web developer.

## Accessibility & Inclusion

WCAG 2.2 AA. Respect prefers-reduced-motion (still hero, no autoplay, plain fades), full content without JavaScript (noscript), screen reader support (landmarks, one H1, decorative motion hidden), and complete keyboard navigation with a visible focus ring.
