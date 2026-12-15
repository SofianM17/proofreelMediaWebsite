import type { APIRoute } from 'astro';
import { getImage } from 'astro:assets';
import { caseStudies, reelSources } from '../content/work';
import { videoDescription, videoTitle } from '../lib/schema';
import { site } from '../lib/site';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Video sitemap: every reel, on the case study page that plays it, so search engines find them without JS. */
export const GET: APIRoute = async () => {
  const pages = await Promise.all(
    caseStudies.map(async (cs) => {
      const videos = await Promise.all(
        cs.reels.map(async (reel) => {
          const poster = await getImage({ src: reel.poster, width: 720, format: 'webp' });
          return `    <video:video>
      <video:thumbnail_loc>${site.url}${poster.src}</video:thumbnail_loc>
      <video:title>${esc(videoTitle(cs, reel))}</video:title>
      <video:description>${esc(videoDescription(cs, reel))}</video:description>
      <video:content_loc>${reelSources(cs, reel).h264}</video:content_loc>
      <video:duration>${reel.seconds}</video:duration>
      <video:publication_date>${reel.delivered}</video:publication_date>
      <video:family_friendly>yes</video:family_friendly>
    </video:video>`;
        }),
      );
      return `  <url>
    <loc>${site.url}${cs.path}</loc>
${videos.join('\n')}
  </url>`;
    }),
  );
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${pages.join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
