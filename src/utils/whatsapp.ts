import type { MatEndShape } from '../data/catalog.ts';

// 0543 933 69 16 -> +90 543 933 69 16
export const WHATSAPP_NUMBER_DISPLAY = '0543 933 69 16';
export const WHATSAPP_NUMBER_INTL = '905439336916';
export const WHATSAPP_BASE_URL = `https://wa.me/${WHATSAPP_NUMBER_INTL}`;

export function buildWhatsAppUrl(message: string): string {
  return `${WHATSAPP_BASE_URL}?text=${encodeURIComponent(message)}`;
}

export interface WhatsAppProductOrderInput {
  productName: string;
  quantity: number;
  color?: string;
  endShape?: MatEndShape;
  customLogo?: boolean;
}

export function buildProductOrderMessage({
  productName,
  quantity,
  color,
  endShape,
  customLogo,
}: WhatsAppProductOrderInput): string {
  const safeQty = Math.max(1, Math.round(Number(quantity) || 1));
  const detailParts: string[] = [];
  if (color && color !== 'Standart') detailParts.push(color);
  if (endShape === 'oval') detailParts.push('Oval Uçlu');
  else if (endShape === 'rect') detailParts.push('Dikdörtgen');
  if (customLogo) detailParts.push('Özel Logo Baskılı');

  const productLine =
    detailParts.length > 0 ? `${productName} (${detailParts.join(', ')})` : productName;

  return [
    'Merhaba, Yoga Mat Türkiye’den sipariş vermek istiyorum.',
    '',
    'Ürün:',
    `${productLine} × ${safeQty}`,
    '',
    'Adet:',
    `${safeQty}`,
    '',
    'Fiyat ve stok bilgisi hakkında bilgi almak istiyorum.',
  ].join('\n');
}

export interface WhatsAppPackageItemInput {
  productName: string;
  quantity: number;
  customLogo?: boolean;
}

export function buildPackageOrderMessage(
  packageName: string,
  items: WhatsAppPackageItemInput[]
): string {
  const validItems = items.filter((i) => i.productName && i.quantity > 0);
  const totalUnits = validItems.reduce((sum, i) => sum + Math.max(1, Math.round(i.quantity)), 0);

  const itemLines = validItems.map((item) => {
    const qty = Math.max(1, Math.round(item.quantity));
    return `${item.productName} × ${qty}${item.customLogo ? ' (Özel Logo)' : ''}`;
  });

  return [
    'Merhaba, Yoga Mat Türkiye’den kendi paketimi oluşturmak istiyorum.',
    '',
    packageName.trim() ? `Paketim (${packageName.trim()}):` : 'Paketim:',
    '',
    ...(itemLines.length > 0 ? itemLines : ['Ürün seçimi yapılacak']),
    '',
    `Toplam ürün adedi: ${totalUnits}`,
    '',
    'Bu paket için fiyat ve uygunluk bilgisi almak istiyorum.',
    '',
    'Ad Soyad:',
    'Firma / Stüdyo:',
    'Teslimat:',
  ].join('\n');
}

export function buildCartOrderMessage(
  items: {
    productName: string;
    quantity: number;
    color?: string;
    endShape?: MatEndShape;
    customLogo?: boolean;
  }[]
): string {
  const totalUnits = items.reduce((sum, i) => sum + Math.max(1, Math.round(i.quantity)), 0);
  const lines = items.map((item) => {
    const qty = Math.max(1, Math.round(item.quantity));
    const meta: string[] = [];
    if (item.color) meta.push(item.color);
    if (item.endShape === 'oval') meta.push('Oval Uçlu');
    else if (item.endShape === 'rect') meta.push('Dikdörtgen');
    if (item.customLogo) meta.push('Özel Logo');
    return `${item.productName}${meta.length ? ` (${meta.join(', ')})` : ''} × ${qty}`;
  });

  return [
    'Merhaba, Yoga Mat Türkiye’den sipariş / fiyat teklifi almak istiyorum.',
    '',
    'Seçtiğim Ürünler:',
    ...lines,
    '',
    `Toplam ürün adedi: ${totalUnits}`,
    '',
    'Fiyat, stok ve teslimat bilgisi rica ederim.',
  ].join('\n');
}

export function buildCorporateQuoteMessage(productName?: string, quantity?: number): string {
  const productText = productName
    ? quantity && quantity > 0
      ? `${productName} × ${quantity}`
      : productName
    : '';
  const qtyText = quantity && quantity > 0 ? String(quantity) : '';

  return [
    'Merhaba, Yoga Mat Türkiye’den kurumsal / toplu alım için teklif almak istiyorum.',
    '',
    'Firma / Stüdyo / Otel:',
    `İlgilendiğim ürünler: ${productText}`,
    `Tahmini adet: ${qtyText}`,
    'Özel üretim / logo baskısı:',
    '',
    'Bilgi ve fiyat teklifi rica ederim.',
  ].join('\n');
}

export function buildCustomProductionMessage(productName?: string, quantity?: number): string {
  return [
    'Merhaba, Yoga Mat Türkiye’den markamıza özel üretim / logo baskılı ürünler hakkında bilgi almak istiyorum.',
    '',
    `Ürün: ${productName || ''}`,
    `Adet: ${quantity && quantity > 0 ? quantity : ''}`,
    'Ölçü:',
    'Renk:',
    'Logo / tasarım:',
    'Özel talep:',
  ].join('\n');
}

export function buildPlixieWhatsAppMessage(
  userQuery: string,
  matchedProductNames: string[]
): string {
  const qtyMatch = userQuery.match(/(\d+)\s*(?:adet|tane|parça|set|mat|top|bant)?/i);
  const detectedQty = qtyMatch ? Math.max(1, Number(qtyMatch[1])) : null;

  if (matchedProductNames.length > 0) {
    const productLines = matchedProductNames.map((name) =>
      detectedQty ? `${name} × ${detectedQty}` : name
    );
    return [
      'Merhaba, Yoga Mat Türkiye’den ürün ve fiyat bilgisi almak istiyorum.',
      '',
      'İlgilendiğim Ürünler:',
      ...productLines,
      ...(detectedQty ? ['', `Talep edilen adet: ${detectedQty}`] : []),
      '',
      `Talep notu: ${userQuery.trim().slice(0, 180)}`,
    ].join('\n');
  }

  return [
    'Merhaba, Yoga Mat Türkiye’den kurumsal / ürün siparişi için bilgi almak istiyorum.',
    '',
    'İlgilendiğim ürünler / konu:',
    userQuery.trim().slice(0, 220) || 'Yoga & Pilates ekipman seçimi',
    ...(detectedQty ? ['', `Tahmini adet: ${detectedQty}`] : []),
    '',
    'Fiyat ve stok uygunluğu hakkında bilgi rica ederim.',
  ].join('\n');
}
