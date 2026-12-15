// Lighthouse CI budgets. Runs on the built site in dist/ (run `npm run build` first).
// Mobile by default; lighthouserc.desktop.cjs sets LH_FORM_FACTOR=desktop (not LHCI_*: LHCI reads those as flags).
const desktop = process.env.LH_FORM_FACTOR === 'desktop';

const shared = {
  // Category scores: 100 for Accessibility, Best Practices and SEO.
  'categories:accessibility': ['error', { minScore: 1 }],
  'categories:best-practices': ['error', { minScore: 1 }],
  // Performance: warn below 95, fail below the 90 floor.
  'categories:performance': ['error', { minScore: 0.9 }],
  // Core metrics.
  'largest-contentful-paint': ['warn', { maxNumericValue: 2000 }],
  'total-blocking-time': ['error', { maxNumericValue: 150 }],
  'cumulative-layout-shift': ['error', { maxNumericValue: 0.02 }],
  // Size budgets (bytes, transferred).
  'resource-summary:font:size': ['error', { maxNumericValue: 120 * 1024 }],
  'resource-summary:script:size': ['error', { maxNumericValue: 25 * 1024 }],
  'resource-summary:third-party:count': ['error', { maxNumericValue: 0 }],
};

module.exports = {
  ci: {
    collect: {
      staticDistDir: './dist',
      numberOfRuns: 3,
      settings: desktop ? { preset: 'desktop' } : {},
    },
    assert: {
      assertMatrix: [
        {
          matchingUrlPattern: '^(?!.*404).*$',
          assertions: {
            ...shared,
            'categories:performance': ['warn', { minScore: 0.95 }],
            'categories:seo': ['error', { minScore: 1 }],
          },
        },
        {
          // The 404 is noindex on purpose, so the crawlability check is expected to fail.
          matchingUrlPattern: '404',
          assertions: {
            ...shared,
            'is-crawlable': 'off',
          },
        },
        {
          // The hard 90 floor, on every page.
          matchingUrlPattern: '.*',
          assertions: { 'categories:performance': ['error', { minScore: 0.9 }] },
        },
      ],
    },
    upload: {
      target: 'filesystem',
      outputDir: './.lighthouseci',
    },
  },
};
