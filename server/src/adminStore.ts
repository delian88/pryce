import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { getPool, isPostgresActive } from './db.js';
import { hashPassword, verifyPassword } from './auth.js';
import { createLogger, describeError, maskEmail } from './logger.js';

const log = createLogger('AdminStore');

const AUTH_SECRET = process.env.AUTH_SECRET || 'pryce-maas-platform-jwt-secret-key-2026';

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  passwordHash: string;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface PackageRecord {
  id: string;
  slug: string;
  name: string;
  badge?: string;
  teamSize: string;
  tagline: string;
  weeklyPrice: number;
  monthlyPrice: number;
  annualPrice: number;
  currency: string;
  features: string[];
  isActive: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface SiteSettings {
  companyName: string;
  shortName: string;
  tagline: string;
  logoUrl: string;
  defaultCurrency: string;
  currencySymbol: string;
  heroBadgeLeft: string;
  heroBadgeRight: string;
  heroHeadlinePrefix: string;
  heroHeadlineSuffix: string;
  heroSubheadline: string;
  contactPhone: string;
  contactEmail: string;
  contactAddress: string;
  footerTagline: string;
}

export interface PaymentRecord {
  id: string;
  companyId: string | null;
  companyName: string;
  tier: string;
  billingCycle: 'weekly' | 'monthly' | 'annual';
  amount: number;
  currency: string;
  status: 'Paid' | 'Pending' | 'Failed' | 'Refunded';
  reference: string;
  method: string;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorType: 'admin' | 'company' | 'system';
  actorEmail: string;
  action: string;
  target: string;
  details: Record<string, unknown>;
  ipAddress?: string;
  createdAt: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  companyName: 'Pryce Intercontinental Services Ltd',
  shortName: 'Pryce',
  tagline: 'All-in-One Marketing, Sales & ShotoraAI Subscription Platform',
  logoUrl: '/assets/favicon-128x128.png',
  defaultCurrency: 'NGN',
  currencySymbol: '₦',
  heroBadgeLeft: 'Marketing-as-a-Service (MaaS)',
  heroBadgeRight: 'Powered by Integrated ShotoraAI',
  heroHeadlinePrefix: 'Your Entire Marketing, Sales &',
  heroHeadlineSuffix: '—In One Subscription',
  heroSubheadline:
    'Stop stitching together disconnected agencies, unvetted freelancers, and scattered software. Pryce equips your business with KYM-verified, brand-trained marketers, AI digital marketing & social media tools, CRM, inventory and commission management, plus integrated ShotoraAI omnichannel customer care under one predictable subscription.',
  contactPhone: '+1 (800) 582-7923',
  contactEmail: 'info@pryceintercontinental.com',
  contactAddress: 'Intercontinental Business Gateway, Prime Tower Suite 400',
  footerTagline:
    'Pryce Intercontinental Services Ltd — All-in-one marketing outsourcing, integrated B2B & B2C sales, KYM-vetted business development reps, commercial ERP tools, and ShotoraAI-integrated customer care.'
};

export const DEFAULT_PACKAGES: Omit<PackageRecord, 'updatedAt'>[] = [
  {
    id: 'pkg_growth',
    slug: 'growth',
    name: 'Pryce Growth',
    teamSize: '1 to 5 Vetted Marketers',
    tagline:
      'Launch structured B2B & B2C outreach without building an internal department. Ideal for SMEs, startups, and regional businesses.',
    weeklyPrice: 45000,
    monthlyPrice: 150000,
    annualPrice: 1530000,
    currency: 'NGN',
    features: [
      'KYM Background Checks & Digital Marketer ID',
      'Email Engine (up to 10,000/mo), E-Brochures & E-Flyers',
      'Full CRM, Commission Management & Sales Reports',
      'ShotoraAI Web Chat Widget (1,000 sessions/mo)'
    ],
    isActive: true,
    sortOrder: 1
  },
  {
    id: 'pkg_scale',
    slug: 'scale',
    name: 'Pryce Scale',
    badge: 'Most Popular',
    teamSize: '6 to 25 Vetted Marketers',
    tagline:
      'Full-funnel AI marketing, live inventory & product movement tracking, and omnichannel ShotoraAI voice & WhatsApp support.',
    weeklyPrice: 110000,
    monthlyPrice: 380000,
    annualPrice: 3876000,
    currency: 'NGN',
    features: [
      'Full KYM Dossier, Branded QR ID & Bi-weekly Coaching',
      'AI Digital Marketing Engine & 5 Social Channels',
      'Live Stock & Inventory, Product Movement & GPS Check-ins',
      'ShotoraAI Phone Number + WhatsApp API + Web Chat'
    ],
    isActive: true,
    sortOrder: 2
  },
  {
    id: 'pkg_enterprise',
    slug: 'enterprise',
    name: 'Pryce Enterprise',
    teamSize: '25+ Vetted Marketers',
    tagline:
      'High-volume omnichannel automation, multi-warehouse stock governance, and custom banking integrations.',
    weeklyPrice: 260000,
    monthlyPrice: 900000,
    annualPrice: 9180000,
    currency: 'NGN',
    features: [
      'Multi-region Headhunting, Enhanced KYM & Pryce Academy',
      'Unlimited Email + Dedicated IP & Unlimited Social Listening',
      'Multi-Warehouse ERP, Split-Settlement & Executive BI',
      'Multiple Regional Phone Numbers & Multi-Brand WhatsApp AI'
    ],
    isActive: true,
    sortOrder: 3
  },
  {
    id: 'pkg_spark',
    slug: 'spark',
    name: 'Pryce Digital — Spark',
    badge: 'Phase 1 Digital',
    teamSize: 'Micro Business (< ₦1m/mo)',
    tagline:
      'Done-for-you social posts, WhatsApp order replies, and lead capture with zero jargon for solo founders & shops.',
    weeklyPrice: 25000,
    monthlyPrice: 85000,
    annualPrice: 867000,
    currency: 'NGN',
    features: [
      '12 Branded Social Posts / Month + AI Content Studio',
      'ShotoraAI WhatsApp & Web Chat Lead Capture',
      'Prepaid Ad Wallet (Meta Ads at cost) + Pryce CRM',
      '1,000 Email & DND-Filtered SMS Allowance'
    ],
    isActive: true,
    sortOrder: 4
  },
  {
    id: 'pkg_boost',
    slug: 'boost',
    name: 'Pryce Digital — Boost',
    badge: 'SME Favourite',
    teamSize: 'Growing SME (₦1m–₦15m/mo)',
    tagline:
      'Meta & Google Ads, automated WhatsApp & email follow-up, landing pages, and live Cost-Per-Lead dashboard.',
    weeklyPrice: 45000,
    monthlyPrice: 150000,
    annualPrice: 1530000,
    currency: 'NGN',
    features: [
      'Meta + Google Ads Management (Prepaid Ad Wallet)',
      '20 Social Posts + Conversion Landing Page + SEO Basics',
      'ShotoraAI WhatsApp Qualification + 5,000 Email/SMS Credits',
      '3-Month Minimum · 5% Quarterly / 15% Annual Discount'
    ],
    isActive: true,
    sortOrder: 5
  },
  {
    id: 'pkg_surge',
    slug: 'surge',
    name: 'Pryce Digital — Surge',
    badge: 'High Velocity',
    teamSize: 'Scaling Brand (₦15m–₦50m/mo)',
    tagline:
      'Full-funnel digital acquisition with Creator UGC, Pryce Reach B2B outreach, SEO, and IgniteERP revenue sync.',
    weeklyPrice: 82000,
    monthlyPrice: 280000,
    annualPrice: 2856000,
    currency: 'NGN',
    features: [
      'Meta, Google, TikTok & LinkedIn Ads + Creator UGC Briefs',
      'Pryce Reach B2B Outreach (Email + ShotoraAI Call + SMS)',
      'IgniteERP Lead & Invoice Sync + Revenue Attribution',
      'Dedicated Strategist Review Desk & Monthly Board PDF'
    ],
    isActive: true,
    sortOrder: 6
  },
  {
    id: 'pkg_command',
    slug: 'command',
    name: 'Pryce Digital — Command',
    badge: 'Multi-Brand',
    teamSize: 'National / Multi-City Brand',
    tagline:
      'Multi-brand workspaces, Pryce Loyalty token engine, Phase 2 Outdoor & Broadcast priority buyer desk, and BI API.',
    weeklyPrice: 160000,
    monthlyPrice: 550000,
    annualPrice: 5610000,
    currency: 'NGN',
    features: [
      'Multi-Brand Workspaces + Full Omnichannel Paid & Organic',
      'Pryce Loyalty White-Label Token Engine + Receipt AI',
      'Priority Phase 2 Billboard/Radio/TV Configurator Desk',
      'Outbound Reporting API + Dedicated Uverus Banking Rail'
    ],
    isActive: true,
    sortOrder: 7
  }
];

export function createAdminToken(adminId: string, email: string): string {
  const payload = {
    sub: adminId,
    email,
    role: 'admin',
    iat: Date.now(),
    persistent: true
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${signature}`;
}

export function verifyAdminToken(token: string): { sub: string; email: string } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payloadB64, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', AUTH_SECRET)
      .update(payloadB64)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
    if (payload.role !== 'admin' || !payload.sub) {
      return null;
    }
    // Admin session stays active until explicit logout
    return { sub: payload.sub, email: payload.email };
  } catch {
    return null;
  }
}

export class AdminStore {
  private adminFile: string;
  private packagesFile: string;
  private settingsFile: string;
  private paymentsFile: string;
  private auditFile: string;

  constructor(dataDir: string) {
    this.adminFile = path.join(dataDir, 'admin_users.json');
    this.packagesFile = path.join(dataDir, 'packages.json');
    this.settingsFile = path.join(dataDir, 'site_settings.json');
    this.paymentsFile = path.join(dataDir, 'payments.json');
    this.auditFile = path.join(dataDir, 'audit_logs.json');
  }

  private readJson<T>(filePath: string, fallback: T): T {
    try {
      if (!fs.existsSync(filePath)) return fallback;
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    } catch {
      return fallback;
    }
  }

  private writeJson(filePath: string, data: unknown): void {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  }

  async bootstrapDefaults(): Promise<void> {
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@gopryce.com').trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'PryceAdmin2026!';
    const adminName = process.env.ADMIN_NAME || 'Pryce Super Admin';
    const nowIso = new Date().toISOString();

    log.info(`Bootstrapping defaults (storage: ${isPostgresActive() ? 'PostgreSQL' : 'JSON files at ' + path.dirname(this.adminFile)})`, {
      adminEmail: maskEmail(adminEmail),
      ADMIN_EMAIL: process.env.ADMIN_EMAIL ? 'set' : 'unset (using default)',
      ADMIN_PASSWORD: process.env.ADMIN_PASSWORD ? 'set' : 'unset (using default)',
      ADMIN_NAME: process.env.ADMIN_NAME ? 'set' : 'unset (using default)'
    });
    if (!process.env.ADMIN_PASSWORD) {
      log.warn('ADMIN_PASSWORD is not set; the default password from the source code will be used for a newly created admin.');
    }

    if (isPostgresActive()) {
      const pool = getPool()!;
      try {
        const adminRes = await pool.query('SELECT id, email, created_at FROM admin_users WHERE email = $1', [adminEmail]);
        if (adminRes.rows.length === 0) {
          const rootRes = await pool.query('SELECT email FROM admin_users WHERE id = $1', ['adm_root']);
          if (rootRes.rows.length > 0) {
            log.error(
              `Cannot create admin ${maskEmail(adminEmail)}: an admin with id 'adm_root' already exists for ${maskEmail(rootRes.rows[0].email)}. ` +
                'ADMIN_EMAIL changed after the first startup; log in with the original email or update the admin_users row.'
            );
          } else {
            await pool.query(
              `INSERT INTO admin_users (id, name, email, role, password_hash, created_at)
               VALUES ($1, $2, $3, 'super_admin', $4, $5)`,
              [`adm_root`, adminName, adminEmail, hashPassword(adminPassword), nowIso]
            );
            log.info(`Created super admin ${maskEmail(adminEmail)} in admin_users`);
          }
        } else {
          log.info(
            `Super admin ${maskEmail(adminEmail)} already exists (id ${adminRes.rows[0].id}, created ${new Date(adminRes.rows[0].created_at).toISOString()}); ` +
              'password NOT updated from ADMIN_PASSWORD.'
          );
        }
        const count = await pool.query('SELECT COUNT(*)::int AS cnt FROM admin_users');
        log.debug(`admin_users row count: ${count.rows[0].cnt}`);
      } catch (err) {
        log.error('Failed to bootstrap super admin in PostgreSQL', describeError(err));
        throw err;
      }

      const pkgRes = await pool.query('SELECT COUNT(*)::int AS cnt FROM subscription_packages');
      log.info(
        (pkgRes.rows[0]?.cnt || 0) === 0
          ? `Seeding ${DEFAULT_PACKAGES.length} default subscription packages`
          : `subscription_packages already has ${pkgRes.rows[0].cnt} rows; not seeding`
      );
      if ((pkgRes.rows[0]?.cnt || 0) === 0) {
        for (const p of DEFAULT_PACKAGES) {
          await pool.query(
            `INSERT INTO subscription_packages
             (id, slug, name, badge, team_size, tagline, weekly_price, monthly_price, annual_price, currency, features, is_active, sort_order, updated_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
             ON CONFLICT (slug) DO NOTHING`,
            [
              p.id,
              p.slug,
              p.name,
              p.badge || null,
              p.teamSize,
              p.tagline,
              p.weeklyPrice,
              p.monthlyPrice,
              p.annualPrice,
              p.currency,
              JSON.stringify(p.features),
              p.isActive,
              p.sortOrder,
              nowIso
            ]
          );
        }
      } else {
        // Backfill default weekly/monthly/annual prices for seeded packages that still have 0 prices
        for (const p of DEFAULT_PACKAGES) {
          await pool.query(
            `UPDATE subscription_packages
             SET weekly_price = CASE WHEN weekly_price = 0 THEN $2 ELSE weekly_price END,
                 monthly_price = CASE WHEN monthly_price = 0 THEN $3 ELSE monthly_price END,
                 annual_price = CASE WHEN annual_price = 0 THEN $4 ELSE annual_price END,
                 currency = CASE WHEN monthly_price = 0 AND annual_price = 0 THEN $5 ELSE currency END,
                 updated_at = $6
             WHERE slug = $1 AND (weekly_price = 0 OR monthly_price = 0 OR annual_price = 0)`,
            [p.slug, p.weeklyPrice, p.monthlyPrice, p.annualPrice, p.currency, nowIso]
          );
        }
      }

      const setRes = await pool.query('SELECT key FROM site_settings WHERE key = $1', ['main']);
      log.info(setRes.rows.length === 0 ? 'Seeding default site settings' : 'Site settings already present; not seeding');
      if (setRes.rows.length === 0) {
        await pool.query(
          'INSERT INTO site_settings (key, value, updated_at) VALUES ($1, $2, $3)',
          ['main', JSON.stringify(DEFAULT_SITE_SETTINGS), nowIso]
        );
      }
      return;
    }

    // JSON fallback bootstrap
    const admins = this.readJson<AdminUserRecord[]>(this.adminFile, []);
    if (admins.some((a) => a.email === adminEmail)) {
      log.info(`Super admin ${maskEmail(adminEmail)} already exists in ${this.adminFile}; password NOT updated from ADMIN_PASSWORD.`);
    } else {
      log.warn(`Creating super admin ${maskEmail(adminEmail)} in JSON file ${this.adminFile} (not PostgreSQL)`);
    }
    if (!admins.some((a) => a.email === adminEmail)) {
      admins.push({
        id: 'adm_root',
        name: adminName,
        email: adminEmail,
        role: 'super_admin',
        passwordHash: hashPassword(adminPassword),
        lastLoginAt: null,
        createdAt: nowIso
      });
      this.writeJson(this.adminFile, admins);
    }

    if (!fs.existsSync(this.packagesFile)) {
      this.writeJson(
        this.packagesFile,
        DEFAULT_PACKAGES.map((p) => ({ ...p, updatedAt: nowIso }))
      );
    }
    if (!fs.existsSync(this.settingsFile)) {
      this.writeJson(this.settingsFile, DEFAULT_SITE_SETTINGS);
    }
    if (!fs.existsSync(this.paymentsFile)) {
      this.writeJson(this.paymentsFile, []);
    }
    if (!fs.existsSync(this.auditFile)) {
      this.writeJson(this.auditFile, []);
    }
  }

  async authenticateAdmin(email: string, password: string): Promise<AdminUserRecord | null> {
    const normalized = email.trim().toLowerCase();
    const nowIso = new Date().toISOString();

    if (isPostgresActive()) {
      const pool = getPool()!;
      const res = await pool.query('SELECT * FROM admin_users WHERE email = $1 LIMIT 1', [normalized]);
      if (res.rows.length === 0) {
        log.warn(`Admin login failed: no admin_users row for ${maskEmail(normalized)} (PostgreSQL)`);
        return null;
      }
      const r = res.rows[0];
      if (!verifyPassword(password, r.password_hash)) {
        log.warn(`Admin login failed: wrong password for ${maskEmail(normalized)} (PostgreSQL)`);
        return null;
      }
      await pool.query('UPDATE admin_users SET last_login_at = $2 WHERE id = $1', [r.id, nowIso]);
      return {
        id: r.id,
        name: r.name,
        email: r.email,
        role: r.role,
        passwordHash: r.password_hash,
        lastLoginAt: nowIso,
        createdAt: new Date(r.created_at).toISOString()
      };
    }

    const admins = this.readJson<AdminUserRecord[]>(this.adminFile, []);
    const idx = admins.findIndex((a) => a.email === normalized);
    if (idx === -1) {
      log.warn(`Admin login failed: no admin for ${maskEmail(normalized)} in ${this.adminFile} (JSON storage)`);
      return null;
    }
    if (!verifyPassword(password, admins[idx].passwordHash)) {
      log.warn(`Admin login failed: wrong password for ${maskEmail(normalized)} (JSON storage)`);
      return null;
    }
    admins[idx].lastLoginAt = nowIso;
    this.writeJson(this.adminFile, admins);
    return admins[idx];
  }

  async findAdminById(id: string): Promise<AdminUserRecord | null> {
    if (isPostgresActive()) {
      const res = await getPool()!.query('SELECT * FROM admin_users WHERE id = $1 LIMIT 1', [id]);
      if (res.rows.length === 0) return null;
      const r = res.rows[0];
      return {
        id: r.id,
        name: r.name,
        email: r.email,
        role: r.role,
        passwordHash: r.password_hash,
        lastLoginAt: r.last_login_at ? new Date(r.last_login_at).toISOString() : null,
        createdAt: new Date(r.created_at).toISOString()
      };
    }
    return this.readJson<AdminUserRecord[]>(this.adminFile, []).find((a) => a.id === id) || null;
  }

  // Site Settings
  async getSiteSettings(): Promise<SiteSettings> {
    if (isPostgresActive()) {
      const res = await getPool()!.query('SELECT value FROM site_settings WHERE key = $1', ['main']);
      if (res.rows.length > 0) {
        return { ...DEFAULT_SITE_SETTINGS, ...(res.rows[0].value || {}) };
      }
      return DEFAULT_SITE_SETTINGS;
    }
    return { ...DEFAULT_SITE_SETTINGS, ...this.readJson<Partial<SiteSettings>>(this.settingsFile, {}) };
  }

  async updateSiteSettings(partial: Partial<SiteSettings>): Promise<SiteSettings> {
    const current = await this.getSiteSettings();
    const merged: SiteSettings = { ...current, ...partial };
    const nowIso = new Date().toISOString();

    if (isPostgresActive()) {
      await getPool()!.query(
        `INSERT INTO site_settings (key, value, updated_at)
         VALUES ('main', $1, $2)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at`,
        [JSON.stringify(merged), nowIso]
      );
      return merged;
    }

    this.writeJson(this.settingsFile, merged);
    return merged;
  }

  // Packages
  async listPackages(): Promise<PackageRecord[]> {
    if (isPostgresActive()) {
      const res = await getPool()!.query(
        'SELECT * FROM subscription_packages ORDER BY sort_order ASC, updated_at DESC'
      );
      return res.rows.map((r: any) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        badge: r.badge || undefined,
        teamSize: r.team_size,
        tagline: r.tagline,
        weeklyPrice: Number(r.weekly_price) || 0,
        monthlyPrice: Number(r.monthly_price) || 0,
        annualPrice: Number(r.annual_price) || 0,
        currency: r.currency || 'NGN',
        features: Array.isArray(r.features) ? r.features : [],
        isActive: Boolean(r.is_active),
        sortOrder: Number(r.sort_order) || 0,
        updatedAt: new Date(r.updated_at).toISOString()
      }));
    }
    return this.readJson<PackageRecord[]>(this.packagesFile, []).sort(
      (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)
    );
  }

  async upsertPackage(input: Partial<PackageRecord> & { name: string; slug?: string }): Promise<PackageRecord> {
    const nowIso = new Date().toISOString();
    const id = input.id || `pkg_${Date.now()}`;
    const slug = (input.slug || input.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const record: PackageRecord = {
      id,
      slug,
      name: input.name.trim(),
      badge: input.badge?.trim() || undefined,
      teamSize: input.teamSize?.trim() || 'Custom Team Size',
      tagline: input.tagline?.trim() || '',
      weeklyPrice: Number(input.weeklyPrice) || 0,
      monthlyPrice: Number(input.monthlyPrice) || 0,
      annualPrice: Number(input.annualPrice) || 0,
      currency: input.currency || 'NGN',
      features: Array.isArray(input.features) ? input.features.filter(Boolean) : [],
      isActive: input.isActive !== undefined ? Boolean(input.isActive) : true,
      sortOrder: Number(input.sortOrder) || 0,
      updatedAt: nowIso
    };

    if (isPostgresActive()) {
      await getPool()!.query(
        `INSERT INTO subscription_packages
         (id, slug, name, badge, team_size, tagline, weekly_price, monthly_price, annual_price, currency, features, is_active, sort_order, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
         ON CONFLICT (id) DO UPDATE SET
           slug = EXCLUDED.slug,
           name = EXCLUDED.name,
           badge = EXCLUDED.badge,
           team_size = EXCLUDED.team_size,
           tagline = EXCLUDED.tagline,
           weekly_price = EXCLUDED.weekly_price,
           monthly_price = EXCLUDED.monthly_price,
           annual_price = EXCLUDED.annual_price,
           currency = EXCLUDED.currency,
           features = EXCLUDED.features,
           is_active = EXCLUDED.is_active,
           sort_order = EXCLUDED.sort_order,
           updated_at = EXCLUDED.updated_at`,
        [
          record.id,
          record.slug,
          record.name,
          record.badge || null,
          record.teamSize,
          record.tagline,
          record.weeklyPrice,
          record.monthlyPrice,
          record.annualPrice,
          record.currency,
          JSON.stringify(record.features),
          record.isActive,
          record.sortOrder,
          record.updatedAt
        ]
      );
      return record;
    }

    const list = this.readJson<PackageRecord[]>(this.packagesFile, []);
    const idx = list.findIndex((p) => p.id === record.id);
    if (idx >= 0) list[idx] = record;
    else list.push(record);
    this.writeJson(this.packagesFile, list);
    return record;
  }

  async deletePackage(id: string): Promise<void> {
    if (isPostgresActive()) {
      await getPool()!.query('DELETE FROM subscription_packages WHERE id = $1', [id]);
      return;
    }
    const list = this.readJson<PackageRecord[]>(this.packagesFile, []).filter((p) => p.id !== id);
    this.writeJson(this.packagesFile, list);
  }

  // Payments
  async listPayments(): Promise<PaymentRecord[]> {
    if (isPostgresActive()) {
      const res = await getPool()!.query('SELECT * FROM payments ORDER BY created_at DESC LIMIT 200');
      return res.rows.map((r: any) => ({
        id: r.id,
        companyId: r.company_id || null,
        companyName: r.company_name,
        tier: r.tier,
        billingCycle: r.billing_cycle,
        amount: Number(r.amount) || 0,
        currency: r.currency || 'USD',
        status: r.status,
        reference: r.reference,
        method: r.method,
        createdAt: new Date(r.created_at).toISOString()
      }));
    }
    return this.readJson<PaymentRecord[]>(this.paymentsFile, []);
  }

  async createPayment(input: {
    companyId?: string | null;
    companyName: string;
    tier: string;
    billingCycle?: 'weekly' | 'monthly' | 'annual';
    amount: number;
    currency?: string;
    status?: 'Paid' | 'Pending' | 'Failed' | 'Refunded';
    reference?: string;
    method?: string;
  }): Promise<PaymentRecord> {
    const record: PaymentRecord = {
      id: `pay_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      companyId: input.companyId || null,
      companyName: input.companyName.trim(),
      tier: input.tier,
      billingCycle: input.billingCycle || 'monthly',
      amount: Number(input.amount) || 0,
      currency: input.currency || 'NGN',
      status: input.status || 'Paid',
      reference: input.reference?.trim() || `PRYCE-${Date.now().toString().slice(-6)}`,
      method: input.method?.trim() || 'Bank Transfer',
      createdAt: new Date().toISOString()
    };

    if (isPostgresActive()) {
      await getPool()!.query(
        `INSERT INTO payments (id, company_id, company_name, tier, billing_cycle, amount, currency, status, reference, method, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          record.id,
          record.companyId,
          record.companyName,
          record.tier,
          record.billingCycle,
          record.amount,
          record.currency,
          record.status,
          record.reference,
          record.method,
          record.createdAt
        ]
      );
      return record;
    }

    const list = this.readJson<PaymentRecord[]>(this.paymentsFile, []);
    list.unshift(record);
    this.writeJson(this.paymentsFile, list);
    return record;
  }

  async updatePaymentStatus(id: string, status: PaymentRecord['status']): Promise<PaymentRecord | null> {
    if (isPostgresActive()) {
      const res = await getPool()!.query(
        'UPDATE payments SET status = $2 WHERE id = $1 RETURNING *',
        [id, status]
      );
      if (res.rows.length === 0) return null;
      const r = res.rows[0];
      return {
        id: r.id,
        companyId: r.company_id || null,
        companyName: r.company_name,
        tier: r.tier,
        billingCycle: r.billing_cycle,
        amount: Number(r.amount) || 0,
        currency: r.currency || 'USD',
        status: r.status,
        reference: r.reference,
        method: r.method,
        createdAt: new Date(r.created_at).toISOString()
      };
    }

    const list = this.readJson<PaymentRecord[]>(this.paymentsFile, []);
    const idx = list.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    list[idx].status = status;
    this.writeJson(this.paymentsFile, list);
    return list[idx];
  }

  // Audit Logs
  async logAudit(entry: {
    actorType: 'admin' | 'company' | 'system';
    actorEmail: string;
    action: string;
    target: string;
    details?: Record<string, unknown>;
    ipAddress?: string;
  }): Promise<void> {
    const record: AuditLogRecord = {
      id: `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      actorType: entry.actorType,
      actorEmail: entry.actorEmail,
      action: entry.action,
      target: entry.target,
      details: entry.details || {},
      ipAddress: entry.ipAddress,
      createdAt: new Date().toISOString()
    };

    if (isPostgresActive()) {
      try {
        await getPool()!.query(
          `INSERT INTO audit_logs (id, actor_type, actor_email, action, target, details, ip_address, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [
            record.id,
            record.actorType,
            record.actorEmail,
            record.action,
            record.target,
            JSON.stringify(record.details),
            record.ipAddress || null,
            record.createdAt
          ]
        );
        return;
      } catch (err) {
        console.error('[Audit] Failed to write PG audit log:', err);
      }
    }

    const list = this.readJson<AuditLogRecord[]>(this.auditFile, []);
    list.unshift(record);
    this.writeJson(this.auditFile, list.slice(0, 500));
  }

  async listAuditLogs(limit = 150): Promise<AuditLogRecord[]> {
    if (isPostgresActive()) {
      const res = await getPool()!.query(
        'SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT $1',
        [limit]
      );
      return res.rows.map((r: any) => ({
        id: r.id,
        actorType: r.actor_type,
        actorEmail: r.actor_email,
        action: r.action,
        target: r.target,
        details: r.details || {},
        ipAddress: r.ip_address || undefined,
        createdAt: new Date(r.created_at).toISOString()
      }));
    }
    return this.readJson<AuditLogRecord[]>(this.auditFile, []).slice(0, limit);
  }
}
