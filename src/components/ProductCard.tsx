import React, { useState } from 'react';
import { Check, Heart, MessageCircle, Plus } from 'lucide-react';
import { CatalogProduct, MatEndShape } from '../data/catalog';
import { useApp } from '../context/AppContext';
import { ProductPosterImage } from './ProductPosterImage';
import { buildProductOrderMessage, buildWhatsAppUrl } from '../utils/whatsapp';

interface ProductCardProps {
  product: CatalogProduct;
  onSelectProduct: (product: CatalogProduct, initialColorHex?: string, initialEndShape?: MatEndShape) => void;
  onOpenQuick3D?: (product: CatalogProduct, colorHex: string, endShape?: MatEndShape) => void;
  compact?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onSelectProduct,
  compact = false,
}) => {
  const { favorites, toggleFavorite, addToCart } = useApp();
  const [selectedColor, setSelectedColor] = useState(product.colors[0]?.hex || '#31254D');
  const [endShape, setEndShape] = useState<MatEndShape>('rect');
  const [quantity, setQuantity] = useState(1);
  const [imgError, setImgError] = useState(false);
  const [popping, setPopping] = useState(false);

  const isFav = favorites.includes(product.id);
  const activeColorName =
    product.colors.find((c) => c.hex.toLowerCase() === selectedColor.toLowerCase())?.name || 'Standart';
  const defaultColorHex = (product.colors[0]?.hex || '').toLowerCase();

  const handleFav = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPopping(true);
    setTimeout(() => setPopping(false), 320);
    toggleFavorite(product.id);
  };

  const showDedicatedImg =
    Boolean(product.hasDedicatedPhoto) &&
    !imgError &&
    selectedColor.toLowerCase() === defaultColorHex &&
    endShape === 'rect';

  const keyHighlights = product.features.slice(0, compact ? 2 : 3);
  const activeShapeParam = product.supportsOvalEnds ? endShape : undefined;
  const whatsappOrderUrl = buildWhatsAppUrl(
    buildProductOrderMessage({
      productName: product.name,
      quantity,
      color: activeColorName,
      endShape: activeShapeParam,
    })
  );

  const variantAlt = `${product.name} — ${activeColorName}${
    activeShapeParam === 'oval' ? ' Oval Uçlu' : ''
  }, Yoga Mat Türkiye`;

  return (
    <article className="group bg-white border border-[#1C1917]/8 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Stage 1: Clean White-Studio Product Photograph */}
      <div className="relative aspect-[4/3] w-full bg-[#FAF9F7] overflow-hidden border-b border-[#1C1917]/6">
        <a
          href={product.canonicalUrl}
          onClick={(e) => {
            e.preventDefault();
            onSelectProduct(product, selectedColor, activeShapeParam);
          }}
          className="block w-full h-full"
          aria-label={variantAlt}
        >
          {showDedicatedImg ? (
            <img
              src={product.heroImage}
              alt={variantAlt}
              width={960}
              height={720}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <ProductPosterImage
              product={product}
              colorHex={selectedColor}
              endShape={product.supportsOvalEnds ? endShape : 'rect'}
              alt={variantAlt}
              instant={selectedColor.toLowerCase() !== defaultColorHex || endShape === 'oval'}
              className="w-full h-full"
            />
          )}
        </a>

        {/* Subtle Seasonal Label on New Year Tartan Mat only */}
        {product.isSeasonalHighlight && (
          <span className="absolute top-2.5 left-2.5 text-[10px] font-semibold tracking-wide text-[#6B2438] bg-[#FAF8F5]/95 border border-[#6B2438]/20 px-2 py-0.5 rounded">
            Yılbaşı Seçkisi
          </span>
        )}

        {/* Favorite Heart Button */}
        <button
          type="button"
          onClick={handleFav}
          aria-label={isFav ? 'Favorilerden Çıkar' : 'Favorilere Ekle'}
          className={`absolute top-2.5 right-2.5 rounded-full bg-white/90 border border-[#1C1917]/10 flex items-center justify-center transition-colors cursor-pointer ${
            compact ? 'w-7 h-7' : 'w-9 h-9'
          } ${isFav ? 'text-[#31254D]' : 'text-[#57534E] hover:text-[#31254D]'} ${
            popping ? 'animate-heart-pop' : ''
          }`}
        >
          <Heart className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} fill={isFav ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Product Body: Title, Short Description, Key Features */}
      <div
        className={
          compact
            ? 'p-3 flex-1 flex flex-col justify-between gap-2'
            : 'p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3'
        }
      >
        <div className="min-w-0">
          <p className={`text-[#57534E] font-medium truncate ${compact ? 'text-[10px]' : 'text-[11px]'}`}>
            {product.categoryLabel}
            {product.thickness ? ` — ${product.thickness}` : product.dimensions ? ` — ${product.dimensions}` : ''}
          </p>
          <h3
            className={`mt-1 font-semibold text-[#1C1917] leading-snug hover:text-[#31254D] transition-colors ${
              compact ? 'text-xs sm:text-sm line-clamp-2' : 'text-base'
            }`}
          >
            <a
              href={product.canonicalUrl}
              onClick={(e) => {
                e.preventDefault();
                onSelectProduct(product, selectedColor, activeShapeParam);
              }}
              className="block"
            >
              {product.name}
            </a>
          </h3>
          <p
            className={`text-[#57534E] leading-relaxed ${
              compact ? 'mt-1 text-[11px] sm:text-xs' : 'mt-1.5 text-xs'
            }`}
          >
            {product.description}
          </p>
          {!compact && (
            <>
              <ul className="mt-2.5 space-y-1">
                {keyHighlights.map((feat) => (
                  <li key={feat} className="flex items-start gap-1.5 text-[11px] text-[#57534E] leading-snug">
                    <Check className="w-3 h-3 text-[#31254D] shrink-0 mt-0.5" />
                    <span className="line-clamp-1">{feat}</span>
                  </li>
                ))}
              </ul>
              {product.customizationAvailability && (
                <p className="mt-2 text-[11px] font-medium text-[#31254D]">
                  Özel Üretim / Logo Baskı
                </p>
              )}
            </>
          )}

          {/* Optional Dikdörtgen vs Oval Uçlu Shape Toggle for Yoga & Pilates Mats */}
          {product.supportsOvalEnds && (
            <div className={`flex items-center gap-1 ${compact ? 'mt-1.5' : 'mt-2.5'}`}>
              <button
                type="button"
                onClick={() => setEndShape('rect')}
                className={`rounded border font-medium transition-colors cursor-pointer ${
                  compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
                } ${
                  endShape === 'rect'
                    ? 'bg-[#31254D] text-white border-[#31254D]'
                    : 'bg-[#FAF8F5] text-[#57534E] border-[#1C1917]/12 hover:text-[#1C1917]'
                }`}
              >
                Dikdörtgen
              </button>
              <button
                type="button"
                onClick={() => setEndShape('oval')}
                className={`rounded border font-medium transition-colors cursor-pointer ${
                  compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
                } ${
                  endShape === 'oval'
                    ? 'bg-[#31254D] text-white border-[#31254D]'
                    : 'bg-[#FAF8F5] text-[#57534E] border-[#1C1917]/12 hover:text-[#1C1917]'
                }`}
              >
                Oval Uçlu
              </button>
            </div>
          )}
        </div>

        <div
          className={`border-t border-[#1C1917]/8 space-y-2 ${
            compact ? 'pt-2' : 'pt-3'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              {product.colors.slice(0, compact ? 3 : 4).map((c) => (
                <button
                  key={c.name}
                  type="button"
                  title={c.name}
                  onClick={() => setSelectedColor(c.hex)}
                  aria-label={c.name}
                  className={`rounded-full border cursor-pointer transition-transform shrink-0 ${
                    compact ? 'w-3.5 h-3.5' : 'w-4 h-4'
                  } ${
                    selectedColor.toLowerCase() === c.hex.toLowerCase()
                      ? 'scale-110 ring-1 ring-[#31254D] ring-offset-1 border-white'
                      : 'border-[#1C1917]/20'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
              {!compact && (
                <span className="ml-1 text-[11px] text-[#57534E] font-mono tabular-nums truncate">
                  {activeColorName}
                </span>
              )}
            </div>

            <div className="inline-flex items-center border border-[#1C1917]/15 rounded-md bg-[#FAF8F5] shrink-0">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className={compact ? 'px-1.5 py-0.5 text-[11px] hover:bg-[#EFE9E1] cursor-pointer' : 'px-2 py-0.5 text-xs hover:bg-[#EFE9E1] cursor-pointer'}
                aria-label={`${product.name} adedini azalt`}
              >
                −
              </button>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className={
                  compact
                    ? 'w-7 text-center text-[11px] font-mono tabular-nums bg-transparent focus:outline-none'
                    : 'w-9 text-center text-xs font-mono tabular-nums bg-transparent focus:outline-none'
                }
                aria-label={`${product.name} adet`}
              />
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className={compact ? 'px-1.5 py-0.5 text-[11px] hover:bg-[#EFE9E1] cursor-pointer' : 'px-2 py-0.5 text-xs hover:bg-[#EFE9E1] cursor-pointer'}
                aria-label={`${product.name} adedini artır`}
              >
                +
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => addToCart(product, quantity, activeColorName, false, activeShapeParam)}
              className={`w-full inline-flex items-center justify-center gap-1 font-medium text-[#31254D] bg-[#ECEAF3] hover:bg-[#31254D] hover:text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                compact ? 'px-2 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
              }`}
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Sepete Ekle</span>
            </button>

            <a
              href={whatsappOrderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`w-full inline-flex items-center justify-center gap-1.5 font-semibold text-white bg-[#166534] hover:bg-[#14532D] rounded-lg transition-colors whitespace-nowrap ${
                compact ? 'px-2 py-1.5 text-[10.5px]' : 'px-3 py-2 text-xs'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>WhatsApp’tan Sipariş Ver</span>
            </a>
          </div>
        </div>
      </div>
    </article>
  );
};
