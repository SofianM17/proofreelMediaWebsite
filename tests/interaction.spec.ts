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

/** Clicks a reel tile (the page's first by default) and waits for the player to open. */
const openPlayer = async (page: Page, tile = page.locator('a[data-reel-sources]').first()) => {
  await tile.scrollIntoViewIfNeeded();
  await tile.click();
  const dialog = page.locator('dialog.player');
  await expect(dialog).toBeVisible();
  return dialog;
};

const reducedMotion = (page: Page) => page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);

test('FAQ tabs filter by topic and follow the ARIA tabs pattern', async ({ page }) => {
  await page.goto('/');
  const tabs = page.getByRole('tablist', { name: 'Question topics' }).getByRole('tab');
  await expect(tabs).toHaveCount(3);
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
  const panel = page.getByRole('tabpanel');
  await expect(panel.locator('details:visible')).toHaveCount(3);
  await axe(page, 'FAQ Pricing tab');

  await tabs.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(panel.locator('details:visible')).toHaveCount(6);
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

test('the FAQ list fits the active topic, growing and shrinking as the tabs change', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const tabs = page.getByRole('tablist', { name: 'Question topics' }).getByRole('tab');
  const panel = page.getByRole('tabpanel');
  const height = () => panel.evaluate((el) => el.getBoundingClientRect().height);
  const settled = () => panel.evaluate((el) => el.getAnimations({ subtree: true }).length === 0);

  const pricing = await height();
  await tabs.nth(1).click();
  await expect.poll(settled).toBe(true);
  expect(await height()).toBeGreaterThan(pricing + 100);

  await tabs.first().click();
  await expect.poll(settled).toBe(true);
  expect(Math.abs((await height()) - pricing)).toBeLessThan(1);

  // Tab from the selected tab walks the three Pricing questions, then leaves the FAQ: folded questions are skipped.
  await tabs.first().focus();
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab');
    const where = await page.evaluate(() => {
      const el = document.activeElement;
      return {
        summary: el?.tagName === 'SUMMARY',
        folded: !!el?.closest('[data-off]'),
        topic: el?.closest('details')?.dataset.topic,
      };
    });
    expect(where.folded).toBe(false);
    if (i < 3) expect(where).toMatchObject({ summary: true, topic: 'Pricing' });
    else expect(where.summary).toBe(false);
  }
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

test('phone menu closes on a link tap, a tap outside and on Escape', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'The menu is the phone layout');
  await page.goto('/');
  const toggle = page.getByLabel('Menu');
  const panel = page.locator('.menu__panel');
  await toggle.click();
  await expect(panel).toBeVisible();
  // The popover's toggle reports itself expanded (read from Chrome's own accessibility tree, which knows popovers).
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const button = nodes.find((n) => n.role?.value === 'button' && n.name?.value === 'Menu');
  expect(button?.properties?.find((p) => p.name === 'expanded')?.value.value).toBe(true);
  await axe(page, 'Menu open');
  // Escape closes it and puts focus back on the toggle.
  await panel.getByRole('link', { name: 'Pricing' }).focus();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(toggle).toBeFocused();

  // A tap on the scrim below the header closes it.
  await toggle.click();
  await expect(panel).toBeVisible();
  await page.mouse.click(30, 700);
  await expect(panel).toBeHidden();

  await toggle.click();
  await panel.getByRole('link', { name: 'Pricing' }).click();
  await expect(panel).toBeHidden();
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
  const words = page.locator('.hero [data-roll]').first().locator('.roll__w');
  if (!(await reducedMotion(page))) {
    // Mid-roll another phrase shows; then skip to the end of the roll (4 x 2.8 s), which stops on the first pair.
    await expect(words.nth(1)).toBeVisible({ timeout: 5000 });
    await page.evaluate(() =>
      document.querySelectorAll('.roll__w').forEach((w) => w.getAnimations().forEach((a) => a.finish())),
    );
  }
  await expect(words.first()).toBeVisible();
  await expect(words.first()).toHaveText('attention');
  for (const i of [1, 2, 3]) await expect(words.nth(i)).toBeHidden();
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
  // The studio band, then Baseline (shoot day, reels delivered, 5x), then Lucid (reels delivered; its half day is
  // a fraction that doesn't count).
  await expect(stats).toHaveCount(7);
  for (const row of await page.locator('[data-stats]').all()) await row.scrollIntoViewIfNeeded();
  await expect(stats).toHaveText(['50+', '5+', '100+', '1', '20', '5x', '12'], { timeout: 4000 });
});

test('a landing tile opens every reel of its own case, and closing returns to the landing page', async ({ page }) => {
  await page.goto('/');
  // The Lucid carousel holds all six of its reels, and its feed holds only Lucid's.
  const lucid = page.locator('#work a[data-reel-group="lucid-strategic-intelligence"]');
  await expect(lucid).toHaveCount(6);
  const dialog = await openPlayer(page, lucid.first());
  await expect(dialog.locator('.player__slide')).toHaveCount(6);
  await expect(dialog.locator('[data-player-count]')).toHaveText('01 / 06');
  await expect(dialog.locator('.player__video').first()).toHaveAttribute('src', /\/lucid-strategic-intelligence\//);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/$/);
  // A Baseline tile then opens Baseline's feed instead.
  await openPlayer(page, page.locator('#work a[data-reel-group="baseline-energy"]').first());
  await expect(dialog.locator('.player__slide')).toHaveCount(4);
  await expect(dialog.locator('.player__video').first()).toHaveAttribute('src', /\/baseline-energy\//);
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

test('a reel tile opens the feed at that reel, and closing drops every video', async ({ page }) => {
  await page.goto('/');
  const tile = page.locator('a[data-reel-sources]').first();
  const dialog = await openPlayer(page, tile);
  const first = dialog.locator('.player__video').first();
  await expect(first).toHaveAttribute('src', /\/baseline-energy\/.+\.mp4$/);
  await expect(dialog.locator('[data-player-count]')).toHaveText('01 / 04');
  await axe(page, 'Reel player open');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(dialog.locator('.player__video[src]')).toHaveCount(0);
  await expect(tile).toBeFocused();
});

test('case study reels are tiles that open the shared player and load no video until pressed', async ({ page }) => {
  const mp4s: string[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('.mp4')) mp4s.push(r.url());
  });
  await page.goto('/work/baseline-energy/');
  const tiles = page.locator('.cs-reels a[data-reel-sources]');
  await expect(tiles).toHaveCount(4);
  // Without JS each tile is a link to its own video file.
  await expect(tiles.first()).toHaveAttribute('href', /\/baseline-energy\/timing-gap-v2\.mp4$/);
  await page.mouse.wheel(0, 3000);
  await page.waitForTimeout(500);
  expect(mp4s).toEqual([]);
  // Pressing anywhere on the poster opens the feed at that reel.
  await tiles.nth(1).locator('.reel__poster').click({ position: { x: 30, y: 200 } });
  const dialog = page.locator('dialog.player');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.player__video').nth(1)).toHaveAttribute('src', /\/restaurant-owners/);
  await expect(dialog.locator('[data-player-count]')).toHaveText('02 / 04');
});

test('clicking the background around the reel closes the player', async ({ page, isMobile }) => {
  test.skip(isMobile, 'On phones the reel fills the screen');
  await page.goto('/');
  const dialog = await openPlayer(page);
  // Clicking the video itself keeps it open.
  await page.locator('.player__video').first().click({ position: { x: 100, y: 100 } });
  await expect(dialog).toBeVisible();
  await page.mouse.click(120, 400);
  await expect(dialog).toBeHidden();
  await expect(page.locator('.player__video[src]')).toHaveCount(0);
});

test('each Work carousel turns by button, key and click, and its front reel opens the player', async ({ page }) => {
  await page.goto('/');
  const cover = page.locator('[data-cover]').first();
  await cover.scrollIntoViewIfNeeded();
  const items = cover.locator('[data-cover-item]');
  const count = cover.locator('[data-cover-count]');
  await expect(count).toHaveText('01 / 04');
  await expect(items.nth(0)).toHaveAttribute('data-pos', '0');
  await cover.getByRole('button', { name: 'Next reel' }).click();
  await expect(count).toHaveText('02 / 04');
  await expect(items.nth(1)).toHaveAttribute('data-pos', '0');
  // Only the front reel is in the Tab order; a side reel is a preview.
  await expect(items.nth(0).locator('a')).toHaveAttribute('tabindex', '-1');
  await expect(items.nth(1).locator('a')).toHaveAttribute('tabindex', '0');
  await items.nth(1).locator('a').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(count).toHaveText('01 / 04');
  await expect(items.nth(0).locator('a')).toBeFocused();
  // It wraps: back from the first reel is the last.
  await page.keyboard.press('ArrowLeft');
  await expect(count).toHaveText('04 / 04');
  // Clicking a side reel brings it forward without opening the player.
  // (Its outer edge: the front reel covers its inner part. Wait out the 0.7 s turn before measuring.)
  await page.waitForTimeout(800);
  const box = (await items.nth(0).boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.85, box.y + box.height / 2);
  await expect(count).toHaveText('01 / 04');
  await expect(page.locator('dialog.player')).not.toHaveAttribute('open');
  await items.nth(0).locator('a').click();
  await expect(page.locator('dialog.player')).toHaveAttribute('open');
  await expect(page.locator('[data-player-count]')).toHaveText('01 / 04');
});

test('hovering a reel previews it, and clicking opens the player from the same moment', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Hover previews are for a mouse or trackpad');
  await page.goto('/');
  const cover = page.locator('[data-cover]').first();
  await cover.scrollIntoViewIfNeeded();
  const tile = cover.locator('[data-cover-item]').first().locator('a');
  const box = (await tile.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  // Reduced motion keeps the poster still.
  if (await reducedMotion(page)) {
    await page.waitForTimeout(600);
    await expect(tile.locator('video')).toHaveCount(0);
    return;
  }
  await expect(tile).toHaveClass(/is-previewing/, { timeout: 8000 });
  await expect(tile.locator('.reel__play path')).toHaveAttribute('d', /h3/);
  await expect(tile.locator('.reel__len')).not.toHaveText('0:32', { timeout: 8000 });
  const at = await tile.locator('video').evaluate((v: HTMLVideoElement) => v.currentTime);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  const playing = page.locator('.player__video[src]').first();
  await expect.poll(() => playing.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 8000 }).toBeGreaterThanOrEqual(at);
  // Leaving the tile put its time and play badge back.
  await expect(tile.locator('.reel__len')).toHaveText('0:32');
  await expect(tile.locator('.reel__play path')).toHaveAttribute('d', /Z$/);
});

test('a reel faded out on close plays at full volume after the player reopens', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Volume is the same on every device; one run is enough');
  await page.goto('/');
  const cover = page.locator('[data-cover]').first();
  await cover.scrollIntoViewIfNeeded();
  const dialog = page.locator('dialog.player');
  await cover.locator('[data-cover-item]').first().locator('a').click();
  const first = dialog.locator('.player__video').first();
  await expect.poll(() => first.evaluate((v: HTMLVideoElement) => !v.paused), { timeout: 8000 }).toBe(true);
  await page.waitForTimeout(1000);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toHaveAttribute('open');
  // Reopen on the second reel, then go back up to the first.
  await cover.getByRole('button', { name: 'Next reel' }).click();
  await page.waitForTimeout(800);
  await cover.locator('[data-cover-item]').nth(1).locator('a').click();
  await expect(dialog.locator('[data-player-count]')).toHaveText('02 / 04');
  await page.keyboard.press('ArrowUp');
  await expect(dialog.locator('[data-player-count]')).toHaveText('01 / 04');
  await expect.poll(() => first.evaluate((v: HTMLVideoElement) => !v.paused), { timeout: 8000 }).toBe(true);
  expect(await first.evaluate((v: HTMLVideoElement) => v.volume)).toBe(1);
});

test('closing mid-scroll stops the sound and gives the page its scroll back', async ({ page, isMobile }) => {
  test.skip(isMobile, 'On phones the reel fills the screen');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  const dialog = await openPlayer(page);
  await page.mouse.move(120, 400);
  await page.mouse.wheel(0, 900);
  await page.mouse.click(120, 400);
  await expect(dialog).not.toHaveAttribute('open');
  await expect(page.locator('.player__video[src]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('where volume is read-only (iPhone), Close silences the reel at once', async ({ page }) => {
  // iOS ignores writes to volume: emulate that, so the sound can't fade.
  await page.addInitScript(() => {
    const d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'volume')!;
    Object.defineProperty(HTMLMediaElement.prototype, 'volume', { get: d.get, set() {}, configurable: true });
  });
  await page.goto('/');
  const dialog = await openPlayer(page);
  const v = dialog.locator('.player__video').first();
  await expect.poll(() => v.evaluate((el: HTMLVideoElement) => !el.paused), { timeout: 8000 }).toBe(true);
  await dialog.locator('[data-player-close]').click();
  // Paused before the player has finished fading out.
  expect(await v.evaluate((el: HTMLVideoElement) => el.paused || !el.getAttribute('src'))).toBe(true);
  await expect(dialog).not.toHaveAttribute('open');
});

test('a volume key after opening with the mouse shows no focus ring in the player', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Mouse and hardware keys are a desktop case');
  await page.goto('/');
  await openPlayer(page);
  await page.keyboard.press('AudioVolumeUp');
  await page.keyboard.press('AudioVolumeDown');
  const ringed = await page.evaluate(() =>
    [...document.querySelectorAll('dialog.player, dialog.player *')]
      .filter((el) => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none').length,
  );
  expect(ringed).toBe(0);
  // Arrow keys still move between reels.
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-player-count]')).toHaveText('02 / 04');
});

test('swiping or scrolling the feed moves to the next reel and pauses the last', async ({ page }) => {
  await page.goto('/work/lucid-strategic-intelligence/');
  await openPlayer(page);
  const feed = page.locator('[data-player-feed]');
  const count = page.locator('[data-player-count]');
  await expect(count).toHaveText('01 / 06');
  await feed.evaluate((f) => f.scrollBy({ top: f.clientHeight, behavior: 'instant' }));
  await expect(count).toHaveText('02 / 06');
  await expect(page.locator('[data-player-live]')).toHaveText(/^Reel 2 of 6: /);
  await expect.poll(() => page.locator('.player__video').first().evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await expect(page.locator('.player__video').nth(1)).toHaveAttribute('src', /\/bank-financing/);
});

test('the reels either side of the one playing buffer ahead, and only those', async ({ page }) => {
  await page.goto('/work/lucid-strategic-intelligence/');
  await openPlayer(page, page.locator('a[data-reel-sources]').nth(2));
  const videos = page.locator('.player__video');
  await expect(page.locator('[data-player-count]')).toHaveText('03 / 06');
  const state = () => videos.evaluateAll((vs: HTMLVideoElement[]) => vs.map((v) => (v.getAttribute('src') ? v.preload : '-')));
  await expect.poll(state).toEqual(['-', 'auto', 'auto', 'auto', '-', '-']);
});

test('where preload is ignored (iPhone), the next reel warms up silently and is ready before the swipe', async ({ page }) => {
  // iOS Safari keeps a paused video at preload="none"/"metadata" whatever the page asks: emulate that.
  await page.addInitScript(() => {
    const d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'preload')!;
    Object.defineProperty(HTMLMediaElement.prototype, 'preload', { get: d.get, set() {}, configurable: true });
  });
  await page.goto('/work/lucid-strategic-intelligence/');
  await openPlayer(page);
  const next = page.locator('.player__video').nth(1);
  await expect.poll(() => next.evaluate((v: HTMLVideoElement) => v.readyState), { timeout: 10000 }).toBeGreaterThanOrEqual(2);
  // Left paused at the start, with its sound setting as it was.
  await expect.poll(() => next.evaluate((v: HTMLVideoElement) => v.paused && !v.muted && v.currentTime === 0 && !v.dataset.priming)).toBe(true);
  await page.locator('[data-player-feed]').evaluate((f) => f.scrollBy({ top: f.clientHeight, behavior: 'instant' }));
  await expect(page.locator('[data-player-count]')).toHaveText('02 / 06');
  await expect.poll(() => next.evaluate((v: HTMLVideoElement) => !v.paused && !v.muted)).toBe(true);
});

test('on a phone the reel counter and Close sit apart over a top shade', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Phone layout');
  await page.goto('/');
  const dialog = await openPlayer(page);
  const count = await dialog.locator('[data-player-count]').boundingBox();
  const close = await dialog.locator('[data-player-close]').boundingBox();
  expect(count && close).toBeTruthy();
  // Well apart, and on one line (their centres within a pixel).
  expect(close!.x - (count!.x + count!.width)).toBeGreaterThan(120);
  expect(Math.abs(count!.y + count!.height / 2 - (close!.y + close!.height / 2))).toBeLessThan(1.5);
  const shade = await dialog.evaluate((d) => getComputedStyle(d, '::before').backgroundImage);
  expect(shade).toContain('linear-gradient');
});

test('the reel feed works from the keyboard on the landing and case study pages', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Keyboard check runs on desktop');
  for (const path of ['/', '/work/lucid-strategic-intelligence/']) {
    await page.goto(path);
    const tile = page.locator('a[data-reel-sources]').first();
    await tile.focus();
    await page.keyboard.press('Enter');
    const slides = page.locator('dialog.player .player__slide');
    await expect(slides.first()).toHaveAttribute('aria-label', /^Reel 1 of \d: .+/);
    const play = slides.first().locator('.player__play');
    await expect(play).toBeFocused();
    await expect(play).toHaveAttribute('aria-label', 'Pause');
    const v = slides.first().locator('video');
    await v.evaluate((el: HTMLVideoElement) => el.readyState >= 3 && !el.paused || new Promise((r) => el.addEventListener('playing', r, { once: true })));
    await page.keyboard.press('Space');
    await expect.poll(() => v.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true);
    await expect(play).toHaveAttribute('aria-label', 'Play');
    // Every control shows the site's focus ring.
    expect(await play.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
    // Tab: seek, mute, full screen, then the reel arrows (Previous is disabled on the first reel) and Close.
    // Other reels are out of the tab order.
    const order: string[] = [];
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab');
      order.push(await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim() ?? ''));
    }
    expect(order).toEqual(['Seek', 'Mute', 'Full screen', 'Next reel', 'Close reels']);
    // Down arrow moves to the next reel; its play button takes focus if focus was in the reel.
    await play.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-player-count]')).toHaveText(/^02 \//);
    await expect(slides.nth(1).locator('.player__play')).toBeFocused();
    await expect.poll(() => slides.nth(1).locator('video').evaluate((el: HTMLVideoElement) => el.paused)).toBe(false);
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog.player')).toBeHidden();
    await expect(tile).toBeFocused();
  }
});
