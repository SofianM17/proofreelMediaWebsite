import { site } from './site';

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
    priceRange: site.priceRange,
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

/** Wrap nodes in one @graph so the page carries a single JSON-LD block. */
export function graph(nodes: JsonLd[]): string {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replace(/</g, '\\u003c');
}
