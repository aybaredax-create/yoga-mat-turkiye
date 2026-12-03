import type { CatalogProduct, ProductCategoryInfo } from '../data/catalog';
import type { JournalArticle } from '../data/journal';
import { trackPageView } from './analytics';

export const CANONICAL_DOMAIN = 'https://yogamatturkiye.com.tr';
export const SEO_BRAND_NAME = 'Yoga Mat Türkiye';
export const DEFAULT_OG_IMAGE_PATH = '/assets/seo/kurumsal-yoga-pilates-ekipman-seckisi.webp';

// Future multi-language architecture readiness (/tr/, /en/, /ar/) without emitting fake hreflang links
export const SUPPORTED_LOCALES = ['tr'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: SupportedLocale = 'tr';

export function stripLocalePrefix(pathname: string): {
  locale: SupportedLocale;
  cleanPath: string;
} {
  const match = pathname.match(/^\/(tr)(?:\/(.*))?$/i);
  if (match) {
    return {
      locale: 'tr',
      cleanPath: `/${match[2] || ''}`,
    };
  }
  return { locale: DEFAULT_LOCALE, cleanPath: pathname || '/' };
}

export function resolveCanonicalUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl.replace(/^http:\/\//i, 'https://');
  }
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  const cleanPath =
    normalizedPath.length > 1 ? normalizedPath.replace(/\/+$/, '') : normalizedPath;
  return `${CANONICAL_DOMAIN}${cleanPath}`;
}

const PRODUCT_SHARE_IMAGE_MAP: Record<string, string> = {
  'yilbasina-ozel-ekoseli-yoga-mat': '/assets/seo/yilbasina-ozel-ekoseli-yoga-mat-bordo.webp',
  'dogal-tasli-yoga-mati': '/assets/seo/dogal-tasli-yoga-mati-kum-tasi.webp',
  'profesyonel-kaymaz-yoga-mat': '/assets/seo/pu-kaucuk-profesyonel-kaymaz-yoga-mat.webp',
  'pu-kaucuk-yoga-mat': '/assets/seo/pu-kaucuk-profesyonel-kaymaz-yoga-mat.webp',
  'cork-yoga-mat': '/assets/seo/dogal-mantar-cork-yoga-mat.webp',
  'ozel-logolu-yoga-mat': '/assets/seo/ozel-logolu-yoga-mat-kurumsal.webp',
  'katlanabilir-yoga-mat': '/assets/seo/katlanabilir-yoga-mat-kum-beji.webp',
  'ekstra-kalin-yoga-mat': '/assets/seo/nbr-ekstra-kalin-yoga-mat-gul-kurusu.webp',
  'nbr-yoga-mat': '/assets/seo/nbr-ekstra-kalin-yoga-mat-gul-kurusu.webp',
};

export function getProductShareImageUrl(product: CatalogProduct): string {
  if (product.hasDedicatedPhoto && product.heroImage) {
    return resolveCanonicalUrl(product.heroImage);
  }
  const mapped = PRODUCT_SHARE_IMAGE_MAP[product.slug];
  return resolveCanonicalUrl(mapped || DEFAULT_OG_IMAGE_PATH);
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
  const title = 'Yoga Mat Türkiye | Yoga, Pilates ve Wellness Ekipmanları';
  const desc =
    'Kişiselleştirilebilir yoga matları, pilates ekipmanları, özel logo ve özel üretim çözümleri ile stüdyo, otel ve kurumsal tedarik.';
  const homeUrl = resolveCanonicalUrl('/');
  const ogImage = resolveCanonicalUrl(DEFAULT_OG_IMAGE_PATH);

  document.title = title;
  setMetaTag('name', 'robots', 'index, follow');
  setMetaTag('name', 'description', desc);
  setMetaTag('property', 'og:type', 'website');
  setMetaTag('property', 'og:site_name', SEO_BRAND_NAME);
  setMetaTag('property', 'og:locale', 'tr_TR');
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', desc);
  setMetaTag('property', 'og:url', homeUrl);
  setMetaTag('property', 'og:image', ogImage);
  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', desc);
  setMetaTag('name', 'twitter:image', ogImage);
  setCanonical(homeUrl);
  trackPageView('/', title);

  setPageJsonLd('page-jsonld', {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Yoga Mat Türkiye Ürün Kataloğu',
    numberOfItems: products.length,
    itemListElement: products.map((p, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: resolveCanonicalUrl(p.canonicalUrl),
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
  const categoryUrl = resolveCanonicalUrl(`/kategori/${category.slug}`);
  const ogImage =
    products.length > 0 ? getProductShareImageUrl(products[0]) : resolveCanonicalUrl(DEFAULT_OG_IMAGE_PATH);

  document.title = category.seoTitle;
  setMetaTag('name', 'robots', 'index, follow');
  setMetaTag('name', 'description', category.metaDescription);
  setMetaTag('property', 'og:type', 'website');
  setMetaTag('property', 'og:site_name', SEO_BRAND_NAME);
  setMetaTag('property', 'og:locale', 'tr_TR');
  setMetaTag('property', 'og:title', category.seoTitle);
  setMetaTag('property', 'og:description', category.metaDescription);
  setMetaTag('property', 'og:url', categoryUrl);
  setMetaTag('property', 'og:image', ogImage);
  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', category.seoTitle);
  setMetaTag('name', 'twitter:description', category.metaDescription);
  setMetaTag('name', 'twitter:image', ogImage);
  setCanonical(categoryUrl);
  trackPageView(`/kategori/${category.slug}`, category.seoTitle);

  setPageJsonLd('page-jsonld', {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: resolveCanonicalUrl('/') },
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
      url: resolveCanonicalUrl(p.canonicalUrl),
      name: p.name,
    })),
  });
}

export function applyProductSeo(
  product: CatalogProduct,
  genuineReviews: { authorName: string; rating: number; comment: string; createdAt: string }[]
) {
  const productUrl = resolveCanonicalUrl(product.canonicalUrl);
  const ogImage = getProductShareImageUrl(product);

  document.title = product.seoTitle;
  setMetaTag('name', 'robots', 'index, follow');
  setMetaTag('name', 'description', product.metaDescription);
  setMetaTag('property', 'og:type', 'product');
  setMetaTag('property', 'og:site_name', SEO_BRAND_NAME);
  setMetaTag('property', 'og:locale', 'tr_TR');
  setMetaTag('property', 'og:title', product.seoTitle);
  setMetaTag('property', 'og:description', product.metaDescription);
  setMetaTag('property', 'og:url', productUrl);
  setMetaTag('property', 'og:image', ogImage);
  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', product.seoTitle);
  setMetaTag('name', 'twitter:description', product.metaDescription);
  setMetaTag('name', 'twitter:image', ogImage);
  setCanonical(productUrl);
  trackPageView(product.canonicalUrl, product.seoTitle);

  // Strict non-fabricated Product schema matching visible page fields
  const productSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: ogImage,
    description: product.description,
    category: product.categoryLabel,
    url: productUrl,
    brand: {
      '@type': 'Brand',
      name: 'YOGA MAT TÜRKİYE',
    },
  };

  if (product.material) {
    productSchema.material = product.material;
  }
  if (product.colors.length > 0) {
    productSchema.color = product.colors.map((c) => c.name);
  }
  if (product.dimensions) {
    productSchema.size = product.dimensions;
  }
  if (product.thickness) {
    productSchema.additionalProperty = [
      {
        '@type': 'PropertyValue',
        name: 'Kalınlık',
        value: product.thickness,
      },
    ];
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
      { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: resolveCanonicalUrl('/') },
      {
        '@type': 'ListItem',
        position: 2,
        name: product.categoryLabel,
        item: resolveCanonicalUrl(`/kategori/${product.category}`),
      },
      { '@type': 'ListItem', position: 3, name: product.name, item: productUrl },
    ],
  });
}

export function applyJournalSeo(article?: JournalArticle) {
  const path = article ? `/rehber/${article.slug}` : '/rehber';
  const url = resolveCanonicalUrl(path);
  const title = article
    ? article.seoTitle
    : 'Ekipman Rehberi ve Journal | Yoga Mat Türkiye';
  const desc = article
    ? article.metaDescription
    : 'Yoga matı seçimi, malzeme karşılaştırmaları, pilates ekipmanları ve kurumsal stüdyo planlama rehberleri.';
  const ogImage = resolveCanonicalUrl(DEFAULT_OG_IMAGE_PATH);

  document.title = title;
  setMetaTag('name', 'robots', 'index, follow');
  setMetaTag('name', 'description', desc);
  setMetaTag('property', 'og:type', article ? 'article' : 'website');
  setMetaTag('property', 'og:site_name', SEO_BRAND_NAME);
  setMetaTag('property', 'og:locale', 'tr_TR');
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', desc);
  setMetaTag('property', 'og:url', url);
  setMetaTag('property', 'og:image', ogImage);
  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', desc);
  setMetaTag('name', 'twitter:image', ogImage);
  setCanonical(url);
  trackPageView(path, title);

  setPageJsonLd('page-jsonld', {
    '@context': 'https://schema.org',
    '@type': article ? 'Article' : 'CollectionPage',
    headline: article ? article.title : 'Yoga Mat Türkiye Ekipman Rehberi',
    description: desc,
    url,
    publisher: {
      '@type': 'Organization',
      name: 'YOGA MAT TÜRKİYE',
      logo: {
        '@type': 'ImageObject',
        url: resolveCanonicalUrl('/assets/ymt-logo-emblem.png'),
      },
    },
  });

  setPageJsonLd('faq-jsonld', {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: article
      ? [
          { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: resolveCanonicalUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Rehber & Journal', item: resolveCanonicalUrl('/rehber') },
          { '@type': 'ListItem', position: 3, name: article.title, item: url },
        ]
      : [
          { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: resolveCanonicalUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Rehber & Journal', item: url },
        ],
  });
}

export function applyNotFoundSeo(pathname: string) {
  const title = 'Sayfa Bulunamadı (404) | Yoga Mat Türkiye';
  const desc = 'Aradığınız sayfa bulunamadı. Yoga Mat Türkiye ürün kataloğu ve iletişim kanallarına dönebilirsiniz.';
  document.title = title;
  setMetaTag('name', 'robots', 'noindex, nofollow');
  setMetaTag('name', 'description', desc);
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', desc);
  setMetaTag('property', 'og:url', resolveCanonicalUrl(pathname || '/404'));
  setPageJsonLd('page-jsonld', null);
  setPageJsonLd('faq-jsonld', null);
}
