import { site } from './site';
import { faq } from '../content/faq';
import { priceRange } from '../content/pricing';
import { reelSources, type CaseStudy, type Reel } from '../content/work';

type JsonLd = Record<string, unknown>;

const orgId = `${site.url}/#organization`;
const websiteId = `${site.url}/#website`;

/** Organization: on every page, via the base layout. */
export function organization(): JsonLd {
  return {
    '@type': 'Organization',
    '@id': orgId,
    name: site.name,
    url: `${site.url}/`,
    logo: `${site.url}/favicon.svg`,
    email: site.email,
    sameAs: [site.instagram],
  };
}

/** WebSite: on every page, via the base layout. */
export function website(): JsonLd {
  return {
    '@type': 'WebSite',
    '@id': websiteId,
    url: `${site.url}/`,
    name: site.name,
    inLanguage: site.lang,
    publisher: { '@id': orgId },
  };
}

/** LocalBusiness: a service-area business with no public street address. */
export function localBusiness(): JsonLd {
  return {
    '@type': 'ProfessionalService',
    '@id': `${site.url}/#business`,
    name: site.name,
    url: `${site.url}/`,
    description: site.defaultDescription,
    email: site.email,
    image: `${site.url}${site.defaultOgImage}`,
    priceRange: priceRange(),
    parentOrganization: { '@id': orgId },
    address: {
      '@type': 'PostalAddress',
      addressLocality: site.city,
      addressRegion: site.region,
      addressCountry: site.country,
    },
    areaServed: site.areaServed.map((name) => ({ '@type': 'City', name })),
    sameAs: [site.instagram],
  };
}

/** FAQPage: generated from the same list the page renders. */
export function faqPage(): JsonLd {
  return {
    '@type': 'FAQPage',
    '@id': `${site.url}/#faq`,
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };
}

/** BreadcrumbList: Home › Work › page. */
export function breadcrumbs(items: { name: string; path: string }[]): JsonLd {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${site.url}${item.path}`,
    })),
  };
}

/** Wrap nodes in one @graph so the page carries a single JSON-LD block. */
export function graph(nodes: JsonLd[]): string {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replace(/</g, '\\u003c');
}

/** VideoObject: one per reel on its case study page. */
export function videoObject(cs: CaseStudy, reel: Reel, posterPath: string): JsonLd {
  return {
    '@type': 'VideoObject',
    '@id': `${site.url}${cs.path}#reel-${reel.slug}`,
    name: videoTitle(cs, reel),
    description: videoDescription(cs, reel),
    thumbnailUrl: `${site.url}${posterPath}`,
    uploadDate: reel.delivered,
    duration: `PT${reel.seconds}S`,
    contentUrl: reelSources(cs, reel).h264,
    publisher: { '@id': orgId },
  };
}

export const videoTitle = (cs: CaseStudy, reel: Reel) => `${cs.brand}: ${reel.caption}`;
export const videoDescription = (cs: CaseStudy, reel: Reel) =>
  `${reel.caption} A talking-head reel for ${cs.brand}, shot and edited by ${site.name} with ${cs.agency}.`;
