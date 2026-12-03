import React, { useState } from 'react';
import { Copy, FileText, MessageCircle, Plus, Save, Trash2, Warehouse } from 'lucide-react';
import { CATALOG_PRODUCTS, PACKAGE_TEMPLATES, PackageTemplate } from '../data/catalog';
import { useApp } from '../context/AppContext';
import { buildPackageOrderMessage, buildWhatsAppUrl } from '../utils/whatsapp';

interface BuilderItem {
  productId: string;
  quantity: number;
  customLogo: boolean;
}

export const PackageBuilderSection: React.FC = () => {
  const { user, setAuthModalOpen, apiFetch, refreshDashboard, showToast, addToCart, setQuoteModalOpen } = useApp();
  const [packageName, setPackageName] = useState('Özel Stüdyo Paketim');
  const [items, setItems] = useState<BuilderItem[]>([
    { productId: 'ymt-02', quantity: 4, customLogo: false },
    { productId: 'ymt-13', quantity: 2, customLogo: false },
    { productId: 'ymt-18', quantity: 5, customLogo: false },
  ]);
  const [selectedAddId, setSelectedAddId] = useState(CATALOG_PRODUCTS[0].id);
  const [selectedAddQty, setSelectedAddQty] = useState(1);

  const productMap = new Map(CATALOG_PRODUCTS.map((p) => [p.id, p]));

  const applyTemplate = (tpl: PackageTemplate) => {
    setPackageName(tpl.name.replace(' (Örnek Şablon)', ''));
    setItems(tpl.items.map((i) => ({ productId: i.productId, quantity: i.quantity, customLogo: true })));
    showToast(`${tpl.audience} şablonu paket düzenleyiciye yüklendi.`);
  };

  const addItem = () => {
    const qtyToAdd = Math.max(1, Math.round(Number(selectedAddQty) || 1));
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === selectedAddId);
      if (existing) {
        return prev.map((i) =>
          i.productId === selectedAddId ? { ...i, quantity: i.quantity + qtyToAdd } : i
        );
      }
      return [...prev, { productId: selectedAddId, quantity: qtyToAdd, customLogo: false }];
    });
  };

  const updateQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setItems((prev) => prev.map((i) => (i.productId === productId ? { ...i, quantity: qty } : i)));
  };

  const handleSavePackage = async () => {
    if (!user) {
      setAuthModalOpen(true);
      showToast('Paketini kaydetmek için hesabınıza giriş yapın.');
      return;
    }
    if (items.length === 0) return;
    const res = await apiFetch('/api/packages', {
      method: 'POST',
      body: JSON.stringify({
        name: packageName,
        notes: 'Kendi Paketini Oluştur üzerinden kaydedildi',
        items,
      }),
    });
    if (res.ok) {
      await refreshDashboard();
      showToast(`"${packageName}" Paketlerim bölümüne kaydedildi.`);
    }
  };

  const handleAddPackageToDepot = async () => {
    if (!user) {
      setAuthModalOpen(true);
      showToast('Ekipman Deponuza aktarmak için giriş yapın.');
      return;
    }
    if (items.length === 0) return;
    const res = await apiFetch('/api/depots', {
      method: 'POST',
      body: JSON.stringify({
        name: packageName,
        replenishmentFrequency: 'every_3_months',
        items,
      }),
    });
    if (res.ok) {
      await refreshDashboard();
      showToast(`"${packageName}" Ekipman Depom envanterine eklendi.`);
    }
  };

  const handleRequestQuote = () => {
    items.forEach((item) => {
      const p = productMap.get(item.productId);
      if (p) addToCart(p, item.quantity, p.colors[0]?.name, item.customLogo);
    });
    setQuoteModalOpen(true);
  };

  const summaryItems = items
    .map((item) => {
      const p = productMap.get(item.productId);
      if (!p) return null;
      return {
        productId: item.productId,
        productName: p.name,
        quantity: item.quantity,
        customLogo: item.customLogo,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const totalUnits = summaryItems.reduce((s, i) => s + i.quantity, 0);
  const whatsappUrl = buildWhatsAppUrl(buildPackageOrderMessage(packageName, summaryItems));

  return (
    <section id="package-builder" className="max-w-[1280px] mx-auto px-4 sm:px-6 py-14 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Starter Templates + Copy */}
        <div className="lg:col-span-5 space-y-5">
          <div>
            <p className="text-xs font-medium text-[#31254D]">
              Kendi Paketini Oluştur — Markan İçin Özel Seçim
            </p>
            <h2 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold text-[#1C1917]">
              Stüdyo, Otel veya Markan İçin Özel Paket Kur
            </h2>
            <p className="mt-3 text-sm text-[#57534E] leading-relaxed">
              İhtiyacınız olan ürünleri ve adetleri seçin, özel logo tercihini belirleyin. Hazırladığınız paketi tek tıkla WhatsApp üzerinden göndererek hızlı fiyat ve stok bilgisi alabilirsiniz.
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            <p className="text-xs font-semibold text-[#1C1917]">
              Başlangıç Örnek Şablonları (Düzenlenebilir)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {PACKAGE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="text-left p-3.5 rounded-xl bg-white border border-[#1C1917]/10 hover:border-[#31254D] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1C1917]">{tpl.audience}</span>
                    <span className="text-[11px] text-[#31254D] font-medium">{tpl.label}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#57534E] leading-relaxed">{tpl.description}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Interactive Builder Canvas */}
        <div className="lg:col-span-7 bg-white border border-[#1C1917]/10 rounded-xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1C1917]/8">
            <div className="flex-1">
              <label htmlFor="pkg-name-input" className="text-[11px] text-[#57534E] block mb-1">
                Paket Adı
              </label>
              <input
                id="pkg-name-input"
                type="text"
                value={packageName}
                onChange={(e) => setPackageName(e.target.value)}
                className="w-full px-3 py-2 text-sm font-semibold text-[#1C1917] bg-[#FAF8F5] border border-[#1C1917]/12 rounded-lg focus:outline-none focus:border-[#31254D]"
              />
            </div>
            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
              <div className="text-left sm:text-right">
                <span className="text-[11px] text-[#57534E] block">Toplam Ekipman</span>
                <span className="font-mono tabular-nums text-lg font-semibold text-[#1C1917]">
                  {summaryItems.length} Çeşit / {totalUnits} Adet
                </span>
              </div>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => setItems([])}
                  className="text-[11px] font-medium text-[#57534E] hover:text-red-700 underline cursor-pointer"
                >
                  Paketi Temizle
                </button>
              )}
            </div>
          </div>

          {/* Add Product Bar with Direct Quantity Selection */}
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={selectedAddId}
              onChange={(e) => setSelectedAddId(e.target.value)}
              className="flex-1 px-3 py-2.5 text-sm bg-[#FAF8F5] border border-[#1C1917]/12 rounded-lg text-[#1C1917] focus:outline-none focus:border-[#31254D]"
              aria-label="Pakete eklenecek ürün"
            >
              {CATALOG_PRODUCTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.categoryLabel})
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center border border-[#1C1917]/15 rounded-lg bg-[#FAF8F5]">
                <button
                  type="button"
                  onClick={() => setSelectedAddQty((q) => Math.max(1, q - 1))}
                  className="px-2.5 py-2 text-xs font-medium hover:bg-[#EFE9E1] cursor-pointer"
                  aria-label="Eklenecek adedi azalt"
                >
                  −
                </button>
                <input
                  type="number"
                  min={1}
                  value={selectedAddQty}
                  onChange={(e) => setSelectedAddQty(Math.max(1, Number(e.target.value) || 1))}
                  className="w-12 text-center text-xs font-mono tabular-nums bg-transparent focus:outline-none"
                  aria-label="Eklenecek ürün adedi"
                />
                <button
                  type="button"
                  onClick={() => setSelectedAddQty((q) => q + 1)}
                  className="px-2.5 py-2 text-xs font-medium hover:bg-[#EFE9E1] cursor-pointer"
                  aria-label="Eklenecek adedi artır"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                onClick={addItem}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#1C1917] hover:bg-[#31254D] text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Ürünü Ekle
              </button>
            </div>
          </div>

          {/* Items List */}
          <div className="divide-y divide-[#1C1917]/8 max-h-[300px] overflow-y-auto pr-1">
            {items.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#57534E]">
                Paketiniz boş. Yukarıdan ürün ve adet seçip “Ürünü Ekle” butonuna basarak paketinizi oluşturabilirsiniz.
              </p>
            ) : (
              items.map((item) => {
                const p = productMap.get(item.productId);
                if (!p) return null;
                return (
                  <div key={item.productId} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#1C1917] truncate">{p.name}</p>
                      <p className="text-[11px] text-[#57534E]">{p.categoryLabel}</p>
                    </div>

                    <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                      <label className="inline-flex items-center gap-1.5 text-xs text-[#57534E] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.customLogo}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((x) =>
                                x.productId === item.productId
                                  ? { ...x, customLogo: e.target.checked }
                                  : x
                              )
                            )
                          }
                          className="accent-[#31254D]"
                        />
                        Özel Logo
                      </label>

                      <div className="flex items-center border border-[#1C1917]/15 rounded-lg">
                        <button
                          type="button"
                          onClick={() => updateQty(item.productId, item.quantity - 1)}
                          className="px-2.5 py-1 text-xs hover:bg-[#F3EFEA] cursor-pointer"
                          aria-label={`${p.name} adedini azalt`}
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) => updateQty(item.productId, Math.max(1, Number(e.target.value) || 1))}
                          className="w-12 text-center text-xs font-mono tabular-nums focus:outline-none"
                          aria-label={`${p.name} adet`}
                        />
                        <button
                          type="button"
                          onClick={() => updateQty(item.productId, item.quantity + 1)}
                          className="px-2.5 py-1 text-xs hover:bg-[#F3EFEA] cursor-pointer"
                          aria-label={`${p.name} adedini artır`}
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, 0)}
                        className="p-1.5 text-[#57534E] hover:text-red-700 cursor-pointer"
                        aria-label="Kaldır"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Live Package Summary ("Kendi Paketiniz") */}
          {summaryItems.length > 0 && (
            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#1C1917]/10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#31254D]">
                  Kendi Paketiniz
                </p>
                <span className="text-xs font-mono tabular-nums font-semibold text-[#1C1917]">
                  Toplam Ürün Adedi: {totalUnits}
                </span>
              </div>
              <ul className="space-y-1 text-xs text-[#1C1917]">
                {summaryItems.map((it) => (
                  <li key={it.productId} className="flex items-center justify-between gap-2">
                    <span className="truncate">
                      {it.productName}
                      {it.customLogo ? ' (Özel Logo)' : ''}
                    </span>
                    <span className="font-mono tabular-nums font-semibold shrink-0">
                      × {it.quantity}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Primary WhatsApp Action + Secondary Options */}
          <div className="pt-4 border-t border-[#1C1917]/8 space-y-2.5">
            {summaryItems.length > 0 ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 bg-[#166534] hover:bg-[#14532D] text-white text-xs sm:text-sm font-semibold tracking-wide rounded-lg transition-colors shadow-xs"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                PAKETİ WHATSAPP’A GÖNDER
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 bg-[#166534]/45 text-white text-xs sm:text-sm font-semibold tracking-wide rounded-lg cursor-not-allowed"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                PAKETİ WHATSAPP’A GÖNDER
              </button>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRequestQuote}
                disabled={items.length === 0}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 border border-[#1C1917]/15 rounded-lg text-xs font-medium text-[#1C1917] hover:bg-[#ECEAF3] transition-colors cursor-pointer disabled:opacity-50"
              >
                <FileText className="w-3.5 h-3.5" />
                Teklif Formu ile Gönder
              </button>
              <button
                type="button"
                onClick={handleSavePackage}
                disabled={items.length === 0}
                className="inline-flex items-center gap-1.5 py-2 px-3 border border-[#1C1917]/15 rounded-lg text-xs font-medium text-[#1C1917] hover:bg-[#F3EFEA] cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                Paketi Kaydet
              </button>
              <button
                type="button"
                onClick={handleAddPackageToDepot}
                disabled={items.length === 0}
                className="inline-flex items-center gap-1.5 py-2 px-3 border border-[#1C1917]/15 rounded-lg text-xs font-medium text-[#1C1917] hover:bg-[#F3EFEA] cursor-pointer disabled:opacity-50"
              >
                <Warehouse className="w-3.5 h-3.5" />
                Ekipman Depoma Ekle
              </button>
              <button
                type="button"
                onClick={() => setPackageName((n) => `${n} (Kopya)`)}
                className="inline-flex items-center gap-1.5 py-2 px-3 border border-[#1C1917]/12 rounded-lg text-xs text-[#57534E] hover:bg-[#F3EFEA] cursor-pointer"
                title="Paket Adını Çoğalt"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
