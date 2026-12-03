import { CatalogProduct, ProductCategoryInfo } from '../data/catalog';

function getSiteUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
}

function resolveSiteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const origin = getSiteUrl();
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${origin}${normalizedPath}`;
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(url: string) {
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

function setPageJsonLd(id: string, data: object | null) {
  const existing = document.getElementById(id);
  if (!data) {
    existing?.remove();
    return;
  }
  const script = existing || document.createElement('script');
  script.id = id;
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(data);
  if (!existing) document.head.appendChild(script);
}

export function applyHomeSeo(products: CatalogProduct[], faqs: { q: string; a: string }[]) {
  const title = 'Yoga Mat Türkiye by Eda – Yoga, Pilates ve Wellness Ekipmanları';
  const desc =
    'Kişiselleştirilebilir yoga matları, pilates ekipmanları, özel logo ve tasarım üretimi ile stüdyo, otel ve kurumsal tedarik çözümleri.';
  const homeUrl = resolveSiteUrl('/');

  document.title = title;
  setMetaTag('name', 'description', desc);
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', desc);
  setMetaTag('property', 'og:url', homeUrl);
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', desc);
  setCanonical(homeUrl);

  setPageJsonLd('page-jsonld', {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Yoga Mat Türkiye Ürün Kataloğu',
    numberOfItems: products.length,
    itemListElement: products.slice(0, 12).map((p, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: resolveSiteUrl(p.canonicalUrl),
      name: p.name,
    })),
  });

  setPageJsonLd('faq-jsonld', {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.a,
      },
    })),
  });
}

export function applyCategorySeo(category: ProductCategoryInfo, products: CatalogProduct[]) {
  const categoryUrl = resolveSiteUrl(`/kategori/${category.slug}`);
  document.title = category.seoTitle;
  setMetaTag('name', 'description', category.metaDescription);
  setMetaTag('property', 'og:title', category.seoTitle);
  setMetaTag('property', 'og:description', category.metaDescription);
  setMetaTag('property', 'og:url', categoryUrl);
  setCanonical(categoryUrl);

  setPageJsonLd('page-jsonld', {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: resolveSiteUrl('/') },
      {
        '@type': 'ListItem',
        position: 2,
        name: category.name,
        item: categoryUrl,
      },
    ],
  });

  setPageJsonLd('faq-jsonld', {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: category.name,
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: resolveSiteUrl(p.canonicalUrl),
      name: p.name,
    })),
  });
}

export function applyProductSeo(
  product: CatalogProduct,
  genuineReviews: { authorName: string; rating: number; comment: string; createdAt: string }[]
) {
  const productUrl = resolveSiteUrl(product.canonicalUrl);
  document.title = product.seoTitle;
  setMetaTag('name', 'description', product.metaDescription);
  setMetaTag('property', 'og:title', product.seoTitle);
  setMetaTag('property', 'og:description', product.metaDescription);
  setMetaTag('property', 'og:url', productUrl);
  setMetaTag('name', 'twitter:title', product.seoTitle);
  setMetaTag('name', 'twitter:description', product.metaDescription);
  setCanonical(productUrl);

  const productSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    category: product.categoryLabel,
    brand: {
      '@type': 'Brand',
      name: 'Yoga Mat Türkiye by Eda',
    },
    url: productUrl,
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'TRY',
      availability: 'https://schema.org/InStock',
      businessFunction: 'http://purl.org/goodrelations/v1#Sell',
    },
  };

  if (product.material) {
    productSchema.material = product.material;
  }

  if (genuineReviews.length > 0) {
    const avg =
      genuineReviews.reduce((sum, r) => sum + r.rating, 0) / genuineReviews.length;
    productSchema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(avg.toFixed(1)),
      reviewCount: genuineReviews.length,
    };
    productSchema.review = genuineReviews.map((r) => ({
      '@type': 'Review',
      author: { '@type': 'Person', name: r.authorName },
      reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5 },
      reviewBody: r.comment,
      datePublished: r.createdAt.slice(0, 10),
    }));
  }

  setPageJsonLd('page-jsonld', productSchema);
  setPageJsonLd('faq-jsonld', {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: resolveSiteUrl('/') },
      {
        '@type': 'ListItem',
        position: 2,
        name: product.categoryLabel,
        item: resolveSiteUrl(`/kategori/${product.category}`),
      },
      { '@type': 'ListItem', position: 3, name: product.name, item: productUrl },
    ],
  });
}
