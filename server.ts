import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { CATALOG_PRODUCTS, CATEGORIES } from './src/data/catalog.ts';
import { JOURNAL_ARTICLES } from './src/data/journal.ts';
import {
  buildPlixieSystemInstruction,
  buildVerifiedPlixieReply,
} from './src/utils/plixieAdvisor.ts';
import {
  getMissingEmailEnvVars,
  sendQuoteEmailNotification,
  validateLogoAttachment,
} from './src/server/quoteEmailService.ts';
import { buildRobotsTxt, buildSitemapXml } from './src/server/seoFiles.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const QUOTE_LOGOS_DIR = path.join(DATA_DIR, 'quote-logos');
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

interface QuoteLogoMeta {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  token: string;
  storedFileName: string;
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
  customProductionRequested?: boolean;
  logoAttachment?: QuoteLogoMeta | null;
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

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));
  app.use(extractAuth);

  const getRequestBaseUrl = (req: express.Request): string => {
    const envUrl = (process.env.APP_URL || '').trim();
    if (envUrl && envUrl !== 'MY_APP_URL') {
      return envUrl.replace(/\/$/, '');
    }
    const host = req.get('host');
    return host ? `${req.protocol}://${host}` : '';
  };

  // SEO Infrastructure: canonical robots.txt & dynamic sitemap.xml
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain; charset=utf-8').send(buildRobotsTxt());
  });

  app.get('/sitemap.xml', (_req, res) => {
    res.type('application/xml; charset=utf-8').send(buildSitemapXml());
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

  // Serve uploaded quote logos securely by random token
  app.get('/api/quotes/logos/:token', (req, res) => {
    const token = String(req.params.token || '').trim();
    if (!/^[a-f0-9]{32}$/i.test(token)) {
      res.status(404).json({ error: 'Logo dosyası bulunamadı.' });
      return;
    }
    const store = readStore();
    const quote = store.quotes.find((q) => q.logoAttachment?.token === token);
    const meta = quote?.logoAttachment;
    if (!meta || !meta.storedFileName) {
      res.status(404).json({ error: 'Logo dosyası bulunamadı.' });
      return;
    }
    const resolved = path.resolve(QUOTE_LOGOS_DIR, meta.storedFileName);
    if (!resolved.startsWith(QUOTE_LOGOS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Logo dosyası bulunamadı.' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (meta.mimeType === 'image/svg+xml') {
      res.setHeader('Content-Security-Policy', 'sandbox');
    }
    res.setHeader('Content-Type', meta.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${meta.fileName.replace(/"/g, '')}"`);
    res.sendFile(resolved);
  });

  // Corporate & Package Quotes
  app.post('/api/quotes', async (req: AuthedRequest, res) => {
    try {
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
      } = req.body || {};

      const cleanName = typeof name === 'string' ? name.trim().slice(0, 120) : '';
      const cleanPhone = typeof phone === 'string' ? phone.trim().slice(0, 40) : '';
      const cleanEmail = typeof email === 'string' ? email.trim().slice(0, 120) : '';

      if (!cleanName || !cleanPhone || !cleanEmail || !Array.isArray(items) || items.length === 0) {
        res.status(400).json({ error: 'Ad soyad, telefon, e-posta ve en az bir ürün bilgisi gereklidir.' });
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        res.status(400).json({ error: 'Lütfen geçerli bir e-posta adresi girin.' });
        return;
      }

      const logoValidation = validateLogoAttachment(logoAttachment);
      if (!logoValidation.ok) {
        res.status(400).json({ error: logoValidation.error || 'Logo dosyası doğrulanamadı.' });
        return;
      }

      const normalizedType: QuoteRecord['requestType'] =
        requestType === 'Paket' || requestType === 'Bireysel' ? requestType : 'Kurumsal';

      const store = readStore();
      const referenceCode = `YMT-TKL-${Date.now().toString().slice(-6)}`;

      let savedLogoMeta: QuoteLogoMeta | null = null;
      let logoDownloadUrl: string | null = null;

      if (logoValidation.attachment) {
        const token = crypto.randomBytes(16).toString('hex');
        const storedFileName = `${token}${logoValidation.attachment.extension}`;
        fs.mkdirSync(QUOTE_LOGOS_DIR, { recursive: true });
        const destPath = path.resolve(QUOTE_LOGOS_DIR, storedFileName);
        if (!destPath.startsWith(QUOTE_LOGOS_DIR + path.sep)) {
          res.status(500).json({ error: 'Talebiniz şu anda gönderilemedi. Lütfen birkaç dakika sonra tekrar deneyin.' });
          return;
        }
        fs.writeFileSync(destPath, logoValidation.attachment.buffer);
        savedLogoMeta = {
          fileName: logoValidation.attachment.safeFileName,
          mimeType: logoValidation.attachment.mimeType,
          sizeBytes: logoValidation.attachment.sizeBytes,
          token,
          storedFileName,
        };
        const baseUrl = getRequestBaseUrl(req);
        logoDownloadUrl = baseUrl
          ? `${baseUrl}/api/quotes/logos/${token}`
          : `/api/quotes/logos/${token}`;
      }

      const cleanItems = items.slice(0, 45).map((i) => ({
        productId: String(i.productId || ''),
        productName: String(i.productName || ''),
        quantity: Math.max(1, Number(i.quantity) || 1),
        color: typeof i.color === 'string' ? i.color : undefined,
        logo: Boolean(i.logo),
        customization: typeof i.customization === 'string' ? i.customization.slice(0, 200) : undefined,
      }));

      const effectiveCustomLogo = Boolean(logoRequested || savedLogoMeta);
      const effectiveCustomProd = Boolean(
        customProductionRequested ||
          String(customizationNotes || '').trim() ||
          cleanItems.some((i) => Boolean(i.customization))
      );

      const quote: QuoteRecord = {
        id: crypto.randomUUID(),
        referenceCode,
        userId: req.userId || null,
        name: cleanName,
        company: String(company || '').trim().slice(0, 120),
        phone: cleanPhone,
        email: cleanEmail,
        items: cleanItems,
        logoRequested: effectiveCustomLogo,
        customProductionRequested: effectiveCustomProd,
        logoAttachment: savedLogoMeta,
        customizationNotes: String(customizationNotes || '').slice(0, 600),
        deliveryCountry: String(deliveryCountry || 'Türkiye').slice(0, 80),
        notes: String(notes || '').slice(0, 1000),
        requestType: normalizedType,
        status: 'Talep Alındı',
        createdAt: new Date().toISOString(),
      };

      const delivery = await sendQuoteEmailNotification({
        referenceCode: quote.referenceCode,
        name: quote.name,
        company: quote.company,
        email: quote.email,
        phone: quote.phone,
        items: quote.items,
        logoRequested: quote.logoRequested,
        customProductionRequested: effectiveCustomProd,
        customizationNotes: quote.customizationNotes,
        deliveryCountry: quote.deliveryCountry,
        notes: quote.notes,
        requestType: quote.requestType,
        createdAt: quote.createdAt,
        logoAttachment: logoValidation.attachment,
        logoDownloadUrl,
      });

      if (!delivery.delivered && delivery.channel !== 'none') {
        console.error('[QUOTE DELIVERY FAILED]', referenceCode, delivery.channel, delivery.error);
        res.status(502).json({
          error: 'Talebiniz şu anda gönderilemedi. Lütfen birkaç dakika sonra tekrar deneyin.',
        });
        return;
      }

      store.quotes.unshift(quote);
      writeStore(store);

      const missingEnv = getMissingEmailEnvVars();
      if (!delivery.delivered && missingEnv.length > 0) {
        console.warn(
          `[QUOTE SAVED WITHOUT LIVE EMAIL DISPATCH] Ref=${referenceCode} | Eksik ortam değişkenleri: ${missingEnv.join(', ')}`
        );
      }

      res.status(201).json({
        quote: {
          ...quote,
          logoAttachment: savedLogoMeta
            ? {
                fileName: savedLogoMeta.fileName,
                mimeType: savedLogoMeta.mimeType,
                sizeBytes: savedLogoMeta.sizeBytes,
              }
            : null,
        },
        acknowledgement: 'Teklif talebiniz başarıyla iletildi. En kısa sürede sizinle iletişime geçeceğiz.',
      });
    } catch (err) {
      console.error('[POST /api/quotes ERROR]', err);
      res.status(500).json({
        error: 'Talebiniz şu anda gönderilemedi. Lütfen birkaç dakika sonra tekrar deneyin.',
      });
    }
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

  // Multi-turn Plixie AI Assistant (Sanitized user/model alternation + verified catalog fallback)
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { message, history = [], mode = 'standard' } = req.body || {};
      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Lütfen bir mesaj yazın.' });
        return;
      }

      if (!ai || !process.env.GEMINI_API_KEY) {
        res.json({
          reply: buildVerifiedPlixieReply(message),
          model: 'catalog-verified',
          mode,
        });
        return;
      }

      const systemInstruction = buildPlixieSystemInstruction();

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
        const reply = result.text || buildVerifiedPlixieReply(message);
        res.json({ reply, model: usedModel, mode });
      } catch (apiErr) {
        console.warn('Gemini fallback activated:', apiErr instanceof Error ? apiErr.message : apiErr);
        res.json({
          reply: buildVerifiedPlixieReply(message),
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
    const isKnownSpaRoute = (reqPath: string): boolean => {
      const clean = reqPath.replace(/^\/(tr)(?:\/|$)/i, '/').replace(/\/+$/, '') || '/';
      if (clean === '/' || clean === '/rehber') return true;
      if (clean.startsWith('/urunler/') || clean.startsWith('/urun/')) {
        const slug = clean.replace(/^\/urunler?\//, '');
        return CATALOG_PRODUCTS.some((p) => p.slug === slug);
      }
      if (clean.startsWith('/kategori/')) {
        const slug = clean.replace('/kategori/', '');
        return CATEGORIES.some((c) => c.slug === slug);
      }
      if (clean.startsWith('/rehber/')) {
        const slug = clean.replace('/rehber/', '');
        return JOURNAL_ARTICLES.some((a) => a.slug === slug);
      }
      return false;
    };

    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (!isKnownSpaRoute(req.path)) {
        res.status(404);
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Yoga Mat Türkiye server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
