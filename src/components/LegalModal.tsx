import React from 'react';
import { X } from 'lucide-react';
import { WHATSAPP_NUMBER_DISPLAY } from '../utils/whatsapp';

export type LegalDocType =
  | 'kvkk'
  | 'privacy'
  | 'cookies'
  | 'terms'
  | 'distance-sales'
  | 'returns'
  | 'contact'
  | null;

const DOCS: Record<Exclude<LegalDocType, null>, { title: string; body: string[] }> = {
  kvkk: {
    title: 'KVKK Aydınlatma Metni',
    body: [
      'Yoga Mat Türkiye by Eda olarak, hesap oluşturma, teklif talebi, numune talebi ve ürün tedarik başvurularında paylaştığınız kişisel verileriniz 6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında korunmaktadır.',
      'Yalnızca hizmet sunumu, sipariş/teklif süreçlerinin yürütülmesi ve talebiniz halinde ekipman yenileme hatırlatmalarının paylaşılması amacıyla veri işlenir. Verileriniz üçüncü taraflarla izinsiz paylaşılmaz.',
    ],
  },
  privacy: {
    title: 'Gizlilik Politikası',
    body: [
      'Hesabınıza ait favoriler, paketler, ekipman deposu kayıtları, teklif geçmişi ve iletişim bilgileri yalnızca sizin hesabınız üzerinden erişilebilir şekilde saklanır.',
      'Hiçbir müşteri kaydı, e-posta veya telefon bilgisi diğer kullanıcıların erişimine açık değildir.',
    ],
  },
  cookies: {
    title: 'Çerez Politikası',
    body: [
      'Platformumuzda yalnızca temel oturum güvenliği, sepet sürekliliği ve kullanıcı tercihlerinin korunması amacıyla gerekli teknik mekanizmalar kullanılır.',
    ],
  },
  terms: {
    title: 'Kullanım Koşulları',
    body: [
      'Katalogda yer alan ürünler ve kişiselleştirme seçenekleri bilgilendirme amaçlıdır. Özel logo, özel tasarım ve toplu tedarik talepleri karşılıklı teklif onayı sonrası üretim planına alınır.',
    ],
  },
  'distance-sales': {
    title: 'Mesafeli Satış & Teklif Bilgilendirmesi',
    body: [
      'Güncel aşamada platform üzerinden ürün seçimi, paket oluşturma ve teklif talebi akışı işletilmektedir. Online ödeme aktivasyonu planlandığında Mesafeli Satış Sözleşmesi sipariş aşamasında onayınıza sunulacaktır.',
    ],
  },
  returns: {
    title: 'İptal ve İade Koşulları',
    body: [
      'Standart ürünlerde ve kişiye/markaya özel logolu üretimlerde iade ve değişim koşulları teklif onay aşamasında yazılı olarak paylaşılmaktadır.',
    ],
  },
  contact: {
    title: 'İletişim',
    body: [
      'Yoga Mat Türkiye by Eda',
      `WhatsApp İletişim Hattı: ${WHATSAPP_NUMBER_DISPLAY}`,
      'Instagram: @yogamatturkiye',
    ],
  },
};

export const LegalModal: React.FC<{ docType: LegalDocType; onClose: () => void }> = ({
  docType,
  onClose,
}) => {
  if (!docType) return null;
  const doc = DOCS[docType];

  return (
    <div className="fixed inset-0 z-50 bg-[#1C1917]/50 flex items-center justify-center p-4">
      <div className="bg-[#FAF8F5] border border-[#1C1917]/10 rounded-xl w-full max-w-lg p-6 sm:p-8 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
          aria-label="Kapat"
        >
          <X className="w-5 h-5" />
        </button>
        <h2 className="font-display text-2xl font-semibold text-[#1C1917] mb-4">{doc.title}</h2>
        <div className="space-y-3 text-sm text-[#57534E] leading-relaxed">
          {doc.body.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </div>
    </div>
  );
};
