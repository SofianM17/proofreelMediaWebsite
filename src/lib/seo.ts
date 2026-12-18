import { site } from './site';

export interface SeoProps {
  /** Page title, without the brand suffix. Omit on the home page. */
  title?: string;
  description?: string;
  /** Path of the Open Graph image under /public, 1200x630 PNG. */
  ogImage?: string;
  ogType?: 'website' | 'article';
  noindex?: boolean;
}

export function pageTitle(title?: string): string {
  return title ? `${title} | ${site.name}` : `Calgary Videographer & Social Media Video Production | ${site.name}`;
}

export function absoluteUrl(path: string): string {
  return new URL(path, site.url).toString();
}
