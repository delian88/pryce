import { Pool, PoolConfig } from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns/promises';
import { createLogger, describeError } from './logger.js';

const log = createLogger('DB');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let pool: Pool | null = null;
let dbConnected = false;

export function getDatabaseConfig(): PoolConfig | null {
  const connectionString =
    process.env.DATABASE_URL ||
    process.env.DATABASE_PRIVATE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRESQL_URL ||
    process.env.PRYCE_DATABASE_URL ||
    process.env.DB_URL;

  const pgHost = process.env.PGHOST || process.env.DB_HOST;
  const pgPort = process.env.PGPORT || process.env.DB_PORT;
  const pgDatabase = process.env.PGDATABASE || process.env.DB_NAME || process.env.POSTGRES_DB;
  const pgUser = process.env.PGUSER || process.env.DB_USER || process.env.POSTGRES_USER;
  const pgPassword = process.env.PGPASSWORD || process.env.DB_PASSWORD || process.env.POSTGRES_PASSWORD;

  const hasDiscretePg = Boolean(pgHost && pgDatabase && pgUser);

  if (!connectionString && !hasDiscretePg) {
    return null;
  }

  const sslDisabled =
    process.env.DATABASE_SSL === 'false' ||
    process.env.PGSSLMODE === 'disable' ||
    (connectionString ? /localhost|127\.0\.0\.1|sslmode=disable/i.test(connectionString) : false);

  const ssl = sslDisabled ? false : { rejectUnauthorized: false };

  if (connectionString) {
    return {
      connectionString,
      ssl,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000
    };
  }

  return {
    host: pgHost,
    port: pgPort ? Number(pgPort) : 5432,
    database: pgDatabase,
    user: pgUser,
    password: pgPassword,
    ssl,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  };
}

export function getPool(): Pool | null {
  return pool;
}

export function isPostgresActive(): boolean {
  return dbConnected && pool !== null;
}

const MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  company_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  industry TEXT,
  password_hash TEXT NOT NULL,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  otp_code_hash TEXT,
  otp_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  trial_ends_at TIMESTAMPTZ NOT NULL,
  subscription_status TEXT NOT NULL DEFAULT 'trial',
  subscription_tier TEXT,
  billing_cycle TEXT,
  subscribed_at TIMESTAMPTZ
);

ALTER TABLE companies ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS otp_code_hash TEXT;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS otp_expires_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS marketers (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  territory TEXT NOT NULL,
  kym_status TEXT NOT NULL DEFAULT 'Pending',
  qr_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_marketers_company_id ON marketers(company_id);

CREATE TABLE IF NOT EXISTS crm_leads (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  client_name TEXT NOT NULL,
  channel TEXT NOT NULL,
  stage TEXT NOT NULL DEFAULT 'New',
  value NUMERIC(14, 2) NOT NULL DEFAULT 0,
  assigned_to TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_leads_company_id ON crm_leads(company_id);

CREATE TABLE IF NOT EXISTS marketing_campaigns (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  tool TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active',
  reach TEXT NOT NULL DEFAULT 'Targeted audience',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_marketing_campaigns_company_id ON marketing_campaigns(company_id);

CREATE TABLE IF NOT EXISTS inventory_items (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  product TEXT NOT NULL,
  warehouse_stock INTEGER NOT NULL DEFAULT 0,
  allocated_to_marketers INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Healthy',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inventory_items_company_id ON inventory_items(company_id);

CREATE TABLE IF NOT EXISTS training_modules (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  progress_pct INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Not Started',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_training_modules_company_id ON training_modules(company_id);

CREATE TABLE IF NOT EXISTS shotora_channels (
  company_id TEXT PRIMARY KEY REFERENCES companies(id) ON DELETE CASCADE,
  phone_number TEXT NOT NULL DEFAULT 'Pending Provisioning',
  whatsapp_line TEXT NOT NULL DEFAULT 'Pending Provisioning',
  web_chat_status TEXT NOT NULL DEFAULT 'Pending Setup',
  avg_response_sec NUMERIC(5, 2) NOT NULL DEFAULT 3.2,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE inventory_items ADD COLUMN IF NOT EXISTS unit_price NUMERIC(14, 2) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS company_profiles (
  company_id TEXT PRIMARY KEY REFERENCES companies(id) ON DELETE CASCADE,
  profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS company_records (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_company_records_company_kind ON company_records(company_id, kind);
CREATE TABLE IF NOT EXISTS employee_logins (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_employee_logins_company ON employee_logins(company_id);
CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'super_admin',
  password_hash TEXT NOT NULL,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscription_packages (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  badge TEXT,
  team_size TEXT NOT NULL,
  tagline TEXT NOT NULL,
  weekly_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  monthly_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  annual_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'NGN',
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE subscription_packages ADD COLUMN IF NOT EXISTS weekly_price NUMERIC(14, 2) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  company_id TEXT,
  company_name TEXT NOT NULL,
  tier TEXT NOT NULL,
  billing_cycle TEXT NOT NULL DEFAULT 'monthly',
  amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'Pending',
  reference TEXT NOT NULL,
  method TEXT NOT NULL DEFAULT 'Bank Transfer',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at DESC);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_type TEXT NOT NULL,
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS email_logs (
  id TEXT PRIMARY KEY,
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  template TEXT NOT NULL,
  status TEXT NOT NULL,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_email_logs_created_at ON email_logs(created_at DESC);

-- PRD v1.0 Tables: Prepaid Ad Wallet & Double-Entry Integer-Kobo Ledger (MON-1..MON-4, MON-8)
CREATE TABLE IF NOT EXISTS wallet_accounts (
  company_id TEXT PRIMARY KEY REFERENCES companies(id) ON DELETE CASCADE,
  balance_kobo BIGINT NOT NULL DEFAULT 0 CHECK (balance_kobo >= 0),
  held_kobo BIGINT NOT NULL DEFAULT 0 CHECK (held_kobo >= 0),
  virtual_account_number TEXT,
  virtual_bank_name TEXT DEFAULT 'Uverus Banking (Wema/Providus Rail)',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wallet_ledger (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  idempotency_key TEXT UNIQUE NOT NULL,
  entry_type TEXT NOT NULL,
  amount_kobo BIGINT NOT NULL,
  vat_kobo BIGINT NOT NULL DEFAULT 0,
  balance_after_kobo BIGINT NOT NULL,
  reference TEXT,
  description TEXT NOT NULL DEFAULT '',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wallet_ledger_company ON wallet_ledger(company_id, created_at DESC);

-- Pryce Advisor AI Consultation Sessions & Expert Review Desk (ADV-1..ADV-7, OPS-3)
CREATE TABLE IF NOT EXISTS advisor_sessions (
  id TEXT PRIMARY KEY,
  company_id TEXT,
  email TEXT,
  phone TEXT,
  business_name TEXT NOT NULL DEFAULT '',
  intake JSONB NOT NULL DEFAULT '{}'::jsonb,
  recommendation JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'completed',
  version INTEGER NOT NULL DEFAULT 1,
  expert_notes TEXT DEFAULT '',
  reviewed_by TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_advisor_sessions_created ON advisor_sessions(created_at DESC);

-- Super Admin Partner Integration Gateway Vault & Health (ADM-1, INT-1, INT-4, INT-7, OPS-7)
CREATE TABLE IF NOT EXISTS partner_integrations (
  partner_id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  category TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'test',
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  health_status TEXT NOT NULL DEFAULT 'unconfigured',
  last_tested_at TIMESTAMPTZ,
  last_error TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Business KYB / CAC Verification (ACC-2)
CREATE TABLE IF NOT EXISTS kyb_verifications (
  company_id TEXT PRIMARY KEY REFERENCES companies(id) ON DELETE CASCADE,
  rc_number TEXT DEFAULT '',
  business_type TEXT DEFAULT 'Limited Liability (RC)',
  tin TEXT DEFAULT '',
  registered_name TEXT DEFAULT '',
  provider TEXT DEFAULT 'Dojah / Prembly',
  status TEXT NOT NULL DEFAULT 'unverified',
  document_url TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  verified_by TEXT DEFAULT '',
  documents JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE kyb_verifications ADD COLUMN IF NOT EXISTS documents JSONB NOT NULL DEFAULT '[]'::jsonb;

-- NDPA Consent, DPA & Global Opt-Out Records (ACC-5, INT-10, LEG-1)
CREATE TABLE IF NOT EXISTS consent_records (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  record_type TEXT NOT NULL,
  version TEXT DEFAULT '2026-v1',
  lawful_basis TEXT DEFAULT 'Contract / Explicit Consent',
  contact_identifier TEXT DEFAULT '',
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_consent_company ON consent_records(company_id, created_at DESC);

-- Phase 2 Outdoor & Broadcast Media Inventory & Bookings (MED-1..MED-7, OPS-2, OPS-3)
CREATE TABLE IF NOT EXISTS media_inventory (
  id TEXT PRIMARY KEY,
  media_type TEXT NOT NULL,
  title TEXT NOT NULL,
  state TEXT NOT NULL,
  city TEXT NOT NULL,
  lga TEXT DEFAULT '',
  format TEXT NOT NULL,
  rate_kobo BIGINT NOT NULL,
  estimated_reach INTEGER NOT NULL DEFAULT 0,
  cpm_kobo BIGINT NOT NULL DEFAULT 0,
  availability TEXT NOT NULL DEFAULT 'available',
  held_until TIMESTAMPTZ,
  held_by_company_id TEXT,
  arcon_required BOOLEAN NOT NULL DEFAULT TRUE,
  lasaa_required BOOLEAN NOT NULL DEFAULT FALSE,
  photo_url TEXT DEFAULT '',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media_bookings (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal_kobo BIGINT NOT NULL DEFAULT 0,
  vat_kobo BIGINT NOT NULL DEFAULT 0,
  total_kobo BIGINT NOT NULL DEFAULT 0,
  deposit_pct INTEGER NOT NULL DEFAULT 50,
  deposit_kobo BIGINT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'quote_requested',
  version INTEGER NOT NULL DEFAULT 1,
  arcon_ref TEXT DEFAULT '',
  lasaa_permit TEXT DEFAULT '',
  proof_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  flight_start TEXT DEFAULT '',
  flight_end TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_bookings_company ON media_bookings(company_id, created_at DESC);

-- Pryce Loyalty White-Label Token Programs & Ledger (LOY-1..LOY-6, OPS-4)
CREATE TABLE IF NOT EXISTS loyalty_programs (
  company_id TEXT PRIMARY KEY REFERENCES companies(id) ON DELETE CASCADE,
  brand_name TEXT NOT NULL DEFAULT '',
  token_name TEXT NOT NULL DEFAULT 'Reward Points',
  earn_rate_naira INTEGER NOT NULL DEFAULT 100,
  token_value_kobo INTEGER NOT NULL DEFAULT 100,
  expiry_months INTEGER NOT NULL DEFAULT 12,
  daily_cap_tokens INTEGER NOT NULL DEFAULT 500,
  prepaid_credit_kobo BIGINT NOT NULL DEFAULT 0 CHECK (prepaid_credit_kobo >= 0),
  tiers JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS loyalty_ledger (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  customer_phone TEXT NOT NULL,
  entry_type TEXT NOT NULL,
  tokens INTEGER NOT NULL,
  receipt_hash TEXT,
  verification_status TEXT NOT NULL DEFAULT 'approved',
  channel TEXT NOT NULL DEFAULT 'whatsapp',
  reference TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, receipt_hash)
);

CREATE INDEX IF NOT EXISTS idx_loyalty_ledger_company ON loyalty_ledger(company_id, created_at DESC);

-- Pryce Reach B2B Outreach Campaigns (RCH-1..RCH-4)
CREATE TABLE IF NOT EXISTS reach_campaigns (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  estimated_contacts INTEGER NOT NULL DEFAULT 0,
  estimated_cost_kobo BIGINT NOT NULL DEFAULT 0,
  sequence_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'draft',
  contacts_reached INTEGER NOT NULL DEFAULT 0,
  replies INTEGER NOT NULL DEFAULT 0,
  meetings_booked INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Restricted-Category Compliance Review Queue (ADM-4: loans, betting, health, alcohol)
CREATE TABLE IF NOT EXISTS restricted_reviews (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  company_name TEXT NOT NULL,
  campaign_title TEXT NOT NULL,
  category TEXT NOT NULL,
  arcon_ref TEXT DEFAULT '',
  nafdac_ref TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  reviewer_email TEXT DEFAULT '',
  reviewer_notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

const URL_ENV_VARS = [
  'DATABASE_URL',
  'DATABASE_PRIVATE_URL',
  'POSTGRES_URL',
  'POSTGRES_PRISMA_URL',
  'POSTGRESQL_URL',
  'PRYCE_DATABASE_URL',
  'DB_URL'
];

interface DatabaseTarget {
  source: string;
  host?: string;
  port?: number;
  database?: string;
  user?: string;
  passwordSet: boolean;
  sslmodeInUrl?: string;
}

/** Describe where we are connecting, without secrets. */
function describeDatabaseTarget(config: PoolConfig): DatabaseTarget {
  if (config.connectionString) {
    const source = URL_ENV_VARS.find((k) => process.env[k]) || 'connection string';
    try {
      const u = new URL(config.connectionString);
      return {
        source,
        host: u.hostname,
        port: u.port ? Number(u.port) : 5432,
        database: decodeURIComponent(u.pathname.replace(/^\//, '')) || undefined,
        user: decodeURIComponent(u.username) || undefined,
        passwordSet: Boolean(u.password),
        sslmodeInUrl: u.searchParams.get('sslmode') || undefined
      };
    } catch {
      return { source: `${source} (unparseable URL)`, passwordSet: false };
    }
  }
  return {
    source: 'PGHOST/PGDATABASE/PGUSER (discrete vars)',
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.user,
    passwordSet: Boolean(config.password)
  };
}

function hintFor(err: unknown, target: DatabaseTarget): string | null {
  const e = err as { code?: string; message?: string };
  const host = target.host || '';
  switch (e?.code) {
    case 'ENETUNREACH':
    case 'EHOSTUNREACH':
      return host.includes('supabase.co') && !host.includes('pooler')
        ? 'Supabase direct connections are IPv6-only and this network has no IPv6 route. Use the Session pooler connection string (aws-0-<region>.pooler.supabase.com:5432, user postgres.<project-ref>).'
        : 'Host unreachable from this network. If the host is IPv6-only, this network/container may lack IPv6.';
    case 'ENOTFOUND':
    case 'EAI_AGAIN':
      return 'DNS lookup failed. Check the hostname in the connection string.';
    case 'ECONNREFUSED':
      return 'Nothing is listening at that host/port. Check the port and that the database is running.';
    case 'ETIMEDOUT':
      return 'Connection timed out. A firewall or network restriction may be blocking the port.';
    case '28P01':
      return 'Password authentication failed. Check the password (special characters must be URL-encoded). For the Supabase pooler the user must be postgres.<project-ref>.';
    case '3D000':
      return 'The database name does not exist.';
    case 'SELF_SIGNED_CERT_IN_CHAIN':
    case 'UNABLE_TO_VERIFY_LEAF_SIGNATURE':
    case 'DEPTH_ZERO_SELF_SIGNED_CERT':
      return 'TLS certificate not trusted. Remove sslmode=require/verify-full from the URL (it overrides DATABASE_SSL).';
  }
  if (/tenant or user not found/i.test(e?.message || '')) {
    return 'Supabase pooler did not recognise the user. It must be postgres.<project-ref>, and the region in the host must match the project.';
  }
  if (/does not support SSL/i.test(e?.message || '')) {
    return 'Server does not support SSL. Set DATABASE_SSL=false.';
  }
  return null;
}

export async function initDatabase(): Promise<boolean> {
  const config = getDatabaseConfig();
  if (!config) {
    log.warn(
      `No database configured (checked ${URL_ENV_VARS.join(', ')} and PGHOST/PGDATABASE/PGUSER). Storage mode: JSON files.`
    );
    return false;
  }

  const target = describeDatabaseTarget(config);
  log.info('Database target', {
    source: target.source,
    host: target.host,
    port: target.port,
    database: target.database,
    user: target.user,
    passwordSet: target.passwordSet,
    ssl: config.ssl === false ? 'disabled' : 'enabled (certificate not verified)',
    sslmodeInUrl: target.sslmodeInUrl ?? '(none)',
    DATABASE_SSL: process.env.DATABASE_SSL ?? '(unset)'
  });
  if (target.sslmodeInUrl && config.ssl !== false) {
    log.warn(`sslmode=${target.sslmodeInUrl} in the URL overrides the app's SSL setting and may enforce certificate verification.`);
  }

  if (target.host) {
    try {
      const addrs = await dns.lookup(target.host, { all: true });
      const v4 = addrs.filter((a) => a.family === 4).map((a) => a.address);
      const v6 = addrs.filter((a) => a.family === 6).map((a) => a.address);
      log.info(`DNS ${target.host}: IPv4=[${v4.join(', ') || 'none'}] IPv6=[${v6.join(', ') || 'none'}]`);
      if (v4.length === 0 && v6.length > 0) {
        log.warn('Host resolves to IPv6 only. Connection will fail if this network/container has no IPv6 route.');
      }
    } catch (err) {
      log.error(`DNS lookup failed for ${target.host}`, describeError(err));
    }
  }

  const started = Date.now();
  try {
    pool = new Pool(config);
    pool.on('error', (err) => log.error('Idle PostgreSQL client error', describeError(err)));

    await pool.query('SELECT 1');
    const { rows } = await pool.query('SELECT current_user, current_database(), version()');
    log.info(`Connected in ${Date.now() - started}ms as ${rows[0].current_user} to ${rows[0].current_database}`);
    log.debug(`Server version: ${rows[0].version}`);

    // Apply schema.sql if present, then also run idempotent MIGRATION_SQL so new tables always apply
    const schemaPath = path.resolve(__dirname, '../sql/schema.sql');
    const useFile = fs.existsSync(schemaPath);
    const schemaStart = Date.now();
    if (useFile) {
      await pool.query(fs.readFileSync(schemaPath, 'utf-8'));
    }
    await pool.query(MIGRATION_SQL);
    const tables = await pool.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
    );
    log.info(
      `Schema applied from ${useFile ? schemaPath : 'inline SQL'} in ${Date.now() - schemaStart}ms; ${tables.rows.length} public tables`
    );
    log.debug(`Tables: ${tables.rows.map((r) => r.table_name).join(', ')}`);

    dbConnected = true;
    log.info('Storage mode: PostgreSQL');
    return true;
  } catch (err) {
    log.error(`PostgreSQL connection/migration failed after ${Date.now() - started}ms`, describeError(err));
    const hint = hintFor(err, target);
    if (hint) log.error(`Hint: ${hint}`);
    log.warn('Storage mode: JSON files (FALLBACK). Data will NOT be written to PostgreSQL.');
    await pool?.end().catch(() => {});
    pool = null;
    dbConnected = false;
    return false;
  }
}
