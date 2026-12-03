import React, { useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { WHATSAPP_BASE_URL, WHATSAPP_NUMBER_DISPLAY } from '../utils/whatsapp';

interface HeaderProps {
  onNavigateHome: (anchor?: string) => void;
  onFocusSearch: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onNavigateHome, onFocusSearch }) => {
  const {
    user,
    favorites,
    cart,
    setAuthModalOpen,
    setAccountModalOpen,
    setCartDrawerOpen,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const navItems = [
    { label: 'Kurumsal', anchor: 'corporate-solutions' },
    { label: 'Paket Oluştur', anchor: 'package-builder' },
    { label: 'Özel Üretim', anchor: 'custom-production' },
    { label: 'Ürünler', anchor: 'catalog-section' },
    { label: 'Katalog', anchor: 'official-catalog' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-xs border-b border-[#1C1917]/10">
      {/* Slim Top Utility Bar */}
      <div className="bg-[#F3EFEA] border-b border-[#1C1917]/8 text-[12px] text-[#57534E]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 truncate">
            <a
              href={WHATSAPP_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#31254D] transition-colors whitespace-nowrap shrink-0 font-medium"
            >
              WhatsApp: {WHATSAPP_NUMBER_DISPLAY}
            </a>
            <a
              href="https://www.instagram.com/yogamatturkiye/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#31254D] transition-colors whitespace-nowrap shrink-0"
            >
              Instagram: @yogamatturkiye
            </a>
          </div>
          <span className="hidden md:inline text-[11px] text-[#57534E] whitespace-nowrap shrink-0">
            Stüdyo, Otel ve Kurumsal Proje Çözümleri
          </span>
        </div>
      </div>

      {/* Main 3-Zone Header */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark + Subtle Right-Aligned By Eda */}
        <button
          type="button"
          onClick={() => onNavigateHome()}
          className="inline-flex flex-col w-fit leading-none whitespace-nowrap shrink-0 cursor-pointer group"
        >
          <span className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#1C1917] group-hover:text-[#31254D] transition-colors">
            YOGA MAT TÜRKİYE
          </span>
          <span className="self-end text-[10.5px] sm:text-[11px] font-medium italic text-[#57534E] tracking-wide mt-0.5 pr-0.5">
            By Eda
          </span>
        </button>

        {/* Zone 2: Single-Line Nav Links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#57534E]" aria-label="Ana Menü">
          {navItems.map((item) => (
            <a
              key={item.anchor}
              href={`/#${item.anchor}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome(item.anchor);
              }}
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-[#31254D]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Action Icons & Account CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onFocusSearch}
            className="p-2.5 text-[#1C1917] hover:text-[#31254D] transition-colors rounded-lg hover:bg-[#ECEAF3]/60 cursor-pointer"
            aria-label="Katalogda Ara"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (user) setAccountModalOpen(true, 'favorilerim');
              else setAuthModalOpen(true);
            }}
            className="relative p-2.5 text-[#1C1917] hover:text-[#31254D] transition-colors rounded-lg hover:bg-[#ECEAF3]/60 cursor-pointer"
            aria-label="Favorilerim"
          >
            <Heart className="w-4 h-4" />
            {favorites.length > 0 && (
              <span className="absolute top-1.5 right-1.5 text-[10px] font-mono tabular-nums font-semibold text-[#31254D]">
                {favorites.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="relative p-2.5 text-[#1C1917] hover:text-[#31254D] transition-colors rounded-lg hover:bg-[#ECEAF3]/60 cursor-pointer"
            aria-label="Sepetim"
          >
            <ShoppingBag className="w-4 h-4" />
            {cartCount > 0 && (
              <span className="absolute top-1.5 right-1 text-[10px] font-mono tabular-nums font-semibold text-[#31254D]">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (user) setAccountModalOpen(true, 'profilim');
              else setAuthModalOpen(true);
            }}
            className="hidden sm:inline-flex items-center gap-2 ml-1 px-4 py-2 text-xs font-medium bg-[#31254D] text-white rounded-lg hover:bg-[#23193B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <User className="w-3.5 h-3.5" />
            {user ? `${user.name} ${user.surname}` : 'Hesap Oluştur / Giriş Yap'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2.5 text-[#1C1917] hover:bg-[#F3EFEA] rounded-lg cursor-pointer"
            aria-label="Menüyü Aç"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#1C1917]/10 bg-[#FAF8F5] px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <a
              key={item.anchor}
              href={`/#${item.anchor}`}
              onClick={(e) => {
                e.preventDefault();
                setMobileOpen(false);
                onNavigateHome(item.anchor);
              }}
              className="block w-full text-left py-2.5 px-3 text-sm font-medium text-[#1C1917] hover:bg-[#F3EFEA] rounded-lg"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-2 border-t border-[#1C1917]/10">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                if (user) setAccountModalOpen(true, 'profilim');
                else setAuthModalOpen(true);
              }}
              className="w-full py-2.5 px-4 text-sm font-medium bg-[#31254D] text-white rounded-lg text-center"
            >
              {user ? `Hesabım (${user.name})` : 'Hesap Oluştur / Giriş Yap'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
