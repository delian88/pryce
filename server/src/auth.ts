import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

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
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const AUTH_SECRET = process.env.AUTH_SECRET || 'pryce-maas-platform-jwt-secret-key-2026';

export interface WorkspaceMarketer {
  id: string;
  name: string;
  role: string;
  territory: string;
  kymStatus: 'Verified' | 'Pending';
  qrId: string;
}

export interface WorkspaceLead {
  id: string;
  clientName: string;
  channel: 'ShotoraAI WhatsApp' | 'ShotoraAI Phone' | 'Web Chat' | 'Field Marketer' | 'Email Campaign';
  stage: 'New' | 'Qualified' | 'Proposal' | 'Closed Won';
  value: number;
  assignedTo: string;
}

export interface WorkspaceCampaign {
  id: string;
  name: string;
  tool: 'Email Engine' | 'E-Brochure' | 'AI Digital Engine' | 'AI Social Media' | 'E-Flyer';
  status: 'Active' | 'Scheduled' | 'Draft';
  reach: string;
}

export interface WorkspaceInventoryItem {
  id: string;
  sku: string;
  product: string;
  warehouseStock: number;
  allocatedToMarketers: number;
  status: 'Healthy' | 'Low Stock';
}

export interface CompanyRecord {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone?: string;
  industry?: string;
  passwordHash: string;
  createdAt: string;
  trialEndsAt: string;
  subscriptionStatus: 'trial' | 'active';
  subscriptionTier: 'growth' | 'scale' | 'enterprise' | null;
  billingCycle: 'monthly' | 'annual' | null;
  subscribedAt: string | null;
  workspace: {
    marketers: WorkspaceMarketer[];
    leads: WorkspaceLead[];
    campaigns: WorkspaceCampaign[];
    inventory: WorkspaceInventoryItem[];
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

export function createAuthToken(companyId: string, email: string): string {
  const payload = {
    sub: companyId,
    email,
    exp: Date.now() + TOKEN_TTL_MS
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${signature}`;
}

export function verifyAuthToken(token: string): { sub: string; email: string } | null {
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
    if (!payload.sub || !payload.exp || Date.now() > payload.exp) {
      return null;
    }
    return { sub: payload.sub, email: payload.email };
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

export function createInitialWorkspace(companyName: string): CompanyRecord['workspace'] {
  const cleanCode = companyName
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4) || 'PRYC';

  return {
    marketers: [
      {
        id: 'mkt_1',
        name: 'Chidi Okafor',
        role: 'Field Sales Representative',
        territory: 'Lagos Metro',
        kymStatus: 'Verified',
        qrId: `PRYCE-${cleanCode}-001`
      },
      {
        id: 'mkt_2',
        name: 'Amina Yusuf',
        role: 'B2B Business Development Rep',
        territory: 'Abuja FCT',
        kymStatus: 'Verified',
        qrId: `PRYCE-${cleanCode}-002`
      }
    ],
    leads: [
      {
        id: 'lead_1',
        clientName: 'Meridian Retail Group',
        channel: 'ShotoraAI WhatsApp',
        stage: 'Qualified',
        value: 4500,
        assignedTo: 'Chidi Okafor'
      },
      {
        id: 'lead_2',
        clientName: 'Apex Distributors Ltd',
        channel: 'Field Marketer',
        stage: 'Proposal',
        value: 12000,
        assignedTo: 'Amina Yusuf'
      },
      {
        id: 'lead_3',
        clientName: 'Crestline Logistics',
        channel: 'Web Chat',
        stage: 'Closed Won',
        value: 8200,
        assignedTo: 'Chidi Okafor'
      }
    ],
    campaigns: [
      {
        id: 'cmp_1',
        name: `${companyName} Product Launch Drip`,
        tool: 'Email Engine',
        status: 'Active',
        reach: '4,200 prospects'
      },
      {
        id: 'cmp_2',
        name: 'Q4 Interactive Catalog (Brand-Locked)',
        tool: 'E-Brochure',
        status: 'Active',
        reach: '1,180 QR shares'
      },
      {
        id: 'cmp_3',
        name: 'AI Social Awareness Calendar',
        tool: 'AI Social Media',
        status: 'Scheduled',
        reach: '5 channels'
      }
    ],
    inventory: [
      {
        id: 'inv_1',
        sku: `${cleanCode}-101`,
        product: 'Flagship Commercial Pack',
        warehouseStock: 420,
        allocatedToMarketers: 85,
        status: 'Healthy'
      },
      {
        id: 'inv_2',
        sku: `${cleanCode}-204`,
        product: 'Enterprise Starter Bundle',
        warehouseStock: 34,
        allocatedToMarketers: 18,
        status: 'Low Stock'
      }
    ],
    shotoraChannels: {
      phoneNumber: '+1 (800) 582-7923 (Trial Line)',
      whatsappLine: 'WhatsApp Business AI Provisioned',
      webChatStatus: 'Active',
      avgResponseSec: 3.2
    }
  };
}

export function sanitizeCompany(company: CompanyRecord) {
  const { passwordHash: _removed, ...safe } = company;
  return safe;
}

export class CompanyStore {
  private filePath: string;

  constructor(dataDir: string) {
    this.filePath = path.join(dataDir, 'companies.json');
    if (!fs.existsSync(this.filePath)) {
      fs.writeFileSync(this.filePath, JSON.stringify([], null, 2), 'utf-8');
    }
    this.ensureDemoAccounts();
  }

  private ensureDemoAccounts(): void {
    const list = this.readAll();
    let changed = false;
    const now = Date.now();

    if (!list.some((c) => c.email === 'demo@pryceintercontinental.com')) {
      list.push({
        id: 'comp_demo_trial',
        companyName: 'Horizon Commerce Ltd (Demo)',
        contactName: 'Tunde Adeyemi',
        email: 'demo@pryceintercontinental.com',
        phone: '+234 800 582 7923',
        industry: 'FMCG & Retail Distribution',
        passwordHash: hashPassword('PryceDemo123!'),
        createdAt: new Date(now).toISOString(),
        trialEndsAt: new Date(now + TRIAL_DURATION_MS).toISOString(),
        subscriptionStatus: 'trial',
        subscriptionTier: null,
        billingCycle: null,
        subscribedAt: null,
        workspace: createInitialWorkspace('Horizon Commerce Ltd')
      });
      changed = true;
    }

    if (!list.some((c) => c.email === 'expired@pryceintercontinental.com')) {
      const tenDaysAgo = now - 10 * 24 * 60 * 60 * 1000;
      list.push({
        id: 'comp_demo_expired',
        companyName: 'Crestline Retail Ltd (Expired Trial)',
        contactName: 'Ngozi Okafor',
        email: 'expired@pryceintercontinental.com',
        phone: '+234 800 582 7924',
        industry: 'FMCG & Retail Distribution',
        passwordHash: hashPassword('PryceDemo123!'),
        createdAt: new Date(tenDaysAgo).toISOString(),
        trialEndsAt: new Date(tenDaysAgo + TRIAL_DURATION_MS).toISOString(),
        subscriptionStatus: 'trial',
        subscriptionTier: null,
        billingCycle: null,
        subscribedAt: null,
        workspace: createInitialWorkspace('Crestline Retail Ltd')
      });
      changed = true;
    }

    if (changed) {
      this.writeAll(list);
    }
  }

  private readAll(): CompanyRecord[] {
    try {
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  private writeAll(list: CompanyRecord[]): void {
    fs.writeFileSync(this.filePath, JSON.stringify(list, null, 2), 'utf-8');
  }

  findByEmail(email: string): CompanyRecord | undefined {
    const normalized = email.trim().toLowerCase();
    return this.readAll().find((c) => c.email === normalized);
  }

  findById(id: string): CompanyRecord | undefined {
    return this.readAll().find((c) => c.id === id);
  }

  create(input: {
    companyName: string;
    contactName: string;
    email: string;
    phone?: string;
    industry?: string;
    password: string;
  }): CompanyRecord {
    const list = this.readAll();
    const now = Date.now();
    const record: CompanyRecord = {
      id: `comp_${now}_${Math.random().toString(36).substring(2, 7)}`,
      companyName: input.companyName.trim(),
      contactName: input.contactName.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone?.trim(),
      industry: input.industry?.trim(),
      passwordHash: hashPassword(input.password),
      createdAt: new Date(now).toISOString(),
      trialEndsAt: new Date(now + TRIAL_DURATION_MS).toISOString(),
      subscriptionStatus: 'trial',
      subscriptionTier: null,
      billingCycle: null,
      subscribedAt: null,
      workspace: createInitialWorkspace(input.companyName.trim())
    };
    list.unshift(record);
    this.writeAll(list);
    return record;
  }

  update(id: string, updater: (company: CompanyRecord) => CompanyRecord): CompanyRecord | null {
    const list = this.readAll();
    const idx = list.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    const updated = updater(list[idx]);
    list[idx] = updated;
    this.writeAll(list);
    return updated;
  }
}
