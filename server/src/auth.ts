import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { getPool, isPostgresActive } from './db.js';

export type ModuleId =
  | 'recruitment-kym'
  | 'brand-training'
  | 'marketing-tools'
  | 'crm-erp'
  | 'inventory-movement'
  | 'shotora-ai';

export const ALL_MODULES: ModuleId[] = [
  'recruitment-kym',
  'brand-training',
  'marketing-tools',
  'crm-erp',
  'inventory-movement',
  'shotora-ai'
];

// After the 7-day trial expires, unsubscribed companies retain access to ONLY these 2 modules
export const POST_TRIAL_MODULES: ModuleId[] = ['recruitment-kym', 'crm-erp'];

export const TRIAL_DURATION_DAYS = 7;
const TRIAL_DURATION_MS = TRIAL_DURATION_DAYS * 24 * 60 * 60 * 1000;
const AUTH_SECRET = process.env.AUTH_SECRET || 'pryce-maas-platform-jwt-secret-key-2026';

export interface WorkspaceMarketer {
  id: string;
  name: string;
  role: string;
  territory: string;
  kymStatus: 'Verified' | 'Pending';
  qrId: string;
  createdAt?: string;
}

export interface WorkspaceLead {
  id: string;
  clientName: string;
  channel: 'ShotoraAI WhatsApp' | 'ShotoraAI Phone' | 'Web Chat' | 'Field Marketer' | 'Email Campaign';
  stage: 'New' | 'Qualified' | 'Proposal' | 'Closed Won';
  value: number;
  assignedTo: string;
  createdAt?: string;
}

export interface WorkspaceCampaign {
  id: string;
  name: string;
  tool: 'Email Engine' | 'E-Brochure' | 'AI Digital Engine' | 'AI Social Media' | 'E-Flyer';
  status: 'Active' | 'Scheduled' | 'Draft';
  reach: string;
  createdAt?: string;
}

export interface WorkspaceInventoryItem {
  id: string;
  sku: string;
  product: string;
  warehouseStock: number;
  allocatedToMarketers: number;
  unitPrice?: number;
  status: 'Healthy' | 'Low Stock';
  updatedAt?: string;
}

export interface WorkspaceTrainingModule {
  id: string;
  title: string;
  category: string;
  progressPct: number;
  status: string;
  updatedAt?: string;
}

export interface CompanyRecord {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone?: string;
  industry?: string;
  passwordHash: string;
  emailVerified: boolean;
  otpCodeHash?: string | null;
  otpExpiresAt?: string | null;
  createdAt: string;
  trialEndsAt: string;
  subscriptionStatus: 'trial' | 'active';
  subscriptionTier: 'growth' | 'scale' | 'enterprise' | null;
  billingCycle: 'weekly' | 'monthly' | 'annual' | null;
  subscribedAt: string | null;
  workspace: {
    marketers: WorkspaceMarketer[];
    leads: WorkspaceLead[];
    campaigns: WorkspaceCampaign[];
    inventory: WorkspaceInventoryItem[];
    training: WorkspaceTrainingModule[];
    shotoraChannels: {
      phoneNumber: string;
      whatsappLine: string;
      webChatStatus: 'Active' | 'Pending Setup';
      avgResponseSec: number;
    };
  };
}

export interface AccessState {
  effectiveStatus: 'trial' | 'limited' | 'active';
  isTrialActive: boolean;
  isSubscribed: boolean;
  trialEndsAt: string;
  trialDaysRemaining: number;
  trialHoursRemaining: number;
  unlockedModules: ModuleId[];
  lockedModules: ModuleId[];
  allowedAfterTrialCount: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function createAuthToken(companyId: string, email: string, employeeId?: string): string {
  const payload = {
    sub: companyId,
    email,
    emp: employeeId || undefined,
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

export function verifyAuthToken(token: string): { sub: string; email: string; emp?: string } | null {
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
    if (!payload.sub) {
      return null;
    }
    // Session stays active until the user explicitly logs out
    return { sub: payload.sub, email: payload.email, emp: payload.emp || undefined };
  } catch {
    return null;
  }
}

export function computeAccessState(company: CompanyRecord, nowMs = Date.now()): AccessState {
  const trialEndMs = Date.parse(company.trialEndsAt);
  const msRemaining = Math.max(0, trialEndMs - nowMs);
  const isSubscribed = company.subscriptionStatus === 'active';
  const isTrialActive = !isSubscribed && msRemaining > 0;

  let effectiveStatus: 'trial' | 'limited' | 'active';
  let unlockedModules: ModuleId[];

  if (isSubscribed) {
    effectiveStatus = 'active';
    unlockedModules = [...ALL_MODULES];
  } else if (isTrialActive) {
    effectiveStatus = 'trial';
    unlockedModules = [...ALL_MODULES];
  } else {
    effectiveStatus = 'limited';
    unlockedModules = [...POST_TRIAL_MODULES];
  }

  const lockedModules = ALL_MODULES.filter((m) => !unlockedModules.includes(m));

  return {
    effectiveStatus,
    isTrialActive,
    isSubscribed,
    trialEndsAt: company.trialEndsAt,
    trialDaysRemaining: Math.ceil(msRemaining / (24 * 60 * 60 * 1000)),
    trialHoursRemaining: Math.ceil(msRemaining / (60 * 60 * 1000)),
    unlockedModules,
    lockedModules,
    allowedAfterTrialCount: POST_TRIAL_MODULES.length
  };
}

export function createInitialWorkspace(): CompanyRecord['workspace'] {
  return {
    marketers: [],
    leads: [],
    campaigns: [],
    inventory: [],
    training: [],
    shotoraChannels: {
      phoneNumber: 'Pending Provisioning',
      whatsappLine: 'Pending Provisioning',
      webChatStatus: 'Pending Setup',
      avgResponseSec: 3.2
    }
  };
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function sanitizeCompany(company: CompanyRecord) {
  const { passwordHash: _removed, otpCodeHash: _otpRemoved, ...safe } = company;
  return safe;
}

export class CompanyStore {
  private filePath: string;

  constructor(dataDir: string) {
    this.filePath = path.join(dataDir, 'companies.json');
    if (!fs.existsSync(this.filePath)) {
      fs.writeFileSync(this.filePath, JSON.stringify([], null, 2), 'utf-8');
    }
  }

  private readAllJson(): CompanyRecord[] {
    try {
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  private writeAllJson(list: CompanyRecord[]): void {
    fs.writeFileSync(this.filePath, JSON.stringify(list, null, 2), 'utf-8');
  }

  private async hydrateCompanyFromPg(row: any): Promise<CompanyRecord> {
    const pool = getPool()!;
    const [marketersRes, leadsRes, campaignsRes, inventoryRes, trainingRes, shotoraRes] =
      await Promise.all([
        pool.query(
          'SELECT id, name, role, territory, kym_status, qr_id, created_at FROM marketers WHERE company_id = $1 ORDER BY created_at DESC',
          [row.id]
        ),
        pool.query(
          'SELECT id, client_name, channel, stage, value, assigned_to, created_at FROM crm_leads WHERE company_id = $1 ORDER BY created_at DESC',
          [row.id]
        ),
        pool.query(
          'SELECT id, name, tool, status, reach, created_at FROM marketing_campaigns WHERE company_id = $1 ORDER BY created_at DESC',
          [row.id]
        ),
        pool.query(
          'SELECT id, sku, product, warehouse_stock, allocated_to_marketers, unit_price, status, updated_at FROM inventory_items WHERE company_id = $1 ORDER BY updated_at DESC',
          [row.id]
        ),
        pool.query(
          'SELECT id, title, category, progress_pct, status, updated_at FROM training_modules WHERE company_id = $1 ORDER BY updated_at DESC',
          [row.id]
        ),
        pool.query(
          'SELECT phone_number, whatsapp_line, web_chat_status, avg_response_sec FROM shotora_channels WHERE company_id = $1',
          [row.id]
        )
      ]);

    const shotoraRow = shotoraRes.rows[0];

    return {
      id: row.id,
      companyName: row.company_name,
      contactName: row.contact_name,
      email: row.email,
      phone: row.phone || undefined,
      industry: row.industry || undefined,
      passwordHash: row.password_hash,
      emailVerified: row.email_verified !== undefined ? Boolean(row.email_verified) : true,
      otpCodeHash: row.otp_code_hash || null,
      otpExpiresAt: row.otp_expires_at ? new Date(row.otp_expires_at).toISOString() : null,
      createdAt: new Date(row.created_at).toISOString(),
      trialEndsAt: new Date(row.trial_ends_at).toISOString(),
      subscriptionStatus: row.subscription_status,
      subscriptionTier: row.subscription_tier || null,
      billingCycle: row.billing_cycle || null,
      subscribedAt: row.subscribed_at ? new Date(row.subscribed_at).toISOString() : null,
      workspace: {
        marketers: marketersRes.rows.map((m: any) => ({
          id: m.id,
          name: m.name,
          role: m.role,
          territory: m.territory,
          kymStatus: m.kym_status,
          qrId: m.qr_id,
          createdAt: new Date(m.created_at).toISOString()
        })),
        leads: leadsRes.rows.map((l: any) => ({
          id: l.id,
          clientName: l.client_name,
          channel: l.channel,
          stage: l.stage,
          value: Number(l.value) || 0,
          assignedTo: l.assigned_to,
          createdAt: new Date(l.created_at).toISOString()
        })),
        campaigns: campaignsRes.rows.map((c: any) => ({
          id: c.id,
          name: c.name,
          tool: c.tool,
          status: c.status,
          reach: c.reach,
          createdAt: new Date(c.created_at).toISOString()
        })),
        inventory: inventoryRes.rows.map((i: any) => ({
          id: i.id,
          sku: i.sku,
          product: i.product,
          warehouseStock: Number(i.warehouse_stock) || 0,
          allocatedToMarketers: Number(i.allocated_to_marketers) || 0,
          unitPrice: Number(i.unit_price) || 0,
          status: i.status,
          updatedAt: new Date(i.updated_at).toISOString()
        })),
        training: trainingRes.rows.map((t: any) => ({
          id: t.id,
          title: t.title,
          category: t.category,
          progressPct: Number(t.progress_pct) || 0,
          status: t.status,
          updatedAt: new Date(t.updated_at).toISOString()
        })),
        shotoraChannels: shotoraRow
          ? {
              phoneNumber: shotoraRow.phone_number,
              whatsappLine: shotoraRow.whatsapp_line,
              webChatStatus: shotoraRow.web_chat_status,
              avgResponseSec: Number(shotoraRow.avg_response_sec) || 3.2
            }
          : {
              phoneNumber: 'Pending Provisioning',
              whatsappLine: 'Pending Provisioning',
              webChatStatus: 'Pending Setup',
              avgResponseSec: 3.2
            }
      }
    };
  }

  async findByEmail(email: string): Promise<CompanyRecord | undefined> {
    const normalized = email.trim().toLowerCase();
    if (isPostgresActive()) {
      const res = await getPool()!.query('SELECT * FROM companies WHERE email = $1 LIMIT 1', [
        normalized
      ]);
      if (res.rows.length === 0) return undefined;
      return this.hydrateCompanyFromPg(res.rows[0]);
    }
    return this.readAllJson().find((c) => c.email === normalized);
  }

  async findById(id: string): Promise<CompanyRecord | undefined> {
    if (isPostgresActive()) {
      const res = await getPool()!.query('SELECT * FROM companies WHERE id = $1 LIMIT 1', [id]);
      if (res.rows.length === 0) return undefined;
      return this.hydrateCompanyFromPg(res.rows[0]);
    }
    return this.readAllJson().find((c) => c.id === id);
  }

  async create(input: {
    companyName: string;
    contactName: string;
    email: string;
    phone?: string;
    industry?: string;
    password: string;
  }): Promise<{ company: CompanyRecord; otpCode: string }> {
    const now = Date.now();
    const id = `comp_${now}_${Math.random().toString(36).substring(2, 7)}`;
    const createdAt = new Date(now).toISOString();
    const trialEndsAt = new Date(now + TRIAL_DURATION_MS).toISOString();
    const passwordHash = hashPassword(input.password);
    const normalizedEmail = input.email.trim().toLowerCase();
    const otpCode = generateOtpCode();
    const otpCodeHash = hashPassword(otpCode);
    const otpExpiresAt = new Date(now + 15 * 60 * 1000).toISOString();

    if (isPostgresActive()) {
      const pool = getPool()!;
      await pool.query(
        `INSERT INTO companies (id, company_name, contact_name, email, phone, industry, password_hash, email_verified, otp_code_hash, otp_expires_at, created_at, trial_ends_at, subscription_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, FALSE, $8, $9, $10, $11, 'trial')`,
        [
          id,
          input.companyName.trim(),
          input.contactName.trim(),
          normalizedEmail,
          input.phone?.trim() || null,
          input.industry?.trim() || null,
          passwordHash,
          otpCodeHash,
          otpExpiresAt,
          createdAt,
          trialEndsAt
        ]
      );
      await pool.query(
        `INSERT INTO shotora_channels (company_id, phone_number, whatsapp_line, web_chat_status, avg_response_sec)
         VALUES ($1, 'Pending Provisioning', 'Pending Provisioning', 'Pending Setup', 3.2)
         ON CONFLICT (company_id) DO NOTHING`,
        [id]
      );
      return { company: (await this.findById(id))!, otpCode };
    }

    const list = this.readAllJson();
    const record: CompanyRecord = {
      id,
      companyName: input.companyName.trim(),
      contactName: input.contactName.trim(),
      email: normalizedEmail,
      phone: input.phone?.trim(),
      industry: input.industry?.trim(),
      passwordHash,
      emailVerified: false,
      otpCodeHash,
      otpExpiresAt,
      createdAt,
      trialEndsAt,
      subscriptionStatus: 'trial',
      subscriptionTier: null,
      billingCycle: null,
      subscribedAt: null,
      workspace: createInitialWorkspace()
    };
    list.unshift(record);
    this.writeAllJson(list);
    return { company: record, otpCode };
  }

  async verifyEmailOtp(
    email: string,
    otp: string
  ): Promise<{ ok: boolean; reason?: string; company?: CompanyRecord }> {
    const company = await this.findByEmail(email);
    if (!company) {
      return { ok: false, reason: 'No company account found for this email.' };
    }
    if (company.emailVerified) {
      return { ok: true, company };
    }
    if (!company.otpCodeHash || !company.otpExpiresAt) {
      return { ok: false, reason: 'No active verification code. Please request a new OTP.' };
    }
    if (Date.now() > Date.parse(company.otpExpiresAt)) {
      return { ok: false, reason: 'Verification code has expired. Please click Resend OTP.' };
    }
    if (!verifyPassword(otp.trim(), company.otpCodeHash)) {
      return { ok: false, reason: 'Invalid 6-digit verification code. Please try again.' };
    }

    if (isPostgresActive()) {
      await getPool()!.query(
        `UPDATE companies SET email_verified = TRUE, otp_code_hash = NULL, otp_expires_at = NULL WHERE id = $1`,
        [company.id]
      );
      const refreshed = (await this.findById(company.id))!;
      return { ok: true, company: refreshed };
    }

    const list = this.readAllJson();
    const idx = list.findIndex((c) => c.id === company.id);
    if (idx !== -1) {
      list[idx] = { ...list[idx], emailVerified: true, otpCodeHash: null, otpExpiresAt: null };
      this.writeAllJson(list);
      return { ok: true, company: list[idx] };
    }
    return { ok: false, reason: 'Company account not found.' };
  }

  async regenerateEmailOtp(
    email: string
  ): Promise<{ ok: boolean; reason?: string; company?: CompanyRecord; otpCode?: string }> {
    const company = await this.findByEmail(email);
    if (!company) {
      return { ok: false, reason: 'No company account found for this email.' };
    }
    if (company.emailVerified) {
      return { ok: false, reason: 'This email is already verified. Please log in.' };
    }
    const otpCode = generateOtpCode();
    const otpCodeHash = hashPassword(otpCode);
    const otpExpiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    if (isPostgresActive()) {
      await getPool()!.query(
        `UPDATE companies SET otp_code_hash = $2, otp_expires_at = $3 WHERE id = $1`,
        [company.id, otpCodeHash, otpExpiresAt]
      );
      return { ok: true, company: (await this.findById(company.id))!, otpCode };
    }

    const list = this.readAllJson();
    const idx = list.findIndex((c) => c.id === company.id);
    if (idx !== -1) {
      list[idx] = { ...list[idx], otpCodeHash, otpExpiresAt };
      this.writeAllJson(list);
      return { ok: true, company: list[idx], otpCode };
    }
    return { ok: false, reason: 'Company account not found.' };
  }

  async activateSubscription(
    companyId: string,
    tier: 'growth' | 'scale' | 'enterprise',
    billingCycle: 'weekly' | 'monthly' | 'annual'
  ): Promise<CompanyRecord | null> {
    const subscribedAt = new Date().toISOString();
    if (isPostgresActive()) {
      await getPool()!.query(
        `UPDATE companies
         SET subscription_status = 'active', subscription_tier = $2, billing_cycle = $3, subscribed_at = $4
         WHERE id = $1`,
        [companyId, tier, billingCycle, subscribedAt]
      );
      return (await this.findById(companyId)) || null;
    }

    const list = this.readAllJson();
    const idx = list.findIndex((c) => c.id === companyId);
    if (idx === -1) return null;
    list[idx] = {
      ...list[idx],
      subscriptionStatus: 'active',
      subscriptionTier: tier,
      billingCycle,
      subscribedAt
    };
    this.writeAllJson(list);
    return list[idx];
  }

  async addWorkspaceRecord(
    company: CompanyRecord,
    moduleId: ModuleId,
    body: Record<string, any>
  ): Promise<CompanyRecord | null> {
    const nowIso = new Date().toISOString();

    if (isPostgresActive()) {
      const pool = getPool()!;
      if (moduleId === 'recruitment-kym' && body.name) {
        const countRes = await pool.query('SELECT COUNT(*)::int AS cnt FROM marketers WHERE company_id = $1', [
          company.id
        ]);
        const nextNum = (countRes.rows[0]?.cnt || 0) + 1;
        const code = company.companyName.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 4) || 'PRYC';
        await pool.query(
          `INSERT INTO marketers (id, company_id, name, role, territory, kym_status, qr_id)
           VALUES ($1, $2, $3, $4, $5, 'Pending', $6)`,
          [
            `mkt_${Date.now()}`,
            company.id,
            String(body.name).trim(),
            String(body.role || 'Field Marketer').trim(),
            String(body.territory || 'Regional').trim(),
            `PRYCE-${code}-${String(nextNum).padStart(3, '0')}`
          ]
        );
      } else if (moduleId === 'crm-erp' && body.clientName) {
        await pool.query(
          `INSERT INTO crm_leads (id, company_id, client_name, channel, stage, value, assigned_to)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            `lead_${Date.now()}`,
            company.id,
            String(body.clientName).trim(),
            String(body.channel || 'Field Marketer'),
            String(body.stage || 'New'),
            Number(body.value) || 0,
            String(body.assignedTo || company.workspace.marketers[0]?.name || 'Unassigned')
          ]
        );
      } else if (moduleId === 'marketing-tools' && body.name) {
        await pool.query(
          `INSERT INTO marketing_campaigns (id, company_id, name, tool, status, reach)
           VALUES ($1, $2, $3, $4, 'Active', $5)`,
          [
            `cmp_${Date.now()}`,
            company.id,
            String(body.name).trim(),
            String(body.tool || 'AI Digital Engine'),
            String(body.reach || 'Targeted audience')
          ]
        );
      } else if (moduleId === 'inventory-movement' && body.product) {
        const stock = Number(body.warehouseStock) || 0;
        await pool.query(
          `INSERT INTO inventory_items (id, company_id, sku, product, warehouse_stock, allocated_to_marketers, unit_price, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            `inv_${Date.now()}`,
            company.id,
            String(body.sku || `SKU-${Date.now().toString().slice(-4)}`).trim(),
            String(body.product).trim(),
            stock,
            Number(body.allocatedToMarketers) || 0,
            Number(body.unitPrice) || 0,
            stock < 50 ? 'Low Stock' : 'Healthy'
          ]
        );
      } else if (moduleId === 'brand-training' && body.title) {
        await pool.query(
          `INSERT INTO training_modules (id, company_id, title, category, progress_pct, status)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            `trn_${Date.now()}`,
            company.id,
            String(body.title).trim(),
            String(body.category || 'Product Curriculum').trim(),
            Number(body.progressPct) || 0,
            String(body.status || 'Scheduled')
          ]
        );
      } else if (moduleId === 'shotora-ai') {
        await pool.query(
          `INSERT INTO shotora_channels (company_id, phone_number, whatsapp_line, web_chat_status, avg_response_sec, updated_at)
           VALUES ($1, $2, $3, $4, 3.2, NOW())
           ON CONFLICT (company_id) DO UPDATE SET
             phone_number = EXCLUDED.phone_number,
             whatsapp_line = EXCLUDED.whatsapp_line,
             web_chat_status = EXCLUDED.web_chat_status,
             updated_at = NOW()`,
          [
            company.id,
            String(body.phoneNumber || company.workspace.shotoraChannels.phoneNumber),
            String(body.whatsappLine || company.workspace.shotoraChannels.whatsappLine),
            String(body.webChatStatus || 'Active')
          ]
        );
      }
      return (await this.findById(company.id)) || null;
    }

    // JSON fallback
    const list = this.readAllJson();
    const idx = list.findIndex((c) => c.id === company.id);
    if (idx === -1) return null;
    const next = { ...list[idx], workspace: { ...list[idx].workspace } };
    if (!next.workspace.training) next.workspace.training = [];

    if (moduleId === 'recruitment-kym' && body.name) {
      const nextNum = next.workspace.marketers.length + 1;
      const code = next.companyName.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 4) || 'PRYC';
      next.workspace.marketers = [
        {
          id: `mkt_${Date.now()}`,
          name: String(body.name).trim(),
          role: String(body.role || 'Field Marketer').trim(),
          territory: String(body.territory || 'Regional').trim(),
          kymStatus: 'Pending',
          qrId: `PRYCE-${code}-${String(nextNum).padStart(3, '0')}`,
          createdAt: nowIso
        },
        ...next.workspace.marketers
      ];
    } else if (moduleId === 'crm-erp' && body.clientName) {
      next.workspace.leads = [
        {
          id: `lead_${Date.now()}`,
          clientName: String(body.clientName).trim(),
          channel: body.channel || 'Field Marketer',
          stage: body.stage || 'New',
          value: Number(body.value) || 0,
          assignedTo: String(body.assignedTo || next.workspace.marketers[0]?.name || 'Unassigned'),
          createdAt: nowIso
        },
        ...next.workspace.leads
      ];
    } else if (moduleId === 'marketing-tools' && body.name) {
      next.workspace.campaigns = [
        {
          id: `cmp_${Date.now()}`,
          name: String(body.name).trim(),
          tool: body.tool || 'AI Digital Engine',
          status: 'Active',
          reach: String(body.reach || 'Targeted audience'),
          createdAt: nowIso
        },
        ...next.workspace.campaigns
      ];
    } else if (moduleId === 'inventory-movement' && body.product) {
      const stock = Number(body.warehouseStock) || 0;
      next.workspace.inventory = [
        {
          id: `inv_${Date.now()}`,
          sku: String(body.sku || `SKU-${Date.now().toString().slice(-4)}`).trim(),
          product: String(body.product).trim(),
          warehouseStock: stock,
          allocatedToMarketers: Number(body.allocatedToMarketers) || 0,
          unitPrice: Number(body.unitPrice) || 0,
          status: stock < 50 ? 'Low Stock' : 'Healthy',
          updatedAt: nowIso
        },
        ...next.workspace.inventory
      ];
    } else if (moduleId === 'brand-training' && body.title) {
      next.workspace.training = [
        {
          id: `trn_${Date.now()}`,
          title: String(body.title).trim(),
          category: String(body.category || 'Product Curriculum').trim(),
          progressPct: Number(body.progressPct) || 0,
          status: String(body.status || 'Scheduled'),
          updatedAt: nowIso
        },
        ...next.workspace.training
      ];
    } else if (moduleId === 'shotora-ai') {
      next.workspace.shotoraChannels = {
        ...next.workspace.shotoraChannels,
        phoneNumber: String(body.phoneNumber || next.workspace.shotoraChannels.phoneNumber),
        whatsappLine: String(body.whatsappLine || next.workspace.shotoraChannels.whatsappLine),
        webChatStatus: (body.webChatStatus as 'Active' | 'Pending Setup') || 'Active'
      };
    }

    list[idx] = next;
    this.writeAllJson(list);
    return next;
  }

  async listAllCompanies(): Promise<CompanyRecord[]> {
    if (isPostgresActive()) {
      const res = await getPool()!.query('SELECT * FROM companies ORDER BY created_at DESC');
      return Promise.all(res.rows.map((r: any) => this.hydrateCompanyFromPg(r)));
    }
    return this.readAllJson();
  }

  async adminUpdateSubscription(
    companyId: string,
    opts: {
      mode: 'activate' | 'extend_trial' | 'limit';
      tier?: 'growth' | 'scale' | 'enterprise';
      billingCycle?: 'weekly' | 'monthly' | 'annual';
      trialDays?: number;
    }
  ): Promise<CompanyRecord | null> {
    const now = Date.now();
    if (opts.mode === 'activate') {
      return this.activateSubscription(
        companyId,
        opts.tier || 'scale',
        opts.billingCycle || 'monthly'
      );
    }

    const newTrialEndsAt =
      opts.mode === 'extend_trial'
        ? new Date(now + (opts.trialDays || 7) * 24 * 60 * 60 * 1000).toISOString()
        : new Date(now - 60 * 1000).toISOString();

    if (isPostgresActive()) {
      await getPool()!.query(
        `UPDATE companies
         SET subscription_status = 'trial', subscription_tier = NULL, billing_cycle = NULL, subscribed_at = NULL, trial_ends_at = $2
         WHERE id = $1`,
        [companyId, newTrialEndsAt]
      );
      return (await this.findById(companyId)) || null;
    }

    const list = this.readAllJson();
    const idx = list.findIndex((c) => c.id === companyId);
    if (idx === -1) return null;
    list[idx] = {
      ...list[idx],
      subscriptionStatus: 'trial',
      subscriptionTier: null,
      billingCycle: null,
      subscribedAt: null,
      trialEndsAt: newTrialEndsAt
    };
    this.writeAllJson(list);
    return list[idx];
  }

  async deleteCompany(companyId: string): Promise<boolean> {
    if (isPostgresActive()) {
      const res = await getPool()!.query('DELETE FROM companies WHERE id = $1', [companyId]);
      return (res.rowCount || 0) > 0;
    }
    const list = this.readAllJson();
    const filtered = list.filter((c) => c.id !== companyId);
    if (filtered.length === list.length) return false;
    this.writeAllJson(filtered);
    return true;
  }
}
