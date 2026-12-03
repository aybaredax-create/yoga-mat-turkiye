import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

export const AuthModal: React.FC = () => {
  const { authModalOpen, setAuthModalOpen, loginWithToken, showToast } = useApp();
  const [mode, setMode] = useState<AuthMode>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [taxInfo, setTaxInfo] = useState('');
  const [country, setCountry] = useState('Türkiye');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [consentKvkk, setConsentKvkk] = useState(false);
  const [consentMarketing, setConsentMarketing] = useState(false);

  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  if (!authModalOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Giriş yapılamadı.');
        return;
      }
      loginWithToken(data.token, data.user);
      showToast(`Hoş geldiniz, ${data.user.name}.`);
    } catch {
      setError('Bağlantı hatası oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          surname,
          email,
          phone,
          password,
          companyName,
          taxInfo,
          country,
          deliveryAddress,
          consentKvkk,
          consentMarketing,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Hesap oluşturulamadı.');
        return;
      }
      loginWithToken(data.token, data.user);
      showToast('Hesabınız oluşturuldu.');
    } catch {
      setError('Bağlantı hatası oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'İşlem başarısız.');
        return;
      }
      setInfoMsg(data.message);
      setMode('reset');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: resetCode, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Şifre sıfırlanamadı.');
        return;
      }
      setInfoMsg(data.message);
      setMode('login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1C1917]/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#FAF8F5] border border-[#1C1917]/10 rounded-xl w-full max-w-lg p-6 sm:p-8 relative my-8 max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={() => setAuthModalOpen(false)}
          className="absolute top-4 right-4 p-2 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
          aria-label="Kapat"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6">
          <p className="text-xs font-medium text-[#31254D]">Yoga Mat Türkiye Hesabım</p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
            {mode === 'login' && 'Giriş Yap'}
            {mode === 'register' && 'Hesap Oluştur'}
            {mode === 'forgot' && 'Şifremi Unuttum'}
            {mode === 'reset' && 'Yeni Şifre Belirle'}
          </h2>
        </div>

        {(mode === 'login' || mode === 'register') && (
          <div className="flex gap-1 p-1 bg-[#F3EFEA] rounded-lg mb-5">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(null); }}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#57534E]'
              }`}
            >
              Giriş Yap
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(null); }}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#57534E]'
              }`}
            >
              Hesap Oluştur
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}
        {infoMsg && (
          <div className="mb-4 p-3 rounded-lg bg-[#ECEAF3] border border-[#31254D]/20 text-xs text-[#31254D]">
            {infoMsg}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-[#1C1917] block mb-1">E-posta</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[#1C1917] block mb-1">Şifre</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => setMode('forgot')}
                className="text-[#31254D] hover:underline cursor-pointer"
              >
                Şifremi Unuttum
              </button>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                Misafir olarak devam et
              </button>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#31254D] hover:bg-[#23193B] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-[#1C1917] block mb-1">Ad *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#1C1917] block mb-1">Soyad *</label>
                <input
                  type="text"
                  required
                  value={surname}
                  onChange={(e) => setSurname(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-[#1C1917] block mb-1">E-posta *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#1C1917] block mb-1">Telefon *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="05XX XXX XX XX"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-[#1C1917] block mb-1">Şifre (en az 6 karakter) *</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="text-xs font-medium text-[#57534E] block mb-1">Firma / Stüdyo Adı (Opsiyonel)</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#57534E] block mb-1">Vergi Dairesi / No (Opsiyonel)</label>
                <input
                  type="text"
                  value={taxInfo}
                  onChange={(e) => setTaxInfo(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-[#57534E] block mb-1">Ülke</label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#57534E] block mb-1">Teslimat Bilgisi (Opsiyonel)</label>
                <input
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <label className="flex items-start gap-2 text-xs text-[#1C1917] cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentKvkk}
                  onChange={(e) => setConsentKvkk(e.target.checked)}
                  className="mt-0.5 accent-[#31254D]"
                />
                <span>KVKK Aydınlatma Metni ve Gizlilik Politikasını okudum, onaylıyorum. *</span>
              </label>
              <label className="flex items-start gap-2 text-xs text-[#57534E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentMarketing}
                  onChange={(e) => setConsentMarketing(e.target.checked)}
                  className="mt-0.5 accent-[#31254D]"
                />
                <span>Ekipman yenileme hatırlatmaları ve özel üretim bilgilendirmeleri almak istiyorum.</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#31254D] hover:bg-[#23193B] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              {loading ? 'Hesap oluşturuluyor...' : 'Hesap Oluştur'}
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgot} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-[#1C1917] block mb-1">Kayıtlı E-posta</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#31254D] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Sıfırlama Kodu Gönder
            </button>
            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full text-xs text-[#57534E] hover:text-[#1C1917] cursor-pointer"
            >
              Giriş ekranına dön
            </button>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-[#1C1917] block mb-1">Doğrulama Kodu</label>
              <input
                type="text"
                required
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#1C1917]/15 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[#1C1917] block mb-1">Yeni Şifre</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#1C1917]/15 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#31254D] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Şifreyi Güncelle
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
