import type { IncomingMessage, ServerResponse } from 'node:http';
import crypto from 'node:crypto';
import {
  getMissingEmailEnvVars,
  sendQuoteEmailNotification,
  validateLogoAttachment,
} from '../src/server/quoteEmailService.ts';

type ReqLike = IncomingMessage & { body?: unknown; method?: string };
type ResLike = ServerResponse & {
  status?: (code: number) => ResLike;
  json?: (body: unknown) => void;
};

async function readJsonBody(req: ReqLike): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > 10 * 1024 * 1024) {
      throw new Error('Payload too large');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export default async function handler(req: ReqLike, res: ResLike) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Yalnızca POST istekleri desteklenmektedir.' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const {
      name,
      company = '',
      phone,
      email,
      items = [],
      logoRequested = false,
      customProductionRequested = false,
      customizationNotes = '',
      deliveryCountry = 'Türkiye',
      notes = '',
      requestType = 'Kurumsal',
      logoAttachment = null,
    } = body;

    const cleanName = typeof name === 'string' ? name.trim().slice(0, 120) : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim().slice(0, 40) : '';
    const cleanEmail = typeof email === 'string' ? email.trim().slice(0, 120) : '';

    if (!cleanName || !cleanPhone || !cleanEmail || !Array.isArray(items) || items.length === 0) {
      sendJson(res, 400, {
        error: 'Ad soyad, telefon, e-posta ve en az bir ürün bilgisi gereklidir.',
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      sendJson(res, 400, { error: 'Lütfen geçerli bir e-posta adresi girin.' });
      return;
    }

    const logoValidation = validateLogoAttachment(logoAttachment);
    if (!logoValidation.ok) {
      sendJson(res, 400, { error: logoValidation.error || 'Logo dosyası doğrulanamadı.' });
      return;
    }

    const normalizedType: 'Kurumsal' | 'Paket' | 'Bireysel' =
      requestType === 'Paket' || requestType === 'Bireysel' ? requestType : 'Kurumsal';

    const referenceCode = `YMT-TKL-${Date.now().toString().slice(-6)}`;
    const createdAt = new Date().toISOString();

    const cleanItems = items.slice(0, 45).map((rawItem) => {
      const i = (rawItem && typeof rawItem === 'object' ? rawItem : {}) as Record<string, unknown>;
      return {
        productId: String(i.productId || ''),
        productName: String(i.productName || ''),
        quantity: Math.max(1, Number(i.quantity) || 1),
        color: typeof i.color === 'string' ? i.color : undefined,
        logo: Boolean(i.logo),
        customization: typeof i.customization === 'string' ? i.customization.slice(0, 200) : undefined,
      };
    });

    const effectiveCustomLogo = Boolean(logoRequested || logoValidation.attachment);
    const effectiveCustomProd = Boolean(
      customProductionRequested ||
        String(customizationNotes || '').trim() ||
        cleanItems.some((i) => Boolean(i.customization))
    );

    const delivery = await sendQuoteEmailNotification({
      referenceCode,
      name: cleanName,
      company: String(company || '').trim().slice(0, 120),
      email: cleanEmail,
      phone: cleanPhone,
      items: cleanItems,
      logoRequested: effectiveCustomLogo,
      customProductionRequested: effectiveCustomProd,
      customizationNotes: String(customizationNotes || '').slice(0, 600),
      deliveryCountry: String(deliveryCountry || 'Türkiye').slice(0, 80),
      notes: String(notes || '').slice(0, 1000),
      requestType: normalizedType,
      createdAt,
      logoAttachment: logoValidation.attachment,
      logoDownloadUrl: null,
    });

    if (!delivery.delivered) {
      const missingEnv = getMissingEmailEnvVars();
      if (delivery.channel === 'none' && missingEnv.length > 0) {
        console.error(
          `[VERCEL /api/quotes EMAIL CONFIG MISSING] Ref=${referenceCode} | Eksik ortam değişkenleri: ${missingEnv.join(', ')}`
        );
      } else {
        console.error('[VERCEL /api/quotes EMAIL DELIVERY FAILED]', referenceCode, delivery.error);
      }
      sendJson(res, 502, {
        error: 'Talebiniz şu anda gönderilemedi. Lütfen birkaç dakika sonra tekrar deneyin.',
      });
      return;
    }

    sendJson(res, 201, {
      quote: {
        id: crypto.randomUUID(),
        referenceCode,
        name: cleanName,
        company: String(company || '').trim().slice(0, 120),
        phone: cleanPhone,
        email: cleanEmail,
        items: cleanItems,
        logoRequested: effectiveCustomLogo,
        customProductionRequested: effectiveCustomProd,
        logoAttachment: logoValidation.attachment
          ? {
              fileName: logoValidation.attachment.safeFileName,
              mimeType: logoValidation.attachment.mimeType,
              sizeBytes: logoValidation.attachment.sizeBytes,
            }
          : null,
        customizationNotes: String(customizationNotes || '').slice(0, 600),
        deliveryCountry: String(deliveryCountry || 'Türkiye').slice(0, 80),
        notes: String(notes || '').slice(0, 1000),
        requestType: normalizedType,
        status: 'Talep Alındı',
        createdAt,
      },
      acknowledgement: 'Teklif talebiniz başarıyla iletildi. En kısa sürede sizinle iletişime geçeceğiz.',
    });
  } catch (err) {
    console.error('[VERCEL /api/quotes ERROR]', err);
    sendJson(res, 500, {
      error: 'Talebiniz şu anda gönderilemedi. Lütfen birkaç dakika sonra tekrar deneyin.',
    });
  }
}
