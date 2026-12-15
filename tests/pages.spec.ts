import { expect, test } from '@playwright/test';

// Phase 2 is static: every page must be complete with JavaScript off.
test.use({ javaScriptEnabled: false });

test('landing page has every section and nav target', async ({ page }) => {
  await page.goto('/');
  for (const id of ['top', 'work', 'who', 'services', 'pricing', 'about', 'faq', 'contact']) {
    await expect(page.locator(`section#${id}`)).toHaveCount(1);
  }
  const hrefs = await page.locator('header a[href^="/#"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  for (const href of new Set(hrefs)) {
    await expect(page.locator(`#${href!.slice(2)}`)).toHaveCount(1);
  }
});

test('all prices and the add-on show without JS', async ({ page }) => {
  await page.goto('/');
  const pricing = page.locator('#pricing');
  for (const text of ['$800', '$1,000', '$1,080', '$1,380', '$450', '+$40 a reel']) {
    await expect(pricing.getByText(text, { exact: false }).first()).toBeAttached();
  }
});

test('FAQ page content and schema match', async ({ page }) => {
  await page.goto('/');
  const questions = await page.locator('#faq summary').allTextContents();
  const raw = await page.locator('script[type="application/ld+json"]').textContent();
  const graph = JSON.parse(raw ?? '{}')['@graph'] as { '@type': string; mainEntity?: { name: string }[] }[];
  const faq = graph.find((n) => n['@type'] === 'FAQPage');
  expect(faq?.mainEntity?.map((q) => q.name)).toEqual(questions.map((q) => q.trim()));
});

test('no placeholder brackets or "coming soon" in visible copy', async ({ page }) => {
  for (const route of ['/', '/work/baseline-energy/', '/work/lucid-strategic-intelligence/', '/404']) {
    await page.goto(route);
    const text = await page.locator('body').innerText();
    expect(text, route).not.toMatch(/\[[^\]]*\]|coming soon/i);
  }
});

test('Baseline credit stays honest', async ({ page }) => {
  // The case study pages credit Digital Hive as the agency behind both (the landing rows don't repeat it).
  for (const path of ['/work/baseline-energy/', '/work/lucid-strategic-intelligence/']) {
    await page.goto(path);
    await expect(page.locator('main'), path).toContainText('Digital Hive Solutions');
  }
  await page.goto('/');
  // The studio-wide "100+ leads generated" sits in its own band above; no lead claim may sit with the case studies.
  const work = (await page.locator('#work').innerText()).toLowerCase();
  expect(work).not.toMatch(/\bleads?\b/);
  for (const path of ['/work/baseline-energy/', '/work/lucid-strategic-intelligence/']) {
    await page.goto(path);
    expect((await page.locator('main').innerText()).toLowerCase(), path).not.toMatch(/\bleads?\b/);
  }
});

test('case study has one H1, breadcrumbs and links home', async ({ page }) => {
  await page.goto('/work/baseline-energy/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Baseline Energy');
  const raw = await page.locator('script[type="application/ld+json"]').textContent();
  const types = (JSON.parse(raw ?? '{}')['@graph'] as { '@type': string }[]).map((n) => n['@type']);
  expect(types).toContain('BreadcrumbList');
  await expect(page.locator('header a[aria-current="true"]').first()).toHaveText('Work');
});

test('phone menu opens without JS', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'The menu is the phone layout');
  await page.goto('/');
  await page.getByLabel('Menu').click();
  await expect(page.locator('.menu__panel').getByRole('link', { name: 'Pricing' })).toBeVisible();
});

test('Lucid case study: honest credit, every reel, no results claims', async ({ page }) => {
  await page.goto('/work/lucid-strategic-intelligence/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('main')).toContainText('Digital Hive Solutions');
  await expect(page.locator('.cs-reels a[data-reel-sources]')).toHaveCount(6);
  await expect(page.locator('#res-h')).toHaveCount(0);
  // The brand's own name contains "Strategic"; take it out before checking for claims.
  const text = (await page.locator('main').innerText()).toLowerCase().replaceAll('lucid strategic intelligence', '');
  expect(text).not.toMatch(/\bleads?\b|\bscript|\bstrateg|results?\b/);
  const raw = await page.locator('script[type="application/ld+json"]').textContent();
  const types = (JSON.parse(raw ?? '{}')['@graph'] as { '@type': string }[]).map((n) => n['@type']);
  expect(types.filter((t) => t === 'VideoObject')).toHaveLength(6);
});
