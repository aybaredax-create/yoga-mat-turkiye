import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Compass,
  ExternalLink,
  Layers,
  LayoutGrid,
  MessageCircle,
  Package,
  Rows3,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  CATALOG_PRODUCTS,
  CATEGORIES,
  CatalogProduct,
  MatEndShape,
  ProductCategorySlug,
  searchCatalogWithIntent,
} from './data/catalog';
import { JOURNAL_ARTICLES, JournalArticle } from './data/journal';
import { AppProvider, useApp } from './context/AppContext';
import {
  applyCategorySeo,
  applyHomeSeo,
  applyJournalSeo,
  applyNotFoundSeo,
  stripLocalePrefix,
} from './utils/seo';
import { initGoogleAnalytics } from './utils/analytics';
import {
  buildCorporateQuoteMessage,
  buildCustomProductionMessage,
  buildWhatsAppUrl,
  WHATSAPP_BASE_URL,
  WHATSAPP_NUMBER_DISPLAY,
} from './utils/whatsapp';
import { Header } from './components/Header';
import { ProductCard } from './components/ProductCard';
import { ProductPosterImage } from './components/ProductPosterImage';
import { HeroTartanMatUnroll } from './components/HeroTartanMatUnroll';
import { PackageBuilderSection } from './components/PackageBuilderSection';
import {
  CartDrawer,
  QuoteRequestModal,
  SourcingRequestModal,
} from './components/CartAndQuoteModals';
import { GeminiAssistantDrawer, PixelBlondeAvatar } from './components/GeminiAssistantDrawer';
import type { LegalDocType } from './components/LegalModal';

const ProductDetailView = lazy(() =>
  import('./components/ProductDetailView').then((m) => ({ default: m.ProductDetailView }))
);
const JournalView = lazy(() =>
  import('./components/JournalView').then((m) => ({ default: m.JournalView }))
);
const NotFoundView = lazy(() =>
  import('./components/NotFoundView').then((m) => ({ default: m.NotFoundView }))
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const AccountDashboardModal = lazy(() =>
  import('./components/AccountDashboardModal').then((m) => ({
    default: m.AccountDashboardModal,
  }))
);
const Quick3DModal = lazy(() =>
  import('./components/Quick3DModal').then((m) => ({ default: m.Quick3DModal }))
);
const LegalModal = lazy(() =>
  import('./components/LegalModal').then((m) => ({ default: m.LegalModal }))
);

const FAQS = [
  {
    q: 'Özel logolu yoga matı ve pilates ekipmanı sipariş süreci nasıl işler?',
    a: 'Katalogdan ihtiyacınız olan ürünleri veya Kendi Paketini Oluştur bölümünden setinizi seçerek özel logo seçeneğini işaretleyip teklif talebi gönderebilirsiniz. Ekibimiz logo yerleşimi ve adet bazlı fiyatlandırma ile size dönüş yapar.',
  },
  {
    q: 'Katalogda göremediğim bir yoga veya pilates ekipmanını tedarik edebilir misiniz?',
    a: 'Evet. "Aradığınız Ürünü Bulalım" talep formunu kullanarak aradığınız ürünün adını, görselini veya bağlantısını paylaşabilirsiniz. Talebiniz kaydedilir ve sizin için tedarik seçenekleri araştırılarak dönüş sağlanır.',
  },
  {
    q: 'Ekipman Depom özelliği nasıl çalışır?',
    a: 'Hesabınız içindeki Ekipman Depom alanına stüdyo veya işletme envanterinizi kaydedebilir, adetleri güncelleyebilir ve aylık, 2 aylık, 3 aylık, 6 aylık, yıllık veya özel periyotlarda yenileme hatırlatması alabilirsiniz.',
  },
  {
    q: 'Otel, stüdyo ve kurumsal projeler için toplu tedarik mevcut mu?',
    a: 'Evet. Özel Logo, Özel Tasarım ve Toplu Tedarik hizmetlerimiz oteller, yoga ve pilates stüdyoları, spa merkezleri, spor işletmeleri ve kurumsal projeler için sunulmaktadır.',
  },
];

function MainStorefront() {
  const {
    toastMessage,
    setSourcingModalOpen,
    setQuoteModalOpen,
    setAiDrawerOpen,
  } = useApp();

  const [activeProduct, setActiveProduct] = useState<{
    product: CatalogProduct;
    colorHex?: string;
    endShape?: MatEndShape;
  } | null>(null);
  const [activeJournal, setActiveJournal] = useState<{
    active: boolean;
    articleSlug?: string;
  }>({ active: false });
  const [notFoundPath, setNotFoundPath] = useState<string | null>(null);
  const [quick3D, setQuick3D] = useState<{
    product: CatalogProduct;
    colorHex: string;
    endShape?: MatEndShape;
  } | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<ProductCategorySlug | 'all'>('all');
  const [showFeaturedOnly, setShowFeaturedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [catalogViewMode, setCatalogViewMode] = useState<'grid' | 'single'>('grid');
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // URL Sync for SEO routes (/urunler/:slug, /kategori/:slug, /rehber/:slug?, /, 404)
  useEffect(() => {
    initGoogleAnalytics();

    const syncFromPath = () => {
      const { cleanPath } = stripLocalePrefix(window.location.pathname);
      const path = cleanPath.length > 1 ? cleanPath.replace(/\/+$/, '') : cleanPath;
      const params = new URLSearchParams(window.location.search);
      const qParam = params.get('q');
      if (qParam) setSearchQuery(qParam);

      if (path.startsWith('/urunler/') || path.startsWith('/urun/')) {
        const slug = path.replace(/^\/urunler?\//, '');
        const found = CATALOG_PRODUCTS.find((p) => p.slug === slug);
        if (found) {
          if (path.startsWith('/urun/')) {
            window.history.replaceState({}, '', `/urunler/${found.slug}`);
          }
          setNotFoundPath(null);
          setActiveJournal({ active: false });
          setActiveProduct({ product: found });
          return;
        }
        setActiveProduct(null);
        setActiveJournal({ active: false });
        setNotFoundPath(window.location.pathname);
        applyNotFoundSeo(window.location.pathname);
        return;
      }

      if (path.startsWith('/kategori/')) {
        const slug = path.replace('/kategori/', '') as ProductCategorySlug;
        const cat = CATEGORIES.find((c) => c.slug === slug);
        if (cat) {
          setNotFoundPath(null);
          setActiveJournal({ active: false });
          setActiveProduct(null);
          setSelectedCategory(cat.slug);
          const list = CATALOG_PRODUCTS.filter((p) => p.category === cat.slug);
          applyCategorySeo(cat, list);
          return;
        }
        setActiveProduct(null);
        setActiveJournal({ active: false });
        setNotFoundPath(window.location.pathname);
        applyNotFoundSeo(window.location.pathname);
        return;
      }

      if (path === '/rehber') {
        setNotFoundPath(null);
        setActiveProduct(null);
        setActiveJournal({ active: true });
        applyJournalSeo();
        return;
      }

      if (path.startsWith('/rehber/')) {
        const slug = path.replace('/rehber/', '');
        const article = JOURNAL_ARTICLES.find((a) => a.slug === slug);
        if (article) {
          setNotFoundPath(null);
          setActiveProduct(null);
          setActiveJournal({ active: true, articleSlug: article.slug });
          applyJournalSeo(article);
          return;
        }
        setActiveProduct(null);
        setActiveJournal({ active: false });
        setNotFoundPath(window.location.pathname);
        applyNotFoundSeo(window.location.pathname);
        return;
      }

      if (path === '/' || path === '') {
        setNotFoundPath(null);
        setActiveJournal({ active: false });
        setActiveProduct(null);
        applyHomeSeo(CATALOG_PRODUCTS, FAQS);
        return;
      }

      setActiveProduct(null);
      setActiveJournal({ active: false });
      setNotFoundPath(window.location.pathname);
      applyNotFoundSeo(window.location.pathname);
    };

    syncFromPath();
    window.addEventListener('popstate', syncFromPath);
    return () => window.removeEventListener('popstate', syncFromPath);
  }, []);

  const navigateToProduct = (
    product: CatalogProduct,
    colorHex?: string,
    endShape?: MatEndShape
  ) => {
    setNotFoundPath(null);
    setActiveJournal({ active: false });
    window.history.pushState({}, '', `/urunler/${product.slug}`);
    setActiveProduct({ product, colorHex, endShape });
  };

  const navigateToCategory = (slug: ProductCategorySlug | 'all') => {
    setNotFoundPath(null);
    setActiveJournal({ active: false });
    setActiveProduct(null);
    setSelectedCategory(slug);
    setShowFeaturedOnly(false);
    if (slug === 'all') {
      window.history.pushState({}, '', '/');
      applyHomeSeo(CATALOG_PRODUCTS, FAQS);
    } else {
      const cat = CATEGORIES.find((c) => c.slug === slug);
      window.history.pushState({}, '', `/kategori/${slug}`);
      if (cat) {
        applyCategorySeo(
          cat,
          CATALOG_PRODUCTS.filter((p) => p.category === slug)
        );
      }
    }
    setTimeout(() => {
      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const navigateToJournal = (article?: JournalArticle) => {
    setNotFoundPath(null);
    setActiveProduct(null);
    const targetPath = article ? `/rehber/${article.slug}` : '/rehber';
    window.history.pushState({}, '', targetPath);
    setActiveJournal({ active: true, articleSlug: article?.slug });
    applyJournalSeo(article);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateHome = (anchor?: string) => {
    setNotFoundPath(null);
    setActiveJournal({ active: false });
    setActiveProduct(null);
    window.history.pushState({}, '', '/');
    applyHomeSeo(CATALOG_PRODUCTS, FAQS);
    if (anchor) {
      setTimeout(() => {
        document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const focusSearch = () => {
    if (activeProduct) {
      navigateHome('catalog-section');
      setTimeout(() => searchInputRef.current?.focus(), 250);
    } else {
      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => searchInputRef.current?.focus(), 200);
    }
  };

  const searchResult = useMemo(() => searchCatalogWithIntent(searchQuery), [searchQuery]);

  const displayedProducts = useMemo(() => {
    let list = searchResult.matchedProducts;
    if (selectedCategory !== 'all') {
      list = list.filter((p) => p.category === selectedCategory);
    }
    if (showFeaturedOnly && !searchQuery.trim() && selectedCategory === 'all') {
      list = list.filter((p) => p.featured);
    }
    return list;
  }, [searchResult.matchedProducts, selectedCategory, showFeaturedOnly, searchQuery]);

  const seasonalProduct = useMemo(
    () => CATALOG_PRODUCTS.find((p) => p.isSeasonalHighlight) || CATALOG_PRODUCTS[0],
    []
  );

  const CORPORATE_CAPABILITIES = [
    'Özel Üretim',
    'Özel Logo',
    'Toplu Alım',
    'Kurumsal Tedarik',
    'Stüdyo Tedariki',
    'Otel & Spa Tedariki',
    'Wellness Projeleri',
    'Kurumsal Wellness',
    'Markaya Özel Ürünler',
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1C1917]">
      <Header onNavigateHome={navigateHome} onFocusSearch={focusSearch} />

      <main className="flex-1">
        {notFoundPath ? (
          <Suspense fallback={null}>
            <NotFoundView
              onNavigateHome={navigateHome}
              onOpenContact={() => setLegalDoc('contact')}
            />
          </Suspense>
        ) : activeJournal.active ? (
          <Suspense fallback={null}>
            <JournalView
              articleSlug={activeJournal.articleSlug}
              onBackHome={() => navigateHome()}
              onSelectArticle={navigateToJournal}
              onSelectJournalIndex={() => navigateToJournal()}
              onSelectProduct={navigateToProduct}
            />
          </Suspense>
        ) : activeProduct ? (
          <Suspense fallback={null}>
            <ProductDetailView
              product={activeProduct.product}
              initialColorHex={activeProduct.colorHex}
              initialEndShape={activeProduct.endShape}
              onBack={() => navigateHome('catalog-section')}
              onSelectCategory={(catSlug) => navigateToCategory(catSlug)}
              onSelectProduct={navigateToProduct}
              onOpenQuick3D={(p, c, s) => setQuick3D({ product: p, colorHex: c, endShape: s })}
            />
          </Suspense>
        ) : (
          <>
            {/* 1. ANA SAYFA İLK GİRİŞ EKRANI */}
            <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-6 pb-8 sm:pt-8 sm:pb-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-6 relative overflow-hidden flex flex-col justify-center bg-white border border-[#1C1917]/8 rounded-xl p-6 sm:p-10 space-y-5">
                  <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#1C1917] leading-[1.1]">
                    Profesyonel Yoga, Pilates ve Wellness Ekipmanları
                  </h1>

                  <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                    Stüdyolar, oteller, spa merkezleri ve kurumsal projeler için seçilmiş ekipmanlar, özel üretim ve markaya özel tedarik çözümleri sunuyoruz.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="inline-flex items-center gap-2 px-6 py-3 bg-[#31254D] hover:bg-[#23193B] text-white text-xs sm:text-sm font-semibold tracking-wide rounded-lg transition-colors cursor-pointer"
                    >
                      ÜRÜNLERİ KEŞFET
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        document.getElementById('package-builder')?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="inline-flex items-center gap-2 px-6 py-3 border border-[#31254D]/25 bg-[#ECEAF3]/60 hover:bg-[#ECEAF3] text-[#31254D] text-xs sm:text-sm font-semibold tracking-wide rounded-lg transition-colors cursor-pointer"
                    >
                      KENDİ PAKETİNİ OLUŞTUR
                    </button>
                  </div>
                </div>

                {/* Controlled Physical Unrolling Burgundy Tartan Oval-End Yoga Mat */}
                <div className="lg:col-span-6 flex flex-col items-stretch justify-center">
                  <div className="flex items-center justify-between px-3 sm:px-5 mb-1 select-none">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#881837]">
                      YILBAŞI SEÇKİSİ
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#31254D]">
                      EKOSE SERİ
                    </span>
                  </div>
                  <HeroTartanMatUnroll
                    onInspectProduct={() => {
                      if (seasonalProduct) {
                        navigateToProduct(
                          seasonalProduct,
                          seasonalProduct.colors[0]?.hex || '#881837',
                          'oval'
                        );
                      }
                    }}
                  />
                  <div className="flex items-center justify-end px-3 sm:px-5 -mt-2 select-none">
                    <p className="font-display text-sm sm:text-base font-medium tracking-[0.14em] uppercase text-[#1C1917]/80">
                      YENİ YIL, YENİ DENGE
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. ANA SAYFADAKİ GÜVEN VE DEĞER ALANI */}
            <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-12">
              <div className="bg-white border border-[#1C1917]/8 rounded-xl px-6 py-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#1C1917]">Doğrulanmış Ürün Kataloğu</p>
                  <p className="text-xs text-[#57534E]">
                    Resmi katalog ve özel seri {CATALOG_PRODUCTS.length} ürün seçeneği
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#1C1917]">Kurumsal Tedarik Çözümleri</p>
                  <p className="text-xs text-[#57534E]">
                    Stüdyolar, oteller ve spa projelerine özel çözümler
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#1C1917]">Özel Üretim ve Özel Logo</p>
                  <p className="text-xs text-[#57534E]">
                    Markanıza özel tasarım, renk ve logo uygulamaları
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#1C1917]">Güçlü Tedarik Ağı</p>
                  <p className="text-xs text-[#57534E]">
                    İhtiyacınıza uygun katalog dışı ürün araştırması
                  </p>
                </div>
              </div>
            </section>

            {/* 3. KURUMSAL TEDARİK ÇÖZÜMLERİ */}
            <section id="corporate-solutions" className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-14 space-y-8">
              <div className="bg-white border border-[#1C1917]/10 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
                {/* Seamless White-Background Curated Equipment Lineup for Studios, Hotels & Corporate Projects */}
                <div className="lg:col-span-5 bg-[#FAF8F5] min-h-[260px] lg:min-h-full flex items-center justify-center p-2 sm:p-4">
                  <picture className="w-full h-full flex items-center justify-center">
                    <source srcSet="/assets/seo/kurumsal-yoga-pilates-ekipman-seckisi.webp" type="image/webp" />
                    <img
                      src="/src/assets/images/corporate_equipment_lineup_white_1796239921128.jpg"
                      alt="Stüdyo, otel ve kurumsal projeler için yoga, pilates ve wellness ekipman seçkisi"
                      width={1200}
                      height={896}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain rounded-lg"
                    />
                  </picture>
                </div>

                <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-center space-y-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#31254D]">
                    KURUMSAL TEDARİK ÇÖZÜMLERİ
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                    Stüdyo, Otel ve Kurumsal Projeler İçin Özel Çözümler
                  </h2>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    Stüdyolar, oteller, spa merkezleri, wellness alanları ve kurumsal projeler için profesyonel ürün tedariki, proje bazlı ekipman planlaması ve toplu tedarik çözümleri sunuyoruz.
                  </p>

                  {/* 9 Structured Corporate Capabilities (Clean Editorial Matrix with Check Icons) */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 pt-2 border-y border-[#1C1917]/8 py-3">
                    {CORPORATE_CAPABILITIES.map((cap) => (
                      <div key={cap} className="flex items-center gap-2 text-xs font-medium text-[#1C1917]">
                        <Check className="w-3.5 h-3.5 text-[#31254D] shrink-0" />
                        <span>{cap}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-3 pt-1">
                    <a
                      href={buildWhatsAppUrl(buildCorporateQuoteMessage())}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#166534] hover:bg-[#14532D] text-white text-xs font-semibold rounded-lg transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Kurumsal Teklif Al
                    </a>
                    <button
                      type="button"
                      onClick={() => setQuoteModalOpen(true)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#1C1917]/15 rounded-lg text-xs font-medium text-[#1C1917] hover:bg-[#F3EFEA] cursor-pointer"
                    >
                      Teklif Formu ile İlet
                    </button>
                  </div>
                </div>
              </div>

              {/* Özel Üretim ve Özel Logo + Katalog Dışı Ürün Araştırması */}
              <div id="custom-production" className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-[#1C1917]/10 rounded-xl p-5 flex flex-col sm:flex-row items-center gap-5">
                  <picture className="w-full sm:w-36 h-28 shrink-0">
                    <source srcSet="/assets/seo/ozel-uretim-yoga-studyo-seti.webp" type="image/webp" />
                    <img
                      src="/src/assets/images/studio_wellness_kit_flatlay_1796236914600.jpg"
                      alt="Yoga Mat Türkiye stüdyo seti ve özel üretim ekipmanları"
                      width={1200}
                      height={896}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full sm:w-36 h-28 object-cover rounded-lg border border-[#1C1917]/8 shrink-0 bg-[#FAF9F7]"
                    />
                  </picture>
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#31254D]">
                      <Layers className="w-3.5 h-3.5" />
                      <span>Özel Üretim ve Marka Uygulaması</span>
                    </div>
                    <h3 className="text-lg font-semibold text-[#1C1917]">
                      ÖZEL ÜRETİM VE ÖZEL LOGO
                    </h3>
                    <p className="text-xs text-[#57534E] leading-relaxed">
                      Markanıza, stüdyonuza veya otelinize özel ürün çözümleri, özel logo uygulamaları, renk ve tasarım seçeneklerini keşfedin.
                    </p>
                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <a
                        href={buildWhatsAppUrl(buildCustomProductionMessage())}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534] hover:underline"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Özel Üretim Teklifi İste (WhatsApp) →
                      </a>
                      <button
                        type="button"
                        onClick={() => setQuoteModalOpen(true)}
                        className="text-xs font-medium text-[#57534E] hover:text-[#31254D] hover:underline cursor-pointer"
                      >
                        Form ile İlet
                      </button>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-[#1C1917]/10 rounded-xl p-5 flex flex-col sm:flex-row items-center gap-5">
                  <picture className="w-full sm:w-36 h-28 shrink-0">
                    <source srcSet="/assets/seo/yoga-mati-malzeme-kartelasi.webp" type="image/webp" />
                    <img
                      src="/src/assets/images/corporate_craft_swatches_1796234920932.jpg"
                      alt="Yoga Mat Türkiye malzeme kartelası ve tedarik hazırlığı"
                      width={1200}
                      height={896}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full sm:w-36 h-28 object-cover rounded-lg border border-[#1C1917]/8 shrink-0 bg-[#FAF9F7]"
                    />
                  </picture>
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#31254D]">
                      <Compass className="w-3.5 h-3.5" />
                      <span>Özel Tedarik Ağı</span>
                    </div>
                    <h3 className="text-lg font-semibold text-[#1C1917]">
                      KATALOG DIŞI ÜRÜN ARAŞTIRMASI
                    </h3>
                    <p className="text-xs text-[#57534E] leading-relaxed">
                      Aradığınız ürün katalogda yoksa, sizin için araştırıp uygun tedarik seçeneklerini değerlendirelim.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSourcingModalOpen(true)}
                      className="text-xs font-semibold text-[#31254D] hover:underline cursor-pointer"
                    >
                      Ürün Talebi Oluştur →
                    </button>
                  </div>
                </div>
              </div>

              {/* Güçlü Tedarik Ağı — Seamless White-Background ~20 Product Editorial Composition Infographic */}
              <div className="bg-white border border-[#1C1917]/10 rounded-xl overflow-hidden">
                <div className="px-6 py-7 sm:px-9 sm:py-8 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1C1917]/8">
                  <div className="space-y-1.5 max-w-2xl">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#31254D]">
                      GÜÇLÜ TEDARİK AĞI
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                      Profesyonel Wellness ve Fitness Ekipmanlarında Geniş Ürün Çeşitliliği
                    </h2>
                    <p className="text-sm text-[#57534E] leading-relaxed">
                      Yoga Mat Türkiye yalnızca yoga matı değil, profesyonel wellness ve fitness ekipmanlarının geniş bir tedarikçisidir.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSourcingModalOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#31254D]/25 bg-[#ECEAF3]/60 hover:bg-[#ECEAF3] text-[#31254D] text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Compass className="w-4 h-4" />
                    Tedarik Talebi Oluştur
                  </button>
                </div>
                <div className="bg-[#FAF8F5] px-4 sm:px-8 py-6">
                  <picture>
                    <source srcSet="/assets/seo/yoga-pilates-wellness-ekipman-agi.webp" type="image/webp" />
                    <img
                      src="/src/assets/images/supply_network_products_composition_1796239921747.jpg"
                      alt="Yoga Mat Türkiye geniş tedarik ağı: yoga matları, pilates çemberi, toplar, direnç bantları, ağırlıklar, masaj rulosu, yoga çemberi ve aksesuarlar"
                      width={1376}
                      height={768}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-auto max-h-[540px] object-contain mx-auto block"
                    />
                  </picture>
                </div>
              </div>

              {/* Aradığınız Ürünü Bulalım Banner */}
              <div id="sourcing-request" className="bg-[#31254D] text-white rounded-xl p-7 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <p className="text-xs text-white/80 font-medium">
                    Katalog Dışı Özel Tedarik
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold">
                    ARADIĞINIZ ÜRÜNÜ BULALIM
                  </h2>
                  <p className="text-sm text-white/85 leading-relaxed">
                    Yoga, Pilates, Fitness ve Wellness alanınız için ihtiyacınıza uygun ürünleri birlikte belirleyin. İhtiyacınız olan ürün adını, görselini veya bağlantısını paylaşın; sizin için tedarik seçeneklerini araştıralım.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSourcingModalOpen(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white text-[#31254D] hover:bg-[#ECEAF3] text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Ürün Talebi Oluştur
                </button>
              </div>

              {/* SİZİN İÇİN ÜRETİYORUZ — Clean Production Facility Photo Directly Beneath (Zero Overlaid Text) */}
              <div className="bg-white border border-[#1C1917]/10 rounded-xl overflow-hidden">
                <div className="px-6 py-7 sm:px-9 sm:py-8 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#31254D]">
                    ÜRETİM & KALİTE STANDARTLARI
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                    SİZİN İÇİN ÜRETİYORUZ
                  </h2>
                  <p className="text-sm text-[#57534E] max-w-3xl leading-relaxed">
                    Stüdyo, otel ve markalarınız için istenilen kalınlık, ölçü, özel renk tonu ve özel logo uygulamalarıyla kontrollü seri üretim süreçleri yönetiyoruz.
                  </p>
                </div>
                <div className="w-full border-t border-[#1C1917]/8 bg-[#F3EFEA]">
                  <picture>
                    <source srcSet="/assets/seo/yoga-mati-uretim-tesisi.webp" type="image/webp" />
                    <img
                      src="/src/assets/images/factory_production_facility_1796236912982.jpg"
                      alt="Yoga Mat Türkiye modern yoga matı ve wellness ekipmanları üretim tesisi"
                      width={1376}
                      height={768}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full max-h-[420px] object-cover block"
                    />
                  </picture>
                </div>
              </div>
            </section>

            {/* 4. KENDİ PAKETİNİ OLUŞTUR */}
            <div className="border-t border-[#1C1917]/8 bg-[#F3EFEA]/45">
              <PackageBuilderSection />
            </div>

            {/* 5. EKİPMAN KOLEKSİYONLARI VE ÜRÜN KATALOĞU */}
            <section id="categories-section" className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-12 pb-8 border-t border-[#1C1917]/8">
              <div className="flex items-end justify-between gap-4 mb-5">
                <div>
                  <p className="text-xs font-medium text-[#31254D]">Kategoriler</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                    Ekipman Koleksiyonları
                  </h2>
                </div>
                <a
                  href="/#catalog-section"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToCategory('all');
                  }}
                  className="text-xs font-medium text-[#31254D] hover:underline cursor-pointer"
                >
                  Tümünü Gör ({CATALOG_PRODUCTS.length})
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {CATEGORIES.map((cat) => {
                  const count = CATALOG_PRODUCTS.filter((p) => p.category === cat.slug).length;
                  const active = selectedCategory === cat.slug;
                  return (
                    <a
                      key={cat.slug}
                      href={`/kategori/${cat.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigateToCategory(cat.slug);
                      }}
                      className={`block text-left p-5 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#31254D] text-white border-[#31254D]'
                          : 'bg-white border-[#1C1917]/10 hover:border-[#31254D]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className={`text-base font-semibold ${active ? 'text-white' : 'text-[#1C1917]'}`}>
                          {cat.name}
                        </h3>
                        <span
                          className={`font-mono tabular-nums text-xs ${
                            active ? 'text-white/85' : 'text-[#57534E]'
                          }`}
                        >
                          {count} ürün
                        </span>
                      </div>
                      <p className={`mt-1.5 text-xs leading-relaxed ${active ? 'text-white/85' : 'text-[#57534E]'}`}>
                        {cat.shortDesc}
                      </p>
                    </a>
                  );
                })}
              </div>
            </section>

            {/* Full Product Catalog + Featured Seasonal Highlight + View Switcher */}
            <section id="catalog-section" className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-14 pt-6">
              {/* Featured Seasonal Winter Highlight (#1 Product Showcase) */}
              {selectedCategory === 'all' && !searchQuery.trim() && seasonalProduct && (
                <div className="mb-9 relative overflow-hidden bg-gradient-to-br from-white via-[#FAF8F5] to-[#F7F1F3] border border-[#6B2438]/25 rounded-xl p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  {/* Minimalist Luxury Winter Pine & Gold Ornament Flourish */}
                  <svg
                    viewBox="0 0 110 70"
                    className="pointer-events-none absolute top-2 right-3 w-24 h-16 opacity-65"
                    aria-hidden="true"
                  >
                    <path
                      d="M106 8 C84 18 68 30 52 50"
                      stroke="#233B2E"
                      strokeWidth="1.3"
                      fill="none"
                      strokeLinecap="round"
                    />
                    <path
                      d="M90 16 L84 8 M80 22 L72 15 M70 30 L61 24 M86 18 L92 27 M76 26 L82 36"
                      stroke="#233B2E"
                      strokeWidth="1.15"
                      strokeLinecap="round"
                    />
                    <path
                      d="M42 14 L43.5 18.5 L48 20 L43.5 21.5 L42 26 L40.5 21.5 L36 20 L40.5 18.5 Z"
                      fill="#C8A96A"
                      opacity="0.85"
                    />
                    <path
                      d="M60 10 L61 12.5 L63.5 13.5 L61 14.5 L60 17 L59 14.5 L56.5 13.5 L59 12.5 Z"
                      fill="#6B2438"
                      opacity="0.7"
                    />
                  </svg>

                  <a
                    href={seasonalProduct.canonicalUrl}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToProduct(seasonalProduct, seasonalProduct.colors[0]?.hex || '#6B2438', 'oval');
                    }}
                    className="lg:col-span-5 relative aspect-[4/3] bg-[#FAF9F7] border border-[#6B2438]/15 rounded-lg overflow-hidden cursor-pointer group block"
                  >
                    <ProductPosterImage
                      product={seasonalProduct}
                      colorHex={seasonalProduct.colors[0]?.hex || '#6B2438'}
                      endShape="oval"
                      instant
                      className="w-full h-full transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </a>

                  <div className="lg:col-span-7 space-y-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6B2438]">
                      ÖNE ÇIKAN YILBAŞI SEÇKİSİ
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] hover:text-[#6B2438] transition-colors">
                      <a
                        href={seasonalProduct.canonicalUrl}
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToProduct(seasonalProduct);
                        }}
                      >
                        {seasonalProduct.name}
                      </a>
                    </h2>
                    <p className="text-sm text-[#57534E] leading-relaxed">
                      {seasonalProduct.description}
                    </p>
                    <ul className="space-y-1.5 text-xs text-[#57534E] pt-1">
                      {seasonalProduct.features.slice(0, 3).map((feat) => (
                        <li key={feat} className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-[#6B2438] shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <a
                        href={seasonalProduct.canonicalUrl}
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToProduct(seasonalProduct);
                        }}
                        className="px-5 py-2.5 bg-[#6B2438] hover:bg-[#521A2A] text-white text-xs font-medium rounded-lg transition-colors cursor-pointer"
                      >
                        Ürünü İncele
                      </a>
                      <a
                        href={buildWhatsAppUrl(buildCorporateQuoteMessage(seasonalProduct.name))}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#166534] hover:underline"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp’tan Teklif İste →
                      </a>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-6">
                <div>
                  <p className="text-xs font-medium text-[#31254D]">
                    Resmi Katalog ve Seçki Ürünleri
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-1">
                    {selectedCategory === 'all'
                      ? 'Tüm Ürünler'
                      : CATEGORIES.find((c) => c.slug === selectedCategory)?.name}
                  </h2>
                </div>

                {/* Turkish Intent Search + Grid View Toggle */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
                  <div className="relative flex-1 lg:w-[360px]">
                    <Search className="w-4 h-4 text-[#57534E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Ara: ekose, NBR, pilates, otel, logo, bant..."
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#1C1917]/15 rounded-xl focus:outline-none focus:border-[#31254D]"
                      aria-label="Katalogda ürün veya çözüm ara"
                    />
                  </div>

                  {/* Working Layout Switcher: 6'lı Görünüm vs Tekli Görünüm */}
                  <div
                    className="inline-flex items-center p-1 bg-[#F3EFEA] border border-[#1C1917]/10 rounded-xl shrink-0 self-start sm:self-auto"
                    role="group"
                    aria-label="Görünüm düzeni"
                  >
                    <button
                      type="button"
                      onClick={() => setCatalogViewMode('grid')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        catalogViewMode === 'grid'
                          ? 'bg-[#31254D] text-white shadow-xs'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                      aria-label="6'lı kompakt görünüm"
                      title="6'lı kompakt görünüm"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span>6’lı Görünüm</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCatalogViewMode('single')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        catalogViewMode === 'single'
                          ? 'bg-[#31254D] text-white shadow-xs'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                      aria-label="Tekli detaylı görünüm"
                      title="Tekli detaylı görünüm"
                    >
                      <Rows3 className="w-3.5 h-3.5" />
                      <span>Tekli Görünüm</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Category Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F3EFEA] rounded-lg">
                  <a
                    href="/"
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToCategory('all');
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategory === 'all'
                        ? 'bg-white text-[#1C1917] shadow-xs'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    Tümü ({CATALOG_PRODUCTS.length})
                  </a>
                  {CATEGORIES.map((c) => (
                    <a
                      key={c.slug}
                      href={`/kategori/${c.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigateToCategory(c.slug);
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedCategory === c.slug
                          ? 'bg-white text-[#1C1917] shadow-xs'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      {c.name}
                    </a>
                  ))}
                </div>

                {selectedCategory === 'all' && !searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => setShowFeaturedOnly((v) => !v)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      showFeaturedOnly
                        ? 'bg-[#31254D] text-white border-[#31254D]'
                        : 'bg-white text-[#57534E] border-[#1C1917]/12'
                    }`}
                  >
                    {showFeaturedOnly ? `Tüm Kataloğu Göster (${CATALOG_PRODUCTS.length})` : 'Yalnızca Öne Çıkanlar'}
                  </button>
                )}
              </div>

              {/* Minimal PLIXIE Ürün Danışmanı Bilgilendirme Alanı */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setAiDrawerOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setAiDrawerOpen(true);
                  }
                }}
                className="mb-6 px-4 py-3 bg-white border border-[#1C1917]/8 hover:border-[#31254D]/25 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors cursor-pointer group"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#FAF8F5] border border-[#1C1917]/8 flex items-center justify-center shrink-0">
                    <PixelBlondeAvatar className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-[#1C1917]">
                      Merak ettiğiniz ürünleri PLIXIE Ürün Danışmanımıza sorabilirsiniz.
                    </p>
                    <p className="text-[11px] sm:text-xs text-[#57534E] mt-0.5 leading-relaxed">
                      Materyal, ölçü, kullanım, renk seçenekleri, özel üretim ve toplu siparişler hakkında PLIXIE size yardımcı olabilir.
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#31254D] group-hover:underline whitespace-nowrap shrink-0 self-end sm:self-center">
                  <span>PLIXIE’ye Sor</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>

              {/* Search Intent Suggestion Banner */}
              {searchResult.intentSuggestion && (
                <div className="mb-6 p-4 sm:p-5 bg-[#ECEAF3]/80 border border-[#31254D]/20 rounded-xl flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#1C1917]">
                      {searchResult.intentSuggestion.title}
                    </p>
                    <p className="text-xs text-[#57534E] mt-0.5">
                      {searchResult.intentSuggestion.subtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (searchResult.intentSuggestion?.targetSection === 'sourcing-request') {
                        setSourcingModalOpen(true);
                      } else {
                        document
                          .getElementById(searchResult.intentSuggestion!.targetSection)
                          ?.scrollIntoView({ behavior: 'smooth' });
                      }
                    }}
                    className="px-4 py-2 bg-[#31254D] text-white text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {searchResult.intentSuggestion.actionLabel}
                  </button>
                </div>
              )}

              {/* Product Grid (6'lı Kompakt Görünüm vs Tekli Görünüm) */}
              {displayedProducts.length === 0 ? (
                <div className="p-10 bg-white border border-[#1C1917]/10 rounded-xl text-center space-y-3">
                  <p className="font-display text-2xl font-semibold text-[#1C1917]">
                    Aradığınızı bulamadınız mı?
                  </p>
                  <p className="text-sm text-[#57534E]">
                    Katalogda yoksa biz bulalım. Aradığınız ürün özelliklerini iletin, sizin için araştıralım.
                  </p>
                  <div className="flex justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setSourcingModalOpen(true)}
                      className="px-5 py-2.5 bg-[#31254D] text-white text-xs font-medium rounded-lg cursor-pointer"
                    >
                      Benim İçin Ara — Ürün Talebi Oluştur
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategory('all');
                      }}
                      className="px-4 py-2.5 border border-[#1C1917]/15 text-xs font-medium rounded-lg cursor-pointer"
                    >
                      Aramayı Temizle
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className={
                    catalogViewMode === 'grid'
                      ? 'grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6'
                      : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                  }
                >
                  {displayedProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      compact={catalogViewMode === 'grid'}
                      onSelectProduct={navigateToProduct}
                      onOpenQuick3D={(p, c, s) => setQuick3D({ product: p, colorHex: c, endShape: s })}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* 6. RESMİ MARKA KATALOĞU */}
            <section id="official-catalog" className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-14">
              <div className="bg-white border border-[#1C1917]/10 rounded-xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
                <div className="lg:col-span-7 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#31254D]">
                    Resmi Marka Kataloğu
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                    Yoga Mat Türkiye — Ürün ve Ekipman Kataloğu
                  </h2>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    Sayfamızdaki tüm ürün ölçüleri, malzeme detayları, renk seçenekleri ve kurumsal üretim alternatifleri resmi Yoga Mat Türkiye Ürün Kataloğu ile uyumludur.
                  </p>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <a
                      href="/assets/aistudio/YOGA_MAT_TURKIYE_Katalogu__1dd81577.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#31254D] hover:bg-[#23193B] text-white text-xs font-medium rounded-lg transition-colors"
                    >
                      <Package className="w-4 h-4" />
                      Resmi PDF Kataloğu Aç
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={buildWhatsAppUrl(buildCorporateQuoteMessage('Resmi PDF Katalog Ürünleri'))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#166534]/30 bg-[#166534]/5 text-xs font-semibold text-[#166534] hover:bg-[#166534] hover:text-white rounded-lg transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Katalog Ürünleri İçin WhatsApp Teklifi Al
                    </a>
                  </div>
                </div>
                <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                  {(() => {
                    const katlanabilir = CATALOG_PRODUCTS.find((p) => p.slug === 'katlanabilir-yoga-mat') || CATALOG_PRODUCTS[0];
                    const ekstraKalin = CATALOG_PRODUCTS.find((p) => p.slug === 'ekstra-kalin-yoga-mat') || CATALOG_PRODUCTS[1];
                    return (
                      <>
                        <a
                          href={katlanabilir.canonicalUrl}
                          onClick={(e) => {
                            e.preventDefault();
                            navigateToProduct(katlanabilir);
                          }}
                          className="h-36 rounded-lg border border-[#1C1917]/10 bg-[#FAF9F7] overflow-hidden cursor-pointer block"
                          aria-label={katlanabilir.name}
                        >
                          <ProductPosterImage
                            product={katlanabilir}
                            colorHex={katlanabilir.colors[0]?.hex || '#D3C3AF'}
                            className="w-full h-full"
                          />
                        </a>
                        <a
                          href={ekstraKalin.canonicalUrl}
                          onClick={(e) => {
                            e.preventDefault();
                            navigateToProduct(ekstraKalin);
                          }}
                          className="h-36 rounded-lg border border-[#1C1917]/10 bg-[#FAF9F7] overflow-hidden cursor-pointer block"
                          aria-label={ekstraKalin.name}
                        >
                          <ProductPosterImage
                            product={ekstraKalin}
                            colorHex={ekstraKalin.colors[0]?.hex || '#B4798A'}
                            className="w-full h-full"
                          />
                        </a>
                      </>
                    );
                  })()}
                </div>
              </div>
            </section>

            {/* 7. REHBER VE SIK SORULAN SORULAR */}
            <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-16 border-t border-[#1C1917]/8 pt-12">
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-medium text-[#31254D]">Rehber ve Sık Sorulan Sorular</p>
                  <a
                    href="/rehber"
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToJournal();
                    }}
                    className="text-xs font-semibold text-[#31254D] hover:underline"
                  >
                    Ekipman Rehberi (Journal) →
                  </a>
                </div>
                <h2 className="font-display text-3xl font-semibold text-[#1C1917] mt-1 mb-6">
                  Doğru Ekipman Seçimi ve Tedarik Süreci
                </h2>
                <div className="divide-y divide-[#1C1917]/10 border-y border-[#1C1917]/10">
                  {FAQS.map((faq) => (
                    <details key={faq.q} className="group py-4">
                      <summary className="flex items-center justify-between gap-4 text-sm font-semibold text-[#1C1917] cursor-pointer list-none">
                        <span>{faq.q}</span>
                        <span className="text-[#31254D] font-mono text-base">+</span>
                      </summary>
                      <p className="mt-2.5 text-sm text-[#57534E] leading-relaxed">{faq.a}</p>
                    </details>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-[#1C1917] text-[#FAF8F5] pt-12 pb-8 relative">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-white/10">
            <div className="space-y-2.5">
              <div className="inline-flex flex-col w-fit leading-none">
                <p className="font-display text-2xl font-semibold">YOGA MAT TÜRKİYE</p>
                <p className="self-end text-xs italic text-white/75 mt-0.5 pr-0.5">By Eda</p>
              </div>
              <p className="text-xs text-white/70 leading-relaxed">
                Yoga, Pilates, Fitness ve Wellness alanları için profesyonel ürün çözümleri, özel üretim ve kurumsal tedarik.
              </p>
            </div>

            <nav aria-label="Kategori Linkleri" className="space-y-2 text-xs">
              <p className="font-semibold text-white mb-2">Kategoriler</p>
              {CATEGORIES.map((c) => (
                <a
                  key={c.slug}
                  href={`/kategori/${c.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToCategory(c.slug);
                  }}
                  className="block text-white/70 hover:text-white cursor-pointer"
                >
                  {c.name}
                </a>
              ))}
              <a
                href="/rehber"
                onClick={(e) => {
                  e.preventDefault();
                  navigateToJournal();
                }}
                className="block text-white/85 hover:text-white pt-1 font-medium"
              >
                Rehber &amp; Journal
              </a>
            </nav>

            <div className="space-y-2 text-xs">
              <p className="font-semibold text-white mb-2">Yasal ve Kurumsal</p>
              {(
                [
                  ['kvkk', 'KVKK Aydınlatma Metni'],
                  ['privacy', 'Gizlilik Politikası'],
                  ['cookies', 'Çerez Politikası'],
                  ['terms', 'Kullanım Koşulları'],
                  ['distance-sales', 'Mesafeli Satış Bilgilendirmesi'],
                  ['returns', 'İptal ve İade Koşulları'],
                ] as [Exclude<LegalDocType, null>, string][]
              ).map(([docKey, label]) => (
                <button
                  key={docKey}
                  type="button"
                  onClick={() => setLegalDoc(docKey)}
                  className="block text-white/70 hover:text-white cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>

            <div id="iletisim" className="space-y-2 text-xs">
              <p className="font-semibold text-white mb-2">İletişim</p>
              <a
                href={WHATSAPP_BASE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-white/75 hover:text-white"
              >
                WhatsApp: {WHATSAPP_NUMBER_DISPLAY}
              </a>
              <a
                href="https://www.instagram.com/yogamatturkiye/"
                target="_blank"
                rel="noopener noreferrer"
                className="block text-white/75 hover:text-white"
              >
                Instagram: @yogamatturkiye
              </a>
              <button
                type="button"
                onClick={() => setLegalDoc('contact')}
                className="block text-white/75 hover:text-white cursor-pointer"
              >
                İletişim Bilgileri
              </button>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-[11px] text-white/60">
            <p>© {new Date().getFullYear()} Yoga Mat Türkiye By Eda. Tüm hakları saklıdır.</p>
            <div className="flex items-center gap-3">
              <p>Özel Üretim, Özel Logo ve Kurumsal Tedarik Çözümleri</p>
              {/* Subtle Yoga Snowman Easter Egg */}
              <svg
                viewBox="0 0 48 48"
                className="w-9 h-9 opacity-80 hover:opacity-100 transition-opacity shrink-0"
                role="img"
                aria-label="Kış stüdyosunda yoga yapan küçük kardan adam"
              >
                <title>Yoga Mat Türkiye kış seçkisi</title>
                <ellipse cx="24" cy="43" rx="19" ry="3.2" fill="#31254D" />
                <ellipse cx="24" cy="42.5" rx="17" ry="2.2" fill="#524475" opacity="0.65" />
                <ellipse cx="24" cy="34" rx="8.5" ry="7" fill="#FAF8F5" />
                <ellipse cx="15" cy="39" rx="3.4" ry="2" fill="#E8E1D9" />
                <ellipse cx="33" cy="39" rx="3.4" ry="2" fill="#E8E1D9" />
                <path d="M16 32 Q10 27 12 22" stroke="#8C6D4F" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                <path d="M32 32 Q38 27 36 22" stroke="#8C6D4F" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                <circle cx="24" cy="21" r="6" fill="#FAF8F5" />
                <rect x="18.5" y="25.8" width="11" height="2.6" rx="1.2" fill="#6B2438" />
                <path d="M27 28 L30 33" stroke="#6B2438" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="22" cy="19.5" r="0.85" fill="#1C1917" />
                <circle cx="26" cy="19.5" r="0.85" fill="#1C1917" />
                <polygon points="24,20.8 27.5,21.8 24,22.5" fill="#D97736" />
                <path d="M22.2 23.2 Q24 24.4 25.8 23.2" stroke="#1C1917" strokeWidth="0.9" fill="none" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </div>
      </footer>

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 bg-[#1C1917] text-white text-xs font-medium rounded-lg shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      {/* Interactive Modals & Drawers */}
      <Suspense fallback={null}>
        <AuthModal />
        <AccountDashboardModal onSelectProduct={(p) => navigateToProduct(p)} />
        <Quick3DModal
          product={quick3D?.product || null}
          initialColorHex={quick3D?.colorHex || '#31254D'}
          initialEndShape={quick3D?.endShape || 'rect'}
          onClose={() => setQuick3D(null)}
          onOpenDetail={navigateToProduct}
        />
        {legalDoc && <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />}
      </Suspense>
      <CartDrawer />
      <QuoteRequestModal />
      <SourcingRequestModal />
      <GeminiAssistantDrawer onSelectProduct={(p) => navigateToProduct(p)} />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainStorefront />
    </AppProvider>
  );
}
