import { Pool, PoolConfig } from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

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
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  trial_ends_at TIMESTAMPTZ NOT NULL,
  subscription_status TEXT NOT NULL DEFAULT 'trial',
  subscription_tier TEXT,
  billing_cycle TEXT,
  subscribed_at TIMESTAMPTZ
);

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
  monthly_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  annual_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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
`;

export async function initDatabase(): Promise<boolean> {
  const config = getDatabaseConfig();
  if (!config) {
    console.log('[Pryce DB] No DATABASE_URL detected; using local JSON file persistence.');
    return false;
  }

  try {
    pool = new Pool(config);
    await pool.query('SELECT 1');

    // Load schema.sql if present, otherwise use inline SQL
    const schemaPath = path.resolve(__dirname, '../sql/schema.sql');
    const sql = fs.existsSync(schemaPath) ? fs.readFileSync(schemaPath, 'utf-8') : MIGRATION_SQL;
    await pool.query(sql);

    dbConnected = true;
    console.log('[Pryce DB] Connected to PostgreSQL and verified all 14 production tables.');
    return true;
  } catch (err) {
    console.error('[Pryce DB] PostgreSQL connection/migration failed, falling back to JSON storage:', err);
    pool = null;
    dbConnected = false;
    return false;
  }
}
