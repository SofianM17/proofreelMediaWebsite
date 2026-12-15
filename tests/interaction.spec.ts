import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Phase 3: the interaction and motion layer, with JavaScript on. Runs on every project (mobile, desktop and
// reduced-motion), so each state is checked with and without motion.

const axe = async (page: Page, label: string) => {
  // The rolling headline is aria-hidden (the H1's name is its sr-only copy) and mid-roll its words are part-faded,
  // which axe would read as low contrast; a11y.spec.ts checks the page with the headline at rest.
  const results = await new AxeBuilder({ page })
    .exclude('.hero__lines')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations, `${label}: ${JSON.stringify(results.violations, null, 2)}`).toEqual([]);
};

const reducedMotion = (page: Page) => page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);

test('FAQ tabs filter by topic and follow the ARIA tabs pattern', async ({ page }) => {
  await page.goto('/');
  const tabs = page.getByRole('tablist', { name: 'Question topics' }).getByRole('tab');
  await expect(tabs).toHaveCount(3);
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
  const panel = page.getByRole('tabpanel');
  await expect(panel.locator('details:visible')).toHaveCount(2);
  await axe(page, 'FAQ Pricing tab');

  await tabs.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(panel.locator('details:visible')).toHaveCount(3);
  await expect(panel).toHaveAttribute('aria-labelledby', 'faq-tab-1');
  await axe(page, 'FAQ Process tab');

  await page.keyboard.press('End');
  await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
  await tabs.nth(2).click();
  await expect(panel.locator('details:visible').first()).toHaveAttribute('data-topic', 'Delivery');
  await axe(page, 'FAQ Delivery tab');
});

test('motion graphics switch swaps every price and announces it', async ({ page }) => {
  await page.goto('/');
  const pricing = page.locator('#pricing');
  const sw = pricing.getByRole('switch', { name: /Add motion graphics/ });
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await expect(pricing.getByText('$1,560', { exact: true })).toBeHidden();

  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  for (const price of ['$1,120', '$1,560', '$570']) {
    await expect(pricing.getByText(price, { exact: true }).locator('visible=true').first()).toBeVisible();
  }
  await expect(pricing.locator('[aria-live="polite"]')).toContainText('Monthly $1,560 a month');
  // Let the crossfade finish: mid-fade the prices are part-transparent, which axe reads as low contrast.
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.querySelector('.plan--monthly .px__on')!).opacity))
    .toBe('1');
  await axe(page, 'Pricing with motion graphics');

  await sw.click();
  await expect(pricing.locator('[aria-live="polite"]')).toHaveText('Plan prices are shown without motion graphics.');
  await expect(pricing.getByText('$1,080', { exact: true }).locator('visible=true').first()).toBeVisible();
});

test('plan row is a tab stop only when it scrolls', async ({ page, isMobile }) => {
  await page.goto('/');
  const row = page.locator('[data-plans]');
  if (isMobile) await expect(row).toHaveAttribute('tabindex', '0');
  else await expect(row).not.toHaveAttribute('tabindex', /.*/);
});

test('phone menu closes on a link tap and on Escape', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'The menu is the phone layout');
  await page.goto('/');
  const menu = page.locator('details.menu');
  await page.getByLabel('Menu').click();
  await expect(menu).toHaveAttribute('open', '');
  await axe(page, 'Menu open');
  await page.keyboard.press('Escape');
  await expect(menu).not.toHaveAttribute('open', '');
  await expect(page.getByLabel('Menu')).toBeFocused();

  await page.getByLabel('Menu').click();
  await page.locator('.menu__panel').getByRole('link', { name: 'Pricing' }).click();
  await expect(menu).not.toHaveAttribute('open', '');
});

test('nav dot follows keyboard focus', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The nav links are the desktop layout');
  await page.goto('/');
  const dot = page.locator('.ndot');
  await page.locator('.nav__link').first().focus();
  await expect(dot).toHaveClass(/is-on/);
  await page.locator('.nav__link').nth(2).focus();
  await expect(dot).toHaveClass(/is-hop-/);
  await page.locator('#main').focus();
  await expect(dot).not.toHaveClass(/is-on/);
});

test('Services: D1 with motion, the static row under reduced motion', async ({ page }) => {
  await page.goto('/');
  const motion = page.locator('.services__motion');
  const row = page.locator('.services__static');
  if (await reducedMotion(page)) {
    await expect(row).toBeVisible();
    await expect(motion).toBeHidden();
    return;
  }
  await expect(motion).toBeVisible();
  await expect(row).toBeHidden();
  const steps = motion.locator('button[data-svc-go]:visible');
  await expect(steps).toHaveCount(4);
  await expect(steps.first()).toHaveAttribute('aria-current', 'step');
  await steps.nth(2).click();
  await expect(steps.nth(2)).toHaveAttribute('aria-current', 'step');
  // Once the smooth scroll settles, the third card is pinned and in view.
  await expect(motion.locator('[data-svc-card]').nth(2)).toBeInViewport();
  await axe(page, 'Services D1');
});

test('headline settles on the real H1 and keeps one accessible name', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(
    'Short videos that turn attention into clients.',
  );
  if (!(await reducedMotion(page))) {
    // One full roll is 4 x 2.8 s; then it stops on the first pair.
    await page.waitForTimeout(11_600);
  }
  await expect(page.locator('.hero [data-roll]').first().locator('.is-on')).toHaveText('attention');
});

test('footer REC counter runs with motion and is hidden under reduced motion', async ({ page }) => {
  await page.goto('/');
  const tc = page.locator('[data-tc]');
  if (await reducedMotion(page)) {
    await expect(tc).toBeHidden();
    return;
  }
  await tc.scrollIntoViewIfNeeded();
  await expect(tc).toBeVisible();
  await expect(tc.locator('[data-tc-out]')).not.toHaveText('REC 00:00:00', { timeout: 3000 });
});

test('workers.dev and pages.dev copies are noindex', async () => {
  const { readFileSync } = await import('node:fs');
  const headers = readFileSync('dist/_headers', 'utf8').replace(/\r\n/g, '\n');
  for (const host of [
    'https://:worker.:account.workers.dev/*',
    'https://:version.:worker.:account.workers.dev/*',
    'https://:project.pages.dev/*',
  ]) {
    expect(headers).toContain(`${host}\n  X-Robots-Tag: noindex`);
  }
});

test('section headings reveal once on scroll, never under reduced motion', async ({ page }) => {
  await page.goto('/');
  const faq = page.locator('#faq-h');
  if (await reducedMotion(page)) {
    await expect(page.locator('[data-reveal]')).toHaveCount(0);
    return;
  }
  await expect(faq).toHaveAttribute('data-reveal', '');
  await expect(faq).not.toHaveClass(/is-in/);
  await faq.scrollIntoViewIfNeeded();
  await expect(faq).toHaveClass(/is-in/);
});

test('every work stat counts up to its real value', async ({ page }) => {
  await page.goto('/');
  const stats = page.locator('[data-stats] [data-count]');
  await expect(stats).toHaveCount(3);
  await stats.first().scrollIntoViewIfNeeded();
  await expect(stats).toHaveText(['30+', '5+', '5x'], { timeout: 4000 });
});

test('footer dot hops in with motion and stays put under reduced motion', async ({ page }) => {
  await page.goto('/');
  const dot = page.locator('.site-footer__dot');
  await dot.scrollIntoViewIfNeeded();
  if (await reducedMotion(page)) {
    await expect(dot).not.toHaveClass(/is-hop/);
    return;
  }
  await expect(dot).toHaveClass(/is-hop/);
  // It ends exactly where the static period sits: no leftover transform.
  await expect.poll(() => dot.evaluate((el) => getComputedStyle(el).transform), { timeout: 4000 })
    .toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
});
