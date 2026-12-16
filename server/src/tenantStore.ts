import fs from 'fs';
import path from 'path';
import { getPool, isPostgresActive } from './db.js';
import type { AccessState, CompanyRecord } from './auth.js';

export const RECORD_KINDS = [
  'sale',
  'order',
  'enquiry',
  'task',
  'activity',
  'branch',
  'department',
  'employee',
  'role',
  'social',
  'campaign',
  'email_campaign',
  'collateral',
  'social_post',
  'social_inbox',
  'ai_content',
  'marketer_kym',
  'crm_deal',
  'commission',
  'training_course',
  'training_attempt',
  'stock_item',
  'stock_movement',
  'shotora_vendor',
  'shotora_event'
] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];

export const REQUIRED_FIELDS: Record<RecordKind, string[]> = {
  sale: ['amount'],
  order: ['customer'],
  enquiry: ['customer', 'subject'],
  task: ['title'],
  activity: ['activity'],
  branch: ['name'],
  department: ['name'],
  employee: ['name'],
  role: ['name'],
  social: ['platform'],
  campaign: ['name'],
  email_campaign: ['subject'],
  collateral: ['title'],
  social_post: ['platform', 'caption'],
  social_inbox: ['platform', 'author', 'message'],
  ai_content: ['tool', 'output'],
  marketer_kym: ['fullName', 'email'],
  crm_deal: ['clientName'],
  commission: ['marketerName', 'amount'],
  training_course: ['title'],
  training_attempt: ['courseId', 'learnerName'],
  stock_item: ['product'],
  stock_movement: ['product', 'type', 'quantity'],
  shotora_vendor: ['vendorRef'],
  shotora_event: ['type']
};

export const PERMISSIONS = [
  'View dashboard',
  'Manage sales',
  'Manage orders',
  'Manage inventory',
  'Manage CRM & leads',
  'Manage campaigns',
  'Manage marketers',
  'Handle enquiries',
  'Manage employees',
  'View reports',
  'Manage settings',
  'Manage billing'
] as const;

export const DEFAULT_ROLES: { name: string; description: string; permissions: string[]; isSystem?: boolean }[] = [
  {
    name: 'Company Admin',
    description: 'Full access across all workspace modules, team users, roles, settings, and billing.',
    permissions: [...PERMISSIONS],
    isSystem: true
  },
  {
    name: 'Marketing Manager',
    description: 'Plans and approves campaigns, manages marketers, social media, AI Content Studio, and reports.',
    permissions: ['View dashboard', 'Manage campaigns', 'Manage marketers', 'Manage CRM & leads', 'View reports'],
    isSystem: true
  },
  {
    name: 'Sales Manager',
    description: 'Oversees sales pipeline, orders, CRM leads, marketer performance, and revenue reports.',
    permissions: ['View dashboard', 'Manage sales', 'Manage orders', 'Manage CRM & leads', 'Manage marketers', 'View reports'],
    isSystem: true
  },
  {
    name: 'Sales Representative',
    description: 'Manages assigned leads, records sales, and tracks customer orders.',
    permissions: ['View dashboard', 'Manage sales', 'Manage orders', 'Manage CRM & leads'],
    isSystem: true
  },
  {
    name: 'Field Marketer',
    description: 'Executes campaigns, updates marketing tasks, and logs new CRM prospects.',
    permissions: ['View dashboard', 'Manage campaigns', 'Manage CRM & leads'],
    isSystem: true
  },
  {
    name: 'Inventory & Operations Manager',
    description: 'Controls warehouse stock, product movement allocations, orders, and operations reports.',
    permissions: ['View dashboard', 'Manage inventory', 'Manage orders', 'View reports'],
    isSystem: true
  },
  {
    name: 'Customer Support Agent',
    description: 'Handles customer enquiries, ShotoraAI channels, social inbox, and order follow-ups.',
    permissions: ['View dashboard', 'Handle enquiries', 'Manage orders'],
    isSystem: true
  },
  {
    name: 'Finance & Billing Officer',
    description: 'Manages company subscription billing, payment settings, sales records, and financial reports.',
    permissions: ['View dashboard', 'Manage sales', 'Manage billing', 'View reports'],
    isSystem: true
  },
  {
    name: 'Analyst / Viewer',
    description: 'Read-only access to the workspace dashboard and performance reports.',
    permissions: ['View dashboard', 'View reports'],
    isSystem: true
  }
];

/** Permission needed to read / write each tenant record kind. */
export const KIND_PERMISSIONS: Record<RecordKind, { read: string[]; write: string[] }> = {
  sale: { read: ['Manage sales'], write: ['Manage sales'] },
  order: { read: ['Manage orders'], write: ['Manage orders'] },
  enquiry: { read: ['Handle enquiries'], write: ['Handle enquiries'] },
  task: { read: ['View dashboard'], write: ['View dashboard'] },
  activity: { read: ['View dashboard'], write: ['View dashboard'] },
  branch: { read: ['Manage settings', 'Manage employees'], write: ['Manage settings'] },
  department: { read: ['Manage settings', 'Manage employees'], write: ['Manage settings'] },
  employee: { read: ['Manage employees'], write: ['Manage employees'] },
  role: { read: ['Manage employees', 'Manage settings'], write: ['Manage employees', 'Manage settings'] },
  social: { read: ['Manage campaigns', 'View dashboard'], write: ['Manage campaigns'] },
  campaign: { read: ['Manage campaigns', 'View dashboard', 'View reports'], write: ['Manage campaigns'] },
  email_campaign: { read: ['Manage campaigns', 'View reports'], write: ['Manage campaigns'] },
  collateral: { read: ['Manage campaigns', 'View dashboard'], write: ['Manage campaigns'] },
  social_post: { read: ['Manage campaigns', 'View dashboard'], write: ['Manage campaigns'] },
  social_inbox: { read: ['Manage campaigns', 'Handle enquiries', 'View dashboard'], write: ['Manage campaigns', 'Handle enquiries'] },
  ai_content: { read: ['Manage campaigns', 'View dashboard'], write: ['Manage campaigns'] },
  marketer_kym: { read: ['Manage marketers', 'View dashboard'], write: ['Manage marketers'] },
  crm_deal: { read: ['Manage CRM & leads', 'Manage sales', 'View dashboard', 'View reports'], write: ['Manage CRM & leads', 'Manage sales'] },
  commission: { read: ['Manage CRM & leads', 'Manage sales', 'Manage billing', 'View reports'], write: ['Manage CRM & leads', 'Manage billing'] },
  training_course: { read: ['Manage marketers', 'Manage campaigns', 'View dashboard'], write: ['Manage marketers', 'Manage settings'] },
  training_attempt: { read: ['Manage marketers', 'View dashboard', 'View reports'], write: ['View dashboard', 'Manage marketers'] },
  stock_item: { read: ['Manage inventory', 'Manage orders', 'View dashboard', 'View reports'], write: ['Manage inventory'] },
  stock_movement: { read: ['Manage inventory', 'Manage orders', 'View dashboard', 'View reports'], write: ['Manage inventory'] },
  shotora_vendor: { read: ['Handle enquiries', 'Manage settings', 'View dashboard'], write: ['Handle enquiries', 'Manage settings'] },
  shotora_event: { read: ['Handle enquiries', 'View dashboard'], write: ['Handle enquiries'] }
};

export interface EmployeeContext {
  id: string;
  name: string;
  email: string;
  role: string;
  permissions: string[];
}

export interface TenantRecord {
  id: string;
  companyId: string;
  kind: RecordKind;
  data: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface DayHours {
  closed: boolean;
  open: string;
  close: string;
}

export interface BusinessProfile {
  logoUrl: string;
  tradingName: string;
  description: string;
  website: string;
  phone: string;
  industry: string;
  category: string;
  registrationNumber: string;
  taxId: string;
  incorporationDate: string;
  registeredAddress: string;
  country: string;
  operatingHours: Record<'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun', DayHours>;
  timezone: string;
  brand: {
    primaryColor: string;
    secondaryColor: string;
    tagline: string;
    toneOfVoice: string;
    guidelines: string;
  };
  billing: {
    billingEmail: string;
    billingAddress: string;
    taxId: string;
    preferredMethod: string;
    invoiceNotes: string;
    autoRenew: boolean;
  };
}

export function defaultProfile(): BusinessProfile {
  const weekday: DayHours = { closed: false, open: '08:00', close: '17:00' };
  return {
    logoUrl: '',
    tradingName: '',
    description: '',
    website: '',
    phone: '',
    industry: '',
    category: '',
    registrationNumber: '',
    taxId: '',
    incorporationDate: '',
    registeredAddress: '',
    country: 'Nigeria',
    operatingHours: {
      mon: { ...weekday },
      tue: { ...weekday },
      wed: { ...weekday },
      thu: { ...weekday },
      fri: { ...weekday },
      sat: { closed: true, open: '09:00', close: '14:00' },
      sun: { closed: true, open: '09:00', close: '14:00' }
    },
    timezone: 'Africa/Lagos',
    brand: { primaryColor: '#2563eb', secondaryColor: '#1e1b6e', tagline: '', toneOfVoice: '', guidelines: '' },
    billing: {
      billingEmail: '',
      billingAddress: '',
      taxId: '',
      preferredMethod: 'Bank Transfer',
      invoiceNotes: '',
      autoRenew: true
    }
  };
}

function mergeProfile(base: BusinessProfile, patch: Record<string, any>): BusinessProfile {
  const out: any = { ...base };
  for (const key of Object.keys(base) as (keyof BusinessProfile)[]) {
    if (patch[key] === undefined) continue;
    if (key === 'operatingHours') {
      const hours: any = { ...base.operatingHours };
      for (const d of Object.keys(hours)) {
        const p = patch.operatingHours?.[d];
        if (p) {
          hours[d] = {
            closed: Boolean(p.closed),
            open: String(p.open || hours[d].open),
            close: String(p.close || hours[d].close)
          };
        }
      }
      out.operatingHours = hours;
    } else if (key === 'brand' || key === 'billing') {
      out[key] = { ...(base as any)[key], ...(typeof patch[key] === 'object' ? patch[key] : {}) };
      if (key === 'billing') out.billing.autoRenew = Boolean(out.billing.autoRenew);
    } else {
      out[key] = typeof patch[key] === 'string' ? patch[key] : String(patch[key] ?? '');
    }
  }
  return out as BusinessProfile;
}

const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const str = (v: unknown): string => (v === undefined || v === null ? '' : String(v));

export class TenantStore {
  private profilesFile: string;
  private recordsFile: string;
  private loginsFile: string;

  constructor(dataDir: string) {
    this.profilesFile = path.join(dataDir, 'tenant_profiles.json');
    this.recordsFile = path.join(dataDir, 'tenant_records.json');
    this.loginsFile = path.join(dataDir, 'employee_logins.json');
  }

  private readJson<T>(file: string, fallback: T): T {
    try {
      if (!fs.existsSync(file)) return fallback;
      return JSON.parse(fs.readFileSync(file, 'utf-8'));
    } catch {
      return fallback;
    }
  }

  private writeJson(file: string, data: unknown): void {
    fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf-8');
  }

  async getProfile(companyId: string): Promise<BusinessProfile> {
    if (isPostgresActive()) {
      const res = await getPool()!.query('SELECT profile FROM company_profiles WHERE company_id = $1', [companyId]);
      return mergeProfile(defaultProfile(), res.rows[0]?.profile || {});
    }
    const all = this.readJson<Record<string, any>>(this.profilesFile, {});
    return mergeProfile(defaultProfile(), all[companyId] || {});
  }

  async saveProfile(companyId: string, patch: Record<string, any>): Promise<BusinessProfile> {
    const merged = mergeProfile(await this.getProfile(companyId), patch);
    const nowIso = new Date().toISOString();
    if (isPostgresActive()) {
      await getPool()!.query(
        `INSERT INTO company_profiles (company_id, profile, updated_at) VALUES ($1, $2, $3)
         ON CONFLICT (company_id) DO UPDATE SET profile = EXCLUDED.profile, updated_at = EXCLUDED.updated_at`,
        [companyId, JSON.stringify(merged), nowIso]
      );
      return merged;
    }
    const all = this.readJson<Record<string, any>>(this.profilesFile, {});
    all[companyId] = merged;
    this.writeJson(this.profilesFile, all);
    return merged;
  }

  async listRecords(companyId: string, kind?: RecordKind): Promise<TenantRecord[]> {
    if (isPostgresActive()) {
      const res = kind
        ? await getPool()!.query(
            'SELECT * FROM company_records WHERE company_id = $1 AND kind = $2 ORDER BY created_at DESC LIMIT 1000',
            [companyId, kind]
          )
        : await getPool()!.query(
            'SELECT * FROM company_records WHERE company_id = $1 ORDER BY created_at DESC LIMIT 5000',
            [companyId]
          );
      return res.rows.map((r: any) => ({
        id: r.id,
        companyId: r.company_id,
        kind: r.kind,
        data: r.data || {},
        createdAt: new Date(r.created_at).toISOString(),
        updatedAt: new Date(r.updated_at).toISOString()
      }));
    }
    return this.readJson<TenantRecord[]>(this.recordsFile, [])
      .filter((r) => r.companyId === companyId && (!kind || r.kind === kind))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createRecord(companyId: string, kind: RecordKind, data: Record<string, any>): Promise<TenantRecord> {
    const nowIso = new Date().toISOString();
    const record: TenantRecord = {
      id: `${kind.slice(0, 3)}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      companyId,
      kind,
      data,
      createdAt: nowIso,
      updatedAt: nowIso
    };
    if (isPostgresActive()) {
      await getPool()!.query(
        `INSERT INTO company_records (id, company_id, kind, data, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$5)`,
        [record.id, companyId, kind, JSON.stringify(data), nowIso]
      );
      return record;
    }
    const all = this.readJson<TenantRecord[]>(this.recordsFile, []);
    all.push(record);
    this.writeJson(this.recordsFile, all);
    return record;
  }

  async updateRecord(
    companyId: string,
    kind: RecordKind,
    id: string,
    data: Record<string, any>
  ): Promise<TenantRecord | null> {
    const nowIso = new Date().toISOString();
    if (isPostgresActive()) {
      const res = await getPool()!.query(
        `UPDATE company_records SET data = $4, updated_at = $5
         WHERE id = $1 AND company_id = $2 AND kind = $3 RETURNING *`,
        [id, companyId, kind, JSON.stringify(data), nowIso]
      );
      if (res.rows.length === 0) return null;
      const r = res.rows[0];
      return {
        id: r.id,
        companyId: r.company_id,
        kind: r.kind,
        data: r.data || {},
        createdAt: new Date(r.created_at).toISOString(),
        updatedAt: nowIso
      };
    }
    const all = this.readJson<TenantRecord[]>(this.recordsFile, []);
    const idx = all.findIndex((r) => r.id === id && r.companyId === companyId && r.kind === kind);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], data, updatedAt: nowIso };
    this.writeJson(this.recordsFile, all);
    return all[idx];
  }

  async deleteRecord(companyId: string, kind: RecordKind, id: string): Promise<boolean> {
    if (isPostgresActive()) {
      const res = await getPool()!.query(
        'DELETE FROM company_records WHERE id = $1 AND company_id = $2 AND kind = $3',
        [id, companyId, kind]
      );
      return (res.rowCount || 0) > 0;
    }
    const all = this.readJson<TenantRecord[]>(this.recordsFile, []);
    const next = all.filter((r) => !(r.id === id && r.companyId === companyId && r.kind === kind));
    if (next.length === all.length) return false;
    this.writeJson(this.recordsFile, next);
    return true;
  }

  async findEmployeeLoginByEmail(
    email: string
  ): Promise<{ id: string; companyId: string; email: string; passwordHash: string } | null> {
    const normalized = email.trim().toLowerCase();
    if (isPostgresActive()) {
      const res = await getPool()!.query('SELECT * FROM employee_logins WHERE email = $1', [normalized]);
      if (res.rows.length === 0) return null;
      const r = res.rows[0];
      return { id: r.id, companyId: r.company_id, email: r.email, passwordHash: r.password_hash };
    }
    const all = this.readJson<any[]>(this.loginsFile, []);
    return all.find((l) => l.email === normalized) || null;
  }

  async setEmployeeLogin(companyId: string, recordId: string, email: string, passwordHash?: string): Promise<void> {
    const normalized = email.trim().toLowerCase();
    if (isPostgresActive()) {
      if (passwordHash) {
        await getPool()!.query(
          `INSERT INTO employee_logins (id, company_id, email, password_hash) VALUES ($1,$2,$3,$4)
           ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, password_hash = EXCLUDED.password_hash`,
          [recordId, companyId, normalized, passwordHash]
        );
      } else {
        await getPool()!.query('UPDATE employee_logins SET email = $2 WHERE id = $1 AND company_id = $3', [recordId, normalized, companyId]);
      }
      return;
    }
    const all = this.readJson<any[]>(this.loginsFile, []);
    const idx = all.findIndex((l) => l.id === recordId);
    if (idx >= 0) {
      all[idx] = { ...all[idx], email: normalized, passwordHash: passwordHash || all[idx].passwordHash };
    } else if (passwordHash) {
      all.push({ id: recordId, companyId, email: normalized, passwordHash });
    }
    this.writeJson(this.loginsFile, all);
  }

  async hasEmployeeLogin(recordId: string): Promise<boolean> {
    if (isPostgresActive()) {
      const res = await getPool()!.query('SELECT 1 FROM employee_logins WHERE id = $1', [recordId]);
      return res.rows.length > 0;
    }
    return this.readJson<any[]>(this.loginsFile, []).some((l) => l.id === recordId);
  }

  async deleteEmployeeLogin(recordId: string): Promise<void> {
    if (isPostgresActive()) {
      await getPool()!.query('DELETE FROM employee_logins WHERE id = $1', [recordId]);
      return;
    }
    this.writeJson(
      this.loginsFile,
      this.readJson<any[]>(this.loginsFile, []).filter((l) => l.id !== recordId)
    );
  }

  async touchEmployeeLogin(recordId: string): Promise<void> {
    if (isPostgresActive()) {
      await getPool()!.query('UPDATE employee_logins SET last_login_at = NOW() WHERE id = $1', [recordId]);
    }
  }

  /** Auto-seed all default roles for a company when none exist (or restore missing defaults). */
  async ensureDefaultRoles(companyId: string, restoreMissing = false): Promise<TenantRecord[]> {
    const existing = await this.listRecords(companyId, 'role');
    if (existing.length > 0 && !restoreMissing) return existing;
    const existingNames = new Set(existing.map((r) => String(r.data.name || '').trim().toLowerCase()));
    for (const def of DEFAULT_ROLES) {
      if (!existingNames.has(def.name.toLowerCase())) {
        await this.createRecord(companyId, 'role', {
          name: def.name,
          description: def.description,
          permissions: def.permissions,
          isSystem: Boolean(def.isSystem)
        });
      }
    }
    return this.listRecords(companyId, 'role');
  }

  /** Permissions granted by a role name within a company. */
  async permissionsForRole(companyId: string, roleName: string): Promise<string[]> {
    const roles = await this.ensureDefaultRoles(companyId);
    const role = roles.find((r) => String(r.data.name || '').toLowerCase() === roleName.trim().toLowerCase());
    const perms: string[] = Array.isArray(role?.data.permissions) ? role!.data.permissions : [];
    return perms.filter((p) => (PERMISSIONS as readonly string[]).includes(p));
  }

  /** Resolve the live employee identity + permissions (role + optional per-user extraPermissions). */
  async resolveEmployee(companyId: string, recordId: string): Promise<EmployeeContext | null> {
    const employees = await this.listRecords(companyId, 'employee');
    const rec = employees.find((e) => e.id === recordId);
    if (!rec) return null;
    if (String(rec.data.status || 'Active') === 'Inactive') return null;
    if (!(await this.hasEmployeeLogin(recordId))) return null;
    const role = String(rec.data.role || '');
    const rolePerms = role ? await this.permissionsForRole(companyId, role) : [];
    const extra: string[] = Array.isArray(rec.data.extraPermissions)
      ? rec.data.extraPermissions.filter((p: string) => (PERMISSIONS as readonly string[]).includes(p))
      : [];
    const merged = Array.from(new Set([...rolePerms, ...extra]));
    return {
      id: rec.id,
      name: String(rec.data.name || ''),
      email: String(rec.data.email || ''),
      role,
      permissions: merged
    };
  }

  async buildOverview(company: CompanyRecord, access: AccessState) {
    const [records, profile] = await Promise.all([this.listRecords(company.id), this.getProfile(company.id)]);
    const by = (k: RecordKind) => records.filter((r) => r.kind === k);
    const sales = by('sale');
    const orders = by('order');
    const enquiries = by('enquiry');
    const tasks = by('task');
    const activities = by('activity');
    const social = by('social');
    const hubCampaigns = by('campaign');
    const socialPosts = by('social_post');
    const socialInbox = by('social_inbox');
    const crmDeals = by('crm_deal');
    const stockItems = by('stock_item');
    const ws = company.workspace;

    const dateOf = (r: TenantRecord) => {
      const d = r.data.date ? new Date(r.data.date) : new Date(r.createdAt);
      return Number.isNaN(d.getTime()) ? new Date(r.createdAt) : d;
    };

    // Revenue = recorded sales + fulfilled orders + closed-won CRM deals
    const revenueItems = [
      ...sales.map((r) => ({ amount: num(r.data.amount), date: dateOf(r), customer: str(r.data.customer), marketer: str(r.data.marketer) })),
      ...orders
        .filter((r) => r.data.status === 'Fulfilled')
        .map((r) => ({ amount: num(r.data.amount), date: dateOf(r), customer: str(r.data.customer), marketer: str(r.data.marketer) })),
      ...crmDeals
        .filter((r) => str(r.data.stage) === 'Closed Won')
        .map((r) => ({ amount: num(r.data.value), date: dateOf(r), customer: str(r.data.clientName), marketer: str(r.data.assignedTo) }))
    ];
    const totalRevenue = revenueItems.reduce((s, i) => s + i.amount, 0);

    const now = new Date();
    const revenueSeries: { label: string; value: number }[] = [];
    for (let m = 5; m >= 0; m--) {
      const start = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - m + 1, 1);
      revenueSeries.push({
        label: start.toLocaleString('en', { month: 'short' }),
        value: revenueItems.filter((i) => i.date >= start && i.date < end).reduce((s, i) => s + i.amount, 0)
      });
    }

    const closedWon = ws.leads.filter((l) => l.stage === 'Closed Won');
    const customerSet = new Set<string>();
    revenueItems.forEach((i) => i.customer && customerSet.add(i.customer.trim().toLowerCase()));
    closedWon.forEach((l) => l.clientName && customerSet.add(l.clientName.trim().toLowerCase()));

    const leadStages = ['New', 'Qualified', 'Proposal', 'Closed Won'].map((stage) => ({
      stage,
      count: ws.leads.filter((l) => l.stage === stage).length,
      value: ws.leads.filter((l) => l.stage === stage).reduce((s, l) => s + (l.value || 0), 0)
    }));

    const activeCampaigns =
      ws.campaigns.filter((c) => c.status === 'Active').length +
      hubCampaigns.filter((c) => str(c.data.status) === 'Active').length;
    const totalCampaigns = ws.campaigns.length + hubCampaigns.length;
    const pendingApprovalCampaigns = hubCampaigns.filter((c) => str(c.data.status) === 'Pending Approval');

    const followers = social.reduce((s, r) => s + num(r.data.followers), 0);
    const engagementVals = social.map((r) => num(r.data.engagement)).filter((v) => v > 0);
    const socialPerformance = {
      accounts: social.length,
      connected: social.filter((r) => (r.data.status || 'Connected') === 'Connected').length,
      totalFollowers: followers,
      avgEngagement: engagementVals.length ? engagementVals.reduce((a, b) => a + b, 0) / engagementVals.length : 0,
      platforms: social.map((r) => ({
        id: r.id,
        platform: str(r.data.platform),
        handle: str(r.data.handle),
        followers: num(r.data.followers),
        engagement: num(r.data.engagement)
      }))
    };

    const inventoryValue =
      ws.inventory.reduce((s, i) => s + (i.warehouseStock || 0) * (i.unitPrice || 0), 0) +
      stockItems.reduce((s, r) => s + num(r.data.warehouseStock) * num(r.data.unitPrice), 0);
    const allocatedValue =
      ws.inventory.reduce((s, i) => s + (i.allocatedToMarketers || 0) * (i.unitPrice || 0), 0) +
      stockItems.reduce((s, r) => s + num(r.data.allocatedToMarketers) * num(r.data.unitPrice), 0);
    const lowStockLegacy = ws.inventory.filter((i) => i.status === 'Low Stock').map((i) => i.product);
    const lowStockNew = stockItems
      .filter((r) => ['Low Stock', 'Out of Stock'].includes(str(r.data.status)))
      .map((r) => str(r.data.product));
    const lowStockNames = [...lowStockLegacy, ...lowStockNew];
    const totalInventoryItems = ws.inventory.length + stockItems.length;
    const totalInventoryUnits =
      ws.inventory.reduce((s, i) => s + (i.warehouseStock || 0), 0) +
      stockItems.reduce((s, r) => s + num(r.data.warehouseStock), 0);

    const pendingOrders = orders.filter((r) => ['Pending', 'Processing'].includes(str(r.data.status) || 'Pending'));
    const openEnquiries = enquiries.filter((r) => (str(r.data.status) || 'Open') !== 'Resolved');
    const aiHandled = enquiries.filter((r) => r.data.handledBy === 'AI').length;
    const resolved = enquiries.filter((r) => r.data.status === 'Resolved').length;
    const aiStats = {
      totalEnquiries: enquiries.length,
      aiHandled,
      humanHandled: enquiries.length - aiHandled,
      aiSharePct: enquiries.length ? Math.round((aiHandled / enquiries.length) * 100) : 0,
      resolutionRatePct: enquiries.length ? Math.round((resolved / enquiries.length) * 100) : 0,
      avgResponseSec: ws.shotoraChannels.avgResponseSec,
      phoneNumber: ws.shotoraChannels.phoneNumber,
      whatsappLine: ws.shotoraChannels.whatsappLine,
      webChatStatus: ws.shotoraChannels.webChatStatus
    };

    const marketerPerformance = ws.marketers
      .map((m) => {
        const mine = ws.leads.filter((l) => l.assignedTo === m.name);
        const won = mine.filter((l) => l.stage === 'Closed Won');
        const directSales = revenueItems.filter((i) => i.marketer && i.marketer === m.name);
        return {
          id: m.id,
          name: m.name,
          role: m.role,
          territory: m.territory,
          kymStatus: m.kymStatus,
          leads: mine.length,
          closedWon: won.length,
          conversionPct: mine.length ? Math.round((won.length / mine.length) * 100) : 0,
          revenue: won.reduce((s, l) => s + (l.value || 0), 0) + directSales.reduce((s, i) => s + i.amount, 0)
        };
      })
      .sort((a, b) => b.revenue - a.revenue);

    const pendingTasks = tasks
      .filter((r) => (str(r.data.status) || 'Pending') !== 'Done')
      .sort((a, b) => str(a.data.due || '9999').localeCompare(str(b.data.due || '9999')));

    const todayIso = now.toISOString().slice(0, 10);
    const notifications: { id: string; severity: 'info' | 'warning' | 'danger'; title: string; detail: string; link: string }[] = [];
    if (access.effectiveStatus === 'trial' && access.trialDaysRemaining <= 3) {
      notifications.push({
        id: 'trial',
        severity: 'warning',
        title: `Free trial ends in ${access.trialDaysRemaining} day(s)`,
        detail: 'Subscribe to keep all 6 modules unlocked.',
        link: '/dashboard/settings/billing'
      });
    }
    if (access.effectiveStatus === 'limited') {
      notifications.push({
        id: 'limited',
        severity: 'danger',
        title: 'Trial ended — 2 modules active',
        detail: 'Subscribe to unlock the remaining modules.',
        link: '/dashboard/settings/billing'
      });
    }
    if (pendingOrders.length) {
      notifications.push({
        id: 'orders',
        severity: 'info',
        title: `${pendingOrders.length} pending order(s)`,
        detail: 'Orders awaiting processing or fulfilment.',
        link: '/dashboard/sales'
      });
    }
    if (openEnquiries.length) {
      notifications.push({
        id: 'enq',
        severity: 'info',
        title: `${openEnquiries.length} open customer enquiry(ies)`,
        detail: 'Respond or let ShotoraAI resolve them.',
        link: '/dashboard/enquiries'
      });
    }
    const overdue = pendingTasks.filter((t) => t.data.due && str(t.data.due) < todayIso);
    if (overdue.length) {
      notifications.push({
        id: 'overdue',
        severity: 'danger',
        title: `${overdue.length} overdue task(s)`,
        detail: str(overdue[0].data.title),
        link: '/dashboard/tasks'
      });
    }
    if (lowStockNames.length) {
      notifications.push({
        id: 'stock',
        severity: 'warning',
        title: `${lowStockNames.length} item(s) low on stock`,
        detail: lowStockNames.slice(0, 3).join(', '),
        link: '/dashboard/inventory-movement'
      });
    }
    const pendingKym = ws.marketers.filter((m) => m.kymStatus !== 'Verified').length;
    if (pendingKym) {
      notifications.push({
        id: 'kym',
        severity: 'info',
        title: `${pendingKym} marketer(s) awaiting KYM verification`,
        detail: 'Background checks in progress.',
        link: '/dashboard/recruitment-kym'
      });
    }
    if (pendingApprovalCampaigns.length) {
      notifications.push({
        id: 'campaigns-pending',
        severity: 'warning',
        title: `${pendingApprovalCampaigns.length} campaign(s) awaiting approval`,
        detail: str(pendingApprovalCampaigns[0].data.name),
        link: '/dashboard/marketing-tools'
      });
    }
    const pendingSocialPosts = socialPosts.filter((p) => str(p.data.status) === 'Pending Approval');
    const unreadSocialInbox = socialInbox.filter((m) => (str(m.data.status) || 'Unread') === 'Unread');
    if (pendingSocialPosts.length) {
      notifications.push({
        id: 'social-pending',
        severity: 'warning',
        title: `${pendingSocialPosts.length} social post(s) awaiting approval`,
        detail: str(pendingSocialPosts[0].data.platform) + ' — ' + str(pendingSocialPosts[0].data.caption).slice(0, 60),
        link: '/dashboard/marketing-tools/social'
      });
    }
    if (unreadSocialInbox.length) {
      notifications.push({
        id: 'social-inbox',
        severity: 'info',
        title: `${unreadSocialInbox.length} unread social inbox message(s)`,
        detail: `${str(unreadSocialInbox[0].data.platform)}: ${str(unreadSocialInbox[0].data.author)}`,
        link: '/dashboard/marketing-tools/social'
      });
    }
    if (!profile.registrationNumber || !profile.industry) {
      notifications.push({
        id: 'profile',
        severity: 'info',
        title: 'Complete your business profile',
        detail: 'Add registration details and industry in Business Settings.',
        link: '/dashboard/settings/profile'
      });
    }

    return {
      currency: 'NGN',
      sales: {
        totalRevenue,
        salesCount: revenueItems.length,
        averageOrderValue: revenueItems.length ? totalRevenue / revenueItems.length : 0,
        revenueSeries
      },
      leads: {
        total: ws.leads.length,
        pipelineValue: ws.leads.filter((l) => l.stage !== 'Closed Won').reduce((s, l) => s + (l.value || 0), 0),
        stages: leadStages,
        customers: customerSet.size
      },
      campaigns: {
        active: activeCampaigns,
        total: totalCampaigns,
        pendingApproval: pendingApprovalCampaigns.length
      },
      social: socialPerformance,
      teamActivities: activities.slice(0, 8).map((r) => ({
        id: r.id,
        marketer: str(r.data.marketer),
        activity: str(r.data.activity),
        date: str(r.data.date) || r.createdAt.slice(0, 10)
      })),
      inventory: {
        valuation: inventoryValue,
        allocatedValue,
        items: totalInventoryItems,
        units: totalInventoryUnits,
        lowStock: lowStockNames.length
      },
      orders: {
        pendingCount: pendingOrders.length,
        pendingValue: pendingOrders.reduce((s, r) => s + num(r.data.amount), 0),
        total: orders.length
      },
      enquiries: { open: openEnquiries.length, total: enquiries.length },
      ai: aiStats,
      marketerPerformance,
      subscription: {
        status: access.effectiveStatus,
        tier: company.subscriptionTier,
        billingCycle: company.billingCycle,
        trialDaysRemaining: access.trialDaysRemaining,
        modulesUnlocked: access.unlockedModules.length,
        modulesTotal: 6,
        usage: {
          marketers: ws.marketers.length,
          leads: ws.leads.length,
          campaigns: totalCampaigns,
          inventoryItems: totalInventoryItems,
          employees: by('employee').length,
          branches: by('branch').length
        }
      },
      pendingTasks: pendingTasks.slice(0, 8).map((r) => ({
        id: r.id,
        title: str(r.data.title),
        due: str(r.data.due),
        priority: str(r.data.priority) || 'Normal'
      })),
      notifications
    };
  }
}
