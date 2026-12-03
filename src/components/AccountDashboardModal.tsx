import React, { useEffect, useState } from 'react';
import { Bell, Copy, LogOut, Plus, Trash2, X } from 'lucide-react';
import { CATALOG_PRODUCTS, CatalogProduct } from '../data/catalog';
import { DepotRecord, useApp } from '../context/AppContext';

const FREQ_LABELS: Record<DepotRecord['replenishmentFrequency'], string> = {
  monthly: 'Aylık',
  every_2_months: '2 Ayda Bir',
  every_3_months: '3 Ayda Bir',
  every_6_months: '6 Ayda Bir',
  yearly: 'Yıllık',
  custom: 'Özel Gün Aralığı',
};

interface AccountDashboardModalProps {
  onSelectProduct: (p: CatalogProduct) => void;
}

export const AccountDashboardModal: React.FC<AccountDashboardModalProps> = ({
  onSelectProduct,
}) => {
  const {
    user,
    accountModalOpen,
    accountInitialTab,
    setAccountModalOpen,
    favorites,
    cart,
    depots,
    packages,
    quotes,
    sourcingRequests,
    sampleRequests,
    orders,
    toggleFavorite,
    addToCart,
    setCartDrawerOpen,
    setQuoteModalOpen,
    logout,
    apiFetch,
    refreshDashboard,
    showToast,
  } = useApp();

  const [tab, setTab] = useState(accountInitialTab);
  const [newDepotName, setNewDepotName] = useState('');
  const [newDepotFreq, setNewDepotFreq] = useState<DepotRecord['replenishmentFrequency']>('every_3_months');
  const [newDepotCustomDays, setNewDepotCustomDays] = useState(45);
  const [depotAddProductId, setDepotAddProductId] = useState<Record<string, string>>({});

  const [profileForm, setProfileForm] = useState({
    name: '',
    surname: '',
    phone: '',
    companyName: '',
    taxInfo: '',
    country: 'Türkiye',
    deliveryAddress: '',
    consentMarketing: false,
  });

  const [newAddressLabel, setNewAddressLabel] = useState('');
  const [newAddressText, setNewAddressText] = useState('');
  const [newAddressCity, setNewAddressCity] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newAccountPassword, setNewAccountPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<string | null>(null);

  useEffect(() => {
    setTab(accountInitialTab);
  }, [accountInitialTab]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name,
        surname: user.surname,
        phone: user.phone,
        companyName: user.companyName,
        taxInfo: user.taxInfo,
        country: user.country,
        deliveryAddress: user.deliveryAddress,
        consentMarketing: user.consentMarketing,
      });
    }
  }, [user]);

  if (!accountModalOpen || !user) return null;

  const productMap = new Map(CATALOG_PRODUCTS.map((p) => [p.id, p]));

  const tabs = [
    ['profilim', 'Profilim'],
    ['favorilerim', `Favorilerim (${favorites.length})`],
    ['sepetim', `Sepetim (${cart.reduce((s, i) => s + i.quantity, 0)})`],
    ['paketlerim', `Paketlerim (${packages.length})`],
    ['depom', `Ekipman Depom (${depots.length})`],
    ['tekliflerim', `Tekliflerim (${quotes.length})`],
    ['siparislerim', `Siparişlerim (${orders.length})`],
    ['taleplerim', `Ürün Taleplerim (${sourcingRequests.length})`],
    ['numunelerim', `Numune Taleplerim (${sampleRequests.length})`],
    ['adreslerim', 'Adreslerim'],
    ['ayarlar', 'Hesap Ayarları'],
  ];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileForm),
    });
    if (res.ok) {
      await refreshDashboard();
      showToast('Profil bilgileriniz güncellendi.');
    }
  };

  const handleCreateDepot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDepotName.trim()) return;
    const res = await apiFetch('/api/depots', {
      method: 'POST',
      body: JSON.stringify({
        name: newDepotName.trim(),
        replenishmentFrequency: newDepotFreq,
        customDays: newDepotCustomDays,
        items: [
          { productId: 'ymt-13', quantity: 30 },
          { productId: 'ymt-18', quantity: 15 },
        ],
      }),
    });
    if (res.ok) {
      setNewDepotName('');
      await refreshDashboard();
      showToast('Yeni Ekipman Deposu oluşturuldu.');
    }
  };

  const handleUpdateDepot = async (depot: DepotRecord, patch: Partial<DepotRecord>) => {
    const res = await apiFetch(`/api/depots/${depot.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...depot, ...patch }),
    });
    if (res.ok) await refreshDashboard();
  };

  const handleDuplicateDepot = async (id: string) => {
    const res = await apiFetch(`/api/depots/${id}/duplicate`, { method: 'POST' });
    if (res.ok) {
      await refreshDashboard();
      showToast('Envanter çoğaltıldı.');
    }
  };

  const handleDeleteDepot = async (id: string) => {
    const res = await apiFetch(`/api/depots/${id}`, { method: 'DELETE' });
    if (res.ok) await refreshDashboard();
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextAddresses = [
      ...(user.addresses || []),
      {
        id: crypto.randomUUID(),
        label: newAddressLabel || 'Teslimat Adresi',
        address: newAddressText,
        city: newAddressCity,
        country: user.country || 'Türkiye',
      },
    ];
    const res = await apiFetch('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify({ addresses: nextAddresses }),
    });
    if (res.ok) {
      setNewAddressLabel('');
      setNewAddressText('');
      setNewAddressCity('');
      await refreshDashboard();
      showToast('Adres eklendi.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1C1917]/50 flex items-center justify-center p-3 sm:p-6">
      <div className="bg-[#FAF8F5] border border-[#1C1917]/10 rounded-xl w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="px-5 py-4 bg-white border-b border-[#1C1917]/10 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#31254D] font-medium">Müşteri Hesabım</p>
            <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
              {user.name} {user.surname}
              {user.companyName ? ` · ${user.companyName}` : ''}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] border border-[#1C1917]/12 rounded-lg cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Çıkış
            </button>
            <button
              type="button"
              onClick={() => setAccountModalOpen(false)}
              className="p-2 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              aria-label="Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Layout */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Calm Sidebar Tabs */}
          <nav className="md:w-56 shrink-0 bg-[#F3EFEA] border-b md:border-b-0 md:border-r border-[#1C1917]/10 p-3 flex md:flex-col gap-1 overflow-x-auto md:overflow-y-auto">
            {tabs.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === key
                    ? 'bg-white text-[#31254D] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
            {tab === 'profilim' && (
              <form onSubmit={handleSaveProfile} className="max-w-xl space-y-4">
                <h3 className="font-display text-2xl font-semibold text-[#1C1917]">Profilim</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium block mb-1">Ad</label>
                    <input
                      type="text"
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/12 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium block mb-1">Soyad</label>
                    <input
                      type="text"
                      value={profileForm.surname}
                      onChange={(e) => setProfileForm({ ...profileForm, surname: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/12 rounded-lg"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium block mb-1">E-posta</label>
                    <input
                      type="email"
                      disabled
                      value={user.email}
                      className="w-full px-3 py-2 text-sm bg-[#F3EFEA] border border-[#1C1917]/12 rounded-lg text-[#57534E]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium block mb-1">Telefon</label>
                    <input
                      type="text"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/12 rounded-lg"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium block mb-1">Firma / Stüdyo</label>
                    <input
                      type="text"
                      value={profileForm.companyName}
                      onChange={(e) => setProfileForm({ ...profileForm, companyName: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/12 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium block mb-1">Vergi Bilgisi</label>
                    <input
                      type="text"
                      value={profileForm.taxInfo}
                      onChange={(e) => setProfileForm({ ...profileForm, taxInfo: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/12 rounded-lg"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#31254D] text-white text-xs font-medium rounded-lg cursor-pointer"
                >
                  Bilgileri Kaydet
                </button>
              </form>
            )}

            {tab === 'favorilerim' && (
              <div className="space-y-4">
                <h3 className="font-display text-2xl font-semibold text-[#1C1917]">Favorilerim</h3>
                {favorites.length === 0 ? (
                  <p className="text-sm text-[#57534E]">Henüz favori ürününüz bulunmuyor.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {favorites.map((fid) => {
                      const p = productMap.get(fid);
                      if (!p) return null;
                      return (
                        <div key={fid} className="p-4 bg-white border border-[#1C1917]/10 rounded-xl flex items-center justify-between gap-3">
                          <div>
                            <button
                              type="button"
                              onClick={() => {
                                setAccountModalOpen(false);
                                onSelectProduct(p);
                              }}
                              className="text-sm font-semibold text-[#1C1917] hover:text-[#31254D] text-left cursor-pointer"
                            >
                              {p.name}
                            </button>
                            <p className="text-xs text-[#57534E]">{p.categoryLabel}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => addToCart(p, 1)}
                              className="px-3 py-1.5 text-xs bg-[#ECEAF3] text-[#31254D] rounded-lg cursor-pointer"
                            >
                              Sepete Ekle
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleFavorite(p.id)}
                              className="p-1.5 text-[#57534E] hover:text-red-700 cursor-pointer"
                              aria-label="Favorilerden Çıkar"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {tab === 'sepetim' && (
              <div className="space-y-4">
                <h3 className="font-display text-2xl font-semibold text-[#1C1917]">Sepetim</h3>
                <p className="text-sm text-[#57534E]">
                  Sepetinizdeki ürünler için hemen kurumsal veya bireysel teklif isteyebilirsiniz.
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountModalOpen(false);
                      setCartDrawerOpen(true);
                    }}
                    className="px-4 py-2.5 bg-[#31254D] text-white text-xs font-medium rounded-lg cursor-pointer"
                  >
                    Sepeti Görüntüle
                  </button>
                </div>
              </div>
            )}

            {tab === 'paketlerim' && (
              <div className="space-y-4">
                <h3 className="font-display text-2xl font-semibold text-[#1C1917]">Kayıtlı Paketlerim</h3>
                {packages.length === 0 ? (
                  <p className="text-sm text-[#57534E]">
                    Henüz kayıtlı paketiniz yok. Ana sayfadaki "Kendi Paketini Oluştur" bölümünden paket kaydedebilirsiniz.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {packages.map((pkg) => (
                      <div key={pkg.id} className="p-5 bg-white border border-[#1C1917]/10 rounded-xl space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="text-base font-semibold text-[#1C1917]">{pkg.name}</h4>
                            <p className="text-xs text-[#57534E]">
                              {pkg.items.length} ürün · {pkg.createdAt.slice(0, 10)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                pkg.items.forEach((it) => {
                                  const p = productMap.get(it.productId);
                                  if (p) addToCart(p, it.quantity, it.color, it.customLogo);
                                });
                                setAccountModalOpen(false);
                                setQuoteModalOpen(true);
                              }}
                              className="px-3 py-1.5 bg-[#31254D] text-white text-xs rounded-lg cursor-pointer"
                            >
                              Teklif İste
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const r = await apiFetch(`/api/packages/${pkg.id}/duplicate`, { method: 'POST' });
                                if (r.ok) await refreshDashboard();
                              }}
                              className="p-1.5 border border-[#1C1917]/12 rounded-lg text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                              title="Çoğalt"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const r = await apiFetch(`/api/packages/${pkg.id}`, { method: 'DELETE' });
                                if (r.ok) await refreshDashboard();
                              }}
                              className="p-1.5 border border-[#1C1917]/12 rounded-lg text-[#57534E] hover:text-red-700 cursor-pointer"
                              title="Sil"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <ul className="text-xs text-[#57534E] space-y-1">
                          {pkg.items.map((it) => (
                            <li key={it.productId} className="font-mono tabular-nums">
                              {it.quantity}× {productMap.get(it.productId)?.name || it.productId}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'depom' && (
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#1C1917]">Ekipman Depom</h3>
                  <p className="text-xs text-[#57534E] mt-1">
                    Stüdyo veya işletme envanterinizi yönetin ve yenileme hatırlatma periyodu belirleyin. Otomatik ödeme çekimi yapılmaz, yalnızca hatırlatma oluşturulur.
                  </p>
                </div>

                {/* Create New Depot */}
                <form onSubmit={handleCreateDepot} className="p-4 bg-white border border-[#1C1917]/10 rounded-xl flex flex-wrap items-end gap-3">
                  <div className="flex-1 min-w-[180px]">
                    <label className="text-[11px] text-[#57534E] block mb-1">Yeni Envanter / Şube Adı</label>
                    <input
                      type="text"
                      required
                      value={newDepotName}
                      onChange={(e) => setNewDepotName(e.target.value)}
                      placeholder="Örn: Nişantaşı Pilates Stüdyosu"
                      className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#1C1917]/12 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-[#57534E] block mb-1">Yenileme Hatırlatması</label>
                    <select
                      value={newDepotFreq}
                      onChange={(e) =>
                        setNewDepotFreq(e.target.value as DepotRecord['replenishmentFrequency'])
                      }
                      className="px-3 py-2 text-xs bg-[#FAF8F5] border border-[#1C1917]/12 rounded-lg"
                    >
                      {Object.entries(FREQ_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                  {newDepotFreq === 'custom' && (
                    <div>
                      <label className="text-[11px] text-[#57534E] block mb-1">Gün</label>
                      <input
                        type="number"
                        min={7}
                        value={newDepotCustomDays}
                        onChange={(e) => setNewDepotCustomDays(Number(e.target.value) || 45)}
                        className="w-20 px-2 py-2 text-xs bg-[#FAF8F5] border border-[#1C1917]/12 rounded-lg font-mono"
                      />
                    </div>
                  )}
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#31254D] text-white text-xs font-medium rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Depo Oluştur
                  </button>
                </form>

                {depots.map((depot) => (
                  <div key={depot.id} className="p-5 bg-white border border-[#1C1917]/10 rounded-xl space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1C1917]/8">
                      <div>
                        <input
                          type="text"
                          value={depot.name}
                          onChange={(e) => handleUpdateDepot(depot, { name: e.target.value })}
                          className="text-base font-semibold text-[#1C1917] bg-transparent border-b border-transparent focus:border-[#31254D] focus:outline-none"
                        />
                        <p className="text-xs text-[#57534E] flex items-center gap-1.5 mt-1">
                          <Bell className="w-3.5 h-3.5 text-[#31254D]" />
                          Hatırlatma: {FREQ_LABELS[depot.replenishmentFrequency]} · Sonraki Hatırlatma:{' '}
                          <span className="font-mono tabular-nums">{depot.nextReminderDate}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={depot.replenishmentFrequency}
                          onChange={(e) =>
                            handleUpdateDepot(depot, {
                              replenishmentFrequency: e.target.value as DepotRecord['replenishmentFrequency'],
                            })
                          }
                          className="px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#1C1917]/12 rounded-lg"
                          aria-label="Yenileme sıklığı"
                        >
                          {Object.entries(FREQ_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleDuplicateDepot(depot.id)}
                          className="p-1.5 border border-[#1C1917]/12 rounded-lg text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                          title="Envanteri Çoğalt"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDepot(depot.id)}
                          className="p-1.5 border border-[#1C1917]/12 rounded-lg text-[#57534E] hover:text-red-700 cursor-pointer"
                          title="Envanteri Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {depot.items.map((item, idx) => (
                        <div key={`${item.productId}-${idx}`} className="flex items-center justify-between gap-3 text-xs">
                          <span className="font-medium text-[#1C1917]">
                            {productMap.get(item.productId)?.name || item.productId}
                          </span>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={1}
                              value={item.quantity}
                              onChange={(e) => {
                                const next = depot.items.map((it, i) =>
                                  i === idx ? { ...it, quantity: Math.max(1, Number(e.target.value) || 1) } : it
                                );
                                handleUpdateDepot(depot, { items: next });
                              }}
                              className="w-16 px-2 py-1 border border-[#1C1917]/15 rounded text-center font-mono tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const next = depot.items.filter((_, i) => i !== idx);
                                handleUpdateDepot(depot, { items: next });
                              }}
                              className="text-[#57534E] hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Add item to depot */}
                    <div className="flex gap-2 pt-2">
                      <select
                        value={depotAddProductId[depot.id] || CATALOG_PRODUCTS[0].id}
                        onChange={(e) =>
                          setDepotAddProductId((p) => ({ ...p, [depot.id]: e.target.value }))
                        }
                        className="flex-1 px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#1C1917]/12 rounded-lg"
                      >
                        {CATALOG_PRODUCTS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          const pid = depotAddProductId[depot.id] || CATALOG_PRODUCTS[0].id;
                          const next = [...depot.items, { productId: pid, quantity: 10 }];
                          handleUpdateDepot(depot, { items: next });
                        }}
                        className="px-3 py-1.5 bg-[#1C1917] text-white text-xs rounded-lg cursor-pointer"
                      >
                        Ekle
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          depot.items.forEach((it) => {
                            const p = productMap.get(it.productId);
                            if (p) addToCart(p, it.quantity, it.color, it.customLogo);
                          });
                          setAccountModalOpen(false);
                          setQuoteModalOpen(true);
                        }}
                        className="px-3 py-1.5 bg-[#31254D] text-white text-xs rounded-lg cursor-pointer"
                      >
                        Yenileme Teklifi İste
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'tekliflerim' && (
              <div className="space-y-4">
                <h3 className="font-display text-2xl font-semibold text-[#1C1917]">Tekliflerim</h3>
                {quotes.length === 0 ? (
                  <p className="text-sm text-[#57534E]">Henüz teklif talebiniz bulunmamaktadır.</p>
                ) : (
                  quotes.map((q) => (
                    <div key={q.id} className="p-4 bg-white border border-[#1C1917]/10 rounded-xl space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#1C1917]">{q.referenceCode}</span>
                        <span className="font-medium text-[#31254D]">Durum: {q.status}</span>
                      </div>
                      <p className="text-xs text-[#57534E]">
                        {q.requestType} · {q.deliveryCountry} · {q.createdAt.slice(0, 10)}
                      </p>
                      <ul className="text-xs text-[#1C1917] space-y-1">
                        {q.items.map((it, idx) => (
                          <li key={idx} className="font-mono tabular-nums">
                            {it.quantity}× {it.productName} {it.logo ? '(Özel Logo)' : ''}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'siparislerim' && (
              <div className="space-y-4">
                <h3 className="font-display text-2xl font-semibold text-[#1C1917]">Siparişlerim</h3>
                {orders.length === 0 ? (
                  <p className="text-sm text-[#57534E]">
                    Onaylanan teklifleriniz siparişe dönüştüğünde burada görüntülenecektir.
                  </p>
                ) : (
                  orders.map((o) => (
                    <div key={o.id} className="p-4 bg-white border border-[#1C1917]/10 rounded-xl">
                      <span className="font-mono text-xs font-semibold">{o.referenceCode}</span>
                      <span className="ml-3 text-xs text-[#31254D]">{o.status}</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'taleplerim' && (
              <div className="space-y-4">
                <h3 className="font-display text-2xl font-semibold text-[#1C1917]">Ürün Taleplerim</h3>
                {sourcingRequests.length === 0 ? (
                  <p className="text-sm text-[#57534E]">
                    Katalog dışı ürün araştırma talepleriniz burada listelenir.
                  </p>
                ) : (
                  sourcingRequests.map((s) => (
                    <div key={s.id} className="p-4 bg-white border border-[#1C1917]/10 rounded-xl space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#1C1917]">{s.productName}</span>
                        <span className="font-mono text-[#31254D]">{s.referenceCode} · {s.status}</span>
                      </div>
                      <p className="text-xs text-[#57534E]">
                        Adet: {s.quantity || 'Belirtilmedi'} · Teslimat: {s.deliveryCountry}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'numunelerim' && (
              <div className="space-y-4">
                <h3 className="font-display text-2xl font-semibold text-[#1C1917]">Numune Taleplerim</h3>
                {sampleRequests.length === 0 ? (
                  <p className="text-sm text-[#57534E]">Henüz numune talebiniz bulunmuyor.</p>
                ) : (
                  sampleRequests.map((s) => (
                    <div key={s.id} className="p-4 bg-white border border-[#1C1917]/10 rounded-xl flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-[#1C1917]">{s.productName}</p>
                        <p className="text-[#57534E]">{s.deliveryAddress}</p>
                      </div>
                      <span className="font-mono text-[#31254D]">{s.referenceCode} · {s.status}</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'adreslerim' && (
              <div className="space-y-5 max-w-xl">
                <h3 className="font-display text-2xl font-semibold text-[#1C1917]">Adreslerim</h3>
                <div className="space-y-3">
                  {(user.addresses || []).map((addr) => (
                    <div key={addr.id} className="p-4 bg-white border border-[#1C1917]/10 rounded-xl flex justify-between gap-3">
                      <div className="text-xs">
                        <p className="font-semibold text-[#1C1917]">{addr.label}</p>
                        <p className="text-[#57534E] mt-1">{addr.address}</p>
                        <p className="text-[#57534E]">{[addr.city, addr.country].filter(Boolean).join(', ')}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = user.addresses.filter((a) => a.id !== addr.id);
                          const r = await apiFetch('/api/auth/profile', {
                            method: 'PUT',
                            body: JSON.stringify({ addresses: next }),
                          });
                          if (r.ok) await refreshDashboard();
                        }}
                        className="text-[#57534E] hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleAddAddress} className="p-4 bg-white border border-[#1C1917]/10 rounded-xl space-y-3">
                  <p className="text-xs font-semibold text-[#1C1917]">Yeni Teslimat Adresi Ekle</p>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={newAddressLabel}
                      onChange={(e) => setNewAddressLabel(e.target.value)}
                      placeholder="Adres Başlığı (Örn: Stüdyo)"
                      className="px-3 py-2 text-xs bg-[#FAF8F5] border border-[#1C1917]/12 rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      value={newAddressCity}
                      onChange={(e) => setNewAddressCity(e.target.value)}
                      placeholder="Şehir"
                      className="px-3 py-2 text-xs bg-[#FAF8F5] border border-[#1C1917]/12 rounded-lg"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={newAddressText}
                    onChange={(e) => setNewAddressText(e.target.value)}
                    placeholder="Açık teslimat adresi"
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#1C1917]/12 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#31254D] text-white text-xs font-medium rounded-lg cursor-pointer"
                  >
                    Adresi Kaydet
                  </button>
                </form>
              </div>
            )}

            {tab === 'ayarlar' && (
              <div className="space-y-4 max-w-xl">
                <h3 className="font-display text-2xl font-semibold text-[#1C1917]">Hesap Ayarları</h3>
                <div className="p-4 bg-white border border-[#1C1917]/10 rounded-xl space-y-3 text-xs">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-[#1C1917]">Ekipman yenileme hatırlatmaları ve özel üretim duyuruları</span>
                    <input
                      type="checkbox"
                      checked={profileForm.consentMarketing}
                      onChange={async (e) => {
                        const val = e.target.checked;
                        setProfileForm({ ...profileForm, consentMarketing: val });
                        await apiFetch('/api/auth/profile', {
                          method: 'PUT',
                          body: JSON.stringify({ consentMarketing: val }),
                        });
                        await refreshDashboard();
                      }}
                      className="accent-[#31254D]"
                    />
                  </label>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setPasswordStatus(null);
                    const r = await apiFetch('/api/auth/change-password', {
                      method: 'POST',
                      body: JSON.stringify({
                        currentPassword,
                        newPassword: newAccountPassword,
                      }),
                    });
                    const d = await r.json();
                    if (!r.ok) {
                      setPasswordStatus(d.error || 'Şifre güncellenemedi.');
                      return;
                    }
                    setCurrentPassword('');
                    setNewAccountPassword('');
                    setPasswordStatus(d.message);
                    showToast('Şifreniz güncellendi.');
                  }}
                  className="p-4 bg-white border border-[#1C1917]/10 rounded-xl space-y-3"
                >
                  <p className="text-xs font-semibold text-[#1C1917]">Şifre Değiştir</p>
                  {passwordStatus && (
                    <p className="text-xs text-[#31254D]">{passwordStatus}</p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Mevcut şifreniz"
                      className="px-3 py-2 text-xs bg-[#FAF8F5] border border-[#1C1917]/12 rounded-lg"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newAccountPassword}
                      onChange={(e) => setNewAccountPassword(e.target.value)}
                      placeholder="Yeni şifre (en az 6 karakter)"
                      className="px-3 py-2 text-xs bg-[#FAF8F5] border border-[#1C1917]/12 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#31254D] text-white text-xs font-medium rounded-lg cursor-pointer"
                  >
                    Şifremi Güncelle
                  </button>
                </form>

                <button
                  type="button"
                  onClick={logout}
                  className="px-4 py-2 border border-red-200 text-red-700 text-xs font-medium rounded-lg hover:bg-red-50 cursor-pointer"
                >
                  Oturumu Kapat
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
