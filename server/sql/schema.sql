-- Pryce Intercontinental Services Ltd (Pryce)
-- Production PostgreSQL Schema (Auto-executed on server startup)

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
