# ProofReel Media website

Static marketing site for [proofreelmedia.ca](https://proofreelmedia.ca), built with Astro and deployed on Cloudflare Pages.

## Requirements

- Node 22 (see `.node-version`)
- Python 3 with `fonttools` and `brotli`, only if you rebuild the fonts

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Local dev server at http://localhost:4321 |
| `npm run build` | Build the static site into `dist/` |
| `npm run preview` | Serve `dist/` locally |
| `npm run check` | Type check (`astro check`) |
| `npm run lint:css` | Stylelint, including design-token enforcement |
| `npm test` | Playwright + axe tests (builds must exist; run `npx playwright install chromium` once) |
| `npm run lhci` | Lighthouse CI, mobile then desktop, against `dist/` |
| `npm run verify` | Everything above in order, same as CI |

## Structure

```
src/
  styles/tokens/   primitives.css (raw values) -> semantic.css (roles) -> breakpoints.css
  styles/          fonts.css (generated), base.css, type.css, layout.css, global.css
  content/         copy as typed data: pricing, faq, niches, services, about, work, nav
  components/      Logo, LogoIcon, Header, Footer, SkipLink, Button, PlayMark, ReelTile, ServiceIcon
  components/sections/  one file per landing section (Hero, Work, WhoWeWorkWith, Services, Pricing, About, Faq, ClosingCta)
  scripts/         progressive enhancement, one module per component (nav, hero, services, pricing, faq, count-up,
                   footer). Every page works without them; motion pieces check prefers-reduced-motion first.
  layouts/Base.astro   head, SEO/OG tags, JSON-LD, page shell
  lib/             site.ts (business facts), schema.ts, seo.ts
  pages/           index.astro, work/baseline-energy.astro, 404.astro
public/            fonts/, og/, favicon.svg, robots.txt, _headers
scripts/           build-fonts.py, og/ (OG image renderer)
tests/             a11y.spec.ts, smoke.spec.ts, pages.spec.ts (JS-off checks)
```

## Design tokens

Components use semantic tokens only (`var(--color-text)`, `var(--space-4)`, ...). Stylelint fails the build on a raw
colour, font, size, radius, z-index or timing value outside the token files. Add a primitive first, then a semantic
role that points at it.

## Fonts

Fonts are self-hosted, subset WOFF2 files in `public/fonts/` (about 81 KB total). To rebuild them after
`npm install`:

```
pip install fonttools brotli
python scripts/build-fonts.py
```

The script also regenerates `src/styles/fonts.css`, including the metric-matched fallback faces. That step reads the
Liberation fonts, so run it on Linux or WSL (`sudo apt install fonts-liberation`). On Windows it rebuilds the WOFF2
files and leaves `fonts.css` alone.

## Budgets (CI fails when broken)

- Lighthouse Accessibility, Best Practices and SEO: 100 on every indexable page
- Performance: warning under 95 on mobile, failure under 90
- LCP 2.0 s, TBT 150 ms, CLS 0.02, fonts 120 KB, JS 25 KB, no third-party requests
- axe: no WCAG 2.2 AA violations

## Deployment (one-time setup)

1. **Cloudflare Pages**: Workers & Pages > Create > Pages > Connect to Git > `SofianM17/proofreelMediaWebsite`.
   Framework preset Astro, build command `npm run build`, output directory `dist`, environment variable
   `NODE_VERSION=22`. Every pull request gets a preview URL; `main` deploys to production.
2. **Custom domain**: in the Pages project, Custom domains > add `proofreelmedia.ca` (and `www.proofreelmedia.ca`).
   Redirect `www` to the apex with a Cloudflare Redirect Rule (Rules > Redirect Rules), because `_redirects` cannot
   match on hostname.
3. **Branch protection**: GitHub > Settings > Branches > add a rule for `main`: require a pull request and require the
   `CI / verify` status check to pass.

Preview deployments on `*.pages.dev` send `X-Robots-Tag: noindex` (see `public/_headers`), so only the real domain is
indexed.
