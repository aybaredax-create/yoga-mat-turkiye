import React, { useEffect, useRef, useState } from 'react';
import { Brain, CheckCircle2, FileText, Send, X, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATALOG_PRODUCTS, CatalogProduct } from '../data/catalog';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  mode?: 'fast' | 'standard' | 'deep';
}

interface GeminiAssistantDrawerProps {
  onSelectProduct: (p: CatalogProduct) => void;
}

export const PixelBlondeAvatar: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Blonde hair top & sides */}
    <rect x="4" y="1" width="8" height="2" fill="#E8BE4A" />
    <rect x="3" y="2" width="10" height="2" fill="#F2CD63" />
    <rect x="2" y="4" width="3" height="7" fill="#D9AB38" />
    <rect x="11" y="4" width="3" height="7" fill="#D9AB38" />
    {/* Face */}
    <rect x="5" y="4" width="6" height="6" fill="#FCE0C8" />
    <rect x="4" y="5" width="1" height="4" fill="#FCE0C8" />
    <rect x="11" y="5" width="1" height="4" fill="#FCE0C8" />
    {/* Eyes & gentle blush */}
    <rect x="6" y="6" width="1" height="2" fill="#1C1917" />
    <rect x="9" y="6" width="1" height="2" fill="#1C1917" />
    <rect x="5" y="8" width="1" height="1" fill="#F2A2A2" />
    <rect x="10" y="8" width="1" height="1" fill="#F2A2A2" />
    <rect x="7" y="9" width="2" height="1" fill="#D17A7A" />
    {/* Collar / outfit */}
    <rect x="4" y="11" width="8" height="4" fill="#31254D" />
    <rect x="6" y="11" width="4" height="1" fill="#FFFFFF" />
  </svg>
);

export const GeminiAssistantDrawer: React.FC<GeminiAssistantDrawerProps> = ({
  onSelectProduct,
}) => {
  const { user, aiDrawerOpen, setAiDrawerOpen, apiFetch, refreshDashboard, showToast } = useApp();
  const [mode, setMode] = useState<'fast' | 'standard' | 'deep'>('standard');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [quoteFormOpen, setQuoteFormOpen] = useState(false);
  const [quoteSubmitted, setQuoteSubmitted] = useState(false);
  const [quoteSending, setQuoteSending] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [qName, setQName] = useState(user ? `${user.name} ${user.surname}` : '');
  const [qCompany, setQCompany] = useState(user?.companyName || '');
  const [qEmail, setQEmail] = useState(user?.email || '');
  const [qPhone, setQPhone] = useState(user?.phone || '');
  const [qProductId, setQProductId] = useState(CATALOG_PRODUCTS[0].id);
  const [qQuantity, setQQuantity] = useState(20);
  const [qCustomLogo, setQCustomLogo] = useState(false);
  const [qCustomProd, setQCustomProd] = useState(false);
  const [qNotes, setQNotes] = useState('');

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: 'Merhaba, ben Plixie. Size uygun ürünü bulmanıza yardımcı olabilirim. Ürün seçimi, özel üretim ve kurumsal çözümler hakkında dilediğinizi sorabilirsiniz. ✨',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user) {
      setQName((prev) => prev || `${user.name} ${user.surname}`);
      setQCompany((prev) => prev || user.companyName);
      setQEmail((prev) => prev || user.email);
      setQPhone((prev) => prev || user.phone);
    }
  }, [user]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading, quoteFormOpen]);

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;

    const nextHistory = [...messages];
    setMessages((prev) => [...prev, { role: 'user', text: content, mode }]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          mode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          { role: 'model', text: data.error || 'Şu anda yanıt oluşturulamadı. Lütfen tekrar deneyin.' },
        ]);
      } else {
        setMessages((prev) => [...prev, { role: 'model', text: data.reply, mode }]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: 'Şu anda kısa bir bağlantı aksaklığı oluştu. Tekrar mesaj gönderebilir veya yukarıdaki "Teklif Talebi" sekmesinden talebinizi iletebilirsiniz.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handlePlixieQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuoteError(null);
    setQuoteSending(true);
    const chosenProduct = CATALOG_PRODUCTS.find((p) => p.id === qProductId) || CATALOG_PRODUCTS[0];
    try {
      const res = await apiFetch('/api/quotes', {
        method: 'POST',
        body: JSON.stringify({
          name: qName,
          company: qCompany,
          email: qEmail,
          phone: qPhone,
          items: [
            {
              productId: chosenProduct.id,
              productName: chosenProduct.name,
              quantity: Math.max(1, Number(qQuantity) || 1),
              color: chosenProduct.colors[0]?.name || 'Standart',
              logo: qCustomLogo,
              customization: qCustomProd ? 'Özel üretim talebi' : undefined,
            },
          ],
          logoRequested: qCustomLogo,
          customizationNotes: qCustomProd ? 'Özel üretim talebi işaretlendi.' : '',
          deliveryCountry: 'Türkiye',
          notes: qNotes,
          requestType: qCompany.trim() ? 'Kurumsal' : 'Bireysel',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuoteError(data.error || 'Teklif talebi gönderilemedi.');
        return;
      }
      setQuoteSubmitted(true);
      setQuoteFormOpen(false);
      if (user) await refreshDashboard();
      showToast('Teklif talebiniz kaydedildi.');
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: `Teşekkürler ${qName}, teklif talebiniz ${data.quote?.referenceCode || ''} referans koduyla ekibimize iletildi. Size en kısa sürede e-posta veya telefon üzerinden dönüş yapılacaktır. ✨`,
        },
      ]);
    } catch {
      setQuoteError('Talep gönderilirken bir hata oluştu.');
    } finally {
      setQuoteSending(false);
    }
  };

  const renderMessageContent = (text: string) => {
    const productBySlug = new Map(CATALOG_PRODUCTS.map((p) => [p.slug, p]));
    const matchedProducts = Array.from(productBySlug.entries()).filter(([slug]) =>
      text.includes(slug)
    );

    return (
      <div className="space-y-2">
        <p className="whitespace-pre-wrap leading-relaxed">{text}</p>
        {matchedProducts.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {matchedProducts.slice(0, 4).map(([slug, prod]) => (
              <button
                key={slug}
                type="button"
                onClick={() => {
                  setAiDrawerOpen(false);
                  onSelectProduct(prod);
                }}
                className="text-[11px] font-medium text-[#31254D] underline hover:text-[#23193B] cursor-pointer"
              >
                {prod.name} →
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Plixie Black Minimal Rounded Floating Trigger with Pixel Blonde Avatar */}
      {!aiDrawerOpen && (
        <button
          type="button"
          onClick={() => setAiDrawerOpen(true)}
          className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 pl-2.5 pr-4 py-2 bg-[#111111] hover:bg-[#31254D] text-white text-xs font-medium rounded-full shadow-lg transition-colors cursor-pointer border border-white/15"
          aria-label="Plixie Ürün Danışmanı"
        >
          <span className="w-7 h-7 rounded-full bg-[#ECEAF3] flex items-center justify-center shrink-0 overflow-hidden">
            <PixelBlondeAvatar className="w-6 h-6" />
          </span>
          <span className="tracking-wide font-semibold uppercase">PLIXIE · ÜRÜN DANIŞMANI</span>
        </button>
      )}

      {aiDrawerOpen && (
        <div className="fixed bottom-4 right-4 z-50 w-[calc(100vw-32px)] max-w-md h-[560px] max-h-[84vh] bg-[#FAF8F5] border border-[#1C1917]/15 rounded-xl shadow-2xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-[#111111] text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-full bg-[#ECEAF3] flex items-center justify-center shrink-0 overflow-hidden">
                <PixelBlondeAvatar className="w-7 h-7" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold truncate">Plixie</h3>
                <p className="text-[11px] text-white/75 truncate">
                  Ürün Danışmanı · Size uygun ürünü bulmanıza yardımcı olabilirim.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setQuoteSubmitted(false);
                  setQuoteFormOpen((v) => !v);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                  quoteFormOpen
                    ? 'bg-white text-[#111111]'
                    : 'bg-[#31254D] text-white hover:bg-[#524475]'
                }`}
              >
                <FileText className="w-3 h-3" />
                {quoteFormOpen ? 'Sohbete Dön' : 'Teklif Talebi'}
              </button>
              <button
                type="button"
                onClick={() => setAiDrawerOpen(false)}
                className="p-1.5 text-white/75 hover:text-white cursor-pointer"
                aria-label="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!quoteFormOpen && (
            <div className="px-3 py-2 bg-[#F3EFEA] border-b border-[#1C1917]/8 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMode('fast')}
                className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium rounded-md cursor-pointer ${
                  mode === 'fast' ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#57534E]'
                }`}
              >
                <Zap className="w-3 h-3" />
                Hızlı
              </button>
              <button
                type="button"
                onClick={() => setMode('standard')}
                className={`flex-1 py-1.5 text-[11px] font-medium rounded-md cursor-pointer ${
                  mode === 'standard' ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#57534E]'
                }`}
              >
                Standart
              </button>
              <button
                type="button"
                onClick={() => setMode('deep')}
                className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium rounded-md cursor-pointer ${
                  mode === 'deep' ? 'bg-[#31254D] text-white shadow-xs' : 'text-[#57534E]'
                }`}
                title="Stüdyo ve kurumsal projeler için kapsamlı analiz"
              >
                <Brain className="w-3 h-3" />
                Detaylı Analiz
              </button>
            </div>
          )}

          {quoteFormOpen ? (
            <form
              onSubmit={handlePlixieQuoteSubmit}
              className="flex-1 overflow-y-auto p-4 space-y-3 text-xs"
            >
              <div className="p-2.5 rounded-lg bg-[#ECEAF3]/60 border border-[#31254D]/15 text-[#1C1917]">
                <p className="font-semibold">Plixie Teklif Talebi Formu</p>
                <p className="text-[11px] text-[#57534E] mt-0.5">
                  Bilgilerinizi doldurun, talebiniz doğrudan yetkili teklif ekibimize iletilsin.
                </p>
              </div>

              {quoteError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800">
                  {quoteError}
                </div>
              )}

              {quoteSubmitted && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Teklif talebiniz başarıyla alındı.</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="font-medium block mb-1">Ad Soyad *</label>
                  <input
                    type="text"
                    required
                    value={qName}
                    onChange={(e) => setQName(e.target.value)}
                    className="w-full px-2.5 py-2 bg-white border border-[#1C1917]/15 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-medium block mb-1">Firma / Stüdyo / Otel Adı</label>
                  <input
                    type="text"
                    value={qCompany}
                    onChange={(e) => setQCompany(e.target.value)}
                    className="w-full px-2.5 py-2 bg-white border border-[#1C1917]/15 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="font-medium block mb-1">E-posta *</label>
                  <input
                    type="email"
                    required
                    value={qEmail}
                    onChange={(e) => setQEmail(e.target.value)}
                    className="w-full px-2.5 py-2 bg-white border border-[#1C1917]/15 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-medium block mb-1">Telefon *</label>
                  <input
                    type="tel"
                    required
                    value={qPhone}
                    onChange={(e) => setQPhone(e.target.value)}
                    className="w-full px-2.5 py-2 bg-white border border-[#1C1917]/15 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label className="font-medium block mb-1">İlgilendiğiniz Ürün</label>
                  <select
                    value={qProductId}
                    onChange={(e) => setQProductId(e.target.value)}
                    className="w-full px-2.5 py-2 bg-white border border-[#1C1917]/15 rounded-lg"
                  >
                    {CATALOG_PRODUCTS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-medium block mb-1">Adet *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={qQuantity}
                    onChange={(e) => setQQuantity(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-2.5 py-2 bg-white border border-[#1C1917]/15 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={qCustomLogo}
                    onChange={(e) => setQCustomLogo(e.target.checked)}
                    className="accent-[#31254D]"
                  />
                  <span>Özel logo isteği</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={qCustomProd}
                    onChange={(e) => setQCustomProd(e.target.checked)}
                    className="accent-[#31254D]"
                  />
                  <span>Özel üretim isteği (özel ölçü / renk / tasarım)</span>
                </label>
              </div>

              <div>
                <label className="font-medium block mb-1">Ek Açıklama</label>
                <textarea
                  rows={2}
                  value={qNotes}
                  onChange={(e) => setQNotes(e.target.value)}
                  placeholder="Proje detayı, teslimat ili veya diğer ürünler..."
                  className="w-full px-2.5 py-2 bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={quoteSending}
                className="w-full py-2.5 bg-[#31254D] hover:bg-[#23193B] text-white font-medium rounded-lg cursor-pointer"
              >
                {quoteSending ? 'Gönderiliyor...' : 'Teklif Talebini Gönder'}
              </button>
            </form>
          ) : (
            <>
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] px-3.5 py-2.5 rounded-xl ${
                        msg.role === 'user'
                          ? 'bg-[#31254D] text-white'
                          : 'bg-white border border-[#1C1917]/10 text-[#1C1917]'
                      }`}
                    >
                      {msg.role === 'model' ? renderMessageContent(msg.text) : msg.text}
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="flex justify-start">
                    <div className="px-3.5 py-2.5 rounded-xl bg-white border border-[#1C1917]/10 text-[#57534E]">
                      {mode === 'deep' ? 'Detaylı yanıt hazırlanıyor...' : 'Plixie yanıt hazırlıyor...'}
                    </div>
                  </div>
                )}
              </div>

              {messages.length <= 2 && (
                <div className="px-3 pb-2 flex flex-wrap gap-1.5">
                  {[
                    'Stüdyomuz için hangi yoga matını önerirsin?',
                    'Otel projesi için özel logolu mat seçenekleri neler?',
                    'Doğal taşlı mat ile mantar yoga matı farkı nedir?',
                  ].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="text-[11px] px-2.5 py-1 bg-white border border-[#1C1917]/12 rounded-md text-[#57534E] hover:text-[#1C1917] hover:border-[#31254D] cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="p-3 bg-white border-t border-[#1C1917]/10 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Plixie'ye sorunuzu yazın..."
                  className="flex-1 px-3 py-2 text-xs bg-[#FAF8F5] border border-[#1C1917]/12 rounded-lg focus:outline-none focus:border-[#31254D]"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="p-2 bg-[#111111] hover:bg-[#31254D] text-white rounded-lg disabled:opacity-40 cursor-pointer"
                  aria-label="Gönder"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
};
