import { CATALOG_PRODUCTS, CATEGORIES } from '../data/catalog.ts';
import { JOURNAL_ARTICLES } from '../data/journal.ts';

export const CANONICAL_SITE_URL = 'https://yogamatturkiye.com.tr';

export function buildRobotsTxt(): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    '',
    `Sitemap: ${CANONICAL_SITE_URL}/sitemap.xml`,
    '',
  ].join('\n');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildSitemapXml(): string {
  const entries: { loc: string; changefreq: string; priority: string }[] = [
    { loc: `${CANONICAL_SITE_URL}/`, changefreq: 'weekly', priority: '1.0' },
    { loc: `${CANONICAL_SITE_URL}/rehber`, changefreq: 'monthly', priority: '0.7' },
    ...CATEGORIES.map((c) => ({
      loc: `${CANONICAL_SITE_URL}/kategori/${c.slug}`,
      changefreq: 'weekly',
      priority: '0.8',
    })),
    ...JOURNAL_ARTICLES.map((a) => ({
      loc: `${CANONICAL_SITE_URL}/rehber/${a.slug}`,
      changefreq: 'monthly',
      priority: '0.6',
    })),
    ...CATALOG_PRODUCTS.map((p) => ({
      loc: `${CANONICAL_SITE_URL}/urunler/${p.slug}`,
      changefreq: 'weekly',
      priority: '0.9',
    })),
  ];

  const urlTags = entries
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlTags}\n</urlset>\n`;
}
