import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Box,
  Camera,
  Check,
  Heart,
  MessageCircle,
  PackagePlus,
  ShoppingBag,
  Star,
  Warehouse,
} from 'lucide-react';
import { CatalogProduct, MatEndShape, ProductCategorySlug, getRelatedProducts } from '../data/catalog';
import { useApp } from '../context/AppContext';
import { Product3DViewer } from './Product3DViewer';
import { ProductCard } from './ProductCard';
import { ProductPosterImage } from './ProductPosterImage';
import { applyProductSeo } from '../utils/seo';
import {
  buildCorporateQuoteMessage,
  buildProductOrderMessage,
  buildWhatsAppUrl,
} from '../utils/whatsapp';

interface ReviewItem {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

interface ProductDetailViewProps {
  product: CatalogProduct;
  initialColorHex?: string;
  initialEndShape?: MatEndShape;
  onBack: () => void;
  onSelectCategory?: (slug: ProductCategorySlug) => void;
  onSelectProduct: (p: CatalogProduct, colorHex?: string, endShape?: MatEndShape) => void;
  onOpenQuick3D?: (p: CatalogProduct, colorHex: string, endShape?: MatEndShape) => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  initialColorHex,
  initialEndShape = 'rect',
  onBack,
  onSelectCategory,
  onSelectProduct,
  onOpenQuick3D,
}) => {
  const {
    user,
    favorites,
    toggleFavorite,
    addToCart,
    setAuthModalOpen,
    apiFetch,
    showToast,
    refreshDashboard,
    depots,
  } = useApp();

  const [colorHex, setColorHex] = useState(
    initialColorHex || product.colors[0]?.hex || '#31254D'
  );
  const [endShape, setEndShape] = useState<MatEndShape>(initialEndShape || 'rect');
  // Stage 1: Realistic Studio Photograph first; Stage 2: Interactive 3D Model
  const [viewMode, setViewMode] = useState<'photo' | '3d'>('photo');
  const [quantity, setQuantity] = useState(1);
  const [customLogo, setCustomLogo] = useState(false);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [sampleOpen, setSampleOpen] = useState(false);
  const [sampleAddress, setSampleAddress] = useState(user?.deliveryAddress || '');
  const [sampleNotes, setSampleNotes] = useState('');

  useEffect(() => {
    setColorHex(initialColorHex || product.colors[0]?.hex || '#31254D');
    setEndShape(initialEndShape || 'rect');
    setViewMode('photo');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product.id, initialColorHex, initialEndShape]);

  useEffect(() => {
    fetch(`/api/reviews/${product.id}`)
      .then((r) => (r.ok ? r.json() : { reviews: [] }))
      .then((data) => {
        const list = data.reviews || [];
        setReviews(list);
        applyProductSeo(product, list);
      })
      .catch(() => applyProductSeo(product, []));
  }, [product]);

  const isFav = favorites.includes(product.id);
  const related = getRelatedProducts(product);
  const activeColorName =
    product.colors.find((c) => c.hex.toLowerCase() === colorHex.toLowerCase())?.name || 'Standart';
  const activeShapeParam = product.supportsOvalEnds ? endShape : undefined;

  const handleSelectColor = (hex: string) => {
    setColorHex(hex);
    setViewMode('photo');
  };

  const handleAddToDepot = async () => {
    if (!user) {
      setAuthModalOpen(true);
      showToast('Ekipman Deponuza eklemek için giriş yapın.');
      return;
    }
    if (depots.length > 0) {
      const target = depots[0];
      const nextItems = [...target.items];
      const idx = nextItems.findIndex((i) => i.productId === product.id);
      if (idx >= 0) nextItems[idx].quantity += quantity;
      else nextItems.push({ productId: product.id, quantity, color: activeColorName, customLogo });

      const res = await apiFetch(`/api/depots/${target.id}`, {
        method: 'PUT',
        body: JSON.stringify({ items: nextItems }),
      });
      if (res.ok) {
        await refreshDashboard();
        showToast(`${product.name} "${target.name}" deponuza eklendi.`);
      }
    } else {
      const res = await apiFetch('/api/depots', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Ana Stüdyo Ekipman Depom',
          replenishmentFrequency: 'every_3_months',
          items: [{ productId: product.id, quantity, color: activeColorName, customLogo }],
        }),
      });
      if (res.ok) {
        await refreshDashboard();
        showToast(`${product.name} için yeni Ekipman Deposu oluşturuldu.`);
      }
    }
  };

  const handleSampleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    const res = await apiFetch('/api/samples', {
      method: 'POST',
      body: JSON.stringify({
        productId: product.id,
        company: user.companyName,
        deliveryAddress: sampleAddress,
        notes: sampleNotes,
      }),
    });
    if (res.ok) {
      await refreshDashboard();
      setSampleOpen(false);
      showToast('Numune talebiniz kaydedildi.');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await apiFetch(`/api/reviews/${product.id}`, {
        method: 'POST',
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
      });
      if (res.ok) {
        const data = await res.json();
        const updated = [data.review, ...reviews];
        setReviews(updated);
        applyProductSeo(product, updated);
        setReviewComment('');
        showToast('Değerlendirmeniz yayınlandı.');
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Breadcrumb & Back */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-[#1C1917]/8">
        <div className="flex items-center gap-2 text-xs text-[#57534E]">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onBack();
            }}
            className="hover:text-[#1C1917]"
          >
            Ana Sayfa
          </a>
          <span aria-hidden="true">/</span>
          <a
            href={`/kategori/${product.category}`}
            onClick={(e) => {
              e.preventDefault();
              if (onSelectCategory) onSelectCategory(product.category);
              else onBack();
            }}
            className="hover:text-[#1C1917]"
          >
            {product.categoryLabel}
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-[#1C1917] font-medium">{product.name}</span>
        </div>

        <a
          href="/#catalog-section"
          onClick={(e) => {
            e.preventDefault();
            onBack();
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#31254D] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kataloğa Dön
        </a>
      </nav>

      {/* Main Split PDP Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Sticky Stage 1 Photo + Stage 2 3D Model Column */}
        <div className="lg:col-span-7 lg:sticky lg:top-28 space-y-4">
          {viewMode === 'photo' ? (
            <div className="relative h-[380px] sm:h-[480px] rounded-xl overflow-hidden bg-[#FAF9F7] border border-[#1C1917]/10">
              {product.hasDedicatedPhoto &&
              colorHex.toLowerCase() === (product.colors[0]?.hex || '').toLowerCase() &&
              endShape === 'rect' ? (
                <img
                  src={product.heroImage}
                  alt={`${product.name} — ${activeColorName}, Yoga Mat Türkiye`}
                  width={960}
                  height={720}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <ProductPosterImage
                  product={product}
                  colorHex={colorHex}
                  endShape={product.supportsOvalEnds ? endShape : 'rect'}
                  alt={`${product.name} — ${activeColorName}${
                    activeShapeParam === 'oval' ? ' Oval Uçlu' : ''
                  }, Yoga Mat Türkiye`}
                  instant
                  className="w-full h-full"
                />
              )}
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/95 border border-[#1C1917]/12 text-xs font-medium text-[#1C1917] hover:bg-[#31254D] hover:text-white transition-colors shadow-sm cursor-pointer"
              >
                <Box className="w-3.5 h-3.5" />
                Etkileşimli 3D Modeli Aç
              </button>
            </div>
          ) : (
            <Product3DViewer
              product={product}
              selectedColorHex={colorHex}
              endShape={product.supportsOvalEnds ? endShape : 'rect'}
              onSelectColor={setColorHex}
              heightClass="h-[380px] sm:h-[480px]"
            />
          )}

          {/* Stage 1 & Stage 2 View Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('photo')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                viewMode === 'photo'
                  ? 'bg-[#31254D] text-white border-[#31254D]'
                  : 'bg-white text-[#57534E] border-[#1C1917]/12 hover:text-[#1C1917]'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              1. Stüdyo Fotoğrafı
            </button>
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                viewMode === '3d'
                  ? 'bg-[#31254D] text-white border-[#31254D]'
                  : 'bg-white text-[#57534E] border-[#1C1917]/12 hover:text-[#1C1917]'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              2. Etkileşimli 3D Model
            </button>
          </div>
        </div>

        {/* Right Contiguous Purchase & Corporate Quote Module */}
        <div className="lg:col-span-5 bg-white border border-[#1C1917]/10 rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs text-[#57534E] font-medium">
              {product.categoryLabel} — {product.subcategory}
            </p>
            <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] leading-tight">
              {product.name}
            </h1>
            <p className="mt-3 text-sm text-[#57534E] leading-relaxed">{product.description}</p>
          </div>

          {/* Verified Catalog Technical Fields */}
          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#1C1917]/8 text-xs">
            {product.thickness && (
              <div>
                <span className="text-[#57534E] block">Kalınlık</span>
                <span className="font-mono tabular-nums font-medium text-[#1C1917]">
                  {product.thickness}
                </span>
              </div>
            )}
            {product.dimensions && (
              <div>
                <span className="text-[#57534E] block">Ölçü / Kapasite</span>
                <span className="font-mono tabular-nums font-medium text-[#1C1917]">
                  {product.dimensions}
                </span>
              </div>
            )}
            {product.material && (
              <div className="col-span-2">
                <span className="text-[#57534E] block">Malzeme</span>
                <span className="font-medium text-[#1C1917]">{product.material}</span>
              </div>
            )}
          </div>

          {/* Catalog Highlights */}
          <ul className="space-y-2 pt-2">
            {product.features.map((f) => (
              <li key={f} className="flex items-start gap-2 text-sm text-[#1C1917]">
                <Check className="w-4 h-4 text-[#31254D] shrink-0 mt-0.5" />
                <span>{f}</span>
              </li>
            ))}
          </ul>

          {/* Color & Custom Logo Selection */}
          <div className="space-y-4 pt-4 border-t border-[#1C1917]/8">
            {/* Color Selection */}
            <div>
              <span className="text-xs font-medium text-[#1C1917] block mb-2">
                Renk Seçimi: <span className="text-[#31254D] font-semibold">{activeColorName}</span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => handleSelectColor(c.hex)}
                    className={`w-7 h-7 rounded-full border cursor-pointer transition-transform ${
                      colorHex.toLowerCase() === c.hex.toLowerCase()
                        ? 'scale-110 ring-2 ring-[#31254D] ring-offset-2 border-white'
                        : 'border-[#1C1917]/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                    aria-label={c.name}
                    title={c.name}
                  />
                ))}
              </div>
            </div>

            {/* Mat End Shape Selection (Dikdörtgen vs Oval Uçlu) */}
            {product.supportsOvalEnds && (
              <div>
                <span className="text-xs font-medium text-[#1C1917] block mb-2">
                  Mat Uç Şekli:{' '}
                  <span className="text-[#31254D] font-semibold">
                    {endShape === 'oval' ? 'Oval Uçlu' : 'Dikdörtgen'}
                  </span>
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEndShape('rect')}
                    className={`py-2 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      endShape === 'rect'
                        ? 'bg-[#31254D] text-white border-[#31254D]'
                        : 'bg-[#FAF8F5] text-[#57534E] border-[#1C1917]/12 hover:text-[#1C1917]'
                    }`}
                  >
                    Dikdörtgen Standart
                  </button>
                  <button
                    type="button"
                    onClick={() => setEndShape('oval')}
                    className={`py-2 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      endShape === 'oval'
                        ? 'bg-[#31254D] text-white border-[#31254D]'
                        : 'bg-[#FAF8F5] text-[#57534E] border-[#1C1917]/12 hover:text-[#1C1917]'
                    }`}
                  >
                    Oval Uçlu
                  </button>
                </div>
              </div>
            )}

            {/* Custom Production & Branding Availability Matrix */}
            {product.customizationAvailability && (
              <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-[#F3EFEA]/65 border border-[#1C1917]/8 text-[11px] font-medium text-[#1C1917]">
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#31254D] shrink-0" />
                  <span>Özel Üretim</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#31254D] shrink-0" />
                  <span>Logo Baskı</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#31254D] shrink-0" />
                  <span>Markanıza Özel</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#31254D] shrink-0" />
                  <span>Toplu Üretim</span>
                </div>
              </div>
            )}

            <label className="flex items-center justify-between p-3 rounded-lg bg-[#FAF8F5] border border-[#1C1917]/10 cursor-pointer">
              <div>
                <span className="text-xs font-semibold text-[#1C1917] block">
                  Özel Logo ve Marka Uygulaması
                </span>
                <span className="text-[11px] text-[#57534E]">
                  Stüdyo, otel veya markanıza özel uygulama talep edin
                </span>
              </div>
              <input
                type="checkbox"
                checked={customLogo}
                onChange={(e) => setCustomLogo(e.target.checked)}
                className="w-4 h-4 accent-[#31254D]"
              />
            </label>

            {/* Quantity & Primary Actions */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-[#1C1917]/15 rounded-lg bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3 py-2.5 text-sm font-medium hover:bg-[#F3EFEA] cursor-pointer"
                    aria-label="Adet Azalt"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                    className="w-14 text-center text-sm font-mono tabular-nums focus:outline-none"
                    aria-label="Adet"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="px-3 py-2.5 text-sm font-medium hover:bg-[#F3EFEA] cursor-pointer"
                    aria-label="Adet Artır"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => addToCart(product, quantity, activeColorName, customLogo, activeShapeParam)}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-5 bg-[#31254D] hover:bg-[#23193B] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Sepete Ekle
                </button>
              </div>

              <a
                href={buildWhatsAppUrl(
                  buildProductOrderMessage({
                    productName: product.name,
                    quantity,
                    color: activeColorName,
                    endShape: activeShapeParam,
                    customLogo,
                  })
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 bg-[#166534] hover:bg-[#14532D] text-white text-sm font-semibold rounded-lg transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp’tan Sipariş Ver
              </a>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={buildWhatsAppUrl(buildCorporateQuoteMessage(product.name, quantity))}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 border border-[#1C1917]/15 rounded-lg text-xs font-medium text-[#1C1917] hover:bg-[#ECEAF3] transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#166534]" />
                Kurumsal Teklif Al
              </a>

              <button
                type="button"
                onClick={() => toggleFavorite(product.id)}
                className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 border rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  isFav
                    ? 'border-[#31254D] text-[#31254D] bg-[#ECEAF3]/60'
                    : 'border-[#1C1917]/15 text-[#1C1917] hover:bg-[#F3EFEA]'
                }`}
              >
                <Heart className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
                {isFav ? 'Favorilerde' : 'Favorilere Ekle'}
              </button>

              <button
                type="button"
                onClick={handleAddToDepot}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 border border-[#1C1917]/12 rounded-lg text-xs font-medium text-[#57534E] hover:text-[#1C1917] hover:bg-[#F3EFEA] transition-colors cursor-pointer"
              >
                <Warehouse className="w-3.5 h-3.5" />
                Ekipman Depoma Ekle
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!user) setAuthModalOpen(true);
                  else setSampleOpen((v) => !v);
                }}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 border border-[#1C1917]/12 rounded-lg text-xs font-medium text-[#57534E] hover:text-[#1C1917] hover:bg-[#F3EFEA] transition-colors cursor-pointer"
              >
                <PackagePlus className="w-3.5 h-3.5" />
                Numune Talebi
              </button>
            </div>

            {sampleOpen && (
              <form onSubmit={handleSampleSubmit} className="p-4 rounded-lg bg-[#FAF8F5] border border-[#1C1917]/10 space-y-3">
                <p className="text-xs font-semibold text-[#1C1917]">Numune Talebi Formu</p>
                <input
                  type="text"
                  required
                  value={sampleAddress}
                  onChange={(e) => setSampleAddress(e.target.value)}
                  placeholder="Teslimat adresi"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#1C1917]/15 rounded-lg"
                />
                <input
                  type="text"
                  value={sampleNotes}
                  onChange={(e) => setSampleNotes(e.target.value)}
                  placeholder="Renk / kalınlık / logo notu"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#1C1917]/15 rounded-lg"
                />
                <button
                  type="submit"
                  className="w-full py-2 bg-[#31254D] text-white text-xs font-medium rounded-lg cursor-pointer"
                >
                  Numune Talebini Gönder
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Customer Reviews (Strictly Genuine Reviews Only) */}
      <div className="mt-14 pt-10 border-t border-[#1C1917]/10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
              Müşteri Değerlendirmeleri
            </h2>
            <p className="text-xs text-[#57534E] mt-1">
              Yalnızca doğrulanmış müşteri değerlendirmeleri yayınlanır.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="p-6 rounded-xl bg-white border border-[#1C1917]/8 text-sm text-[#57534E]">
                Bu ürün için henüz müşteri değerlendirmesi bulunmamaktadır.
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="p-5 rounded-xl bg-white border border-[#1C1917]/8 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1C1917]">
                      {rev.authorName}
                      {rev.verifiedPurchase && (
                        <span className="ml-2 text-[#31254D] font-normal">Doğrulanmış Alım</span>
                      )}
                    </span>
                    <span className="text-[#57534E] font-mono tabular-nums">
                      {rev.createdAt.slice(0, 10)}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 text-[#31254D]">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-[#1C1917] leading-relaxed">{rev.comment}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleReviewSubmit} className="lg:col-span-5 p-5 rounded-xl bg-white border border-[#1C1917]/8 space-y-4">
            <h3 className="text-sm font-semibold text-[#1C1917]">Değerlendirme Yaz</h3>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className="p-1 text-[#31254D] cursor-pointer"
                  aria-label={`${star} Yıldız`}
                >
                  <Star className="w-5 h-5" fill={star <= reviewRating ? 'currentColor' : 'none'} />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              required
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder={user ? 'Ürün hakkındaki deneyiminizi paylaşın...' : 'Değerlendirme yazmak için giriş yapın.'}
              className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#1C1917]/12 rounded-lg focus:outline-none focus:border-[#31254D]"
            />
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-2.5 bg-[#1C1917] hover:bg-[#31254D] text-white text-xs font-medium rounded-lg transition-colors cursor-pointer"
            >
              {user ? (submittingReview ? 'Gönderiliyor...' : 'Yorumu Gönder') : 'Giriş Yap ve Yorum Yaz'}
            </button>
          </form>
        </div>
      </div>

      {/* Intelligent Related Products */}
      <div className="mt-14 pt-10 border-t border-[#1C1917]/10">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] mb-6">
          Tamamlayıcı Ekipman Önerileri
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {related.map((item) => (
            <ProductCard
              key={item.id}
              product={item}
              onSelectProduct={onSelectProduct}
              onOpenQuick3D={onOpenQuick3D}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
