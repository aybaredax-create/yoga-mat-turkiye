import React from 'react';
import { ArrowLeft, MessageCircle, Package } from 'lucide-react';
import {
  buildCorporateQuoteMessage,
  buildWhatsAppUrl,
  WHATSAPP_NUMBER_DISPLAY,
} from '../utils/whatsapp';

interface NotFoundViewProps {
  onNavigateHome: (anchor?: string) => void;
  onOpenContact: () => void;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({
  onNavigateHome,
  onOpenContact,
}) => {
  return (
    <section className="max-w-[760px] mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <div className="bg-white border border-[#1C1917]/10 rounded-xl p-8 sm:p-12 text-center space-y-5">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#31254D]">
          404 · SAYFA BULUNAMADI
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917]">
          Aradığınız Sayfaya Ulaşılamadı
        </h1>
        <p className="text-sm text-[#57534E] max-w-md mx-auto leading-relaxed">
          Ziyaret ettiğiniz bağlantı taşınmış veya kaldırılmış olabilir. Yoga Mat Türkiye kataloğunu inceleyebilir ya da WhatsApp üzerinden doğrudan destek alabilirsiniz.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#31254D] hover:bg-[#23193B] text-white text-xs font-semibold rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Ana Sayfaya Dön
          </a>

          <a
            href="/#catalog-section"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome('catalog-section');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#1C1917]/15 bg-[#FAF8F5] hover:bg-[#ECEAF3] text-[#1C1917] text-xs font-semibold rounded-lg transition-colors"
          >
            <Package className="w-4 h-4" />
            Ürünleri Keşfet
          </a>

          <button
            type="button"
            onClick={onOpenContact}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#1C1917]/15 rounded-lg text-xs font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
          >
            İletişim
          </button>

          <a
            href={buildWhatsAppUrl(buildCorporateQuoteMessage())}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#166534] hover:bg-[#14532D] text-white text-xs font-semibold rounded-lg transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp ({WHATSAPP_NUMBER_DISPLAY})
          </a>
        </div>
      </div>
    </section>
  );
};
