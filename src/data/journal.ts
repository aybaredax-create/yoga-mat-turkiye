export interface JournalArticle {
  slug: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  category: string;
  summary: string;
  sections: {
    heading: string;
    paragraphs: string[];
  }[];
  relatedProductSlugs: string[];
}

export const JOURNAL_ARTICLES: JournalArticle[] = [
  {
    slug: 'yoga-mati-nasil-secilir',
    title: 'Yoga Matı Nasıl Seçilir? Kalınlık, Ölçü ve Malzeme Rehberi',
    seoTitle: 'Yoga Matı Nasıl Seçilir? | Yoga Mat Türkiye',
    metaDescription:
      'Kullanım alanına göre yoga matı seçerken kalınlık, zemin tutuşu, ölçü ve malzeme yapısını nasıl değerlendireceğinizi inceleyin.',
    category: 'Ekipman Rehberi',
    summary:
      'Doğru yoga matı seçimi pratik türüne, zemin tutuşu beklentisine ve eklem konforu ihtiyacına göre belirlenir.',
    sections: [
      {
        heading: 'Kalınlık ve Eklem Desteği',
        paragraphs: [
          'Denge odaklı Vinyasa, Ashtanga ve akış pratiklerinde genellikle 4–5 mm kalınlığındaki PU + doğal kauçuk veya doğal kauçuk matlar daha net zemin teması sağlar.',
          'Restoratif yoga, esneme ve diz hassasiyeti ön plandaysa 8–15 mm aralığındaki NBR veya ekstra kalın matlar darbe emici konfor sunar. Seyahat ve kamplar için 1–2 mm ince veya katlanabilir TPE serileri pratiktir.',
        ],
      },
      {
        heading: 'Ölçü ve Uç Tasarımı',
        paragraphs: [
          'Standart mat ölçüsü yaklaşık 183 × 61–68 cm iken, daha geniş hareket alanı isteyen kullanıcılar için 200–220 × 68–80 cm Extra Long serileri mevcuttur. İsteğe göre dikdörtgen veya oval uçlu kesim tercih edilebilir.',
        ],
      },
    ],
    relatedProductSlugs: [
      'profesyonel-kaymaz-yoga-mat',
      'dogal-kaucuk-yoga-mat',
      'ekstra-kalin-yoga-mat',
      'extra-long-yoga-mat',
    ],
  },
  {
    slug: 'tpe-ve-pvc-yoga-mati-farklari',
    title: 'TPE ve PVC Yoga Matı Arasındaki Farklar',
    seoTitle: 'TPE ve PVC Yoga Matı Farkları | Yoga Mat Türkiye',
    metaDescription:
      'Hafif ve esnek TPE yoga matı ile sık kullanıma dayanıklı stüdyo tipi PVC yoga matı arasındaki temel malzeme farklarını karşılaştırın.',
    category: 'Malzeme Karşılaştırması',
    summary:
      'TPE ve PVC matlar yoğunluk, ağırlık ve stüdyo temizlik rutinleri açısından farklı ihtiyaçlara yanıt verir.',
    sections: [
      {
        heading: 'TPE Yoga Matı Özellikleri',
        paragraphs: [
          'TPE (Thermoplastic Elastomer), hafif yapısı sayesinde taşınması kolay, çift katmanlı dalga dokulu ve koku yapmayan esnek bir yapıya sahiptir. Bireysel günlük pratikler ve katlanabilir seyahat çözümleri için sık tercih edilir.',
        ],
      },
      {
        heading: 'PVC Yoga Matı Özellikleri',
        paragraphs: [
          'Yüksek yoğunluklu kapalı hücreli PVC matlar ise sürtünmeye ve sık dezenfeksiyona karşı yüksek direnç gösterir; zemine düz yayılan yapısıyla yoğun grup dersleri sunan stüdyolar için uygundur.',
        ],
      },
    ],
    relatedProductSlugs: ['tpe-yoga-mat', 'pvc-yoga-mat', 'katlanabilir-yoga-mat'],
  },
  {
    slug: 'pilates-mati-ve-yoga-mati-farki',
    title: 'Pilates Matı ile Yoga Matı Arasındaki Farklar',
    seoTitle: 'Pilates Matı ve Yoga Matı Farkı | Yoga Mat Türkiye',
    metaDescription:
      'Pilates matlarının 10–20 mm omurga destekleyici kalınlığı ile yoga matlarının 4–6 mm yüksek zemin tutuşu arasındaki farkları keşfedin.',
    category: 'Pilates & Yoga',
    summary:
      'Yoga ve pilates matları farklı biyomekanik gereksinimler nedeniyle kalınlık ve yüzey yoğunluğu bakımından ayrışır.',
    sections: [
      {
        heading: 'Omurga Desteği ve Zemin Tutuşu',
        paragraphs: [
          'Yoga pratiklerinde ayakta duruş ve denge pozları için 4–6 mm incelikte, zemine yüksek tutuş sağlayan PU, kauçuk veya mantar yüzeyler öne çıkar.',
          'Pilates matlarında ise omurga yuvarlanma hareketleri, yan yatış ve sırt üstü destek için 10–15 mm veya stüdyo tipinde 15–20 mm dolgun NBR/EVA/TPE yoğunluğu kullanılır.',
        ],
      },
    ],
    relatedProductSlugs: ['pilates-mati', 'studyo-tipi-pilates-mati', 'pilates-ring'],
  },
  {
    slug: 'studyo-ve-otel-wellness-ekipman-secimi',
    title: 'Stüdyo, Otel ve Kurumsal Wellness Ekipman Planlaması',
    seoTitle: 'Stüdyo ve Otel Wellness Ekipmanları | Yoga Mat Türkiye',
    metaDescription:
      'Yoga ve pilates stüdyoları, oteller, spa merkezleri ve kurumsal wellness alanları için özel logo ve toplu ekipman planlama rehberi.',
    category: 'Kurumsal & Özel Üretim',
    summary:
      'Stüdyo, otel ve spa projelerinde ekipman seçimi dayanıklılık, hijyen ve marka bütünlüğü kriterleriyle şekillenir.',
    sections: [
      {
        heading: 'Özel Logo ve Bütünlüklü Set Kurulumu',
        paragraphs: [
          'Markanıza özel üretim seçeneklerinde lazer kazıma, UV baskı veya gofre kabartma logo uygulamaları matlar, pilates çemberleri, kumaş kalça bantları, taşıma çantaları ve kaymaz pilates çoraplarına uygulanabilir.',
          'Birden fazla ekipman kalemini tek seferde planlamak için Kendi Paketini Oluştur alanından ürün ve adetleri seçip doğrudan WhatsApp üzerinden fiyat ve stok bilgisi alabilirsiniz.',
        ],
      },
    ],
    relatedProductSlugs: [
      'ozel-logolu-yoga-mat',
      'baskili-ozel-tasarim-yoga-mat',
      'kumas-kalca-bandi',
      'yoga-mat-bag',
    ],
  },
];
