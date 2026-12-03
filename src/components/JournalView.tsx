import React from 'react';
import { ArrowLeft, ArrowRight, BookOpen, MessageCircle } from 'lucide-react';
import { CATALOG_PRODUCTS, CatalogProduct } from '../data/catalog';
import { JOURNAL_ARTICLES, JournalArticle } from '../data/journal';
import {
  buildCorporateQuoteMessage,
  buildWhatsAppUrl,
  WHATSAPP_NUMBER_DISPLAY,
} from '../utils/whatsapp';

interface JournalViewProps {
  articleSlug?: string;
  onBackHome: () => void;
  onSelectArticle: (article: JournalArticle) => void;
  onSelectJournalIndex: () => void;
  onSelectProduct: (product: CatalogProduct) => void;
}

export const JournalView: React.FC<JournalViewProps> = ({
  articleSlug,
  onBackHome,
  onSelectArticle,
  onSelectJournalIndex,
  onSelectProduct,
}) => {
  const activeArticle = articleSlug
    ? JOURNAL_ARTICLES.find((a) => a.slug === articleSlug)
    : undefined;

  if (activeArticle) {
    const relatedProducts = CATALOG_PRODUCTS.filter((p) =>
      activeArticle.relatedProductSlugs.includes(p.slug)
    );

    return (
      <section className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-[#1C1917]/8 text-xs text-[#57534E]"
        >
          <div className="flex items-center gap-2">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onBackHome();
              }}
              className="hover:text-[#1C1917]"
            >
              Ana Sayfa
            </a>
            <span aria-hidden="true">/</span>
            <a
              href="/rehber"
              onClick={(e) => {
                e.preventDefault();
                onSelectJournalIndex();
              }}
              className="hover:text-[#1C1917]"
            >
              Rehber &amp; Journal
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-[#1C1917] font-medium line-clamp-1">{activeArticle.title}</span>
          </div>
          <a
            href="/rehber"
            onClick={(e) => {
              e.preventDefault();
              onSelectJournalIndex();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#31254D] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Tüm Rehberler
          </a>
        </nav>

        <article className="bg-white border border-[#1C1917]/10 rounded-xl p-6 sm:p-10 space-y-6">
          <header className="space-y-3 border-b border-[#1C1917]/8 pb-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#31254D]">
              {activeArticle.category}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] leading-tight">
              {activeArticle.title}
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
              {activeArticle.summary}
            </p>
          </header>

          <div className="space-y-6">
            {activeArticle.sections.map((sec) => (
              <section key={sec.heading} className="space-y-2.5">
                <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
                  {sec.heading}
                </h2>
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                    {p}
                  </p>
                ))}
              </section>
            ))}
          </div>

          {relatedProducts.length > 0 && (
            <div className="pt-6 border-t border-[#1C1917]/8 space-y-3">
              <h2 className="font-display text-xl font-semibold text-[#1C1917]">
                İlgili Katalog Ürünleri
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {relatedProducts.map((prod) => (
                  <a
                    key={prod.id}
                    href={prod.canonicalUrl}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectProduct(prod);
                    }}
                    className="p-4 rounded-lg border border-[#1C1917]/10 hover:border-[#31254D]/50 bg-[#FAF8F5] flex items-center justify-between gap-3 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#1C1917]">{prod.name}</p>
                      <p className="text-xs text-[#57534E] mt-0.5">
                        {prod.thickness || prod.material || prod.categoryLabel}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#31254D] shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#1C1917]/8">
            <a
              href={buildWhatsAppUrl(buildCorporateQuoteMessage(activeArticle.title))}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#166534] hover:bg-[#14532D] text-white text-xs font-semibold rounded-lg transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp ile Danış ({WHATSAPP_NUMBER_DISPLAY})
            </a>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onBackHome();
              }}
              className="text-xs font-medium text-[#31254D] hover:underline"
            >
              Ana Sayfaya Dön →
            </a>
          </div>
        </article>
      </section>
    );
  }

  return (
    <section className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1C1917]/8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#31254D]">
            Ekipman Rehberi &amp; Journal
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-1">
            Yoga, Pilates ve Wellness Rehberleri
          </h1>
          <p className="text-sm text-[#57534E] mt-2 max-w-2xl leading-relaxed">
            Stüdyolar, oteller ve bireysel pratikler için malzeme seçimi, kalınlık farkları ve kurumsal tedarik süreçleri hakkında teknik bilgiler.
          </p>
        </div>
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onBackHome();
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#31254D] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Ana Sayfaya Dön
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {JOURNAL_ARTICLES.map((article) => (
          <article
            key={article.slug}
            className="bg-white border border-[#1C1917]/10 rounded-xl p-6 flex flex-col justify-between gap-4 hover:border-[#31254D]/40 transition-colors"
          >
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#31254D]">
                <BookOpen className="w-3.5 h-3.5" />
                <span>{article.category}</span>
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#1C1917] leading-snug">
                <a
                  href={`/rehber/${article.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectArticle(article);
                  }}
                  className="hover:text-[#31254D] transition-colors"
                >
                  {article.title}
                </a>
              </h2>
              <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                {article.summary}
              </p>
            </div>
            <a
              href={`/rehber/${article.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onSelectArticle(article);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#31254D] hover:underline"
            >
              <span>Rehberi İncele</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </article>
        ))}
      </div>
    </section>
  );
};
