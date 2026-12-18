// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://proofreelmedia.ca',
  output: 'static',
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
    // Inline the stylesheet: it is small, and the first paint then needs no extra request.
    inlineStylesheets: 'always',
  },
  compressHTML: true,
  vite: {
    build: {
      // Keep every font a file of its own (cached once for every page), never a base64 copy inside each page's CSS.
      assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined),
    },
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404'),
    }),
  ],
});
