import nodemailer from 'nodemailer';

export const MAX_LOGO_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB

export const ALLOWED_LOGO_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.pdf', '.svg'] as const;
export type AllowedLogoExtension = (typeof ALLOWED_LOGO_EXTENSIONS)[number];

export interface LogoAttachmentInput {
  fileName?: unknown;
  mimeType?: unknown;
  dataUrl?: unknown;
}

export interface ValidatedLogoAttachment {
  safeFileName: string;
  extension: AllowedLogoExtension;
  mimeType: string;
  sizeBytes: number;
  buffer: Buffer;
}

export interface LogoValidationResult {
  ok: boolean;
  attachment: ValidatedLogoAttachment | null;
  error?: string;
}

export interface QuoteEmailItem {
  productId: string;
  productName: string;
  quantity: number;
  color?: string;
  logo?: boolean;
  customization?: string;
}

export interface QuoteEmailPayload {
  referenceCode: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  items: QuoteEmailItem[];
  logoRequested: boolean;
  customProductionRequested?: boolean;
  customizationNotes: string;
  deliveryCountry: string;
  notes: string;
  requestType: 'Kurumsal' | 'Paket' | 'Bireysel';
  createdAt: string;
  logoAttachment?: ValidatedLogoAttachment | null;
  logoDownloadUrl?: string | null;
}

export interface EmailDeliveryOutcome {
  delivered: boolean;
  channel: 'smtp' | 'resend' | 'webhook' | 'none';
  missingEnvVars: string[];
  error?: string;
}

function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : '';
}

function sanitizeLogoFileName(rawName: string, fallbackExt: string): string {
  const base = rawName
    .split(/[\\/]/)
    .pop()
    ?.replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_{2,}/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 80);

  if (!base) return `logo${fallbackExt}`;
  return getExtension(base) ? base : `${base}${fallbackExt}`;
}

function isPngMagic(buf: Buffer): boolean {
  return (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  );
}

function isJpegMagic(buf: Buffer): boolean {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

function isPdfMagic(buf: Buffer): boolean {
  return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
}

function validateAndSanitizeSvg(buf: Buffer): { valid: boolean; cleaned?: Buffer; error?: string } {
  const text = buf.toString('utf8');
  if (!/<svg[\s>]/i.test(text) || !/<\/svg\s*>/i.test(text)) {
    return { valid: false, error: 'Geçersiz SVG dosyası.' };
  }
  if (
    /<\s*(script|foreignObject|iframe|object|embed)\b/i.test(text) ||
    /\bon[a-z]+\s*=/i.test(text) ||
    /javascript\s*:/i.test(text)
  ) {
    return {
      valid: false,
      error: 'Güvenlik nedeniyle betik içeren SVG dosyaları yüklenemez.',
    };
  }
  return { valid: true, cleaned: Buffer.from(text, 'utf8') };
}

export function validateLogoAttachment(raw: unknown): LogoValidationResult {
  if (raw === undefined || raw === null) {
    return { ok: true, attachment: null };
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, attachment: null, error: 'Geçersiz logo dosyası formatı.' };
  }

  const input = raw as LogoAttachmentInput;
  const rawName = typeof input.fileName === 'string' ? input.fileName.trim() : '';
  const rawDataUrl = typeof input.dataUrl === 'string' ? input.dataUrl.trim() : '';

  if (!rawName || !rawDataUrl) {
    return { ok: false, attachment: null, error: 'Logo dosyası adı ve içeriği eksik.' };
  }

  const ext = getExtension(rawName);
  if (!ALLOWED_LOGO_EXTENSIONS.includes(ext as AllowedLogoExtension)) {
    return {
      ok: false,
      attachment: null,
      error: 'Yalnızca PNG, JPG, JPEG, PDF ve SVG logo dosyaları desteklenmektedir.',
    };
  }

  const match = rawDataUrl.match(/^data:([^;,]+)(?:;charset=[^;,]+)?;base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return { ok: false, attachment: null, error: 'Logo dosyası okunamadı. Lütfen geçerli bir dosya seçin.' };
  }

  const dataMime = match[1].toLowerCase();
  const base64Body = match[2];
  let buffer: Buffer;
  try {
    buffer = Buffer.from(base64Body, 'base64');
  } catch {
    return { ok: false, attachment: null, error: 'Logo dosyası çözümlenemedi.' };
  }

  if (buffer.length === 0) {
    return { ok: false, attachment: null, error: 'Boş logo dosyası yüklenemez.' };
  }
  if (buffer.length > MAX_LOGO_SIZE_BYTES) {
    return {
      ok: false,
      attachment: null,
      error: 'Logo dosyası en fazla 3 MB boyutunda olabilir.',
    };
  }

  let canonicalMime = '';
  if (ext === '.png') {
    if (!isPngMagic(buffer) || (dataMime !== 'image/png' && dataMime !== 'application/octet-stream')) {
      return { ok: false, attachment: null, error: 'PNG dosyası doğrulanamadı.' };
    }
    canonicalMime = 'image/png';
  } else if (ext === '.jpg' || ext === '.jpeg') {
    if (
      !isJpegMagic(buffer) ||
      (dataMime !== 'image/jpeg' && dataMime !== 'image/jpg' && dataMime !== 'application/octet-stream')
    ) {
      return { ok: false, attachment: null, error: 'JPG/JPEG dosyası doğrulanamadı.' };
    }
    canonicalMime = 'image/jpeg';
  } else if (ext === '.pdf') {
    if (!isPdfMagic(buffer) || (dataMime !== 'application/pdf' && dataMime !== 'application/octet-stream')) {
      return { ok: false, attachment: null, error: 'PDF dosyası doğrulanamadı.' };
    }
    canonicalMime = 'application/pdf';
  } else if (ext === '.svg') {
    if (dataMime !== 'image/svg+xml' && dataMime !== 'text/plain' && dataMime !== 'application/octet-stream') {
      return { ok: false, attachment: null, error: 'SVG dosyası doğrulanamadı.' };
    }
    const svgCheck = validateAndSanitizeSvg(buffer);
    if (!svgCheck.valid || !svgCheck.cleaned) {
      return { ok: false, attachment: null, error: svgCheck.error || 'SVG dosyası doğrulanamadı.' };
    }
    buffer = svgCheck.cleaned;
    canonicalMime = 'image/svg+xml';
  }

  return {
    ok: true,
    attachment: {
      safeFileName: sanitizeLogoFileName(rawName, ext),
      extension: ext as AllowedLogoExtension,
      mimeType: canonicalMime,
      sizeBytes: buffer.length,
      buffer,
    },
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function resolveAdminRecipientEmail(): string {
  return (
    process.env.ISH_BILDIR_E_POSTA ||
    process.env.BUSINESS_NOTIFY_EMAIL ||
    'aybaredax@gmail.com'
  ).trim();
}

export function getMissingEmailEnvVars(): string[] {
  const hasSmtp = Boolean((process.env.SMTP_USER || '').trim() && (process.env.SMTP_PASS || '').trim());
  const hasResend = Boolean((process.env.RESEND_API_KEY || '').trim());
  if (hasSmtp || hasResend) return [];
  return ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'RESEND_API_KEY'];
}

export async function sendQuoteEmailNotification(
  payload: QuoteEmailPayload
): Promise<EmailDeliveryOutcome> {
  const recipient = resolveAdminRecipientEmail();
  const totalQty = payload.items.reduce((acc, item) => acc + Math.max(1, Number(item.quantity) || 1), 0);
  const subject = `Yeni Teklif Talebi · ${payload.referenceCode} · ${payload.name}${
    payload.company ? ` (${payload.company})` : ''
  }`;

  const productsText = payload.items
    .map(
      (i) =>
        `- ${i.productName} | Adet: ${i.quantity}${i.color ? ` | Renk: ${i.color}` : ''}${
          i.logo ? ' | Özel Logo' : ''
        }${i.customization ? ` | ${i.customization}` : ''}`
    )
    .join('\n');

  const hasCustomProd =
    Boolean(payload.customProductionRequested) ||
    Boolean(payload.customizationNotes?.trim()) ||
    payload.items.some((i) => Boolean(i.customization));

  const logoSummaryText = payload.logoAttachment
    ? `${payload.logoAttachment.safeFileName} (${formatFileSize(payload.logoAttachment.sizeBytes)}, ${payload.logoAttachment.mimeType}) — E-postaya eklendi${
        payload.logoDownloadUrl ? ` | İndirme linki: ${payload.logoDownloadUrl}` : ''
      }`
    : 'Logo dosyası yüklenmedi';

  const textBody = [
    `YOGA MAT TÜRKİYE By Eda — Yeni Teklif Talebi`,
    `Referans Kodu: ${payload.referenceCode}`,
    `Tarih: ${payload.createdAt}`,
    ``,
    `Ad Soyad: ${payload.name}`,
    `Firma / Stüdyo / Otel Adı: ${payload.company || '-'}`,
    `E-posta: ${payload.email}`,
    `Telefon: ${payload.phone}`,
    `Talep Türü: ${payload.requestType}`,
    `Teslimat Ülkesi: ${payload.deliveryCountry || 'Türkiye'}`,
    ``,
    `İlgilenilen Ürünler (Toplam ${totalQty} adet):`,
    productsText,
    ``,
    `Özel Logo İsteği: ${payload.logoRequested ? 'Evet' : 'Hayır'}`,
    `Özel Üretim İsteği: ${hasCustomProd ? 'Evet' : 'Hayır'}`,
    `Kişiselleştirme Notları: ${payload.customizationNotes || '-'}`,
    `Ek Açıklama: ${payload.notes || '-'}`,
    `Yüklenen Logo Dosyası: ${logoSummaryText}`,
  ].join('\n');

  const productRowsHtml = payload.items
    .map(
      (i) => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid #e7e5e4;">${escapeHtml(i.productName)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e7e5e4;">${i.quantity}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e7e5e4;">${escapeHtml(i.color || 'Standart')}</td>
      </tr>`
    )
    .join('');

  const htmlBody = `
  <div style="font-family:Inter,Arial,sans-serif;max-width:640px;margin:0 auto;color:#1C1917;background:#FAF8F5;padding:24px;border:1px solid #e7e5e4;border-radius:12px;">
    <h2 style="margin:0 0 4px 0;color:#31254D;">YOGA MAT TÜRKİYE By Eda</h2>
    <p style="margin:0 0 18px 0;font-size:13px;color:#57534E;">Yeni Teklif Talebi · Referans: <strong>${escapeHtml(payload.referenceCode)}</strong></p>

    <table style="width:100%;border-collapse:collapse;background:#ffffff;border:1px solid #e7e5e4;border-radius:8px;font-size:13px;margin-bottom:16px;">
      <tr><td style="padding:8px 12px;border-bottom:1px solid #f0eeeb;width:190px;color:#57534E;">Ad Soyad</td><td style="padding:8px 12px;border-bottom:1px solid #f0eeeb;font-weight:600;">${escapeHtml(payload.name)}</td></tr>
      <tr><td style="padding:8px 12px;border-bottom:1px solid #f0eeeb;color:#57534E;">Firma / Stüdyo / Otel</td><td style="padding:8px 12px;border-bottom:1px solid #f0eeeb;">${escapeHtml(payload.company || '-')}</td></tr>
      <tr><td style="padding:8px 12px;border-bottom:1px solid #f0eeeb;color:#57534E;">E-posta</td><td style="padding:8px 12px;border-bottom:1px solid #f0eeeb;">${escapeHtml(payload.email)}</td></tr>
      <tr><td style="padding:8px 12px;border-bottom:1px solid #f0eeeb;color:#57534E;">Telefon</td><td style="padding:8px 12px;border-bottom:1px solid #f0eeeb;">${escapeHtml(payload.phone)}</td></tr>
      <tr><td style="padding:8px 12px;border-bottom:1px solid #f0eeeb;color:#57534E;">Özel Logo İsteği</td><td style="padding:8px 12px;border-bottom:1px solid #f0eeeb;">${payload.logoRequested ? 'Evet' : 'Hayır'}</td></tr>
      <tr><td style="padding:8px 12px;border-bottom:1px solid #f0eeeb;color:#57534E;">Özel Üretim İsteği</td><td style="padding:8px 12px;border-bottom:1px solid #f0eeeb;">${hasCustomProd ? 'Evet' : 'Hayır'}</td></tr>
      <tr><td style="padding:8px 12px;border-bottom:1px solid #f0eeeb;color:#57534E;">Kişiselleştirme Notu</td><td style="padding:8px 12px;border-bottom:1px solid #f0eeeb;">${escapeHtml(payload.customizationNotes || '-')}</td></tr>
      <tr><td style="padding:8px 12px;border-bottom:1px solid #f0eeeb;color:#57534E;">Teslimat Ülkesi</td><td style="padding:8px 12px;border-bottom:1px solid #f0eeeb;">${escapeHtml(payload.deliveryCountry || 'Türkiye')}</td></tr>
      <tr><td style="padding:8px 12px;color:#57534E;">Ek Açıklama</td><td style="padding:8px 12px;">${escapeHtml(payload.notes || '-')}</td></tr>
    </table>

    <table style="width:100%;border-collapse:collapse;background:#ffffff;border:1px solid #e7e5e4;font-size:13px;margin-bottom:16px;">
      <thead>
        <tr style="background:#f3efea;text-align:left;">
          <th style="padding:8px 10px;">İlgilenilen Ürün</th>
          <th style="padding:8px 10px;">Adet</th>
          <th style="padding:8px 10px;">Renk / Seçenek</th>
        </tr>
      </thead>
      <tbody>${productRowsHtml}</tbody>
    </table>

    <div style="background:#ffffff;border:1px solid #e7e5e4;padding:12px;border-radius:8px;font-size:13px;">
      <strong>Yüklenen Logo Dosyası:</strong> ${
        payload.logoAttachment
          ? `${escapeHtml(payload.logoAttachment.safeFileName)} (${formatFileSize(payload.logoAttachment.sizeBytes)}) — Bu e-postaya dosya eki olarak eklenmiştir.${
              payload.logoDownloadUrl
                ? ` <br/><a href="${escapeHtml(payload.logoDownloadUrl)}" style="color:#31254D;">Logoyu indir</a>`
                : ''
            }`
          : 'Eklenmedi'
      }
    </div>
  </div>`;

  // 1. Primary SMTP transport via Nodemailer
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  if (smtpUser && smtpPass) {
    try {
      const smtpHost = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
      const smtpPort = Number(process.env.SMTP_PORT || 465);
      const fromAddress = (process.env.EMAIL_FROM || smtpUser).trim();

      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      await transporter.sendMail({
        from: fromAddress,
        to: recipient,
        replyTo: payload.email,
        subject,
        text: textBody,
        html: htmlBody,
        attachments: payload.logoAttachment
          ? [
              {
                filename: payload.logoAttachment.safeFileName,
                content: payload.logoAttachment.buffer,
                contentType: payload.logoAttachment.mimeType,
              },
            ]
          : undefined,
      });

      return { delivered: true, channel: 'smtp', missingEnvVars: [] };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[QUOTE SMTP DELIVERY ERROR]', msg);
      return { delivered: false, channel: 'smtp', missingEnvVars: [], error: msg };
    }
  }

  // 2. Resend HTTPS API transport (serverless-friendly)
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendKey) {
    try {
      const fromAddress = (
        process.env.EMAIL_FROM || 'Yoga Mat Türkiye <onboarding@resend.dev>'
      ).trim();

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [recipient],
          reply_to: payload.email,
          subject,
          text: textBody,
          html: htmlBody,
          attachments: payload.logoAttachment
            ? [
                {
                  filename: payload.logoAttachment.safeFileName,
                  content: payload.logoAttachment.buffer.toString('base64'),
                },
              ]
            : undefined,
        }),
      });

      if (!res.ok) {
        const errBody = await res.text();
        console.error('[QUOTE RESEND DELIVERY ERROR]', res.status, errBody);
        return {
          delivered: false,
          channel: 'resend',
          missingEnvVars: [],
          error: `Resend HTTP ${res.status}`,
        };
      }

      return { delivered: true, channel: 'resend', missingEnvVars: [] };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[QUOTE RESEND NETWORK ERROR]', msg);
      return { delivered: false, channel: 'resend', missingEnvVars: [], error: msg };
    }
  }

  // 3. Webhook fallback if configured
  const webhookUrl = (process.env.QUOTE_NOTIFICATION_WEBHOOK_URL || '').trim();
  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: recipient,
          subject,
          text: textBody,
          html: htmlBody,
          quote: {
            referenceCode: payload.referenceCode,
            name: payload.name,
            company: payload.company,
            email: payload.email,
            phone: payload.phone,
            items: payload.items,
            logoRequested: payload.logoRequested,
            customProductionRequested: hasCustomProd,
            notes: payload.notes,
            logoFileName: payload.logoAttachment?.safeFileName || null,
            logoMimeType: payload.logoAttachment?.mimeType || null,
            logoDownloadUrl: payload.logoDownloadUrl || null,
            logoBase64: payload.logoAttachment
              ? payload.logoAttachment.buffer.toString('base64')
              : null,
          },
        }),
      });
      if (!res.ok) {
        return {
          delivered: false,
          channel: 'webhook',
          missingEnvVars: [],
          error: `Webhook HTTP ${res.status}`,
        };
      }
      return { delivered: true, channel: 'webhook', missingEnvVars: [] };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[QUOTE WEBHOOK ERROR]', msg);
      return { delivered: false, channel: 'webhook', missingEnvVars: [], error: msg };
    }
  }

  const missingEnvVars = getMissingEmailEnvVars();
  console.warn(
    `[QUOTE EMAIL NOT CONFIGURED] Recipient=${recipient} | Ref=${payload.referenceCode} | Missing env: ${missingEnvVars.join(', ')}`
  );
  return { delivered: false, channel: 'none', missingEnvVars };
}
