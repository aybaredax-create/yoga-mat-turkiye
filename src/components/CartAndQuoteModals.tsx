import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, FileText, Search, Trash2, Upload, X } from 'lucide-react';
import { CATALOG_PRODUCTS } from '../data/catalog';
import { useApp } from '../context/AppContext';
import {
  formatLogoSize,
  LOGO_ACCEPT_ATTR,
  readAndValidateLogoFile,
  type SelectedLogoFile,
} from '../utils/logoUpload';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeFromCart,
    setQuoteModalOpen,
  } = useApp();

  if (!cartDrawerOpen) return null;
  const productMap = new Map(CATALOG_PRODUCTS.map((p) => [p.id, p]));

  const whatsappSummary = encodeURIComponent(
    `Merhaba Yoga Mat Türkiye, sepetimdeki ürünler için teklif almak istiyorum:\n` +
      cart
        .map((c) => {
          const p = productMap.get(c.productId);
          const shapeText =
            c.endShape === 'oval' ? ', Oval Uçlu' : c.endShape === 'rect' ? ', Dikdörtgen' : '';
          return `- ${c.quantity} adet ${p?.name || c.productId} (${c.color}${shapeText}${c.customLogo ? ', Özel Logo' : ''})`;
        })
        .join('\n')
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#1C1917]/40 flex justify-end">
      <div className="bg-[#FAF8F5] w-full max-w-md h-full flex flex-col border-l border-[#1C1917]/10">
        <div className="px-5 py-4 bg-white border-b border-[#1C1917]/10 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1C1917]">Sepetim & Teklif Listem</h2>
            <p className="text-xs text-[#57534E]">Ürün → Paket → Teklif → İletişim</p>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            className="p-2 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {cart.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#57534E]">
              Sepetiniz şu anda boş. Katalogdan ürün ekleyerek teklif oluşturabilirsiniz.
            </div>
          ) : (
            cart.map((item) => {
              const p = productMap.get(item.productId);
              if (!p) return null;
              const shapeLabel =
                item.endShape === 'oval' ? 'Oval Uçlu' : item.endShape === 'rect' ? 'Dikdörtgen' : '';
              return (
                <div
                  key={`${item.productId}-${item.color}-${item.endShape || 'std'}`}
                  className="p-4 bg-white border border-[#1C1917]/10 rounded-xl flex items-start justify-between gap-3"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-[#1C1917]">{p.name}</h3>
                    <p className="text-xs text-[#57534E] mt-0.5">
                      Renk: {item.color}
                      {shapeLabel ? ` · ${shapeLabel}` : ''}
                      {item.customLogo ? ' · Özel Logo' : ''}
                    </p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.quantity - 1, item.color, item.endShape)}
                        className="w-7 h-7 border border-[#1C1917]/15 rounded text-xs cursor-pointer"
                      >
                        −
                      </button>
                      <span className="font-mono tabular-nums text-xs px-2">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.quantity + 1, item.color, item.endShape)}
                        className="w-7 h-7 border border-[#1C1917]/15 rounded text-xs cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId, item.color, item.endShape)}
                    className="p-1.5 text-[#57534E] hover:text-red-700 cursor-pointer"
                    aria-label="Kaldır"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-5 bg-white border-t border-[#1C1917]/10 space-y-2.5">
            <button
              type="button"
              onClick={() => {
                setCartDrawerOpen(false);
                setQuoteModalOpen(true);
              }}
              className="w-full py-3 bg-[#31254D] hover:bg-[#23193B] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Teklif Talebi Oluştur
            </button>
            <a
              href={`https://wa.me/905439396916?text=${whatsappSummary}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full py-2.5 text-center border border-[#1C1917]/15 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFEA] rounded-lg"
            >
              WhatsApp ile Hızlı İletişim
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

export const QuoteRequestModal: React.FC = () => {
  const {
    user,
    cart,
    quoteModalOpen,
    setQuoteModalOpen,
    apiFetch,
    clearCart,
    refreshDashboard,
    showToast,
  } = useApp();

  const [name, setName] = useState(user ? `${user.name} ${user.surname}` : '');
  const [company, setCompany] = useState(user?.companyName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [selectedProductId, setSelectedProductId] = useState(CATALOG_PRODUCTS[0].id);
  const [selectedQuantity, setSelectedQuantity] = useState(20);
  const [deliveryCountry, setDeliveryCountry] = useState(user?.country || 'Türkiye');
  const [logoRequested, setLogoRequested] = useState(true);
  const [customizationNotes, setCustomizationNotes] = useState('');
  const [projectChoice, setProjectChoice] = useState<string>('Kurumsal Proje ve Toplu Tedarik');
  const [notes, setNotes] = useState('');
  const [logoFile, setLogoFile] = useState<SelectedLogoFile | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || `${user.name} ${user.surname}`);
      setCompany((prev) => prev || user.companyName);
      setPhone((prev) => prev || user.phone);
      setEmail((prev) => prev || user.email);
      setDeliveryCountry((prev) => prev || user.country || 'Türkiye');
    }
  }, [user]);

  if (!quoteModalOpen) return null;

  const productMap = new Map(CATALOG_PRODUCTS.map((p) => [p.id, p]));
  const chosenProduct = productMap.get(selectedProductId) || CATALOG_PRODUCTS[0];

  const itemsToSend =
    cart.length > 0
      ? cart.map((c) => {
          const shapeText =
            c.endShape === 'oval' ? ' / Oval Uçlu' : c.endShape === 'rect' ? ' / Dikdörtgen' : '';
          return {
            productId: c.productId,
            productName: productMap.get(c.productId)?.name || c.productId,
            quantity: c.quantity,
            color: `${c.color}${shapeText}`,
            logo: c.customLogo || logoRequested,
          };
        })
      : [
          {
            productId: chosenProduct.id,
            productName: chosenProduct.name,
            quantity: Math.max(1, Number(selectedQuantity) || 1),
            color: chosenProduct.colors[0]?.name || 'Standart',
            logo: logoRequested,
          },
        ];

  const mappedRequestType: 'Kurumsal' | 'Paket' | 'Bireysel' =
    projectChoice === 'Özel Stüdyo ve Otel Paketi'
      ? 'Paket'
      : projectChoice === 'Bireysel Kişiselleştirme'
        ? 'Bireysel'
        : 'Kurumsal';

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setLogoError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const result = await readAndValidateLogoFile(file);
    if (!result.ok) {
      setLogoError(result.error);
      if (logoInputRef.current) logoInputRef.current.value = '';
      return;
    }
    setLogoFile(result.file);
    setLogoRequested(true);
  };

  const handleRemoveLogo = () => {
    setLogoFile(null);
    setLogoError(null);
    if (logoInputRef.current) logoInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    const combinedCustomization = [
      `Proje Türü: ${projectChoice}`,
      customizationNotes.trim(),
    ]
      .filter(Boolean)
      .join(' | ');

    try {
      const res = await apiFetch('/api/quotes', {
        method: 'POST',
        body: JSON.stringify({
          name: name || (user ? `${user.name} ${user.surname}` : ''),
          company,
          phone,
          email,
          items: itemsToSend,
          logoRequested: logoRequested || Boolean(logoFile),
          customProductionRequested:
            projectChoice === 'Özel Üretim ve Özel Logo' || Boolean(customizationNotes.trim()),
          customizationNotes: combinedCustomization,
          deliveryCountry,
          notes,
          requestType: mappedRequestType,
          logoAttachment: logoFile
            ? {
                fileName: logoFile.fileName,
                mimeType: logoFile.mimeType,
                dataUrl: logoFile.dataUrl,
              }
            : null,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await res.json() : null;
      if (res.ok) {
        const msg =
          data?.acknowledgement ||
          'Teklif talebiniz başarıyla iletildi. En kısa sürede sizinle iletişime geçeceğiz.';
        setSubmittedMsg(msg);
        clearCart();
        handleRemoveLogo();
        if (user) await refreshDashboard();
        showToast(msg);
      } else {
        console.error('[QUOTE MODAL SUBMIT FAILED]', res.status, data);
        setErrorMsg(
          res.status === 400 && data?.error
            ? data.error
            : 'Talebiniz şu anda gönderilemedi. Lütfen birkaç dakika sonra tekrar deneyin.'
        );
      }
    } catch (err) {
      console.error('[QUOTE MODAL SUBMIT ERROR]', err);
      setErrorMsg('Talebiniz şu anda gönderilemedi. Lütfen birkaç dakika sonra tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1C1917]/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#FAF8F5] border border-[#1C1917]/10 rounded-xl w-full max-w-xl p-6 sm:p-8 relative my-8 max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={() => {
            setSubmittedMsg(null);
            setQuoteModalOpen(false);
          }}
          className="absolute top-4 right-4 p-2 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
          aria-label="Kapat"
        >
          <X className="w-5 h-5" />
        </button>

        {submittedMsg ? (
          <div className="py-8 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-[#31254D] mx-auto" />
            <h3 className="font-display text-2xl font-semibold text-[#1C1917]">
              Teklif Talebiniz Alındı
            </h3>
            <p className="text-sm text-[#57534E] leading-relaxed">{submittedMsg}</p>
            <button
              type="button"
              onClick={() => {
                setSubmittedMsg(null);
                setQuoteModalOpen(false);
              }}
              className="px-6 py-2.5 bg-[#31254D] text-white text-xs font-medium rounded-lg cursor-pointer"
            >
              Tamam
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <p className="text-xs font-medium text-[#31254D]">Kurumsal ve Toplu Tedarik Teklif Sistemi</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
                Özel Fiyat ve Teklif Talebi
              </h2>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {errorMsg}
              </div>
            )}

            {cart.length > 0 ? (
              <div className="p-3 rounded-lg bg-white border border-[#1C1917]/10 text-xs space-y-1">
                <p className="font-semibold text-[#1C1917]">Teklif Kapsamındaki Ürünler</p>
                {itemsToSend.map((it, i) => (
                  <p key={i} className="text-[#57534E] font-mono tabular-nums">
                    {it.quantity}× {it.productName} ({it.color})
                  </p>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium block mb-1">İlgilendiği Ürün *</label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                  >
                    {CATALOG_PRODUCTS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium block mb-1">Ürün Adedi *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={selectedQuantity}
                    onChange={(e) => setSelectedQuantity(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg font-mono"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1">Ad Soyad *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Firma Adı</label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Stüdyo, otel veya firma adı"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1">Telefon *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">E-posta *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1">Proje Türü</label>
                <select
                  value={projectChoice}
                  onChange={(e) => setProjectChoice(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                >
                  <option value="Kurumsal Proje ve Toplu Tedarik">Kurumsal Proje ve Toplu Tedarik</option>
                  <option value="Özel Stüdyo ve Otel Paketi">Stüdyo / Otel & Spa Tedariki</option>
                  <option value="Özel Üretim ve Özel Logo">Özel Üretim ve Özel Logo</option>
                  <option value="Bireysel Kişiselleştirme">Bireysel Seçim</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Teslimat Ülkesi</label>
                <input
                  type="text"
                  value={deliveryCountry}
                  onChange={(e) => setDeliveryCountry(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#1C1917] cursor-pointer">
              <input
                type="checkbox"
                checked={logoRequested}
                onChange={(e) => setLogoRequested(e.target.checked)}
                className="accent-[#31254D]"
              />
              Özel logo / marka baskısı uygulanmasını istiyorum
            </label>

            <div className="p-3 rounded-lg bg-white border border-[#1C1917]/15 space-y-2">
              <div>
                <p className="text-xs font-medium text-[#1C1917]">Logo Dosyanızı Yükleyin</p>
                <p className="text-[11px] text-[#57534E] mt-0.5">
                  Marka logonuzu yükleyerek özel logo baskısı talebinizi teklif formunuza ekleyebilirsiniz.
                </p>
              </div>
              <input
                ref={logoInputRef}
                type="file"
                accept={LOGO_ACCEPT_ATTR}
                onChange={handleLogoFileChange}
                className="hidden"
              />
              {logoFile ? (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-[#FAF8F5] border border-[#1C1917]/10 text-xs">
                  <span className="truncate font-medium text-[#1C1917]">
                    {logoFile.fileName} ({formatLogoSize(logoFile.sizeBytes)})
                  </span>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="text-xs font-medium text-[#31254D] hover:underline cursor-pointer"
                    >
                      Değiştir
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
                    >
                      Kaldır
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-[#1C1917]/15 bg-[#FAF8F5] hover:bg-[#F3EFEA] text-xs font-medium text-[#1C1917] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#31254D]" />
                  Logo Dosyası Seç (PNG, JPG, PDF, SVG · Maks. 3 MB)
                </button>
              )}
              {logoError && <p className="text-xs text-red-700">{logoError}</p>}
            </div>

            <div>
              <label className="text-xs font-medium block mb-1">Renk & Kişiselleştirme Notları</label>
              <input
                type="text"
                value={customizationNotes}
                onChange={(e) => setCustomizationNotes(e.target.value)}
                placeholder="Logo konumu, renk tercihi vb."
                className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
              />
            </div>

            <div>
              <label className="text-xs font-medium block mb-1">Not / Özel Talep</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Teslimat adresi, proje kapsamı veya özel talepleriniz..."
                className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 bg-[#31254D] hover:bg-[#23193B] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              {loading ? 'Gönderiliyor...' : 'Teklif Talebini Gönder'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const SourcingRequestModal: React.FC = () => {
  const {
    user,
    sourcingModalOpen,
    setSourcingModalOpen,
    apiFetch,
    refreshDashboard,
    showToast,
  } = useApp();

  const [productName, setProductName] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [productLink, setProductLink] = useState('');
  const [quantity, setQuantity] = useState('');
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [brand, setBrand] = useState('');
  const [logoRequested, setLogoRequested] = useState(false);
  const [targetPrice, setTargetPrice] = useState('');
  const [deliveryCountry, setDeliveryCountry] = useState(user?.country || 'Türkiye');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');
  const [ack, setAck] = useState<string | null>(null);
  const [sourcingError, setSourcingError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setDeliveryCountry((prev) => prev || user.country || 'Türkiye');
      setContactEmail((prev) => prev || user.email);
      setContactPhone((prev) => prev || user.phone);
    }
  }, [user]);

  if (!sourcingModalOpen) return null;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 1_800_000) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSourcingError(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/sourcing', {
        method: 'POST',
        body: JSON.stringify({
          productName,
          photoDataUrl,
          productLink,
          quantity,
          color,
          size,
          brand,
          logoRequested,
          targetPrice,
          deliveryCountry,
          contactEmail,
          contactPhone,
          notes,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setAck(data.acknowledgement);
        if (user) await refreshDashboard();
        showToast('Ürün araştırma talebiniz kaydedildi.');
      } else {
        setSourcingError(data.error || 'Talep gönderilemedi.');
      }
    } catch {
      setSourcingError('Bağlantı hatası oluştu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1C1917]/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#FAF8F5] border border-[#1C1917]/10 rounded-xl w-full max-w-xl p-6 sm:p-8 relative my-8 max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={() => {
            setAck(null);
            setSourcingModalOpen(false);
          }}
          className="absolute top-4 right-4 p-2 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
          aria-label="Kapat"
        >
          <X className="w-5 h-5" />
        </button>

        {ack ? (
          <div className="py-8 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-[#31254D] mx-auto" />
            <h3 className="font-display text-2xl font-semibold text-[#1C1917]">
              Ürün Talebiniz Alındı
            </h3>
            <p className="text-sm text-[#57534E] leading-relaxed">{ack}</p>
            <button
              type="button"
              onClick={() => {
                setAck(null);
                setSourcingModalOpen(false);
              }}
              className="px-6 py-2.5 bg-[#31254D] text-white text-xs font-medium rounded-lg cursor-pointer"
            >
              Kapat
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <p className="text-xs font-medium text-[#31254D]">Aradığın Ürünü Bulalım</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
                Katalogda Yoksa Biz Araştıralım
              </h2>
              <p className="text-xs text-[#57534E] mt-1">
                İhtiyacınız olan ürün detaylarını iletin; sizin için tedarik seçeneklerini değerlendirip e-posta veya WhatsApp üzerinden dönüş yapalım.
              </p>
            </div>

            {sourcingError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {sourcingError}
              </div>
            )}

            <div>
              <label className="text-xs font-medium block mb-1">Ürün Adı / Tanımı *</label>
              <input
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Örn: Reformer box, mantar yoga bloğu, özel ölçü mat..."
                className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1">Örnek Ürün Linki</label>
                <input
                  type="url"
                  value={productLink}
                  onChange={(e) => setProductLink(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Referans Fotoğraf</label>
                <label className="flex items-center gap-2 px-3 py-2 text-xs bg-white border border-[#1C1917]/15 rounded-lg cursor-pointer hover:bg-[#F3EFEA]">
                  <Upload className="w-3.5 h-3.5 text-[#31254D]" />
                  <span>{photoDataUrl ? 'Görsel Yüklendi' : 'Fotoğraf Seç'}</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="text-[11px] font-medium block mb-1">Adet</label>
                <input
                  type="text"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium block mb-1">Renk</label>
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium block mb-1">Ölçü</label>
                <input
                  type="text"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium block mb-1">Hedef Fiyat</label>
                <input
                  type="text"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1">Marka Tercihi</label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Teslimat Ülkesi</label>
                <input
                  type="text"
                  value={deliveryCountry}
                  onChange={(e) => setDeliveryCountry(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1">E-posta *</label>
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Telefon / WhatsApp *</label>
                <input
                  type="tel"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#1C1917] cursor-pointer">
              <input
                type="checkbox"
                checked={logoRequested}
                onChange={(e) => setLogoRequested(e.target.checked)}
                className="accent-[#31254D]"
              />
              Markama özel logo uygulaması talep ediyorum
            </label>

            <div>
              <label className="text-xs font-medium block mb-1">Notlar</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 bg-[#31254D] hover:bg-[#23193B] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              <Search className="w-4 h-4" />
              {loading ? 'Gönderiliyor...' : 'Benim İçin Ara — Talebi Gönder'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
