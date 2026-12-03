export type ProductCategorySlug =
  | 'yoga-matlari'
  | 'pilates-matlari-ve-ekipmanlari'
  | 'direnc-bantlari'
  | 'agirlik-ve-denge'
  | 'masaj-ve-recovery'
  | 'tasima-ve-aksesuar';

export type MatEndShape = 'rect' | 'oval';

export type Model3DType =
  | 'mat-rolled'
  | 'mat-tartan'
  | 'mat-stone'
  | 'mat-printed'
  | 'mat-cork'
  | 'mat-suede'
  | 'mat-foldable'
  | 'pilates-ring'
  | 'gym-ball'
  | 'fabric-glute-band'
  | 'mini-loop-band'
  | 'flat-band'
  | 'long-band'
  | 'band-set-5'
  | 'resistance-tube'
  | 'dumbbell-pair'
  | 'wrist-ankle-weight'
  | 'foam-roller'
  | 'massage-ball-trio'
  | 'peanut-ball'
  | 'yoga-wheel'
  | 'yoga-strap'
  | 'yoga-mat-bag'
  | 'slider-disc'
  | 'balance-pad'
  | 'pilates-socks';

export interface ColorOption {
  name: string;
  hex: string;
}

export interface CatalogProduct {
  id: string;
  slug: string;
  name: string;
  category: ProductCategorySlug;
  categoryLabel: string;
  subcategory: string;
  description: string;
  features: string[];
  material?: string;
  thickness?: string;
  dimensions?: string;
  colors: ColorOption[];
  supportsOvalEnds?: boolean;
  hasDedicatedPhoto?: boolean;
  heroImage?: string;
  altText: string;
  customizationAvailability: boolean;
  featured?: boolean;
  isSeasonalHighlight?: boolean;
  model3dType: Model3DType;
  interactionLabel: string;
  seoTitle: string;
  metaDescription: string;
  canonicalUrl: string;
}

export interface ProductCategoryInfo {
  slug: ProductCategorySlug;
  name: string;
  shortDesc: string;
  description: string;
  seoTitle: string;
  metaDescription: string;
}

export interface PackageTemplate {
  id: string;
  name: string;
  audience: string;
  label: string;
  description: string;
  items: { productId: string; quantity: number }[];
}

export const CATEGORIES: ProductCategoryInfo[] = [
  {
    slug: 'yoga-matlari',
    name: 'Yoga Matları',
    shortDesc: 'Doğal taşlı, PU kauçuk, mantar, süet, TPE ve özel logolu mat serileri.',
    description:
      'TPE, PVC, NBR, Doğal Kauçuk, PU + Kauçuk, Mantar, Süet ve özel logolu profesyonel yoga matı çözümleri.',
    seoTitle: 'Yoga Matları | Yoga Mat Türkiye',
    metaDescription:
      'Profesyonel stüdyo, otel ve bireysel pratikler için kişiselleştirilebilir yoga matı koleksiyonu.',
  },
  {
    slug: 'pilates-matlari-ve-ekipmanlari',
    name: 'Pilates Matları & Ekipmanları',
    shortDesc: 'Ekstra kalın pilates matları, Pilates Ring ve Anti-Burst fitness topları.',
    description:
      'Yüksek yoğunluklu pilates matları, Pilates Ring ve farklı çaplarda Anti-Burst pilates topları.',
    seoTitle: 'Pilates Matları ve Ekipmanları | Yoga Mat Türkiye',
    metaDescription:
      'Stüdyo ve reformer destekleyici pilates matları, pilates çemberi ve gym ball modelleri.',
  },
  {
    slug: 'direnc-bantlari',
    name: 'Direnç Bantları',
    shortDesc: 'Kumaş kalça bantları, Mini Loop, düz bantlar, direnç tüpleri ve 5’li setler.',
    description:
      'Düz direnç bantları, Mini Loop, dokuma Fabric Glute Band, uzun bantlar, tüpler ve 5’li setler.',
    seoTitle: 'Direnç Bantları | Yoga Mat Türkiye',
    metaDescription:
      'Mobilite, esneme, rehabilitasyon ve kuvvet antrenmanları için profesyonel direnç bandı çeşitleri.',
  },
  {
    slug: 'agirlik-ve-denge',
    name: 'Ağırlık & Denge',
    shortDesc: 'Soft 1–2 kg dambıllar, silikon bilek ağırlıkları, Balance Pad ve Slider Disc.',
    description:
      'Soft kaplamalı 1 kg & 2 kg dambıllar, el-ayak bilek ağırlıkları, Balance Pad ve Slider Disc.',
    seoTitle: 'Ağırlık ve Denge Ekipmanları | Yoga Mat Türkiye',
    metaDescription:
      'Pilates ve tonlama antrenmanları için ergonomik ağırlık ve denge ekipmanları.',
  },
  {
    slug: 'masaj-ve-recovery',
    name: 'Masaj & Recovery',
    shortDesc: 'Dokulu Foam Roller, Massage Ball, Peanut Ball ve omurga destekli Yoga Wheel.',
    description:
      'Dokulu Foam Roller, Massage Ball, Peanut Ball ve omurga destekleyici Yoga Wheel modelleri.',
    seoTitle: 'Masaj ve Recovery Ekipmanları | Yoga Mat Türkiye',
    metaDescription:
      'Antrenman öncesi ve sonrası kas gevşetme ve toparlanma için recovery ekipmanları.',
  },
  {
    slug: 'tasima-ve-aksesuar',
    name: 'Taşıma & Aksesuar',
    shortDesc: 'Pamuk yoga kemerleri, çok bölmeli mat çantaları ve kaymaz pilates çorapları.',
    description:
      'Yoga kemerleri, çok bölmeli mat taşıma çantaları ve silikon kaymaz tabanlı pilates çorapları.',
    seoTitle: 'Yoga Taşıma ve Aksesuarları | Yoga Mat Türkiye',
    metaDescription:
      'Yoga ve pilates pratiğini tamamlayan taşıma çantası, yoga strap ve pilates çorapları.',
  },
];

function defaultInteractionLabel(type: Model3DType): string {
  if (type === 'mat-foldable') return 'Katla / Düz Aç';
  if (
    type === 'mat-rolled' ||
    type === 'mat-tartan' ||
    type === 'mat-stone' ||
    type === 'mat-printed' ||
    type === 'mat-cork' ||
    type === 'mat-suede'
  ) {
    return 'Ruloyu Aç / Sar';
  }
  if (
    type === 'pilates-ring' ||
    type === 'fabric-glute-band' ||
    type === 'mini-loop-band' ||
    type === 'flat-band' ||
    type === 'long-band' ||
    type === 'band-set-5' ||
    type === 'resistance-tube'
  ) {
    return 'Direnci Test Et';
  }
  return 'Hareketli İncele';
}

const RAW_CATALOG_PRODUCTS: Omit<CatalogProduct, 'interactionLabel'>[] = [
  {
    id: 'ymt-00',
    slug: 'yilbasina-ozel-ekoseli-yoga-mat',
    name: 'Yılbaşına Özel Ekoseli Yoga Mat',
    category: 'yoga-matlari',
    categoryLabel: 'Yoga Matları',
    subcategory: 'Sezon Seçkisi & Özel Üretim',
    description:
      'Sezona özel canlı ekose dokusu, oval veya dikdörtgen uç alternatifi ve yumuşak kaymaz yüzeyiyle hediye ve özel seçki projeleri için idealdir.',
    features: [
      'Bordo, kırmızı ve pembe tonlarda canlı ekose dokuma görünümü',
      'Oval uçlu veya klasik dikdörtgen kesim seçeneği',
      'Doğal kauçuk alt taban ile kaymaz zemin tutuşu',
    ],
    material: 'Dokuma Süet Mikrofiber + Doğal Kauçuk Taban',
    thickness: '4–5 mm',
    dimensions: '≈ 183 × 61–68 cm',
    colors: [
      { name: 'Bordo Ekose', hex: '#881837' },
      { name: 'Çam Yeşili Ekose', hex: '#1B523B' },
      { name: 'Karamel Bej Ekose', hex: '#B88456' },
      { name: 'Lacivert Ekose', hex: '#203254' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'Yılbaşına Özel Ekoseli Yoga Mat Bordo Ekose Görünümü',
    customizationAvailability: true,
    featured: true,
    isSeasonalHighlight: true,
    model3dType: 'mat-tartan',
    seoTitle: 'Yılbaşına Özel Ekoseli Yoga Mat | Yoga Mat Türkiye',
    metaDescription:
      'Oval ve dikdörtgen uç seçenekli, sezon hediyesi ve kurumsal seçkiler için özel ekoseli yoga matı.',
    canonicalUrl: '/urunler/yilbasina-ozel-ekoseli-yoga-mat',
  },
  {
    id: 'ymt-01',
    slug: 'dogal-tasli-yoga-mati',
    name: 'Doğal Taşlı Yoga Matı',
    category: 'yoga-matlari',
    categoryLabel: 'Yoga Matları',
    subcategory: 'Özel Seri & Doğal Doku',
    description:
      'Doğal taş parçacıklarıyla zenginleştirilmiş mineral dokusu sayesinde doğadan gelen denge ve topraklanma hissi sunar.',
    features: [
      'Doğal mineral doku efekti ve özgün kabartma detay',
      'Oval veya dikdörtgen uç alternatifleri',
      'Kurumsal ve butik stüdyolar için kişiselleştirilebilir tasarım',
    ],
    material: 'Doğal Mineral Dokulu Kauçuk Karışım',
    thickness: '4–5 mm',
    dimensions: '≈ 183 × 61–68 cm',
    colors: [
      { name: 'Kum Taşı', hex: '#D8CFC2' },
      { name: 'Bazalt Gri', hex: '#63605B' },
      { name: 'Kireç Taşı Krem', hex: '#ECE5DA' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'Doğal Taşlı Yoga Matı Kum Taşı Rengi',
    customizationAvailability: true,
    featured: true,
    model3dType: 'mat-stone',
    seoTitle: 'Doğal Taşlı Yoga Matı | Yoga Mat Türkiye',
    metaDescription:
      'Mineral dokulu, yüksek zemin dengesi sunan Doğal Taşlı Yoga Matı.',
    canonicalUrl: '/urunler/dogal-tasli-yoga-mati',
  },
  {
    id: 'ymt-02',
    slug: 'profesyonel-kaymaz-yoga-mat',
    name: 'Profesyonel Kaymaz Yoga Mat',
    category: 'yoga-matlari',
    categoryLabel: 'Yoga Matları',
    subcategory: 'Profesyonel Stüdyo Serisi',
    description:
      'Güçlü tutuş hissi, hizalama çizgileri ve dengeli yüzeyiyle yoğun yoga pratikleri için profesyonel seçenek.',
    features: [
      'Lazer işleme poz hizalama (alignment) rehberi',
      'Islak ve kuru zeminde yüksek kaymazlık performansı',
      'Stüdyo yoğunluğuna dayanıklı profesyonel yapı',
    ],
    material: 'Yüksek Tutuşlu PU + Doğal Kauçuk',
    thickness: '4–6 mm',
    dimensions: '≈ 183 × 61–68 cm',
    colors: [
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Obsidyen Siyah', hex: '#1F1E22' },
      { name: 'Adaçayı Yeşili', hex: '#6E7F71' },
      { name: 'Terrakota', hex: '#A55A4A' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'Profesyonel Kaymaz Yoga Mat Hizalama Çizgili',
    customizationAvailability: true,
    featured: true,
    model3dType: 'mat-rolled',
    seoTitle: 'Profesyonel Kaymaz Yoga Mat | Yoga Mat Türkiye',
    metaDescription:
      'Yoğun pratikler için lazer hizalamalı Profesyonel Kaymaz Yoga Mat.',
    canonicalUrl: '/urunler/profesyonel-kaymaz-yoga-mat',
  },
  {
    id: 'ymt-03',
    slug: 'ekstra-kalin-yoga-mat',
    name: 'Ekstra Kalın Yoga Mat',
    category: 'yoga-matlari',
    categoryLabel: 'Yoga Matları',
    subcategory: 'Konfor & Eklem Desteği',
    description:
      'Hassas dizler ve yüksek zemin konforu arayanlar için artırılmış kalınlıkta yastıklama desteği sunar.',
    features: [
      '8–12 mm arası artırılmış kalınlık ile üstün yastıklama',
      'Yatay kabartmalı kaymaz köpük doku',
      'Diz, dirsek ve bilek hassasiyetine uygun yapı',
    ],
    material: 'Yüksek Yoğunluklu NBR Köpük',
    thickness: '8–10–12 mm',
    dimensions: '≈ 183 × 61 cm',
    colors: [
      { name: 'Gül Kurusu', hex: '#B47B84' },
      { name: 'Lavanta Gri', hex: '#887D93' },
      { name: 'Antrasit', hex: '#353439' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'Ekstra Kalın Yoga Mat Gül Kurusu',
    customizationAvailability: true,
    featured: false,
    model3dType: 'mat-rolled',
    seoTitle: 'Ekstra Kalın Yoga Mat | Yoga Mat Türkiye',
    metaDescription:
      'Diz ve eklem dostu 8-12 mm Ekstra Kalın Yoga Mat.',
    canonicalUrl: '/urunler/ekstra-kalin-yoga-mat',
  },
  {
    id: 'ymt-04',
    slug: 'ince-seyahat-yoga-mat',
    name: 'İnce Seyahat Yoga Matı',
    category: 'yoga-matlari',
    categoryLabel: 'Yoga Matları',
    subcategory: 'Seyahat & Dış Mekan',
    description:
      'Hafif ve kolay taşınabilir yapısıyla seyahatler, retreat kampları ve dış mekan pratikleri için idealdir.',
    features: [
      'Ultra ince ve hafif profil (≈ 0,8–1 kg)',
      'Valize ve sırt çantasına kolay sığan esnek form',
      'Stüdyo matı üzerine hijyenik üst katman olarak kullanım',
    ],
    material: 'İnce Doğal Kauçuk / Süet Kompozit',
    thickness: '1–2 mm',
    dimensions: '≈ 183 × 61 cm',
    colors: [
      { name: 'Deniz Mavisi', hex: '#4B6B82' },
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Kömür Siyah', hex: '#28272B' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'İnce Seyahat Yoga Matı Deniz Mavisi',
    customizationAvailability: true,
    featured: false,
    model3dType: 'mat-rolled',
    seoTitle: 'İnce Seyahat Yoga Matı | Yoga Mat Türkiye',
    metaDescription:
      'Hafif ve ince yapılı Seyahat Yoga Matı.',
    canonicalUrl: '/urunler/ince-seyahat-yoga-mat',
  },
  {
    id: 'ymt-05',
    slug: 'katlanabilir-yoga-mat',
    name: 'Katlanabilir Yoga Matı',
    category: 'yoga-matlari',
    categoryLabel: 'Yoga Matları',
    subcategory: 'Seyahat & Kompakt Depolama',
    description:
      'Pratik akordeon katlanabilir formuyla çantada kolay taşınır ve her alanda hızlı kullanım imkanı verir.',
    features: [
      '4 panelli akordeon katlama çizgileriyle kompakt boyut',
      'Zeminde dümdüz açılan stabil eklem yapısı',
      'Hafif ve nem tutmayan kolay silinebilir yüzey',
    ],
    material: 'Katlanabilir TPE',
    thickness: '4–6 mm',
    dimensions: '≈ 183 × 61 cm',
    colors: [
      { name: 'Kum Beji', hex: '#D6C5B3' },
      { name: 'Zeytin Yeşili', hex: '#6F7D5C' },
      { name: 'Füme', hex: '#46454A' },
    ],
    supportsOvalEnds: false,
    hasDedicatedPhoto: false,
    altText: 'Katlanabilir Yoga Matı Kum Beji',
    customizationAvailability: true,
    featured: false,
    model3dType: 'mat-foldable',
    seoTitle: 'Katlanabilir Yoga Matı | Yoga Mat Türkiye',
    metaDescription:
      'Çantaya sığan akordeon formlu Katlanabilir Yoga Matı.',
    canonicalUrl: '/urunler/katlanabilir-yoga-mat',
  },
  {
    id: 'ymt-06',
    slug: 'baskili-ozel-tasarim-yoga-mat',
    name: 'Baskılı / Özel Tasarım Yoga Mat',
    category: 'yoga-matlari',
    categoryLabel: 'Yoga Matları',
    subcategory: 'Özel Tasarım & Desen Üretimi',
    description:
      'Özgün desen, renk ve görsel tasarım alternatifleriyle markaya ve stile özel farklılaşma sağlar.',
    features: [
      'Tam yüzey yüksek çözünürlüklü solmayan baskı kalitesi',
      'Markaya, etkinliğe veya koleksiyona özel desen uygulaması',
      'Kaymaz taban ile estetik üst dokunun birleşimi',
    ],
    material: 'Süblimasyon Süet / Doğal Kauçuk',
    thickness: '4–6 mm',
    dimensions: '≈ 183 × 61–68 cm',
    colors: [
      { name: 'Botanik Adaçayı', hex: '#748C82' },
      { name: 'Gece Mavisi Desen', hex: '#283B4E' },
      { name: 'Gül Kurusu Sanat', hex: '#C68E87' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'Baskılı Özel Tasarım Yoga Mat Botanik Desenli',
    customizationAvailability: true,
    featured: true,
    model3dType: 'mat-printed',
    seoTitle: 'Baskılı Özel Tasarım Yoga Mat | Yoga Mat Türkiye',
    metaDescription:
      'Tam yüzey özel desen baskılı profesyonel yoga matı.',
    canonicalUrl: '/urunler/baskili-ozel-tasarim-yoga-mat',
  },
  {
    id: 'ymt-07',
    slug: 'ozel-logolu-yoga-mat',
    name: 'Özel Logolu Yoga Mat',
    category: 'yoga-matlari',
    categoryLabel: 'Yoga Matları',
    subcategory: 'Kurumsal Üretim & Markalama',
    description:
      'Renk, ölçü ve tasarım ihtiyaçlarınıza göre markanıza özel üretilebilir; kurumsal ve toplu projeler için uygundur.',
    features: [
      'Lazer kazıma, UV baskı veya gofre kabartma logo seçenekleri',
      'Kurumsal renk paletine uygun özel üretim imkanı',
      'Stüdyo, otel, spa ve kurumsal hediye projelerine özel tedarik',
    ],
    material: 'PU + Kauçuk / TPE / Doğal Kauçuk',
    thickness: '4–6–8 mm',
    dimensions: '≈ 183 × 61–68 cm',
    colors: [
      { name: 'Krem Taş', hex: '#DDD6CA' },
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Antrasit', hex: '#2C2B30' },
      { name: 'Pudra Bej', hex: '#D4B9B2' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'Özel Logolu Yoga Mat Kurumsal Üretim',
    customizationAvailability: true,
    featured: true,
    model3dType: 'mat-rolled',
    seoTitle: 'Özel Logolu Yoga Mat | Yoga Mat Türkiye',
    metaDescription:
      'Kurumsal markalama ve stüdyolar için Özel Logolu Yoga Mat üretimi.',
    canonicalUrl: '/urunler/ozel-logolu-yoga-mat',
  },
  {
    id: 'ymt-08',
    slug: 'extra-long-yoga-mat',
    name: 'Extra Long Yoga Mat',
    category: 'yoga-matlari',
    categoryLabel: 'Yoga Matları',
    subcategory: 'Geniş & Uzun Seri',
    description:
      'Standart ölçülere sığmayan kullanıcılar ve geniş hareket alanı isteyenler için ekstra uzun tasarım.',
    features: [
      '200–220 cm ekstra uzunluk ile kesintisiz hareket alanı',
      'Poz hizalamayı kolaylaştıran merkez çizgi detayı',
      'Yüksek tutuşlu kaymaz üst yüzey',
    ],
    material: 'PU + Doğal Kauçuk / TPE',
    thickness: '4–6 mm',
    dimensions: '≈ 200–220 × 68–80 cm',
    colors: [
      { name: 'Deep Navy', hex: '#23324D' },
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Koyu Gri', hex: '#3B3B40' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'Extra Long Yoga Mat Deep Navy',
    customizationAvailability: true,
    featured: false,
    model3dType: 'mat-rolled',
    seoTitle: 'Extra Long Yoga Mat | Yoga Mat Türkiye',
    metaDescription:
      'Uzun boylu kullanıcılar ve geniş alan arayanlar için 200-220 cm Extra Long Yoga Mat.',
    canonicalUrl: '/urunler/extra-long-yoga-mat',
  },
  {
    id: 'ymt-09',
    slug: 'tpe-yoga-mat',
    name: 'TPE Yoga Mat',
    category: 'yoga-matlari',
    categoryLabel: 'Yoga Matları',
    subcategory: 'Malzeme Bazlı Seri',
    description:
      'Hafif, esnek ve çevre dostu yapısıyla günlük pratikler için konforlu ve dengeli zemin sunar.',
    features: [
      'Çift katmanlı kaymaz dalga dokulu TPE yüzey',
      'Hafifliği sayesinde kolay taşıma',
      'Koku yapmayan ve geri dönüştürülebilir materyal',
    ],
    material: 'TPE (Thermoplastic Elastomer)',
    thickness: '4–6 mm',
    dimensions: '≈ 183 × 61 cm',
    colors: [
      { name: 'Adaçayı', hex: '#768B7D' },
      { name: 'Pudra Gül', hex: '#CFA1A3' },
      { name: 'Gece Mavisi', hex: '#2E435E' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'TPE Yoga Mat Adaçayı Rengi',
    customizationAvailability: true,
    featured: true,
    model3dType: 'mat-rolled',
    seoTitle: 'TPE Yoga Mat | Yoga Mat Türkiye',
    metaDescription:
      'Hafif ve çevre dostu TPE Yoga Mat.',
    canonicalUrl: '/urunler/tpe-yoga-mat',
  },
  {
    id: 'ymt-10',
    slug: 'pvc-yoga-mat',
    name: 'PVC Yoga Mat',
    category: 'yoga-matlari',
    categoryLabel: 'Yoga Matları',
    subcategory: 'Malzeme Bazlı Seri',
    description:
      'Kolay temizlenen, dayanıklı ve uzun ömürlü yapısıyla yoğun stüdyo ve günlük kullanım için uygundur.',
    features: [
      'Kapalı hücreli petek dokuma yüzey',
      'Sürtünmeye ve sık dezenfeksiyona yüksek direnç',
      'Zemine tam yayılan köşesiz düz duruş',
    ],
    material: 'Yüksek Yoğunluklu PVC',
    thickness: '4–6 mm',
    dimensions: '≈ 183 × 61 cm',
    colors: [
      { name: 'Vizon Gri', hex: '#85807A' },
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Bordo', hex: '#6B2438' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'PVC Yoga Mat Vizon Gri',
    customizationAvailability: true,
    featured: false,
    model3dType: 'mat-rolled',
    seoTitle: 'PVC Yoga Mat | Yoga Mat Türkiye',
    metaDescription:
      'Kolay temizlenen uzun ömürlü stüdyo tipi PVC Yoga Mat.',
    canonicalUrl: '/urunler/pvc-yoga-mat',
  },
  {
    id: 'ymt-11',
    slug: 'dogal-kaucuk-yoga-mat',
    name: 'Doğal Kauçuk Yoga Mat',
    category: 'yoga-matlari',
    categoryLabel: 'Yoga Matları',
    subcategory: 'Malzeme Bazlı Seri',
    description:
      '%100 doğal kauçuk yapısıyla üstün kaymaz tutuş, doğal zemin teması ve yüksek denge sunar.',
    features: [
      'Doğal ağaç kauçuğundan sık dokulu kaymaz yüzey',
      'Ağır ve stabil yapısıyla zeminde sıfır kayma',
      'Yoğun Vinyasa ve Ashtanga akışlarına tam uyum',
    ],
    material: '%100 Doğal Kauçuk',
    thickness: '4–5 mm',
    dimensions: '≈ 183 × 68 cm',
    colors: [
      { name: 'Koyu Orman', hex: '#284033' },
      { name: 'Kömür', hex: '#232325' },
      { name: 'Toprak Kiremit', hex: '#9A5442' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'Doğal Kauçuk Yoga Mat Koyu Orman',
    customizationAvailability: true,
    featured: true,
    model3dType: 'mat-rolled',
    seoTitle: 'Doğal Kauçuk Yoga Mat | Yoga Mat Türkiye',
    metaDescription:
      '%100 doğal kauçuk taban ve üstün kaymazlık sunan Doğal Kauçuk Yoga Mat.',
    canonicalUrl: '/urunler/dogal-kaucuk-yoga-mat',
  },
  {
    id: 'ymt-12',
    slug: 'pu-kaucuk-yoga-mat',
    name: 'PU + Kauçuk Yoga Mat',
    category: 'yoga-matlari',
    categoryLabel: 'Yoga Matları',
    subcategory: 'Malzeme Bazlı Seri',
    description:
      'Terle bile kaymayan ultra tutuşlu PU üst yüzey ve doğal kauçuk taban ile profesyonel performans sağlar.',
    features: [
      'Saten-mat poliüretan (PU) üst kaplama ile maksimum kavrama',
      'Doğal kauçuk alt taban ile güçlü zemin tutuşu',
      'Lazer işleme simetrik hizalama çizgileri',
    ],
    material: 'PU Üst Yüzey + Doğal Kauçuk Alt Taban',
    thickness: '4–5 mm',
    dimensions: '≈ 183 × 68 cm',
    colors: [
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Antrasit Siyah', hex: '#1F1E24' },
      { name: 'Mocha Bej', hex: '#B99C8B' },
      { name: 'Gül Kurusu', hex: '#B87A82' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'PU Kauçuk Yoga Mat Mürdüm',
    customizationAvailability: true,
    featured: true,
    model3dType: 'mat-rolled',
    seoTitle: 'PU + Kauçuk Yoga Mat | Yoga Mat Türkiye',
    metaDescription:
      'Terledikçe bile tutuşunu koruyan PU + Kauçuk Yoga Mat.',
    canonicalUrl: '/urunler/pu-kaucuk-yoga-mat',
  },
  {
    id: 'ymt-13',
    slug: 'nbr-yoga-mat',
    name: 'NBR Yoga Mat',
    category: 'yoga-matlari',
    categoryLabel: 'Yoga Matları',
    subcategory: 'Malzeme Bazlı Seri',
    description:
      'Ekstra kalın ve yumuşak köpük yapısıyla diz ve eklemler için maksimum darbe emici konfor sağlar.',
    features: [
      'Yatay nervürlü ekstra yumuşak açık hücre NBR doku',
      'Zemin soğuğunu kesen yüksek izolasyon',
      'Başlangıç seviyesi, restoratif yoga ve esneme çalışmalarına ideal',
    ],
    material: 'Yüksek Yoğunluklu NBR Köpük',
    thickness: '8–15 mm',
    dimensions: '≈ 183 × 61 cm',
    colors: [
      { name: 'Pudra Gül', hex: '#C78A97' },
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Duman Gri', hex: '#6E7075' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'NBR Yoga Mat Ekstra Kalın Pudra Gül',
    customizationAvailability: true,
    featured: true,
    model3dType: 'mat-rolled',
    seoTitle: 'NBR Yoga Mat | Yoga Mat Türkiye',
    metaDescription:
      'Maksimum darbe emici konfora sahip ekstra kalın NBR Yoga Mat.',
    canonicalUrl: '/urunler/nbr-yoga-mat',
  },
  {
    id: 'ymt-14',
    slug: 'cork-yoga-mat',
    name: 'Cork Yoga Mat',
    category: 'yoga-matlari',
    categoryLabel: 'Yoga Matları',
    subcategory: 'Doğal & Sürdürülebilir Seri',
    description:
      'Doğal mantar yüzeyiyle terledikçe tutuşu güçlenen, nefes alabilen, sıcak ve sürdürülebilir bir deneyim sunar.',
    features: [
      'Antibakteriyel ve kokuya karşı dirençli doğal mantar üst doku',
      'Doğal kauçuk alt taban ile yüksek stabilite',
      'Hot yoga ve dinamik akışlar için ideal doğal tutuş',
    ],
    material: 'Doğal Portekiz Mantarı + Doğal Kauçuk',
    thickness: '4–5 mm',
    dimensions: '≈ 183 × 61–66 cm',
    colors: [
      { name: 'Doğal Mantar', hex: '#C69666' },
      { name: 'Kavrulmuş Kestane Mantar', hex: '#9D6E42' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'Cork Yoga Mat Doğal Mantar',
    customizationAvailability: true,
    featured: true,
    model3dType: 'mat-cork',
    seoTitle: 'Cork Yoga Mat | Yoga Mat Türkiye',
    metaDescription:
      'Terledikçe tutuşu artan sürdürülebilir Cork Mantar Yoga Mat.',
    canonicalUrl: '/urunler/cork-yoga-mat',
  },
  {
    id: 'ymt-15',
    slug: 'suet-suede-yoga-mat',
    name: 'Süet / Suede Yoga Mat',
    category: 'yoga-matlari',
    categoryLabel: 'Yoga Matları',
    subcategory: 'Konfor & Estetik Seri',
    description:
      'Kadifemsi yumuşak dokusu ve kaymaz kauçuk tabanıyla hem estetik hem konforlu bir pratik alanı sunar.',
    features: [
      'Cilt dostu fırçalanmış mikrofiber süet üst doku',
      'Doğal kauçuk alt katman ile güçlü zemin kavrayışı',
      'Özel renk ve desen baskılarına mükemmel uyum',
    ],
    material: 'Mikrofiber Süet + Doğal Kauçuk Taban',
    thickness: '4–5 mm',
    dimensions: '≈ 183 × 61–68 cm',
    colors: [
      { name: 'Şarap Bordo', hex: '#6E2E42' },
      { name: 'Bej Taş', hex: '#D3C1B0' },
      { name: 'Mürdüm', hex: '#31254D' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'Süet Yoga Mat Kadifemsi Doku',
    customizationAvailability: true,
    featured: false,
    model3dType: 'mat-suede',
    seoTitle: 'Süet Yoga Mat | Yoga Mat Türkiye',
    metaDescription:
      'Kadifemsi mikrofiber süet üst yüzeyli ve kauçuk tabanlı Yoga Mat.',
    canonicalUrl: '/urunler/suet-suede-yoga-mat',
  },
  {
    id: 'ymt-16',
    slug: 'pilates-mati',
    name: 'Pilates Matı',
    category: 'pilates-matlari-ve-ekipmanlari',
    categoryLabel: 'Pilates Matları & Ekipmanları',
    subcategory: 'Mat & Zemin Desteği',
    description:
      'Pilates hareketlerinde omurga, bel ve eklem desteği için ideal yoğunluk ve yumuşaklık sunar.',
    features: [
      '10–15 mm dolgun kalınlık ile omurga yuvarlanma hareketlerinde tam destek',
      'Formunu hızla geri kazanan esnek hücre yapısı',
      'Kolay temizlenen hijyenik dış kaplama',
    ],
    material: 'Yüksek Yoğunluklu NBR / TPE',
    thickness: '10–15 mm',
    dimensions: '≈ 183–190 × 61 cm',
    colors: [
      { name: 'Gül Kurusu', hex: '#BD848D' },
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Kömür Gri', hex: '#3E3E42' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'Pilates Matı 10-15 mm Kalınlık',
    customizationAvailability: true,
    featured: true,
    model3dType: 'mat-rolled',
    seoTitle: 'Pilates Matı | Yoga Mat Türkiye',
    metaDescription:
      'Omurga ve bel destekli 10-15 mm Pilates Matı.',
    canonicalUrl: '/urunler/pilates-mati',
  },
  {
    id: 'ymt-17',
    slug: 'studyo-tipi-pilates-mati',
    name: 'Stüdyo Tipi Pilates Matı',
    category: 'pilates-matlari-ve-ekipmanlari',
    categoryLabel: 'Pilates Matları & Ekipmanları',
    subcategory: 'Profesyonel Stüdyo',
    description:
      'Yoğun stüdyo ve grup derslerine uygun, dayanıklı, hijyenik ve yüksek konforlu profesyonel yapı.',
    features: [
      '15–20 mm maksimum kalınlık ile üst düzey stüdyo konforu',
      'Askı deliği veya özel stüdyo logolama opsiyonu',
      'Uzun ömürlü form koruma garantili yapı',
    ],
    material: 'Profesyonel Kapalı Hücre NBR / EVA Kompozit',
    thickness: '15–20 mm',
    dimensions: '≈ 185–200 × 61–70 cm',
    colors: [
      { name: 'Antrasit', hex: '#2D2C31' },
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Bej Vizon', hex: '#B9A696' },
    ],
    supportsOvalEnds: true,
    hasDedicatedPhoto: false,
    altText: 'Stüdyo Tipi Pilates Matı 15-20 mm',
    customizationAvailability: true,
    featured: false,
    model3dType: 'mat-rolled',
    seoTitle: 'Stüdyo Tipi Pilates Matı | Yoga Mat Türkiye',
    metaDescription:
      'Grup dersleri ve stüdyolar için 15-20 mm kalınlığında profesyonel pilates matı.',
    canonicalUrl: '/urunler/studyo-tipi-pilates-mati',
  },
  {
    id: 'ymt-18',
    slug: 'pilates-ring',
    name: 'Pilates Ring (Pilates Çemberi)',
    category: 'pilates-matlari-ve-ekipmanlari',
    categoryLabel: 'Pilates Matları & Ekipmanları',
    subcategory: 'Direnç & Tonlama',
    description:
      'İç-dış bacak, kol ve gövde sıkılaştırma egzersizleri için hafif ve dengeli direnç çemberi.',
    features: [
      'Ergonomik çift taraflı kaymaz köpük tutma pedleri',
      'Esnekliğini koruyan fiberglas iç çember',
      'Stüdyo ve bireysel antrenmanlara uygun hafif yapı',
    ],
    material: 'Fiberglas Çember + EVA Kaymaz Ped',
    dimensions: 'Çap: ≈ 38 cm',
    colors: [
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Pudra Gül', hex: '#C78A97' },
      { name: 'Mat Siyah', hex: '#262529' },
      { name: 'Mocha Kahve', hex: '#7C5D4E' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Pilates Ring Pilates Çemberi',
    customizationAvailability: true,
    featured: true,
    model3dType: 'pilates-ring',
    seoTitle: 'Pilates Ring (Pilates Çemberi) | Yoga Mat Türkiye',
    metaDescription:
      'İç-dış bacak ve üst vücut sıkılaştırma için ergonomik Pilates Ring.',
    canonicalUrl: '/urunler/pilates-ring',
  },
  {
    id: 'ymt-19',
    slug: 'mini-pilates-ball-20-cm',
    name: 'Mini Pilates Ball (20 cm)',
    category: 'pilates-matlari-ve-ekipmanlari',
    categoryLabel: 'Pilates Matları & Ekipmanları',
    subcategory: 'Core & Stabilite',
    description:
      'Core güçlendirme, postür ve denge çalışmalarını destekleyen kompakt 20 cm mini pilates topu.',
    features: [
      'Kaymaz mat doku ile diz veya eller arasında güvenli kontrol',
      'Patlamaya dirençli Anti-Burst yumuşak PVC malzeme',
      'Pelvik taban, iç bacak ve sırt egzersizleri için ideal çap',
    ],
    material: 'Anti-Burst Soft PVC',
    dimensions: 'Çap: 20 cm',
    colors: [
      { name: 'Pudra Pembe', hex: '#DF96A2' },
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'İnci Krem', hex: '#E3DACF' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Mini Pilates Ball 20 cm',
    customizationAvailability: true,
    featured: false,
    model3dType: 'gym-ball',
    seoTitle: 'Mini Pilates Ball (20 cm) | Yoga Mat Türkiye',
    metaDescription:
      'Core ve pelvik denge çalışmaları için 20 cm Mini Pilates Topu.',
    canonicalUrl: '/urunler/mini-pilates-ball-20-cm',
  },
  {
    id: 'ymt-20',
    slug: 'mini-pilates-ball-25-cm',
    name: 'Mini Pilates Ball (25 cm)',
    category: 'pilates-matlari-ve-ekipmanlari',
    categoryLabel: 'Pilates Matları & Ekipmanları',
    subcategory: 'Core & Stabilite',
    description:
      'Core güçlendirme, bel desteği ve denge çalışmalarını destekleyen çok yönlü 25 cm mini pilates topu.',
    features: [
      'Bel altı destek ve göğüs açma hareketleri için ideal 25 cm hacim',
      'Kolay kavranan kadifemsi mat yüzey',
      'Reformer ve mat pilates dersleriyle tam uyum',
    ],
    material: 'Anti-Burst Soft PVC',
    dimensions: 'Çap: 25 cm',
    colors: [
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Pudra Pembe', hex: '#D88D9B' },
      { name: 'Adaçayı', hex: '#768B7D' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Mini Pilates Ball 25 cm',
    customizationAvailability: true,
    featured: true,
    model3dType: 'gym-ball',
    seoTitle: 'Mini Pilates Ball (25 cm) | Yoga Mat Türkiye',
    metaDescription:
      'Bel desteği ve core çalışmaları için 25 cm Mini Pilates Topu.',
    canonicalUrl: '/urunler/mini-pilates-ball-25-cm',
  },
  {
    id: 'ymt-21',
    slug: 'gym-ball-55-cm',
    name: '55 cm Gym Ball',
    category: 'pilates-matlari-ve-ekipmanlari',
    categoryLabel: 'Pilates Matları & Ekipmanları',
    subcategory: 'Pilates & Fitness Topları',
    description:
      'Duruş, denge, esneme ve tüm vücut egzersizleri için patlamaya karşı dayanıklı 55 cm Anti-Burst fitness topu.',
    features: [
      '150–165 cm boy aralığı için ergonomik oturma ve egzersiz çapı',
      'Anti-Burst güvenlik yapısı ve kaymaz halka dokusu',
      'Stüdyo ve ev kullanımına uygun dayanıklılık',
    ],
    material: 'Anti-Burst Kalın PVC',
    dimensions: 'Çap: 55 cm',
    colors: [
      { name: 'Gül Kurusu', hex: '#BD848D' },
      { name: 'Gri Metalik', hex: '#7A7D82' },
      { name: 'Mürdüm', hex: '#31254D' },
    ],
    hasDedicatedPhoto: false,
    altText: '55 cm Gym Ball Anti-Burst',
    customizationAvailability: true,
    featured: false,
    model3dType: 'gym-ball',
    seoTitle: '55 cm Gym Ball | Yoga Mat Türkiye',
    metaDescription:
      'Denge ve pilates antrenmanları için 55 cm Anti-Burst Gym Ball.',
    canonicalUrl: '/urunler/gym-ball-55-cm',
  },
  {
    id: 'ymt-22',
    slug: 'gym-ball-65-cm',
    name: '65 cm Gym Ball',
    category: 'pilates-matlari-ve-ekipmanlari',
    categoryLabel: 'Pilates Matları & Ekipmanları',
    subcategory: 'Pilates & Fitness Topları',
    description:
      'Duruş, denge, esneme ve tüm vücut egzersizleri için patlamaya karşı dayanıklı 65 cm Anti-Burst fitness topu.',
    features: [
      '165–180 cm boy aralığı ve genel stüdyo dersleri için standart çap',
      'Patlamaya karşı korumalı Anti-Burst formülasyon',
      'Aktif oturma ve hamile pilatesi çalışmalarında konforlu destek',
    ],
    material: 'Anti-Burst Kalın PVC',
    dimensions: 'Çap: 65 cm',
    colors: [
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'İnci Bej', hex: '#D4C7BA' },
      { name: 'Kömür', hex: '#333438' },
    ],
    hasDedicatedPhoto: false,
    altText: '65 cm Gym Ball Anti-Burst',
    customizationAvailability: true,
    featured: true,
    model3dType: 'gym-ball',
    seoTitle: '65 cm Gym Ball | Yoga Mat Türkiye',
    metaDescription:
      'Stüdyo standartlarına uygun 65 cm Anti-Burst Gym Ball.',
    canonicalUrl: '/urunler/gym-ball-65-cm',
  },
  {
    id: 'ymt-23',
    slug: 'gym-ball-75-cm',
    name: '75 cm Gym Ball',
    category: 'pilates-matlari-ve-ekipmanlari',
    categoryLabel: 'Pilates Matları & Ekipmanları',
    subcategory: 'Pilates & Fitness Topları',
    description:
      'Uzun boylu kullanıcılar ve geniş hareket açıklığı için patlamaya dayanıklı 75 cm Anti-Burst fitness topu.',
    features: [
      '180 cm ve üzeri boy aralığı için ideal yükseklik',
      'Kalın duvarlı Anti-Burst PVC ile dengeli yük dağılımı',
      'Geniş omuz ve omurga mobilizasyonu için yüksek hacim',
    ],
    material: 'Anti-Burst Kalın PVC',
    dimensions: 'Çap: 75 cm',
    colors: [
      { name: 'Kömür Gri', hex: '#43454A' },
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Koyu Lacivert', hex: '#263652' },
    ],
    hasDedicatedPhoto: false,
    altText: '75 cm Gym Ball Anti-Burst',
    customizationAvailability: true,
    featured: false,
    model3dType: 'gym-ball',
    seoTitle: '75 cm Gym Ball | Yoga Mat Türkiye',
    metaDescription:
      'Ekstra geniş hacimli 75 cm Anti-Burst Gym Ball.',
    canonicalUrl: '/urunler/gym-ball-75-cm',
  },
  {
    id: 'ymt-24',
    slug: 'flat-resistance-band',
    name: 'Flat Resistance Band (Düz Direnç Bandı)',
    category: 'direnc-bantlari',
    categoryLabel: 'Direnç Bantları',
    subcategory: 'Esneklik & Mobilite',
    description:
      'Esneme, mobilite ve aşamalı direnç çalışmaları için hafif ve pratik düz direnç bandı.',
    features: [
      'Reformer destekli esneme ve fizyoterapi çalışmalarına uygun',
      'Farklı direnç seviyelerine göre renk kodlama imkanı',
      'Kompakt katlanır yapısıyla her çantaya kolay sığar',
    ],
    material: 'Lateks / TPE',
    dimensions: '≈ 150–200 × 15 cm',
    colors: [
      { name: 'Pudra Pembe (Hafif)', hex: '#E0A3AC' },
      { name: 'Adaçayı (Orta)', hex: '#7A9081' },
      { name: 'Mürdüm (Sert)', hex: '#31254D' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Flat Resistance Band Düz Direnç Bandı',
    customizationAvailability: true,
    featured: false,
    model3dType: 'flat-band',
    seoTitle: 'Flat Resistance Band | Yoga Mat Türkiye',
    metaDescription:
      'Esneme ve mobilite için hafif düz pilates direnç bandı.',
    canonicalUrl: '/urunler/flat-resistance-band',
  },
  {
    id: 'ymt-25',
    slug: 'mini-loop-band',
    name: 'Mini Loop Band',
    category: 'direnc-bantlari',
    categoryLabel: 'Direnç Bantları',
    subcategory: 'Kalça & Bacak Aktivasyonu',
    description:
      'Kalça, basen ve bacak aktivasyonu için kaymaya dayanıklı kompakt halka direnç bandı.',
    features: [
      'Squat, glute bridge ve ısınma rutinlerinde yüksek performans',
      'Cilde yapışmayan pürüzsüz doğal lateks doku',
      'Tekli veya çoklu direnç seti olarak tedarik edilebilir',
    ],
    material: '%100 Doğal Lateks / TPE',
    dimensions: '≈ 60 × 5 cm (Çevre)',
    colors: [
      { name: 'Gül Kurusu', hex: '#D38B96' },
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Bej', hex: '#CBB8A6' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Mini Loop Band Halka Direnç Bandı',
    customizationAvailability: true,
    featured: false,
    model3dType: 'mini-loop-band',
    seoTitle: 'Mini Loop Band | Yoga Mat Türkiye',
    metaDescription:
      'Kalça ve bacak aktivasyonu için Mini Loop Direnç Bandı.',
    canonicalUrl: '/urunler/mini-loop-band',
  },
  {
    id: 'ymt-26',
    slug: 'kumas-kalca-bandi',
    name: 'Fabric Glute Band (Kumaş Kalça Bandı)',
    category: 'direnc-bantlari',
    categoryLabel: 'Direnç Bantları',
    subcategory: 'Dokuma Kumaş Direnç Serisi',
    description:
      'Yuvarlanmayan dokuma kumaş yapısıyla alt vücut antrenmanlarında konforlu ve güçlü direnç sağlar.',
    features: [
      'İç yüzeyde kaymayı önleyen çift sıra silikon şerit',
      'Hareket sırasında kıvrılmayan ve teni sıkmayan kalın dokuma',
      'Özel marka etiketi ve renk üretimine uygun tasarım',
    ],
    material: 'Pamuk / Polyester Dokuma + İç Lateks İplik',
    dimensions: '≈ 38 × 8 cm (Katlı)',
    colors: [
      { name: 'Pudra Gül', hex: '#DF9EA9' },
      { name: 'Mocha Kahve', hex: '#63493E' },
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Siyah', hex: '#232226' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Fabric Glute Band Kumaş Kalça Bandı',
    customizationAvailability: true,
    featured: true,
    model3dType: 'fabric-glute-band',
    seoTitle: 'Fabric Glute Band (Kumaş Kalça Bandı) | Yoga Mat Türkiye',
    metaDescription:
      'Kıvrılmayan dokuma kumaşlı Fabric Glute Band.',
    canonicalUrl: '/urunler/kumas-kalca-bandi',
  },
  {
    id: 'ymt-27',
    slug: 'long-resistance-band',
    name: 'Long Resistance Band',
    category: 'direnc-bantlari',
    categoryLabel: 'Direnç Bantları',
    subcategory: 'Güç & Çekiş Çalışmaları',
    description:
      'Tüm vücut kuvvet, esneme ve mobilite çalışmaları için yüksek dayanımlı uzun halka direnç bandı.',
    features: [
      'Barfiks yardımı, omuz açma ve dirençli squat için ideal',
      'Kopmaya karşı katmanlı doğal lateks yapı',
      'Hafif, orta ve ağır direnç alternatifleri',
    ],
    material: 'Katmanlı Doğal Lateks',
    dimensions: '≈ 208 × 1,3–3,2 cm',
    colors: [
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Adaçayı', hex: '#63786A' },
      { name: 'Gül Kurusu', hex: '#B47680' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Long Resistance Band Uzun Halka Bant',
    customizationAvailability: true,
    featured: false,
    model3dType: 'long-band',
    seoTitle: 'Long Resistance Band | Yoga Mat Türkiye',
    metaDescription:
      'Tüm vücut kuvvet ve esneme antrenmanları için Long Resistance Band.',
    canonicalUrl: '/urunler/long-resistance-band',
  },
  {
    id: 'ymt-28',
    slug: 'resistance-tube',
    name: 'Resistance Tube (Tutma Saplı Direnç Bandı)',
    category: 'direnc-bantlari',
    categoryLabel: 'Direnç Bantları',
    subcategory: 'Fonksiyonel Direnç',
    description:
      'Ergonomik tutma saplarıyla üst ve alt vücut egzersizlerini kontrollü hale getiren direnç tüpü.',
    features: [
      'Yumuşak sünger kaplı kaymaz tutma sapları',
      'Çekiş, kürek ve kol kuvvet egzersizlerinde yüksek kontrol',
      'Dayanıklı TPE/Lateks boru gövde',
    ],
    material: 'Esnek TPE/Lateks Tüp + Köpük Sap',
    dimensions: '≈ 120–130 cm',
    colors: [
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Antrasit', hex: '#34353A' },
      { name: 'Gül Kurusu', hex: '#C07F89' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Resistance Tube Tutma Saplı Direnç Bandı',
    customizationAvailability: true,
    featured: false,
    model3dType: 'resistance-tube',
    seoTitle: 'Resistance Tube | Yoga Mat Türkiye',
    metaDescription:
      'Tutma saplı ergonomik Resistance Tube direnç bandı.',
    canonicalUrl: '/urunler/resistance-tube',
  },
  {
    id: 'ymt-29',
    slug: '5li-band-set',
    name: "5'li Band Set",
    category: 'direnc-bantlari',
    categoryLabel: 'Direnç Bantları',
    subcategory: 'Çoklu Direnç Setleri',
    description:
      'Farklı sertlik seviyelerini tek sette sunarak başlangıçtan ileri seviyeye tüm antrenmanlara uyum sağlar.',
    features: [
      'X-Light’tan X-Heavy’ye 5 kademeli ilerleme sistemi',
      'Özel logolu kese veya taşıma çantası opsiyonu',
      'Stüdyo ve kurumsal hediye paketleri için ideal set',
    ],
    material: '%100 Doğal Lateks (5 Farklı Kalınlık)',
    dimensions: '≈ 60 × 5 cm (5 Adet)',
    colors: [
      { name: 'Pastel Wellness Set', hex: '#D99BA5' },
      { name: 'Mürdüm Tonları Set', hex: '#31254D' },
      { name: 'Toprak Tonları Set', hex: '#B59B84' },
    ],
    hasDedicatedPhoto: false,
    altText: "5'li Band Set Çoklu Direnç Seviyesi",
    customizationAvailability: true,
    featured: true,
    model3dType: 'band-set-5',
    seoTitle: "5'li Band Set | Yoga Mat Türkiye",
    metaDescription:
      '5 farklı direnç kademesi sunan eksiksiz mini loop band seti.',
    canonicalUrl: '/urunler/5li-band-set',
  },
  {
    id: 'ymt-30',
    slug: '1-kg-dumbbell',
    name: '1 kg Dumbbell',
    category: 'agirlik-ve-denge',
    categoryLabel: 'Ağırlık & Denge',
    subcategory: 'Pilates & Tonlama Ağırlıkları',
    description:
      'Kaymaz soft kaplamalı ve ergonomik tutuşlu formuyla yoga, pilates ve tonlama antrenmanlarını destekler.',
    features: [
      'Terlemeyle elde kaymayan kadifemsi neopren/silikon dış kaplama',
      'Yerde yuvarlanmayı önleyen ergonomik gövde dengesi',
      'Zemini çizmeyen pürüzsüz koruyucu yüzey',
    ],
    material: 'Döküm İç Çekirdek + Soft Neopren/Silikon Kaplama',
    dimensions: '2 × 1 kg Çift',
    colors: [
      { name: 'Pudra Bej', hex: '#D5C3B3' },
      { name: 'Gül Kurusu', hex: '#CA8E97' },
      { name: 'Mürdüm', hex: '#31254D' },
    ],
    hasDedicatedPhoto: false,
    altText: '1 kg Soft Kaplamalı Dumbbell Çift',
    customizationAvailability: true,
    featured: false,
    model3dType: 'dumbbell-pair',
    seoTitle: '1 kg Dumbbell | Yoga Mat Türkiye',
    metaDescription:
      'Pilates ve barre çalışmaları için 1 kg soft kaplamalı dambıl çifti.',
    canonicalUrl: '/urunler/1-kg-dumbbell',
  },
  {
    id: 'ymt-31',
    slug: '2-kg-dumbbell',
    name: '2 kg Dumbbell',
    category: 'agirlik-ve-denge',
    categoryLabel: 'Ağırlık & Denge',
    subcategory: 'Pilates & Tonlama Ağırlıkları',
    description:
      'Orta seviye kol, omuz ve üst vücut güçlendirme çalışmaları için yumuşak dokulu 2 kg dambıl çifti.',
    features: [
      'Rahat avuç içi kavrayışı sağlayan mat soft kaplama',
      'Mat ve parke zeminlere zarar vermeyen koruyucu dış katman',
      'Stüdyo raf ve grup dersleri için ideal ağırlık',
    ],
    material: 'Döküm İç Çekirdek + Soft Neopren/Silikon Kaplama',
    dimensions: '2 × 2 kg Çift',
    colors: [
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Adaçayı', hex: '#6F8578' },
      { name: 'Kömür', hex: '#302F34' },
    ],
    hasDedicatedPhoto: false,
    altText: '2 kg Soft Kaplamalı Dumbbell Çift',
    customizationAvailability: true,
    featured: true,
    model3dType: 'dumbbell-pair',
    seoTitle: '2 kg Dumbbell | Yoga Mat Türkiye',
    metaDescription:
      'Tonlama ve kuvvet antrenmanları için 2 kg soft kaplamalı dambıl çifti.',
    canonicalUrl: '/urunler/2-kg-dumbbell',
  },
  {
    id: 'ymt-32',
    slug: 'wrist-weight',
    name: 'Wrist Weight (Bilek Ağırlığı)',
    category: 'agirlik-ve-denge',
    categoryLabel: 'Ağırlık & Denge',
    subcategory: 'Giyilebilir Ağırlıklar',
    description:
      'El bileğine konforla sabitlenerek yürüyüş, pilates ve barre antrenmanlarına dengeli ek direnç kazandırır.',
    features: [
      'Ayarlanabilir elastik cırtlı bant ile tüm bileklere uyum',
      'Bilek hareketini kısıtlamayan segmentli silikon blok tasarım',
      'Ter ve neme dayanıklı kolay silinebilir yüzey',
    ],
    material: 'Paslanmaz Çelik Çekirdek + Soft Silikon Segmentler',
    dimensions: '2 × 0,5 kg / Ayarlanabilir',
    colors: [
      { name: 'Mocha Kahve', hex: '#5E463C' },
      { name: 'Krem Bej', hex: '#DDD2C5' },
      { name: 'Gül Kurusu', hex: '#CE929B' },
      { name: 'Mürdüm', hex: '#31254D' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Wrist Weight Silikon Bilek Ağırlığı',
    customizationAvailability: true,
    featured: true,
    model3dType: 'wrist-ankle-weight',
    seoTitle: 'Wrist Weight (Bilek Ağırlığı) | Yoga Mat Türkiye',
    metaDescription:
      'Segmentli silikon yapılı ayarlanabilir Wrist Weight bilek ağırlığı.',
    canonicalUrl: '/urunler/wrist-weight',
  },
  {
    id: 'ymt-33',
    slug: 'ankle-weight',
    name: 'Ankle Weight (Ayak Bileği Ağırlığı)',
    category: 'agirlik-ve-denge',
    categoryLabel: 'Ağırlık & Denge',
    subcategory: 'Giyilebilir Ağırlıklar',
    description:
      'Ayak bileğine konforla sabitlenerek bacak ve kalça antrenmanlarına dengeli ek direnç kazandırır.',
    features: [
      'Mat pilates ve glute odaklı egzersizler için artırılmış direnç',
      'Teni tahriş etmeyen yumuşak silikon yüzey ve güçlü kilit bant',
      'El bileğinde de kullanılabilen çok amaçlı ergonomik form',
    ],
    material: 'Çelik Ağırlık Blokları + Yumuşak Silikon',
    dimensions: '2 × 1 kg / Ayarlanabilir',
    colors: [
      { name: 'Kömür Siyah', hex: '#252429' },
      { name: 'Mocha', hex: '#634A3F' },
      { name: 'Pudra Pembe', hex: '#D897A2' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Ankle Weight Ayak Bileği Ağırlığı',
    customizationAvailability: true,
    featured: false,
    model3dType: 'wrist-ankle-weight',
    seoTitle: 'Ankle Weight (Ayak Bileği Ağırlığı) | Yoga Mat Türkiye',
    metaDescription:
      'Alt vücut ve pilates çalışmaları için konforlu Ankle Weight.',
    canonicalUrl: '/urunler/ankle-weight',
  },
  {
    id: 'ymt-34',
    slug: 'foam-roller',
    name: 'Foam Roller (Masaj Rulosu)',
    category: 'masaj-ve-recovery',
    categoryLabel: 'Masaj & Recovery',
    subcategory: 'Miyofasyal Gevşetme',
    description:
      'Antrenman öncesi ve sonrası kas gevşetme, dolaşım ve toparlanma için dokulu EVA masaj rulosu.',
    features: [
      'Formunu kaybetmeyen orta-yüksek yoğunluklu dokulu EVA yüzey',
      'Sırt, bacak ve IT band bölgesinde derin doku masajı',
      'Stüdyo ve spor salonu kullanımına uygun hafif gövde',
    ],
    material: 'Yüksek Yoğunluklu EVA + PVC İç Çekirdek',
    dimensions: '≈ 33–45 × 14 cm',
    colors: [
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Kömür Siyah', hex: '#28272B' },
      { name: 'Adaçayı', hex: '#687C6E' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Foam Roller Dokulu Masaj Rulosu',
    customizationAvailability: true,
    featured: true,
    model3dType: 'foam-roller',
    seoTitle: 'Foam Roller (Masaj Rulosu) | Yoga Mat Türkiye',
    metaDescription:
      'Kas gevşetme ve toparlanma için dokulu EVA Foam Roller.',
    canonicalUrl: '/urunler/foam-roller',
  },
  {
    id: 'ymt-35',
    slug: 'massage-ball',
    name: 'Massage Ball (Masaj Topu)',
    category: 'masaj-ve-recovery',
    categoryLabel: 'Masaj & Recovery',
    subcategory: 'Tetik Nokta Masajı',
    description:
      'Tetik nokta masajıyla bölgesel kas gerginliğini azaltmaya ve antrenman sonrası toparlanmayı hızlandırmaya yardımcı olur.',
    features: [
      'Ayak tabanı, omuz ve kürek kemiği çevresi için noktasal basınç',
      'Kaymaz yoğun silikon/kauçuk doku ile duvar veya zeminde kolay kontrol',
      'Çantada taşınabilen ultra kompakt boyut',
    ],
    material: 'Yüksek Yoğunluklu Doğal Kauçuk / Silikon',
    dimensions: 'Çap: ≈ 6,5–8 cm',
    colors: [
      { name: 'Gül Kurusu', hex: '#C6858F' },
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Antrasit', hex: '#35353A' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Massage Ball Tetik Nokta Masaj Topu',
    customizationAvailability: true,
    featured: false,
    model3dType: 'massage-ball-trio',
    seoTitle: 'Massage Ball (Masaj Topu) | Yoga Mat Türkiye',
    metaDescription:
      'Bölgesel kas rahatlaması için tetik nokta Masaj Topu.',
    canonicalUrl: '/urunler/massage-ball',
  },
  {
    id: 'ymt-36',
    slug: 'peanut-ball',
    name: 'Peanut Ball (Fıstık Topu)',
    category: 'masaj-ve-recovery',
    categoryLabel: 'Masaj & Recovery',
    subcategory: 'Omurga & Sırt Rahatlatma',
    description:
      'İkili kavisli formu sayesinde omurga çevresi ve sırt kaslarında hedefe yönelik rahatlama ve denge desteği sağlar.',
    features: [
      'Omurgaya baskı yapmadan yan kas gruplarını nazikçe açan çift küre',
      'Boyun, sırt, baldır ve ayak tabanı masajı için çok yönlü kullanım',
      'Dengeli tutuş sağlayan yüksek yoğunluklu EPP/Silikon yapı',
    ],
    material: 'Yüksek Yoğunluklu EPP / Kauçuk',
    dimensions: '≈ 24–26 × 12–14 cm',
    colors: [
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Kömür Gri', hex: '#3B3B40' },
      { name: 'Pudra Gül', hex: '#C98A94' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Peanut Ball Fıstık Masaj Topu',
    customizationAvailability: true,
    featured: false,
    model3dType: 'peanut-ball',
    seoTitle: 'Peanut Ball (Fıstık Topu) | Yoga Mat Türkiye',
    metaDescription:
      'Omurga çevresi ve sırt kasları için çift küreli Peanut Ball.',
    canonicalUrl: '/urunler/peanut-ball',
  },
  {
    id: 'ymt-37',
    slug: 'yoga-wheel',
    name: 'Yoga Wheel (Yoga Çemberi)',
    category: 'masaj-ve-recovery',
    categoryLabel: 'Masaj & Recovery',
    subcategory: 'Esneklik & Sırt Açma',
    description:
      'Omurga esnetme, göğüs açma ve derin backbend pozlarında güvenli destek sunan dengeli yoga çemberi.',
    features: [
      'Konforlu TPE dış ped kaplama ile omurgaya yumuşak temas',
      'Yüksek taşıma kapasiteli sağlam iç ABS çekirdek',
      'Omuz açma, denge ve core pozlarında ilerleme desteği',
    ],
    material: 'Sağlam ABS Çekirdek + Kaymaz TPE/Mantar Ped',
    dimensions: 'Çap: 32–33 cm, Genişlik: 12–13 cm',
    colors: [
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Gül Kurusu', hex: '#BD848D' },
      { name: 'Doğal Mantar / Siyah', hex: '#C69666' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Yoga Wheel Omurga Açıcı Çember',
    customizationAvailability: true,
    featured: true,
    model3dType: 'yoga-wheel',
    seoTitle: 'Yoga Wheel (Yoga Çemberi) | Yoga Mat Türkiye',
    metaDescription:
      'Backbend ve omurga mobilitesi için güvenli Yoga Wheel.',
    canonicalUrl: '/urunler/yoga-wheel',
  },
  {
    id: 'ymt-38',
    slug: 'yoga-strap',
    name: 'Yoga Strap (Yoga Kemeri)',
    category: 'tasima-ve-aksesuar',
    categoryLabel: 'Taşıma & Aksesuar',
    subcategory: 'Esneme & Hizalama',
    description:
      'Pozlara güvenli erişim sağlayan, esneme mesafesini ve doğru hizalamayı kademeli artıran ayarlanabilir kemer.',
    features: [
      'Sıkı dokunmuş dayanıklı pamuk şerit ve metal D-halka kilit',
      'Her boy ve esneklik seviyesine göre kolay uzunluk ayarı',
      'Hamstring, omuz açma ve restoratif yoga pozlarında ideal destek',
    ],
    material: '%100 Kalın Dokuma Pamuk + Metal D-Ring Toka',
    dimensions: '180–240 cm, Genişlik: 3,8–4 cm',
    colors: [
      { name: 'Pudra Gül', hex: '#D8A3AA' },
      { name: 'Krem Bej', hex: '#D7C9B8' },
      { name: 'Mürdüm', hex: '#31254D' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Yoga Strap Pamuk Yoga Kemeri',
    customizationAvailability: true,
    featured: false,
    model3dType: 'yoga-strap',
    seoTitle: 'Yoga Strap (Yoga Kemeri) | Yoga Mat Türkiye',
    metaDescription:
      'Ayarlanabilir metal D-halkalı pamuk Yoga Kemeri.',
    canonicalUrl: '/urunler/yoga-strap',
  },
  {
    id: 'ymt-39',
    slug: 'yoga-mat-bag',
    name: 'Yoga Mat Bag (Yoga Mat Çantası)',
    category: 'tasima-ve-aksesuar',
    categoryLabel: 'Taşıma & Aksesuar',
    subcategory: 'Taşıma & Organizasyon',
    description:
      'Mat ve kişisel ekipmanlarınızı düzenli koruyan, ayarlanabilir askılı ve suya dayanıklı taşıma çantası.',
    features: [
      'Mat sabitleme kayışı ve eşya cepleriyle pratik organizasyon',
      'Nefes alan dayanıklı kanvas veya suya dirençli kumaş doku',
      'Özel logo nakışı veya kurumsal baskı imkanı',
    ],
    material: 'Suya Dayanıklı Kanvas / Teknik Kumaş',
    dimensions: '≈ 61–72 cm Mat Uyumu',
    colors: [
      { name: 'Mocha Kahve', hex: '#5D483F' },
      { name: 'Siyah', hex: '#262529' },
      { name: 'Kum Beji', hex: '#CDBBA7' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Yoga Mat Bag Taşıma Çantası',
    customizationAvailability: true,
    featured: true,
    model3dType: 'yoga-mat-bag',
    seoTitle: 'Yoga Mat Bag (Yoga Mat Çantası) | Yoga Mat Türkiye',
    metaDescription:
      'Mat ve ekipmanlarınız için çok bölmeli şık Yoga Mat Çantası.',
    canonicalUrl: '/urunler/yoga-mat-bag',
  },
  {
    id: 'ymt-40',
    slug: 'slider-disc',
    name: 'Slider Disc (Kayan Disk)',
    category: 'agirlik-ve-denge',
    categoryLabel: 'Ağırlık & Denge',
    subcategory: 'Core & Stabilite',
    description:
      'Düşük darbeli ama yoğun core ve tüm vücut çalışmaları için halı ve sert zemin uyumlu çift taraflı kayan disk.',
    features: [
      'Halıda sert ABS yüzeyi, parkede yumuşak köpük yüzeyi kullanma imkanı',
      'Core stabilitesi, lunge ve plank geçişlerini akıcı hale getirir',
      'Hafif ve her yere taşınabilen ikili set',
    ],
    material: 'ABS Sert Yüzey + EVA Yumuşak Köpük Yüzey',
    dimensions: 'Çap: ≈ 17,5 cm (Çift)',
    colors: [
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Gül Kurusu', hex: '#C78A97' },
      { name: 'Siyah', hex: '#262529' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Slider Disc Çift Taraflı Kayan Disk',
    customizationAvailability: true,
    featured: false,
    model3dType: 'slider-disc',
    seoTitle: 'Slider Disc (Kayan Disk) | Yoga Mat Türkiye',
    metaDescription:
      'Halı ve sert zemin uyumlu çift taraflı Slider Disc.',
    canonicalUrl: '/urunler/slider-disc',
  },
  {
    id: 'ymt-41',
    slug: 'balance-pad',
    name: 'Balance Pad (Denge Pedi)',
    category: 'agirlik-ve-denge',
    categoryLabel: 'Ağırlık & Denge',
    subcategory: 'Denge & Rehabilitasyon',
    description:
      'Yumuşak kaymaz köpük yüzeyiyle denge, koordinasyon, core stabilitesi ve rehabilitasyon çalışmalarını destekler.',
    features: [
      'Ayak bileği kuvvetlendirme ve denge refleksini geliştiren TPE form',
      'Hijyenik, ter ve su emmeyen kapalı hücreli yapı',
      'Diz altı konfor pedi olarak yoga ve pilates hareketlerinde ek destek',
    ],
    material: 'Yüksek Yoğunluklu TPE Köpük',
    dimensions: '≈ 40 × 33 × 5–6 cm',
    colors: [
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Adaçayı', hex: '#697E70' },
      { name: 'Antrasit', hex: '#353539' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Balance Pad Denge Pedi',
    customizationAvailability: true,
    featured: false,
    model3dType: 'balance-pad',
    seoTitle: 'Balance Pad (Denge Pedi) | Yoga Mat Türkiye',
    metaDescription:
      'Denge, koordinasyon ve rehabilitasyon için TPE Balance Pad.',
    canonicalUrl: '/urunler/balance-pad',
  },
  {
    id: 'ymt-42',
    slug: 'pilates-socks',
    name: 'Pilates Socks (Pilates Çorabı)',
    category: 'tasima-ve-aksesuar',
    categoryLabel: 'Taşıma & Aksesuar',
    subcategory: 'Stüdyo Hijyen & Tutuş',
    description:
      'Silikon kaymaz tabanı ve esnek çapraz bantlı yapısıyla stüdyo ve reformer pratiklerinde zemine güvenle tutunur.',
    features: [
      'Tam taban yüksek tutuşlu mikro silikon noktalar',
      'Nefes alan taraklı pamuk doku ile stüdyoda hijyenik kullanım',
      'Stüdyo ve markalara özel logo dokuma / taban baskısı imkanı',
    ],
    material: 'Penye Pamuk + Silikon Kaymaz Taban',
    dimensions: 'Beden: S / M / L',
    colors: [
      { name: 'Pudra Pembe', hex: '#DF9DA8' },
      { name: 'Krem Ekru', hex: '#EFE8DC' },
      { name: 'Mürdüm', hex: '#31254D' },
      { name: 'Siyah', hex: '#232226' },
    ],
    hasDedicatedPhoto: false,
    altText: 'Pilates Socks Kaymaz Tabanlı Pilates Çorabı',
    customizationAvailability: true,
    featured: true,
    model3dType: 'pilates-socks',
    seoTitle: 'Pilates Socks (Pilates Çorabı) | Yoga Mat Türkiye',
    metaDescription:
      'Reformer ve mat pilates için silikon kaymaz tabanlı Pilates Çorabı.',
    canonicalUrl: '/urunler/pilates-socks',
  },
];

export const CATALOG_PRODUCTS: CatalogProduct[] = RAW_CATALOG_PRODUCTS.map((p) => ({
  ...p,
  interactionLabel: defaultInteractionLabel(p.model3dType),
}));

export const PACKAGE_TEMPLATES: PackageTemplate[] = [
  {
    id: 'pkg-yoga-studio',
    name: 'Yoga Stüdyosu Kurulum Şablonu',
    audience: 'Yoga Stüdyoları',
    label: 'Örnek Kurulum Seti',
    description:
      'Butik ve grup yoga stüdyoları için hizalamalı kaymaz matlar, yoga kemerleri ve stüdyo aksesuarlarından oluşan örnek şablon.',
    items: [
      { productId: 'ymt-02', quantity: 20 },
      { productId: 'ymt-14', quantity: 10 },
      { productId: 'ymt-38', quantity: 20 },
      { productId: 'ymt-37', quantity: 8 },
    ],
  },
  {
    id: 'pkg-pilates-studio',
    name: 'Pilates & Reformer Stüdyosu Şablonu',
    audience: 'Pilates Stüdyoları',
    label: 'Örnek Kurulum Seti',
    description:
      'Grup pilates ve reformer seansları için kalın matlar, pilates çemberi, mini top, kumaş kalça bandı ve çorap içeren set.',
    items: [
      { productId: 'ymt-16', quantity: 15 },
      { productId: 'ymt-18', quantity: 15 },
      { productId: 'ymt-20', quantity: 15 },
      { productId: 'ymt-26', quantity: 20 },
      { productId: 'ymt-42', quantity: 30 },
    ],
  },
  {
    id: 'pkg-hotel-spa',
    name: 'Otel, Spa & Kurumsal Wellness Şablonu',
    audience: 'Otel, Spa & Kurumsal',
    label: 'Örnek Kurulum Seti',
    description:
      'Konaklama ve kurumsal wellness alanları için özel logolu matlar, recovery rulosu ve taşıma çantası çözümü.',
    items: [
      { productId: 'ymt-07', quantity: 30 },
      { productId: 'ymt-34', quantity: 12 },
      { productId: 'ymt-39', quantity: 30 },
      { productId: 'ymt-00', quantity: 15 },
    ],
  },
];

export function getRelatedProducts(product: CatalogProduct): CatalogProduct[] {
  const sameCategory = CATALOG_PRODUCTS.filter(
    (p) => p.category === product.category && p.id !== product.id
  );
  const complementary = CATALOG_PRODUCTS.filter(
    (p) => p.category !== product.category && p.featured
  );
  return [...sameCategory, ...complementary].slice(0, 4);
}

export interface CatalogSearchResult {
  matchedProducts: CatalogProduct[];
  intentSuggestion: {
    title: string;
    subtitle: string;
    actionLabel: string;
    targetSection: string;
  } | null;
}

export function searchCatalogWithIntent(query: string): CatalogSearchResult {
  const clean = query.trim();
  if (!clean) {
    return { matchedProducts: CATALOG_PRODUCTS, intentSuggestion: null };
  }

  const q = clean.toLocaleLowerCase('tr-TR');
  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);

  let intentSuggestion: CatalogSearchResult['intentSuggestion'] = null;
  if (/(logo|baskı|marka|özel\s*üretim|kurumsal|otel|spa|toplu|toptan|stüdyo)/i.test(q)) {
    intentSuggestion = {
      title: 'Kurumsal, Otel, Stüdyo & Özel Üretim Çözümleri',
      subtitle:
        'Özel logo, renk veya toplu alım projeleriniz için paket oluşturabilir ya da hızlı teklif talep edebilirsiniz.',
      actionLabel: 'Paket Oluştur',
      targetSection: 'package-builder',
    };
  } else if (/(reformer|cadillac|özel\s*talep|farklı|katalog\s*dışı|bulamad)/i.test(q)) {
    intentSuggestion = {
      title: 'Aradığınız Ürünü Sizin İçin Tedarik Edelim',
      subtitle:
        'Resmi katalog dışındaki ekipman ihtiyaçlarınız için kaynak bulma formunu doldurabilirsiniz.',
      actionLabel: 'Ürün Talebi Oluştur',
      targetSection: 'sourcing-request',
    };
  }

  const matched = CATALOG_PRODUCTS.filter((p) => {
    const hay = [
      p.name,
      p.categoryLabel,
      p.subcategory,
      p.description,
      p.material || '',
      p.thickness || '',
      p.dimensions || '',
      ...p.features,
      ...p.colors.map((c) => c.name),
    ]
      .join(' ')
      .toLocaleLowerCase('tr-TR');

    return tokens.every((tok) => hay.includes(tok));
  });

  return { matchedProducts: matched, intentSuggestion };
}
