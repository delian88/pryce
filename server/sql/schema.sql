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

-- Admin & Platform Management Tables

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

-- PRD v1.0 Tables: Prepaid Ad Wallet & Double-Entry Integer-Kobo Ledger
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

-- Pryce Advisor AI Consultation Sessions & Expert Review Desk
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

-- Super Admin Partner Integration Gateway Vault & Health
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

-- Business KYB / CAC Verification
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

-- NDPA Consent, DPA & Global Opt-Out Records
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

-- Phase 2 Outdoor & Broadcast Media Inventory & Bookings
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

-- Pryce Loyalty White-Label Token Programs & Ledger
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

-- Pryce Reach B2B Outreach Campaigns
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

-- Restricted-Category Compliance Review Queue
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
