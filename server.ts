import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { CATALOG_PRODUCTS, CATEGORIES } from './src/data/catalog.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const ISH_BILDIR_E_POSTA = (
  process.env.ISH_BILDIR_E_POSTA ||
  process.env.BUSINESS_NOTIFY_EMAIL ||
  'aybaredax@gmail.com'
).trim();

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

export type QuoteStatus =
  | 'Talep Alındı'
  | 'Teklif Hazırlanıyor'
  | 'Teklif Gönderildi'
  | 'Müşteri Onayı'
  | 'Ödeme Bekleniyor'
  | 'Ödendi'
  | 'Hazırlanıyor'
  | 'Gönderildi';

export type ReplenishmentFrequency =
  | 'monthly'
  | 'every_2_months'
  | 'every_3_months'
  | 'every_6_months'
  | 'yearly'
  | 'custom';

interface UserRecord {
  id: string;
  name: string;
  surname: string;
  email: string;
  phone: string;
  passwordHash: string;
  companyName: string;
  taxInfo: string;
  country: string;
  deliveryAddress: string;
  addresses: { id: string; label: string; address: string; city: string; country: string }[];
  consentKvkk: boolean;
  consentMarketing: boolean;
  verified: boolean;
  resetCode?: string;
  resetExpiresAt?: number;
  createdAt: string;
}

interface DepotItem {
  productId: string;
  quantity: number;
  color?: string;
  customLogo?: boolean;
}

interface DepotRecord {
  id: string;
  userId: string;
  name: string;
  replenishmentFrequency: ReplenishmentFrequency;
  customDays?: number;
  nextReminderDate: string;
  items: DepotItem[];
  updatedAt: string;
}

interface PackageRecord {
  id: string;
  userId: string;
  name: string;
  notes: string;
  items: DepotItem[];
  createdAt: string;
}

interface QuoteRecord {
  id: string;
  referenceCode: string;
  userId: string | null;
  name: string;
  company: string;
  phone: string;
  email: string;
  items: { productId: string; productName: string; quantity: number; color?: string; logo?: boolean; customization?: string }[];
  logoRequested: boolean;
  customizationNotes: string;
  deliveryCountry: string;
  notes: string;
  requestType: 'Kurumsal' | 'Paket' | 'Bireysel';
  status: QuoteStatus;
  createdAt: string;
}

interface SourcingRecord {
  id: string;
  referenceCode: string;
  userId: string | null;
  productName: string;
  photoDataUrl: string | null;
  productLink: string;
  quantity: string;
  color: string;
  size: string;
  brand: string;
  logoRequested: boolean;
  targetPrice: string;
  deliveryCountry: string;
  notes: string;
  contactEmail: string;
  contactPhone: string;
  status: 'Talep Alındı' | 'Araştırılıyor' | 'Seçenekler İletildi';
  createdAt: string;
}

interface SampleRecord {
  id: string;
  referenceCode: string;
  userId: string;
  productId: string;
  productName: string;
  company: string;
  deliveryAddress: string;
  notes: string;
  status: string;
  createdAt: string;
}

interface OrderRecord {
  id: string;
  referenceCode: string;
  userId: string;
  items: { productId: string; productName: string; quantity: number; color?: string }[];
  status: QuoteStatus;
  createdAt: string;
}

interface ReviewRecord {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  photoUrl: string | null;
  verifiedPurchase: boolean;
  createdAt: string;
}

interface StoreData {
  users: UserRecord[];
  favorites: Record<string, string[]>;
  depots: DepotRecord[];
  packages: PackageRecord[];
  quotes: QuoteRecord[];
  sourcingRequests: SourcingRecord[];
  sampleRequests: SampleRecord[];
  orders: OrderRecord[];
  reviews: ReviewRecord[];
}

const DEFAULT_STORE: StoreData = {
  users: [],
  favorites: {},
  depots: [],
  packages: [],
  quotes: [],
  sourcingRequests: [],
  sampleRequests: [],
  orders: [],
  reviews: [],
};

function readStore(): StoreData {
  try {
    if (!fs.existsSync(STORE_FILE)) {
      return structuredClone(DEFAULT_STORE);
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      favorites: parsed.favorites && typeof parsed.favorites === 'object' ? parsed.favorites : {},
      depots: Array.isArray(parsed.depots) ? parsed.depots : [],
      packages: Array.isArray(parsed.packages) ? parsed.packages : [],
      quotes: Array.isArray(parsed.quotes) ? parsed.quotes : [],
      sourcingRequests: Array.isArray(parsed.sourcingRequests) ? parsed.sourcingRequests : [],
      sampleRequests: Array.isArray(parsed.sampleRequests) ? parsed.sampleRequests : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
    };
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

function writeStore(store: StoreData) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${STORE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmpFile, STORE_FILE);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (!parsed.uid || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return String(parsed.uid);
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  userId?: string | null;
}

function extractAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    req.userId = verifyToken(header.slice(7).trim());
  } else {
    req.userId = null;
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.userId) {
    res.status(401).json({ error: 'Bu işlem için hesabınıza giriş yapmanız gerekmektedir.' });
    return;
  }
  next();
}

function sanitizeUser(u: UserRecord) {
  return {
    id: u.id,
    name: u.name,
    surname: u.surname,
    email: u.email,
    phone: u.phone,
    companyName: u.companyName,
    taxInfo: u.taxInfo,
    country: u.country,
    deliveryAddress: u.deliveryAddress,
    addresses: u.addresses,
    consentKvkk: u.consentKvkk,
    consentMarketing: u.consentMarketing,
    verified: u.verified,
    createdAt: u.createdAt,
  };
}

function computeNextReminderDate(freq: ReplenishmentFrequency, customDays?: number): string {
  const d = new Date();
  const daysMap: Record<ReplenishmentFrequency, number> = {
    monthly: 30,
    every_2_months: 60,
    every_3_months: 90,
    every_6_months: 180,
    yearly: 365,
    custom: Math.max(7, Math.min(730, Number(customDays) || 45)),
  };
  d.setDate(d.getDate() + daysMap[freq]);
  return d.toISOString().slice(0, 10);
}

function safeImageDataUrl(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed) && trimmed.length < 2_500_000) {
    return trimmed;
  }
  return null;
}

function safeHttpUrl(val: unknown): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim().slice(0, 300);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? trimmed : '';
  } catch {
    return '';
  }
}

function notifyBusiness(event: string, summary: string) {
  // Routed strictly server-side to internal business recipient (never returned to client)
  const recipientReady = Boolean(ISH_BILDIR_E_POSTA);
  const webhookUrl = (process.env.QUOTE_NOTIFICATION_WEBHOOK_URL || '').trim();
  if (webhookUrl && recipientReady) {
    fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: ISH_BILDIR_E_POSTA,
        subject: `Yoga Mat Türkiye — ${event}`,
        summary,
        timestamp: new Date().toISOString(),
      }),
    }).catch((err) => {
      console.warn('[BUSINESS NOTIFICATION DISPATCH WARN]', err instanceof Error ? err.message : err);
    });
  }
  console.info(`[BUSINESS NOTIFICATION (${recipientReady ? 'backend-routed' : 'unconfigured'})] ${event}: ${summary}`);
}

const CATALOG_SUMMARY_FOR_AI = CATALOG_PRODUCTS.map((p) => {
  const specs = [p.material, p.thickness, p.dimensions].filter(Boolean).join(', ');
  return `- ${p.name} (/urun/${p.slug}) | Kategori: ${p.categoryLabel}${specs ? ` | Özellik: ${specs}` : ''} | ${p.features.join('; ')}`;
}).join('\n');

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '3mb' }));
  app.use(extractAuth);

  const getRequestBaseUrl = (req: express.Request): string => {
    const envUrl = (process.env.APP_URL || '').trim();
    if (envUrl && envUrl !== 'MY_APP_URL') {
      return envUrl.replace(/\/$/, '');
    }
    const host = req.get('host');
    return host ? `${req.protocol}://${host}` : '';
  };

  // SEO Infrastructure: robots.txt & sitemap.xml
  app.get('/robots.txt', (req, res) => {
    const base = getRequestBaseUrl(req);
    const sitemapLine = base ? `\nSitemap: ${base}/sitemap.xml\n` : '\n';
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /api/${sitemapLine}`
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const base = getRequestBaseUrl(req);
    const urls = [
      `${base}/`,
      ...CATEGORIES.map((c) => `${base}/kategori/${c.slug}`),
      ...CATALOG_PRODUCTS.map((p) => `${base}/urun/${p.slug}`),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${u}</loc><changefreq>weekly</changefreq></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, catalogCount: CATALOG_PRODUCTS.length });
  });

  // Auth Endpoints
  app.post('/api/auth/register', (req, res) => {
    const {
      name,
      surname,
      email,
      phone,
      password,
      companyName = '',
      taxInfo = '',
      country = 'Türkiye',
      deliveryAddress = '',
      consentKvkk,
      consentMarketing = false,
    } = req.body || {};

    if (!name || !surname || !email || !phone || !password || typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Lütfen ad, soyad, e-posta, telefon ve en az 6 karakterli şifre alanlarını doldurun.' });
      return;
    }
    if (!consentKvkk) {
      res.status(400).json({ error: 'Hesap oluşturmak için KVKK Aydınlatma Metni onayı gereklidir.' });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const store = readStore();
    if (store.users.some((u) => u.email === cleanEmail)) {
      res.status(409).json({ error: 'Bu e-posta adresi ile kayıtlı bir hesap zaten mevcut.' });
      return;
    }

    const user: UserRecord = {
      id: crypto.randomUUID(),
      name: String(name).trim(),
      surname: String(surname).trim(),
      email: cleanEmail,
      phone: String(phone).trim(),
      passwordHash: hashPassword(password),
      companyName: String(companyName || '').trim(),
      taxInfo: String(taxInfo || '').trim(),
      country: String(country || 'Türkiye').trim(),
      deliveryAddress: String(deliveryAddress || '').trim(),
      addresses: deliveryAddress
        ? [
            {
              id: crypto.randomUUID(),
              label: 'Varsayılan Teslimat Adresi',
              address: String(deliveryAddress).trim(),
              city: '',
              country: String(country || 'Türkiye').trim(),
            },
          ]
        : [],
      consentKvkk: Boolean(consentKvkk),
      consentMarketing: Boolean(consentMarketing),
      verified: true,
      createdAt: new Date().toISOString(),
    };

    store.users.push(user);
    store.favorites[user.id] = [];
    writeStore(store);

    const token = signToken(user.id);
    res.status(201).json({ token, user: sanitizeUser(user) });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      res.status(400).json({ error: 'E-posta ve şifre gereklidir.' });
      return;
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const store = readStore();
    const user = store.users.find((u) => u.email === cleanEmail);
    if (!user || !verifyPassword(String(password), user.passwordHash)) {
      res.status(401).json({ error: 'E-posta adresi veya şifre hatalı.' });
      return;
    }
    const token = signToken(user.id);
    res.json({ token, user: sanitizeUser(user) });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const { email } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) {
      res.status(400).json({ error: 'Lütfen e-posta adresinizi girin.' });
      return;
    }
    const store = readStore();
    const user = store.users.find((u) => u.email === cleanEmail);
    if (!user) {
      res.json({
        message: 'Eğer bu e-posta adresine kayıtlı bir hesap varsa şifre sıfırlama kodu oluşturuldu.',
      });
      return;
    }
    const code = String(crypto.randomInt(100000, 999999));
    user.resetCode = code;
    user.resetExpiresAt = Date.now() + 15 * 60 * 1000;
    writeStore(store);
    notifyBusiness('Şifre Sıfırlama Kodu', `${cleanEmail} için kod: ${code}`);
    res.json({
      message: 'Eğer bu e-posta adresine kayıtlı bir hesap varsa şifre sıfırlama kodu oluşturuldu.',
    });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      res.status(400).json({ error: 'Mevcut şifre ve en az 6 karakterli yeni şifre gereklidir.' });
      return;
    }
    const store = readStore();
    const user = store.users.find((u) => u.id === req.userId);
    if (!user || !verifyPassword(String(currentPassword), user.passwordHash)) {
      res.status(401).json({ error: 'Mevcut şifreniz hatalı.' });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    writeStore(store);
    res.json({ message: 'Şifreniz başarıyla güncellendi.' });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const { email, code, newPassword } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !code || !newPassword || String(newPassword).length < 6) {
      res.status(400).json({ error: 'E-posta, doğrulama kodu ve en az 6 karakterli yeni şifre gereklidir.' });
      return;
    }
    const store = readStore();
    const user = store.users.find((u) => u.email === cleanEmail);
    if (!user || !user.resetCode || user.resetCode !== String(code).trim() || (user.resetExpiresAt || 0) < Date.now()) {
      res.status(400).json({ error: 'Doğrulama kodu geçersiz veya süresi dolmuş.' });
      return;
    }
    user.passwordHash = hashPassword(String(newPassword));
    delete user.resetCode;
    delete user.resetExpiresAt;
    writeStore(store);
    res.json({ message: 'Şifreniz başarıyla güncellendi. Yeni şifrenizle giriş yapabilirsiniz.' });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const store = readStore();
    const user = store.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  });

  app.put('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
    const store = readStore();
    const user = store.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
      return;
    }
    const { name, surname, phone, companyName, taxInfo, country, deliveryAddress, addresses, consentMarketing } =
      req.body || {};
    if (name) user.name = String(name).trim();
    if (surname) user.surname = String(surname).trim();
    if (phone) user.phone = String(phone).trim();
    if (typeof companyName === 'string') user.companyName = companyName.trim();
    if (typeof taxInfo === 'string') user.taxInfo = taxInfo.trim();
    if (typeof country === 'string') user.country = country.trim();
    if (typeof deliveryAddress === 'string') user.deliveryAddress = deliveryAddress.trim();
    if (Array.isArray(addresses)) {
      user.addresses = addresses.slice(0, 10).map((a) => ({
        id: String(a.id || crypto.randomUUID()),
        label: String(a.label || 'Adres').slice(0, 80),
        address: String(a.address || '').slice(0, 300),
        city: String(a.city || '').slice(0, 80),
        country: String(a.country || 'Türkiye').slice(0, 80),
      }));
    }
    if (typeof consentMarketing === 'boolean') user.consentMarketing = consentMarketing;
    writeStore(store);
    res.json({ user: sanitizeUser(user) });
  });

  // Customer Private Dashboard Data (strictly scoped to req.userId)
  app.get('/api/account/dashboard', requireAuth, (req: AuthedRequest, res) => {
    const store = readStore();
    const uid = req.userId!;
    const user = store.users.find((u) => u.id === uid);
    if (!user) {
      res.status(404).json({ error: 'Hesap bulunamadı.' });
      return;
    }
    res.json({
      user: sanitizeUser(user),
      favorites: store.favorites[uid] || [],
      depots: store.depots.filter((d) => d.userId === uid),
      packages: store.packages.filter((p) => p.userId === uid),
      quotes: store.quotes.filter((q) => q.userId === uid),
      sourcingRequests: store.sourcingRequests.filter((s) => s.userId === uid),
      sampleRequests: store.sampleRequests.filter((s) => s.userId === uid),
      orders: store.orders.filter((o) => o.userId === uid),
    });
  });

  // Favorites
  app.post('/api/favorites/toggle', requireAuth, (req: AuthedRequest, res) => {
    const { productId } = req.body || {};
    if (!productId || !CATALOG_PRODUCTS.some((p) => p.id === productId)) {
      res.status(400).json({ error: 'Geçersiz ürün.' });
      return;
    }
    const store = readStore();
    const uid = req.userId!;
    const current = new Set(store.favorites[uid] || []);
    if (current.has(productId)) {
      current.delete(productId);
    } else {
      current.add(productId);
    }
    store.favorites[uid] = Array.from(current);
    writeStore(store);
    res.json({ favorites: store.favorites[uid] });
  });

  // Equipment Depot (Ekipman Depom)
  app.post('/api/depots', requireAuth, (req: AuthedRequest, res) => {
    const { name, replenishmentFrequency = 'every_3_months', customDays, items = [] } = req.body || {};
    if (!name || !String(name).trim()) {
      res.status(400).json({ error: 'Depo adı gereklidir.' });
      return;
    }
    const store = readStore();
    const freq = (['monthly', 'every_2_months', 'every_3_months', 'every_6_months', 'yearly', 'custom'].includes(
      replenishmentFrequency
    )
      ? replenishmentFrequency
      : 'every_3_months') as ReplenishmentFrequency;

    const depot: DepotRecord = {
      id: crypto.randomUUID(),
      userId: req.userId!,
      name: String(name).trim().slice(0, 120),
      replenishmentFrequency: freq,
      customDays: freq === 'custom' ? Math.max(7, Number(customDays) || 45) : undefined,
      nextReminderDate: computeNextReminderDate(freq, customDays),
      items: Array.isArray(items)
        ? items
            .filter((i) => i && CATALOG_PRODUCTS.some((p) => p.id === i.productId))
            .map((i) => ({
              productId: String(i.productId),
              quantity: Math.max(1, Number(i.quantity) || 1),
              color: typeof i.color === 'string' ? i.color : undefined,
              customLogo: Boolean(i.customLogo),
            }))
        : [],
      updatedAt: new Date().toISOString(),
    };
    store.depots.unshift(depot);
    writeStore(store);
    res.status(201).json({ depot });
  });

  app.put('/api/depots/:id', requireAuth, (req: AuthedRequest, res) => {
    const store = readStore();
    const depot = store.depots.find((d) => d.id === req.params.id && d.userId === req.userId);
    if (!depot) {
      res.status(404).json({ error: 'Ekipman deposu bulunamadı.' });
      return;
    }
    const { name, replenishmentFrequency, customDays, items } = req.body || {};
    if (typeof name === 'string' && name.trim()) depot.name = name.trim().slice(0, 120);
    if (
      typeof replenishmentFrequency === 'string' &&
      ['monthly', 'every_2_months', 'every_3_months', 'every_6_months', 'yearly', 'custom'].includes(
        replenishmentFrequency
      )
    ) {
      depot.replenishmentFrequency = replenishmentFrequency as ReplenishmentFrequency;
      depot.customDays = depot.replenishmentFrequency === 'custom' ? Math.max(7, Number(customDays) || 45) : undefined;
      depot.nextReminderDate = computeNextReminderDate(depot.replenishmentFrequency, depot.customDays);
    }
    if (Array.isArray(items)) {
      depot.items = items
        .filter((i) => i && CATALOG_PRODUCTS.some((p) => p.id === i.productId))
        .map((i) => ({
          productId: String(i.productId),
          quantity: Math.max(1, Number(i.quantity) || 1),
          color: typeof i.color === 'string' ? i.color : undefined,
          customLogo: Boolean(i.customLogo),
        }));
    }
    depot.updatedAt = new Date().toISOString();
    writeStore(store);
    res.json({ depot });
  });

  app.post('/api/depots/:id/duplicate', requireAuth, (req: AuthedRequest, res) => {
    const store = readStore();
    const original = store.depots.find((d) => d.id === req.params.id && d.userId === req.userId);
    if (!original) {
      res.status(404).json({ error: 'Ekipman deposu bulunamadı.' });
      return;
    }
    const copy: DepotRecord = {
      ...structuredClone(original),
      id: crypto.randomUUID(),
      name: `${original.name} (Kopya)`,
      updatedAt: new Date().toISOString(),
    };
    store.depots.unshift(copy);
    writeStore(store);
    res.status(201).json({ depot: copy });
  });

  app.delete('/api/depots/:id', requireAuth, (req: AuthedRequest, res) => {
    const store = readStore();
    const idx = store.depots.findIndex((d) => d.id === req.params.id && d.userId === req.userId);
    if (idx === -1) {
      res.status(404).json({ error: 'Ekipman deposu bulunamadı.' });
      return;
    }
    store.depots.splice(idx, 1);
    writeStore(store);
    res.json({ ok: true });
  });

  // Saved Packages (Paketlerim)
  app.post('/api/packages', requireAuth, (req: AuthedRequest, res) => {
    const { name, notes = '', items = [] } = req.body || {};
    if (!name || !String(name).trim() || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Paket adı ve en az bir ürün gereklidir.' });
      return;
    }
    const store = readStore();
    const pkg: PackageRecord = {
      id: crypto.randomUUID(),
      userId: req.userId!,
      name: String(name).trim().slice(0, 120),
      notes: String(notes || '').slice(0, 500),
      items: items
        .filter((i) => i && CATALOG_PRODUCTS.some((p) => p.id === i.productId))
        .map((i) => ({
          productId: String(i.productId),
          quantity: Math.max(1, Number(i.quantity) || 1),
          color: typeof i.color === 'string' ? i.color : undefined,
          customLogo: Boolean(i.customLogo),
        })),
      createdAt: new Date().toISOString(),
    };
    store.packages.unshift(pkg);
    writeStore(store);
    res.status(201).json({ pkg });
  });

  app.put('/api/packages/:id', requireAuth, (req: AuthedRequest, res) => {
    const store = readStore();
    const pkg = store.packages.find((p) => p.id === req.params.id && p.userId === req.userId);
    if (!pkg) {
      res.status(404).json({ error: 'Paket bulunamadı.' });
      return;
    }
    const { name, notes, items } = req.body || {};
    if (typeof name === 'string' && name.trim()) pkg.name = name.trim().slice(0, 120);
    if (typeof notes === 'string') pkg.notes = notes.slice(0, 500);
    if (Array.isArray(items)) {
      pkg.items = items
        .filter((i) => i && CATALOG_PRODUCTS.some((p) => p.id === i.productId))
        .map((i) => ({
          productId: String(i.productId),
          quantity: Math.max(1, Number(i.quantity) || 1),
          color: typeof i.color === 'string' ? i.color : undefined,
          customLogo: Boolean(i.customLogo),
        }));
    }
    writeStore(store);
    res.json({ pkg });
  });

  app.post('/api/packages/:id/duplicate', requireAuth, (req: AuthedRequest, res) => {
    const store = readStore();
    const pkg = store.packages.find((p) => p.id === req.params.id && p.userId === req.userId);
    if (!pkg) {
      res.status(404).json({ error: 'Paket bulunamadı.' });
      return;
    }
    const copy: PackageRecord = {
      ...structuredClone(pkg),
      id: crypto.randomUUID(),
      name: `${pkg.name} (Kopya)`,
      createdAt: new Date().toISOString(),
    };
    store.packages.unshift(copy);
    writeStore(store);
    res.status(201).json({ pkg: copy });
  });

  app.delete('/api/packages/:id', requireAuth, (req: AuthedRequest, res) => {
    const store = readStore();
    const idx = store.packages.findIndex((p) => p.id === req.params.id && p.userId === req.userId);
    if (idx === -1) {
      res.status(404).json({ error: 'Paket bulunamadı.' });
      return;
    }
    store.packages.splice(idx, 1);
    writeStore(store);
    res.json({ ok: true });
  });

  // Corporate & Package Quotes
  app.post('/api/quotes', (req: AuthedRequest, res) => {
    const {
      name,
      company = '',
      phone,
      email,
      items = [],
      logoRequested = false,
      customizationNotes = '',
      deliveryCountry = 'Türkiye',
      notes = '',
      requestType = 'Kurumsal',
    } = req.body || {};

    if (!name || !phone || !email || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Ad, telefon, e-posta ve en az bir ürün bilgisi gereklidir.' });
      return;
    }

    const normalizedType: QuoteRecord['requestType'] =
      requestType === 'Paket' || requestType === 'Bireysel' ? requestType : 'Kurumsal';

    const store = readStore();
    const referenceCode = `YMT-TKL-${Date.now().toString().slice(-6)}`;
    const quote: QuoteRecord = {
      id: crypto.randomUUID(),
      referenceCode,
      userId: req.userId || null,
      name: String(name).trim().slice(0, 120),
      company: String(company || '').trim().slice(0, 120),
      phone: String(phone).trim().slice(0, 40),
      email: String(email).trim().slice(0, 120),
      items: items.slice(0, 45).map((i) => ({
        productId: String(i.productId || ''),
        productName: String(i.productName || ''),
        quantity: Math.max(1, Number(i.quantity) || 1),
        color: typeof i.color === 'string' ? i.color : undefined,
        logo: Boolean(i.logo),
        customization: typeof i.customization === 'string' ? i.customization.slice(0, 200) : undefined,
      })),
      logoRequested: Boolean(logoRequested),
      customizationNotes: String(customizationNotes || '').slice(0, 600),
      deliveryCountry: String(deliveryCountry || 'Türkiye').slice(0, 80),
      notes: String(notes || '').slice(0, 1000),
      requestType: normalizedType,
      status: 'Talep Alındı',
      createdAt: new Date().toISOString(),
    };

    store.quotes.unshift(quote);
    writeStore(store);

    notifyBusiness('Yeni Teklif Talebi', `${referenceCode} | ${quote.name} (${quote.company || 'Bireysel'}) | ${quote.items.length} kalem`);

    res.status(201).json({
      quote,
      acknowledgement: `Teklif talebiniz (${referenceCode}) alındı. Talebiniz incelenip size e-posta veya WhatsApp üzerinden dönüş yapılacaktır.`,
    });
  });

  // Product Sourcing ("Aradığın Ürünü Bulalım")
  app.post('/api/sourcing', (req: AuthedRequest, res) => {
    const {
      productName,
      photoDataUrl,
      productLink = '',
      quantity = '',
      color = '',
      size = '',
      brand = '',
      logoRequested = false,
      targetPrice = '',
      deliveryCountry = 'Türkiye',
      notes = '',
      contactEmail = '',
      contactPhone = '',
    } = req.body || {};

    if (!productName || !String(productName).trim() || (!contactEmail && !contactPhone)) {
      res.status(400).json({ error: 'Ürün adı ve en az bir iletişim bilgisi (e-posta veya telefon) gereklidir.' });
      return;
    }

    const store = readStore();
    const referenceCode = `YMT-URN-${Date.now().toString().slice(-6)}`;
    const record: SourcingRecord = {
      id: crypto.randomUUID(),
      referenceCode,
      userId: req.userId || null,
      productName: String(productName).trim().slice(0, 160),
      photoDataUrl: safeImageDataUrl(photoDataUrl),
      productLink: safeHttpUrl(productLink),
      quantity: String(quantity || '').slice(0, 60),
      color: String(color || '').slice(0, 60),
      size: String(size || '').slice(0, 80),
      brand: String(brand || '').slice(0, 80),
      logoRequested: Boolean(logoRequested),
      targetPrice: String(targetPrice || '').slice(0, 60),
      deliveryCountry: String(deliveryCountry || 'Türkiye').slice(0, 80),
      notes: String(notes || '').slice(0, 1000),
      contactEmail: String(contactEmail || '').trim().slice(0, 120),
      contactPhone: String(contactPhone || '').trim().slice(0, 40),
      status: 'Talep Alındı',
      createdAt: new Date().toISOString(),
    };

    store.sourcingRequests.unshift(record);
    writeStore(store);

    notifyBusiness('Yeni Ürün Tedarik Talebi', `${referenceCode} · ${record.productName} · Adet: ${record.quantity || '-'}`);

    res.status(201).json({
      sourcingRequest: record,
      acknowledgement: `Ürün araştırma talebiniz (${referenceCode}) kaydedildi. Tedarik seçenekleri değerlendirildikten sonra e-posta veya WhatsApp üzerinden bilgilendirme yapılacaktır.`,
    });
  });

  // Sample Request (Numune Talebi)
  app.post('/api/samples', requireAuth, (req: AuthedRequest, res) => {
    const { productId, company = '', deliveryAddress, notes = '' } = req.body || {};
    const product = CATALOG_PRODUCTS.find((p) => p.id === productId);
    if (!product || !deliveryAddress) {
      res.status(400).json({ error: 'Ürün ve teslimat adresi gereklidir.' });
      return;
    }
    const store = readStore();
    const sample: SampleRecord = {
      id: crypto.randomUUID(),
      referenceCode: `YMT-NMN-${Date.now().toString().slice(-6)}`,
      userId: req.userId!,
      productId: product.id,
      productName: product.name,
      company: String(company || '').slice(0, 120),
      deliveryAddress: String(deliveryAddress).slice(0, 300),
      notes: String(notes || '').slice(0, 500),
      status: 'Talep Alındı',
      createdAt: new Date().toISOString(),
    };
    store.sampleRequests.unshift(sample);
    writeStore(store);
    notifyBusiness('Yeni Numune Talebi', `${sample.referenceCode} · ${product.name}`);
    res.status(201).json({ sample });
  });

  // Genuine Customer Reviews (Empty until authentic user submissions)
  app.get('/api/reviews/:productId', (req, res) => {
    const store = readStore();
    const reviews = store.reviews.filter((r) => r.productId === req.params.productId);
    res.json({ reviews });
  });

  app.post('/api/reviews/:productId', requireAuth, (req: AuthedRequest, res) => {
    const product = CATALOG_PRODUCTS.find((p) => p.id === req.params.productId);
    if (!product) {
      res.status(404).json({ error: 'Ürün bulunamadı.' });
      return;
    }
    const { rating, comment, photoUrl } = req.body || {};
    const numRating = Math.max(1, Math.min(5, Math.round(Number(rating) || 0)));
    if (!numRating || !comment || !String(comment).trim()) {
      res.status(400).json({ error: 'Puan ve yorum metni gereklidir.' });
      return;
    }
    const store = readStore();
    const user = store.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(401).json({ error: 'Kullanıcı bulunamadı.' });
      return;
    }
    const hasOrder = store.orders.some(
      (o) => o.userId === user.id && o.items.some((i) => i.productId === product.id)
    );
    const review: ReviewRecord = {
      id: crypto.randomUUID(),
      productId: product.id,
      userId: user.id,
      authorName: `${user.name} ${user.surname.charAt(0)}.`,
      rating: numRating,
      comment: String(comment).trim().slice(0, 800),
      photoUrl: safeImageDataUrl(photoUrl),
      verifiedPurchase: hasOrder,
      createdAt: new Date().toISOString(),
    };
    store.reviews.unshift(review);
    writeStore(store);
    res.status(201).json({ review });
  });

function buildVerifiedPlixieFallback(userMessage: string): string {
  const q = userMessage.toLocaleLowerCase('tr-TR').trim();
  const tokens = q
    .replace(/[?!.,;:()]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  const asksUnverifiedMetric =
    /(fiyat|ücret|kaç\s*tl|kaç\s*lira|stok|teslim|kaç\s*gün|süre|kapasite|minimum|moq|iskonto|indirim)/i.test(
      q
    );

  // Score products from the verified 42-item catalog
  const scored = CATALOG_PRODUCTS.map((p) => {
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

    let score = 0;
    for (const tok of tokens) {
      if (p.name.toLocaleLowerCase('tr-TR').includes(tok)) score += 4;
      else if (hay.includes(tok)) score += 1.5;
    }
    if (q.includes('pilates') && p.category === 'pilates-matlari-ve-ekipmanlari') score += 2;
    if (q.includes('yoga') && p.category === 'yoga-matlari') score += 1.5;
    if ((q.includes('bant') || q.includes('glute')) && p.category === 'direnc-bantlari') score += 2;
    if ((q.includes('masaj') || q.includes('rulo') || q.includes('topu')) && p.category === 'masaj-ve-recovery') score += 2;
    if ((q.includes('dambıl') || q.includes('ağırlık') || q.includes('denge')) && p.category === 'agirlik-ve-denge') score += 2;
    if ((q.includes('çanta') || q.includes('kemer') || q.includes('çorap')) && p.category === 'tasima-ve-aksesuar') score += 2;
    return { product: p, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const topMatches = scored.slice(0, 3).map((x) => x.product);
  const parts: string[] = [];

  if (asksUnverifiedMetric) {
    parts.push(
      'Bu bilgi için teklif ekibimizden doğrulama alabilirim. Üst sağdaki "Teklif Talebi" formunu doldurarak ürün ve adet detaylarınızı iletebilirsiniz.'
    );
  }

  if (
    /(katalog\s*dışı|bulabilir|reformer|cadillac|var\s*mı\s*acaba|ekstra\s*ürün)/i.test(q) &&
    topMatches.length === 0
  ) {
    parts.push(
      'Aradığınız ürün resmi kataloğumuzda yer almıyorsa, sayfadaki "Aradığınız Ürünü Bulalım" talep formunu kullanarak ürün adını, görselini veya bağlantısını paylaşabilirsiniz; ekibimiz sizin için tedarik seçeneklerini araştıracaktır.'
    );
  }

  if (/(otel|stüdyo|spa|kurumsal|toplu|toptan|özel\s*logo|özel\s*üretim|paket)/i.test(q)) {
    const corpPicks =
      topMatches.length > 0
        ? topMatches
        : CATALOG_PRODUCTS.filter((p) =>
            ['ozel-logolu-yoga-mat', 'profesyonel-kaymaz-yoga-mat', 'pilates-ring', 'kumas-kalca-bandi'].includes(
              p.slug
            )
          );
    parts.push(
      `Stüdyo, otel, spa ve kurumsal projeleriniz için özel logo, özel üretim ve toplu tedarik çözümlerimiz mevcuttur. Kataloğumuzdan öne çıkan seçenekler:\n` +
        corpPicks
          .map((p) => {
            const specs = [p.material, p.thickness, p.dimensions].filter(Boolean).join(', ');
            return `- ${p.name} (/urun/${p.slug})${specs ? ` — ${specs}` : ''}`;
          })
          .join('\n') +
        `\n\nDilerseniz sayfadaki "Kendi Paketini Oluştur" alanından setinizi kurabilir veya buradaki "Teklif Talebi" butonundan talebinizi hemen iletebilirsiniz.`
    );
  } else if (topMatches.length > 0) {
    parts.push(
      `Resmi kataloğumuzdaki ilgili ürünler:\n` +
        topMatches
          .map((p) => {
            const specs = [p.material, p.thickness, p.dimensions].filter(Boolean).join(', ');
            const colors = p.colors.map((c) => c.name).join(', ');
            return `- ${p.name} (/urun/${p.slug})\n  ${p.description}${specs ? `\n  Özellikler: ${specs}` : ''}${colors ? `\n  Renkler: ${colors}` : ''}`;
          })
          .join('\n\n')
    );
  } else if (!asksUnverifiedMetric) {
    parts.push(
      'Yoga Mat Türkiye kataloğunda yoga matları (doğal taşlı, kaymaz kauçuk, TPE, PVC, NBR, mantar, süet, katlanabilir, özel logolu), pilates ekipmanları (pilates ring, mat, mini top, 55-75 cm top), direnç bantları, ağırlık-denge ve masaj-recovery ürünleri bulunmaktadır.\n\nKullanım alanınızı (stüdyo, otel veya bireysel) ya da aradığınız ürünü paylaşırsanız size uygun seçenekleri hemen listeleyebilirim. ✨'
    );
  }

  return parts.join('\n\n');
}

  // Multi-turn Plixie AI Assistant (Sanitized user/model alternation + fallback)
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { message, history = [], mode = 'standard' } = req.body || {};
      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Lütfen bir mesaj yazın.' });
        return;
      }

      if (!ai || !process.env.GEMINI_API_KEY) {
        res.json({
          reply: buildVerifiedPlixieFallback(message),
          model: 'catalog-verified',
          mode,
        });
        return;
      }

      const systemInstruction = `Sen YOGA MAT TÜRKİYE By Eda markasının ürün danışmanı Plixie'sin.
Görevin:
1. Yalnızca aşağıdaki resmi YOGA MAT TÜRKİYE kataloğundaki doğrulanmış ürünleri, malzemeleri, ölçüleri, renkleri ve kullanım alanlarını referans alarak stüdyolara, otellere, spa merkezlerine, kurumsal projelere ve bireysel kullanıcılara yardımcı olmak.
2. "B2B" veya "Yapay Zeka" ifadelerini ASLA kullanma. Bunun yerine "Kurumsal Tedarik Çözümleri", "Özel Üretim ve Özel Logo", "Toplu Tedarik Çözümleri" ve "Ürün Danışmanı" ifadelerini kullan.
3. Katalogda yer almayan fiyat, stok adedi, teslim süresi, üretim kapasitesi, sertifika veya referans bilgisi KESİNLİKLE uydurma. Katalogda olmayan veya teyit gerektiren bir sayı/fiyat sorulursa tam olarak şu cümleyi söyle: "Bu bilgi için teklif ekibimizden doğrulama alabilirim." ve kullanıcının penceredeki "Teklif Talebi" formunu doldurabileceğini belirt.
4. Müşteri katalogda olmayan bir ürün arıyorsa, "Aradığınız Ürünü Bulalım" talep formu üzerinden ürün adı, görseli veya linki paylaşabileceğini ve ekibimizin araştırma yapacağını anlat.
5. Kısa, nazik, Türkçe ve çözüm odaklı yanıt ver; uygun ürünleri (/urun/slug) öner.

RESMİ KATALOG ÜRÜNLERİ (${CATALOG_PRODUCTS.length} Ürün):
${CATALOG_SUMMARY_FOR_AI}`;

      const rawHistory = Array.isArray(history)
        ? history
            .filter(
              (h) =>
                h &&
                (h.role === 'user' || h.role === 'model') &&
                typeof h.text === 'string' &&
                h.text.trim().length > 0
            )
            .slice(-16)
        : [];

      // Gemini chats API strictly requires history to begin with 'user' and alternate 'user' / 'model'
      const cleanHistory: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];
      for (const item of rawHistory) {
        const text = item.text.trim();
        if (cleanHistory.length === 0 && item.role !== 'user') {
          continue;
        }
        const prev = cleanHistory[cleanHistory.length - 1];
        if (prev && prev.role === item.role) {
          prev.parts[0].text += `\n${text}`;
        } else {
          cleanHistory.push({ role: item.role, parts: [{ text }] });
        }
      }
      if (cleanHistory.length > 0 && cleanHistory[cleanHistory.length - 1].role === 'user') {
        cleanHistory.pop();
      }

      const selectedModel =
        mode === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

      const callModel = async (modelName: string, useThinking: boolean) => {
        const config: Record<string, unknown> = { systemInstruction };
        if (useThinking) {
          config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
        }
        const chat = ai.chats.create({
          model: modelName,
          config,
          history: cleanHistory,
        });
        return chat.sendMessage({ message: message.trim() });
      };

      try {
        let result;
        let usedModel = selectedModel;
        try {
          result = await callModel(selectedModel, mode === 'deep');
        } catch (primaryErr) {
          if (selectedModel !== 'gemini-3.1-flash-lite') {
            usedModel = 'gemini-3.1-flash-lite';
            result = await callModel(usedModel, false);
          } else {
            throw primaryErr;
          }
        }
        const reply = result.text || buildVerifiedPlixieFallback(message);
        res.json({ reply, model: usedModel, mode });
      } catch (apiErr) {
        console.warn('Gemini fallback activated:', apiErr instanceof Error ? apiErr.message : apiErr);
        res.json({
          reply: buildVerifiedPlixieFallback(message),
          model: 'catalog-verified',
          mode,
        });
      }
    } catch (err: unknown) {
      console.error('Plixie chat handler error:', err);
      res.status(500).json({
        error: 'Mesaj işlenirken beklenmeyen bir hata oluştu.',
      });
    }
  });

  // Vite dev middleware or static dist serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Yoga Mat Türkiye server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
