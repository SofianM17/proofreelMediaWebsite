import { expect, test } from '@playwright/test';

test('home has one H1, meta tags and structured data', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page).toHaveTitle(/ProofReel Media/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://proofreelmedia.ca/');
  for (const prop of ['og:title', 'og:description', 'og:image', 'og:url', 'og:type', 'og:site_name', 'og:locale']) {
    await expect(page.locator(`meta[property="${prop}"]`)).toHaveCount(1);
  }
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');

  const raw = await page.locator('script[type="application/ld+json"]').textContent();
  const types = (JSON.parse(raw ?? '{}')['@graph'] as { '@type': string }[]).map((n) => n['@type']);
  expect(types).toEqual(expect.arrayContaining(['Organization', 'WebSite', 'ProfessionalService', 'FAQPage']));
});

test('404 is noindex and links home', async ({ page }) => {
  await page.goto('/404');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Back to the homepage' })).toHaveAttribute('href', '/');
});

test('fonts are self-hosted and load', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith('http://localhost')) external.push(r.url());
  });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const loaded = await page.evaluate(() => document.fonts.check('16px "Instrument Sans"'));
  expect(loaded).toBe(true);
  expect(external).toEqual([]);
});

test('page does not scroll sideways on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('video sitemap lists every reel and robots points to it', async ({ request }) => {
  const xml = await (await request.get('/video-sitemap.xml')).text();
  expect(xml.match(/<video:video>/g)?.length).toBe(10);
  expect(xml).toContain('https://media.proofreelmedia.ca/baseline-energy/');
  expect(xml).toContain('https://media.proofreelmedia.ca/lucid-strategic-intelligence/');
  expect(await (await request.get('/robots.txt')).text()).toContain('/video-sitemap.xml');
});
