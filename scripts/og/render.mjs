// Renders the Open Graph images in public/og/ from the HTML templates here.
// Usage: node scripts/og/render.mjs   (set CHROME_PATH to use a local Chrome)
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const logo = await readFile(new URL('../../src/assets/brand/logo-inline.svg', import.meta.url), 'utf8');

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const name of ['default']) {
  await page.goto(pathToFileURL(`${here}${name}.html`).href);
  await page.evaluate((svg) => {
    document.getElementById('logo').innerHTML = svg.replace('var(--color-accent-rec)', '#ff4b33');
  }, logo);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public/og/${name}.png` });
  console.log(`public/og/${name}.png`);
}
await browser.close();
