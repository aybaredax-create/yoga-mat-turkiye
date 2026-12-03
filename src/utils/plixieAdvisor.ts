import { CATALOG_PRODUCTS, type CatalogProduct } from '../data/catalog.ts';
import { WHATSAPP_NUMBER_DISPLAY } from './whatsapp.ts';

function normalizeTurkish(str: string): string {
  return str
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .trim();
}

const SYNONYM_GROUPS: Record<string, string[]> = {
  mantar: ['cork', 'mantar', 'portekiz'],
  tas: ['tasli', 'mineral', 'dogal tas', 'tas'],
  kaucuk: ['kaucuk', 'rubber'],
  suet: ['suet', 'suede', 'kadife', 'mikrofiber'],
  ekose: ['ekose', 'tartan', 'yilbasi'],
  katlanabilir: ['katlanabilir', 'katla', 'akordeon', 'foldable'],
  seyahat: ['seyahat', 'ince', 'travel', 'tasinabilir'],
  kalin: ['kalin', 'nbr', 'eklem', 'diz'],
  pilates: ['pilates', 'ring', 'cember', 'top', 'gym ball', 'mini top'],
  bant: ['bant', 'band', 'loop', 'glute', 'direnc', 'tup'],
  masaj: ['masaj', 'roller', 'foam', 'peanut', 'wheel', 'topu', 'recovery'],
  agirlik: ['agirlik', 'dambil', 'bilek', 'balance', 'denge', 'slider', 'disk'],
  canta: ['canta', 'tasima', 'kemer', 'strap', 'corap', 'aksesuar'],
  logo: ['logo', 'logolu', 'baskili', 'ozel uretim', 'marka'],
  uzun: ['uzun', 'extra long', 'genis'],
};

function expandQueryTokens(text: string): string[] {
  const baseTokens = normalizeTurkish(text)
    .replace(/[?!.,;:()/"']/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  const expanded = new Set<string>(baseTokens);
  for (const tok of baseTokens) {
    for (const [root, group] of Object.entries(SYNONYM_GROUPS)) {
      if (tok === root || group.some((g) => g.includes(tok) || tok.includes(g))) {
        expanded.add(root);
        for (const g of group) {
          for (const part of g.split(' ')) {
            if (part.length >= 2) expanded.add(part);
          }
        }
      }
    }
  }
  return Array.from(expanded);
}

function scoreProductForText(product: CatalogProduct, queryText: string): number {
  const tokens = expandQueryTokens(queryText);
  const normQuery = normalizeTurkish(queryText);
  const normName = normalizeTurkish(product.name);
  const normSub = normalizeTurkish(product.subcategory);
  const normCat = normalizeTurkish(product.categoryLabel);
  const normMat = normalizeTurkish(product.material || '');
  const hay = normalizeTurkish(
    [
      product.name,
      product.categoryLabel,
      product.subcategory,
      product.description,
      product.material || '',
      product.thickness || '',
      product.dimensions || '',
      ...product.features,
      ...product.colors.map((c) => c.name),
    ].join(' ')
  );

  let score = 0;

  if (normQuery.includes(normName)) score += 12;

  for (const tok of tokens) {
    if (normName.includes(tok)) score += 5;
    else if (normMat.includes(tok)) score += 3.5;
    else if (normSub.includes(tok) || normCat.includes(tok)) score += 2.5;
    else if (hay.includes(tok)) score += 1.5;
  }

  // Specific intent boosts
  if ((normQuery.includes('dogal tas') || normQuery.includes('tasli')) && product.slug === 'dogal-tasli-yoga-mati') {
    score += 12;
  }
  if ((normQuery.includes('mantar') || normQuery.includes('cork')) && product.slug === 'cork-yoga-mat') {
    score += 12;
  }
  if ((normQuery.includes('suet') || normQuery.includes('suede')) && product.slug === 'suet-suede-yoga-mat') {
    score += 10;
  }
  if ((normQuery.includes('pu') || normQuery.includes('kaymaz')) && product.slug === 'pu-kaucuk-yoga-mat') {
    score += 6;
  }
  if (normQuery.includes('pilates') && product.category === 'pilates-matlari-ve-ekipmanlari') score += 2.5;
  if (normQuery.includes('yoga') && product.category === 'yoga-matlari') score += 1.5;
  if ((normQuery.includes('bant') || normQuery.includes('glute')) && product.category === 'direnc-bantlari') score += 2.5;
  if ((normQuery.includes('masaj') || normQuery.includes('rulo')) && product.category === 'masaj-ve-recovery') score += 2.5;
  if ((normQuery.includes('dambil') || normQuery.includes('agirlik') || normQuery.includes('denge')) && product.category === 'agirlik-ve-denge') score += 2.5;
  if ((normQuery.includes('canta') || normQuery.includes('kemer') || normQuery.includes('corap')) && product.category === 'tasima-ve-aksesuar') score += 2.5;

  return score;
}

function formatProductDetails(p: CatalogProduct): string {
  const specs = [
    p.material ? `Malzeme: ${p.material}` : '',
    p.thickness ? `Kalınlık: ${p.thickness}` : '',
    p.dimensions ? `Ölçü: ${p.dimensions}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const colors = p.colors.map((c) => c.name).join(', ');
  const endShape = p.supportsOvalEnds ? 'Oval uçlu ve dikdörtgen kesim seçeneği' : 'Standart form';

  return [
    `• ${p.name} (/urun/${p.slug})`,
    `  ${p.description}`,
    specs ? `  ${specs}` : '',
    `  Özellikler: ${p.features.join('; ')}`,
    colors ? `  Renkler: ${colors} (${endShape})` : '',
    p.customizationAvailability ? '  Özel üretim / özel logo uygulamasına uygundur.' : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function findComparisonProducts(userMessage: string): CatalogProduct[] {
  const norm = normalizeTurkish(userMessage);
  const isComparison = /(fark|karsilastir|arasindaki|mi yoksa|hangisi daha|farki nedir)/.test(norm);
  if (!isComparison) return [];

  // Split around comparison conjunctions to match each side cleanly
  const segments = norm
    .split(/\b(?:ile|veya|yoksa|vs|karsi)\b/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);

  const picked: CatalogProduct[] = [];
  const seen = new Set<string>();

  for (const seg of segments) {
    const best = CATALOG_PRODUCTS.map((p) => ({ p, score: scoreProductForText(p, seg) }))
      .filter((x) => x.score >= 4)
      .sort((a, b) => b.score - a.score)[0];
    if (best && !seen.has(best.p.id)) {
      seen.add(best.p.id);
      picked.push(best.p);
    }
  }

  if (picked.length < 2) {
    const overall = CATALOG_PRODUCTS.map((p) => ({ p, score: scoreProductForText(p, userMessage) }))
      .filter((x) => x.score >= 4)
      .sort((a, b) => b.score - a.score);
    for (const item of overall) {
      if (!seen.has(item.p.id)) {
        seen.add(item.p.id);
        picked.push(item.p);
      }
      if (picked.length >= 2) break;
    }
  }

  return picked.slice(0, 2);
}

export const EDA_FOUNDER_ANSWER =
  'Eda, Yoga Mat Türkiye’nin kurucusudur. Markanın yaratıcı vizyonunu, ürün seçimini, marka iletişimini ve profesyonel tedarik çözümlerini yönlendiren kişidir. 🌿';

export function isFounderQuestion(text: string): boolean {
  const norm = normalizeTurkish(text);
  return (
    /\beda\s*(kim|kimdir|hakkinda)\b/.test(norm) ||
    /(yoga mat turkiye.?nin sahibi|markayi kim kurdu|kurucusu kim|sahibi kim|kurucunuz kim)/.test(norm)
  );
}

export function buildVerifiedPlixieReply(userMessage: string): string {
  const raw = userMessage.trim();
  const norm = normalizeTurkish(raw);

  // 0. Founder / "Eda kim?" query (verified canonical answer, zero fabrication)
  if (isFounderQuestion(raw)) {
    return EDA_FOUNDER_ANSWER;
  }

  const asksOrderOrPrice =
    /(nasil siparis|siparis ver|toplu al|bayi fiyat|fiyat al|fiyat|ucret|kac tl|kac lira|stok|teslim|kac gun|sure|kapasite|minimum|moq|iskonto|indirim|kargo ucreti|tane istiyorum|adet istiyorum|paket olustur)/.test(
      norm
    );

  const parts: string[] = [];

  if (asksOrderOrPrice) {
    parts.push(
      `İsterseniz seçtiğiniz ürünleri ve adetleri WhatsApp üzerinden doğrudan Yoga Mat Türkiye ekibine iletebilirsiniz. Fiyat, stok ve sipariş işlemlerinizi WhatsApp hattımız (${WHATSAPP_NUMBER_DISPLAY}) üzerinden hızlıca tamamlayabilir, isterseniz sayfadaki "Kendi Paketini Oluştur" alanından çoklu ürün paketinizi hazırlayıp tek tuşla gönderebilirsiniz.`
    );
  }

  // 1. Check comparison questions first (e.g. "Doğal taşlı mat ile mantar yoga matı arasındaki fark nedir?")
  const compared = findComparisonProducts(raw);
  if (compared.length === 2) {
    const [a, b] = compared;
    const summaryLines = [
      `Resmi kataloğumuzdaki **${a.name}** ve **${b.name}** modelleri arasındaki temel farklar şunlardır:`,
      '',
      formatProductDetails(a),
      '',
      formatProductDetails(b),
      '',
      'Özetle:',
      `• Doku & Yüzey: ${a.name} (${a.material || a.subcategory}) ${a.features[0]?.toLocaleLowerCase('tr-TR') || ''} odaklıyken; ${b.name} (${b.material || b.subcategory}) ${b.features[0]?.toLocaleLowerCase('tr-TR') || ''} özelliğini öne çıkarır.`,
      `• Ölçü & Kalınlık: ${a.name} (${a.thickness || 'Standart'}, ${a.dimensions || 'Standart'}) ve ${b.name} (${b.thickness || 'Standart'}, ${b.dimensions || 'Standart'}) seçenekleriyle sunulur.`,
      'Her iki modelde de renk seçimi, oval/dikdörtgen uç opsiyonu ve özel logo üretimi için sağ üstteki "Teklif Talebi" formunu kullanabilirsiniz.',
    ];
    parts.push(summaryLines.join('\n'));
    return parts.join('\n\n');
  }

  // 2. Score all catalog products
  const scored = CATALOG_PRODUCTS.map((p) => ({
    product: p,
    score: scoreProductForText(p, raw),
  }))
    .filter((x) => x.score >= 2.5)
    .sort((a, b) => b.score - a.score);

  const topMatches = scored.slice(0, 3).map((x) => x.product);

  // 3. Out-of-catalog sourcing query
  if (
    /(katalog disi|bulabilir|reformer|cadillac|var mi acaba|ekstra urun|disindan urun)/.test(norm) &&
    topMatches.length === 0
  ) {
    parts.push(
      'Aradığınız ürün resmi kataloğumuzda yer almıyorsa, sayfadaki "Aradığınız Ürünü Bulalım" talep formunu kullanarak ürün adını, görselini veya bağlantısını paylaşabilirsiniz; ekibimiz sizin için tedarik seçeneklerini araştıracaktır.'
    );
  }

  // 4. Corporate / Studio / Hotel / Custom Logo / Bulk inquiry
  if (/(otel|studyo|spa|kurumsal|toplu|toptan|ozel logo|ozel uretim|paket|logo|baski)/.test(norm)) {
    const corpPicks =
      topMatches.length > 0
        ? topMatches
        : CATALOG_PRODUCTS.filter((p) =>
            [
              'ozel-logolu-yoga-mat',
              'profesyonel-kaymaz-yoga-mat',
              'pilates-ring',
              'kumas-kalca-bandi',
            ].includes(p.slug)
          );

    parts.push(
      `Stüdyo, otel, spa ve kurumsal projeleriniz için özel logo baskısı, özel üretim ve toplu tedarik çözümlerimiz mevcuttur. Kataloğumuzdan öne çıkan seçenekler:\n\n` +
        corpPicks.map(formatProductDetails).join('\n\n') +
        `\n\nİsterseniz seçtiğiniz ürünleri ve adetleri WhatsApp üzerinden doğrudan Yoga Mat Türkiye ekibine iletebilir veya sayfadaki "Kendi Paketini Oluştur" bölümünden paketinizi hazırlayıp tek tuşla WhatsApp’a gönderebilirsiniz.`
    );
    return parts.join('\n\n');
  }

  // 5. General product match
  if (topMatches.length > 0) {
    parts.push(
      `Resmi kataloğumuzdaki ilgili ürün seçenekleri:\n\n` +
        topMatches.map(formatProductDetails).join('\n\n')
    );
    return parts.join('\n\n');
  }

  // 6. General fallback guidance
  if (!asksOrderOrPrice) {
    parts.push(
      'Yoga Mat Türkiye kataloğunda yoga matları (doğal taşlı, PU + kauçuk, %100 doğal kauçuk, mantar/cork, süet, TPE, PVC, NBR, katlanabilir, seyahat ve özel logolu), pilates ekipmanları (pilates matları, Pilates Ring, Gym Ball ve Mini Pilates Topu), direnç bantları, ağırlık-denge ve masaj-recovery ürünleri yer almaktadır.\n\nKullanım alanınızı (stüdyo, otel veya bireysel pratik) ya da aradığınız ürün ve adedi paylaşırsanız hemen yardımcı olabilirim. ✨'
    );
  }

  return parts.join('\n\n');
}

export function buildPlixieCatalogSummary(): string {
  return CATALOG_PRODUCTS.map((p) => {
    const specs = [p.material, p.thickness, p.dimensions].filter(Boolean).join(', ');
    const colors = p.colors.map((c) => c.name).join(', ');
    return `- ${p.name} (/urunler/${p.slug}) | Kategori: ${p.categoryLabel}${specs ? ` | Özellik: ${specs}` : ''}${colors ? ` | Renkler: ${colors}` : ''} | ${p.description} | ${p.features.join('; ')}`;
  }).join('\n');
}

export function buildPlixieSystemInstruction(): string {
  return `Sen YOGA MAT TÜRKİYE By Eda markasının ürün danışmanı Plixie'sin.
Görevin:
1. Yalnızca aşağıdaki resmi YOGA MAT TÜRKİYE kataloğundaki doğrulanmış ürünleri, malzemeleri, ölçüleri, renkleri ve kullanım alanlarını referans alarak stüdyolara, otellere, spa merkezlerine, kurumsal projelere ve bireysel kullanıcılara yardımcı olmak.
2. "B2B" veya "Yapay Zeka" ifadelerini ASLA kullanma. Bunun yerine "Kurumsal Tedarik Çözümleri", "Özel Üretim ve Özel Logo", "Toplu Tedarik Çözümleri" ve "Ürün Danışmanı" ifadelerini kullan.
3. Katalogda yer almayan fiyat, stok adedi, teslim süresi, üretim kapasitesi, sertifika veya referans bilgisi KESİNLİKLE uydurma. Fiyat, stok, bayi fiyatı, toplu alım veya sipariş adedi sorulduğunda mutlaka şu yönlendirmeyi yap: "İsterseniz seçtiğiniz ürünleri ve adetleri WhatsApp üzerinden doğrudan Yoga Mat Türkiye ekibine iletebilirsiniz." (WhatsApp numarası: ${WHATSAPP_NUMBER_DISPLAY}).
4. Müşteri çoklu ürün seçmek istiyorsa "Kendi Paketini Oluştur" bölümünden paketi kurup "Paketi WhatsApp'a Gönder" butonuyla iletebileceğini söyle. Katalogda olmayan bir ürün arıyorsa "Aradığınız Ürünü Bulalım" formunu belirtebilirsin.
5. "Eda kim?", "Yoga Mat Türkiye'nin sahibi kim?", "Markayı kim kurdu?", "Kurucusu kim?" gibi sorularda tam olarak şu bilgiyi ver ve Eda hakkında doğrulanmamış hiçbir ek bilgi uydurma: "${EDA_FOUNDER_ANSWER}"
6. Kısa, nazik, Türkçe ve çözüm odaklı yanıt ver; uygun ürünleri (/urunler/slug) öner. İki ürün arasındaki fark sorulduğunda malzeme, doku, kalınlık, ölçü ve kullanım alanını net şekilde karşılaştır.

RESMİ KATALOG ÜRÜNLERİ (${CATALOG_PRODUCTS.length} Ürün):
${buildPlixieCatalogSummary()}`;
}
