import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { getPool, isPostgresActive } from './db.js';

/** MON-1: 7.5% VAT calculated in integer kobo, rounded half-up */
export function calcVatKobo(subtotalKobo: number): number {
  return Math.floor((Math.max(0, Math.round(subtotalKobo)) * 75 + 500) / 1000);
}

export interface PartnerDefinition {
  partnerId: string;
  displayName: string;
  category: string;
  defaultTestUrl: string;
  defaultLiveUrl: string;
  fields: string[];
}

export const PARTNER_DEFINITIONS: PartnerDefinition[] = [
  {
    partnerId: 'ignite_erp',
    displayName: 'IgniteERP (ERP, CRM & Accounting)',
    category: 'Core Partner',
    defaultTestUrl: 'https://sandbox.igniteerp.com/api/v1',
    defaultLiveUrl: 'https://api.igniteerp.com/api/v1',
    fields: ['apiKey', 'webhookSecret', 'ssoClientId']
  },
  {
    partnerId: 'uverus_banking',
    displayName: 'Uverus Banking (Virtual Accounts & Payouts)',
    category: 'Core Partner',
    defaultTestUrl: 'https://sandbox.uverusbanking.com/v1',
    defaultLiveUrl: 'https://api.uverusbanking.com/v1',
    fields: ['apiKey', 'webhookSecret', 'settlementAccount']
  },
  {
    partnerId: 'paystack',
    displayName: 'Paystack (Cards, Transfer & USSD)',
    category: 'Payments',
    defaultTestUrl: 'https://api.paystack.co',
    defaultLiveUrl: 'https://api.paystack.co',
    fields: ['publicKey', 'secretKey', 'webhookSecret']
  },
  {
    partnerId: 'flutterwave',
    displayName: 'Flutterwave (Payments & Diaspora Cards)',
    category: 'Payments',
    defaultTestUrl: 'https://api.flutterwave.com/v3',
    defaultLiveUrl: 'https://api.flutterwave.com/v3',
    fields: ['publicKey', 'secretKey', 'webhookSecret']
  },
  {
    partnerId: 'termii_sms',
    displayName: 'Termii / Africa\'s Talking (DND SMS & OTP)',
    category: 'Messaging',
    defaultTestUrl: 'https://api.ng.termii.com/api',
    defaultLiveUrl: 'https://api.ng.termii.com/api',
    fields: ['apiKey', 'senderId']
  },
  {
    partnerId: 'dojah_kyb',
    displayName: 'Dojah / Prembly (CAC & KYB Verification)',
    category: 'Identity & KYB',
    defaultTestUrl: 'https://sandbox.dojah.io/api/v1',
    defaultLiveUrl: 'https://api.dojah.io/api/v1',
    fields: ['appId', 'secretKey']
  },
  {
    partnerId: 'meta_google_ads',
    displayName: 'Meta & Google Ads Manager',
    category: 'Ad Platforms',
    defaultTestUrl: 'https://graph.facebook.com/v20.0',
    defaultLiveUrl: 'https://graph.facebook.com/v20.0',
    fields: ['metaAccessToken', 'googleDeveloperToken', 'adAccountId']
  },
  {
    partnerId: 'claude_ai',
    displayName: 'Claude AI Engine (Advisor & Creative)',
    category: 'AI & Creative',
    defaultTestUrl: 'https://api.anthropic.com/v1',
    defaultLiveUrl: 'https://api.anthropic.com/v1',
    fields: ['apiKey', 'dailyBudgetUsd']
  }
];

export const DEFAULT_MEDIA_INVENTORY = [
  {
    id: 'med_lag_lekki_led',
    mediaType: 'LED / DOOH',
    title: 'Lekki-Ikoyi Link Bridge Digital LED Gantry',
    state: 'Lagos',
    city: 'Lekki / Ikoyi',
    lga: 'Eti-Osa',
    format: '14m × 5m Full-HD LED (15s slot, 480 plays/day)',
    rateKobo: 185000000, // ₦1,850,000 / month
    estimatedReach: 1450000,
    cpmKobo: 127600,
    arconRequired: true,
    lasaaRequired: true,
    photoUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'med_lag_3mb_static',
    mediaType: 'Billboard',
    title: 'Third Mainland Bridge Unipole (Inward Victoria Island)',
    state: 'Lagos',
    city: 'Lagos Mainland',
    lga: 'Mainland',
    format: '12m × 4m Backlit Static Unipole (30 days)',
    rateKobo: 120000000, // ₦1,200,000 / month
    estimatedReach: 2100000,
    cpmKobo: 57100,
    arconRequired: true,
    lasaaRequired: true,
    photoUrl: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'med_abj_maitama_led',
    mediaType: 'LED / DOOH',
    title: 'Abuja Maitama / Wuse II Adetokunbo Ademola LED',
    state: 'FCT Abuja',
    city: 'Wuse II',
    lga: 'AMAC',
    format: '10m × 4m Digital LED Screen (30 days)',
    rateKobo: 145000000, // ₦1,450,000 / month
    estimatedReach: 980000,
    cpmKobo: 147900,
    arconRequired: true,
    lasaaRequired: false,
    photoUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'med_rad_coolfm_lag',
    mediaType: 'Radio',
    title: 'Cool FM 96.9 Lagos — Morning Drive (30s × 60 Spots)',
    state: 'Lagos',
    city: 'Victoria Island',
    lga: 'Eti-Osa',
    format: '30-sec Live Read + Produced Jingle (Prime Time)',
    rateKobo: 95000000, // ₦950,000
    estimatedReach: 1800000,
    cpmKobo: 52800,
    arconRequired: true,
    lasaaRequired: false,
    photoUrl: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'med_tv_channels_prime',
    mediaType: 'TV',
    title: 'Channels TV National — News at 10 (30s × 15 Spots)',
    state: 'National',
    city: 'Nationwide',
    lga: 'All',
    format: '30-sec HD Commercial Spot (National Prime)',
    rateKobo: 280000000, // ₦2,800,000
    estimatedReach: 4500000,
    cpmKobo: 62200,
    arconRequired: true,
    lasaaRequired: false,
    photoUrl: 'https://images.unsplash.com/photo-1522869635100-9f4c5e86aa37?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'med_trn_brt_lagos',
    mediaType: 'Transit',
    title: 'Lagos BRT Full Bus Wrap (10 Buses · Ikorodu–CMS)',
    state: 'Lagos',
    city: 'Ikeja / CMS',
    lga: 'Ikeja',
    format: '10 Full-Body Vinyl Wraps (30 days + GPS Proof)',
    rateKobo: 160000000, // ₦1,600,000
    estimatedReach: 3200000,
    cpmKobo: 50000,
    arconRequired: true,
    lasaaRequired: true,
    photoUrl: 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'med_trd_mall_lagos',
    mediaType: 'Trade Activation',
    title: 'Ikeja City Mall Weekend Sampling & Brand Activation',
    state: 'Lagos',
    city: 'Ikeja',
    lga: 'Ikeja',
    format: '2-Day Booth + 6 KYM Brand Ambassadors + Outlet Audit',
    rateKobo: 75000000, // ₦750,000
    estimatedReach: 120000,
    cpmKobo: 625000,
    arconRequired: false,
    lasaaRequired: false,
    photoUrl: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'med_prt_guardian',
    mediaType: 'Print',
    title: 'The Guardian Nigeria — Full Page Colour (Monday Business)',
    state: 'National',
    city: 'Nationwide',
    lga: 'All',
    format: 'Full Page ROP Colour + Digital Edition Mirror',
    rateKobo: 68000000, // ₦680,000
    estimatedReach: 350000,
    cpmKobo: 194300,
    arconRequired: true,
    lasaaRequired: false,
    photoUrl: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=800&q=80'
  }
];

export interface AdvisorIntake {
  businessName: string;
  website?: string;
  industry: string;
  monthlyRevenueBand: string;
  monthlyBudgetNaira: number;
  primaryGoal: string;
  targetAudience: string;
  locations: string;
  currentChannels: string[];
  needsOfflineMedia: boolean;
  needsFieldMarketers: boolean;
  email?: string;
  phone?: string;
}

/** ADV-3 & ADV-4: Deterministic Rules Engine + 90-Day Roadmap & Cost Split (integer kobo + 7.5% VAT) */
export function buildAdvisorRecommendation(intake: AdvisorIntake) {
  const budget = Math.max(0, Number(intake.monthlyBudgetNaira) || 0);
  const needsMarketers = Boolean(intake.needsFieldMarketers);
  const needsOffline = Boolean(intake.needsOfflineMedia);

  let recommendedSlug = 'spark';
  let recommendedName = 'Pryce Digital — Spark';
  let category: 'digital' | 'mother' = 'digital';
  let monthlyFeeNaira = 85000;
  let adWalletSuggestedNaira = 50000;
  let rationale = 'Best starting digital bundle for solo founders and micro-businesses to get consistent social posts, WhatsApp orders, and lead capture without jargon.';

  if (needsMarketers) {
    category = 'mother';
    if (budget >= 900000) {
      recommendedSlug = 'enterprise';
      recommendedName = 'Pryce Enterprise (Mother Subscription)';
      monthlyFeeNaira = 900000;
      adWalletSuggestedNaira = 350000;
      rationale = 'Full-scale enterprise deployment with dedicated KYM-vetted sales squads, IgniteERP + ShotoraAI call center, multi-city offline media, and revenue attribution.';
    } else if (budget >= 350000) {
      recommendedSlug = 'scale';
      recommendedName = 'Pryce Scale (Mother Subscription)';
      monthlyFeeNaira = 380000;
      adWalletSuggestedNaira = 150000;
      rationale = 'Combines vetted field & remote marketers, AI marketing engine, CRM & commission automation, and ShotoraAI WhatsApp/Phone care for rapid revenue scaling.';
    } else {
      recommendedSlug = 'growth';
      recommendedName = 'Pryce Growth (Mother Subscription)';
      monthlyFeeNaira = 150000;
      adWalletSuggestedNaira = 75000;
      rationale = 'Ideal entry Mother Subscription pairing KYM-vetted marketers with Pryce CRM, AI collateral tools, and ShotoraAI Web Chat.';
    }
  } else {
    if (budget >= 650000) {
      recommendedSlug = 'command';
      recommendedName = 'Pryce Digital — Command';
      monthlyFeeNaira = 550000;
      adWalletSuggestedNaira = 300000;
      rationale = 'Full multi-channel digital engine with Meta, Google, TikTok & LinkedIn ads, SEO, creator UGC, Pryce Reach B2B outreach, and ShotoraAI omnichannel care.';
    } else if (budget >= 300000) {
      recommendedSlug = 'surge';
      recommendedName = 'Pryce Digital — Surge';
      monthlyFeeNaira = 280000;
      adWalletSuggestedNaira = 150000;
      rationale = 'High-velocity demand generation bundle with paid search & social, email/SMS automation, landing pages, and ShotoraAI WhatsApp lead qualification.';
    } else if (budget >= 150000) {
      recommendedSlug = 'boost';
      recommendedName = 'Pryce Digital — Boost';
      monthlyFeeNaira = 150000;
      adWalletSuggestedNaira = 80000;
      rationale = 'Designed for growing Nigerian SMEs ready to scale paid Meta/Google ads, automated WhatsApp follow-up, and measurable lead-to-sale tracking.';
    }
  }

  const subtotalKobo = monthlyFeeNaira * 100;
  const vatKobo = calcVatKobo(subtotalKobo);
  const totalKobo = subtotalKobo + vatKobo;
  const quarterlyTotalKobo = Math.round(totalKobo * 3 * 0.95); // 5% off (BIL-2)
  const annualTotalKobo = Math.round(totalKobo * 12 * 0.85); // 15% off (BIL-2)

  const today = new Date();
  const addDays = (d: number) => new Date(today.getTime() + d * 86400000).toISOString().slice(0, 10);

  const roadmap90Days = [
    {
      phase: 'Days 1–30: Foundation & Quick Wins',
      focus: 'Onboarding, KYB verification, ShotoraAI WhatsApp setup, landing page & first paid acquisition wave',
      deliverables: [
        `Provision ${intake.businessName || 'your brand'} ShotoraAI WhatsApp & Web Chat agent`,
        `Launch conversion landing page targeting ${intake.targetAudience || 'core buyers'} in ${intake.locations || 'Lagos & Abuja'}`,
        'Set up Meta & Google Ads funded from your Ad Wallet with daily cap protection',
        'Publish 12 branded social posts + 2 high-converting e-flyers'
      ]
    },
    {
      phase: 'Days 31–60: Scale & Follow-Up Automation',
      focus: 'Retargeting, email/SMS DND-compliant follow-up, Pryce Reach B2B outreach & CRM pipeline closing',
      deliverables: [
        'Launch 4-step email + SMS + WhatsApp follow-up sequence on all CRM leads',
        'Optimize top-performing ad creatives and shift budget toward lowest Cost-Per-Lead',
        needsMarketers ? 'Deploy KYM-verified field/remote marketers with commission targets' : 'Run creator UGC campaign & testimonial video scripts',
        'Review mid-quarter Cost-Per-Lead and attribution dashboard'
      ]
    },
    {
      phase: 'Days 61–90: Revenue Attribution & Expansion',
      focus: 'Full-funnel ROI reporting, retention/loyalty workflows & regional/offline media expansion',
      deliverables: [
        'Reconcile campaign spend against closed CRM deals and IgniteERP/Uverus revenue',
        needsOffline ? 'Launch Phase 2 Outdoor/Radio flighting with ARCON compliance & GPS proof' : 'Expand winning campaigns to secondary Nigerian cities',
        'Activate repeat-buyer WhatsApp & Loyalty retention offers',
        'Deliver 90-day Executive Board ROI Report & next-quarter growth plan'
      ]
    }
  ];

  const campaignCalendar = [
    { week: 'Week 1', startDate: addDays(2), channel: 'ShotoraAI + Landing Page', activity: 'Brand voice setup, FAQ ingestion & lead form go-live' },
    { week: 'Week 2', startDate: addDays(9), channel: 'Meta & Google Ads', activity: `Launch "${intake.primaryGoal || 'Lead Generation'}" paid campaign` },
    { week: 'Week 3', startDate: addDays(16), channel: 'Email & DND SMS', activity: 'Automated prospect nurture & promo code offer blast' },
    { week: 'Week 4', startDate: addDays(23), channel: 'Social & AI Studio', activity: 'Creator UGC video reel + customer proof carousel' },
    { week: 'Week 6', startDate: addDays(37), channel: 'Pryce Reach B2B', activity: `Targeted outreach to decision-makers in ${intake.locations || 'Lagos/Abuja'}` },
    { week: 'Week 9', startDate: addDays(58), channel: needsOffline ? 'Phase 2 Radio & OOH' : 'Retargeting & Loyalty', activity: needsOffline ? '30-sec radio drive-time spots + LED gantry flight' : 'High-intent retargeting & repeat-purchase offer' }
  ];

  const offlineBasket = needsOffline
    ? [DEFAULT_MEDIA_INVENTORY[3], DEFAULT_MEDIA_INVENTORY[0]].map((m) => ({
        id: m.id,
        title: m.title,
        mediaType: m.mediaType,
        state: m.state,
        rateKobo: m.rateKobo,
        estimatedReach: m.estimatedReach
      }))
    : [];

  const adScripts = {
    radio30s: `[30-SEC RADIO / VOICE SCRIPT — ${intake.businessName || 'YOUR BRAND'}]\nSFX: Upbeat Lagos Afro-fusion bed.\nVO: Tired of slow service in ${intake.industry || 'your market'}? ${intake.businessName || 'We'} deliver faster results for ${intake.targetAudience || 'smart Nigerians'} across ${intake.locations || 'Lagos and Abuja'}. Message us on WhatsApp now or visit our website to claim your launch offer today!`,
    ugcHook: `[15-SEC UGC VIDEO HOOK]\nCreator (selfie mode): "If you're in ${intake.locations || 'Nigeria'} and still struggling with ${intake.primaryGoal || 'getting real results'}, stop scrolling—here's how ${intake.businessName || 'this brand'} fixed it in 48 hours..."`
  };

  return {
    recommendedSlug,
    recommendedName,
    category,
    rationale,
    pricing: {
      currency: 'NGN',
      monthlyFeeKobo: subtotalKobo,
      vatKobo,
      monthlyTotalKobo: totalKobo,
      quarterlyTotalKobo,
      annualTotalKobo,
      suggestedAdWalletKobo: adWalletSuggestedNaira * 100
    },
    expectedResults: {
      estimatedMonthlyLeads: Math.max(40, Math.round((monthlyFeeNaira + adWalletSuggestedNaira) / 1800)),
      estimatedMonthlyReach: Math.max(25000, Math.round((monthlyFeeNaira + adWalletSuggestedNaira) * 0.45)),
      targetCostPerLeadNaira: 1800,
      timeToLiveDays: 5
    },
    roadmap90Days,
    campaignCalendar,
    offlineBasket,
    adScripts
  };
}

export class PrdStore {
  private fallbackFile: string;

  constructor(dataDir: string) {
    this.fallbackFile = path.join(dataDir, 'prd_store.json');
    if (!fs.existsSync(this.fallbackFile)) {
      fs.writeFileSync(
        this.fallbackFile,
        JSON.stringify({
          wallets: {},
          walletLedger: [],
          advisorSessions: [],
          partners: {},
          kyb: {},
          consents: [],
          mediaInventory: DEFAULT_MEDIA_INVENTORY,
          mediaBookings: [],
          loyaltyPrograms: {},
          loyaltyLedger: [],
          reachCampaigns: [],
          restrictedReviews: []
        }, null, 2),
        'utf-8'
      );
    }
  }

  private readJson(): any {
    try {
      return JSON.parse(fs.readFileSync(this.fallbackFile, 'utf-8'));
    } catch {
      return {
        wallets: {},
        walletLedger: [],
        advisorSessions: [],
        partners: {},
        kyb: {},
        consents: [],
        mediaInventory: DEFAULT_MEDIA_INVENTORY,
        mediaBookings: [],
        loyaltyPrograms: {},
        loyaltyLedger: [],
        reachCampaigns: [],
        restrictedReviews: []
      };
    }
  }

  private writeJson(data: any): void {
    fs.writeFileSync(this.fallbackFile, JSON.stringify(data, null, 2), 'utf-8');
  }

  async bootstrapDefaults(): Promise<void> {
    if (!isPostgresActive()) return;
    try {
      const pool = getPool()!;
      for (const p of PARTNER_DEFINITIONS) {
        await pool.query(
          `INSERT INTO partner_integrations (partner_id, display_name, category, mode, config, health_status)
           VALUES ($1, $2, $3, 'test', $4, 'unconfigured')
           ON CONFLICT (partner_id) DO NOTHING`,
          [p.partnerId, p.displayName, p.category, JSON.stringify({ testBaseUrl: p.defaultTestUrl, liveBaseUrl: p.defaultLiveUrl })]
        );
      }
      for (const m of DEFAULT_MEDIA_INVENTORY) {
        await pool.query(
          `INSERT INTO media_inventory (id, media_type, title, state, city, lga, format, rate_kobo, estimated_reach, cpm_kobo, availability, arcon_required, lasaa_required, photo_url)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'available',$11,$12,$13)
           ON CONFLICT (id) DO NOTHING`,
          [m.id, m.mediaType, m.title, m.state, m.city, m.lga, m.format, m.rateKobo, m.estimatedReach, m.cpmKobo, m.arconRequired, m.lasaaRequired, m.photoUrl]
        );
      }
    } catch (err) {
      console.error('[PrdStore] bootstrapDefaults warning:', err);
    }
  }

  // -------------------- WALLET & DOUBLE-ENTRY KOBO LEDGER (MON-1..4, MON-8) --------------------
  async getWallet(companyId: string) {
    const virtualAcct = `809${Math.abs(companyId.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)).toString().padStart(7, '0').slice(0, 7)}`;
    if (isPostgresActive()) {
      const pool = getPool()!;
      await pool.query(
        `INSERT INTO wallet_accounts (company_id, balance_kobo, held_kobo, virtual_account_number)
         VALUES ($1, 0, 0, $2) ON CONFLICT (company_id) DO NOTHING`,
        [companyId, virtualAcct]
      );
      const [acctRes, ledRes] = await Promise.all([
        pool.query('SELECT * FROM wallet_accounts WHERE company_id = $1', [companyId]),
        pool.query('SELECT * FROM wallet_ledger WHERE company_id = $1 ORDER BY created_at DESC LIMIT 100', [companyId])
      ]);
      const row = acctRes.rows[0];
      return {
        companyId,
        balanceKobo: Number(row.balance_kobo) || 0,
        heldKobo: Number(row.held_kobo) || 0,
        availableKobo: Math.max(0, (Number(row.balance_kobo) || 0) - (Number(row.held_kobo) || 0)),
        virtualAccountNumber: row.virtual_account_number || virtualAcct,
        virtualBankName: row.virtual_bank_name || 'Uverus Banking (Wema/Providus Rail)',
        ledger: ledRes.rows.map((r: any) => ({
          id: r.id,
          idempotencyKey: r.idempotency_key,
          entryType: r.entry_type,
          amountKobo: Number(r.amount_kobo),
          vatKobo: Number(r.vat_kobo),
          balanceAfterKobo: Number(r.balance_after_kobo),
          reference: r.reference,
          description: r.description,
          createdAt: new Date(r.created_at).toISOString()
        }))
      };
    }

    const db = this.readJson();
    if (!db.wallets[companyId]) {
      db.wallets[companyId] = { balanceKobo: 0, heldKobo: 0, virtualAccountNumber: virtualAcct, virtualBankName: 'Uverus Banking (Wema/Providus Rail)' };
      this.writeJson(db);
    }
    const w = db.wallets[companyId];
    return {
      companyId,
      balanceKobo: w.balanceKobo,
      heldKobo: w.heldKobo,
      availableKobo: Math.max(0, w.balanceKobo - w.heldKobo),
      virtualAccountNumber: w.virtualAccountNumber,
      virtualBankName: w.virtualBankName,
      ledger: db.walletLedger.filter((l: any) => l.companyId === companyId).slice(0, 100)
    };
  }

  async postWalletEntry(input: {
    companyId: string;
    idempotencyKey: string;
    entryType: 'topup' | 'hold' | 'release' | 'spend' | 'mgmt_fee' | 'refund' | 'deposit';
    amountKobo: number;
    vatKobo?: number;
    reference?: string;
    description: string;
    metadata?: Record<string, unknown>;
  }) {
    const amount = Math.max(1, Math.round(input.amountKobo));
    const vat = Math.max(0, Math.round(input.vatKobo || 0));
    const id = `wl_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const ref = input.reference || `PRY-${Date.now().toString().slice(-6)}`;

    if (isPostgresActive()) {
      const pool = getPool()!;
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        // MON-8: Idempotency check
        const dup = await client.query('SELECT * FROM wallet_ledger WHERE idempotency_key = $1', [input.idempotencyKey]);
        if (dup.rows.length > 0) {
          await client.query('COMMIT');
          return { duplicate: true, entry: dup.rows[0] };
        }
        await client.query(
          `INSERT INTO wallet_accounts (company_id, balance_kobo, held_kobo) VALUES ($1, 0, 0) ON CONFLICT (company_id) DO NOTHING`,
          [input.companyId]
        );
        const acctRes = await client.query('SELECT balance_kobo, held_kobo FROM wallet_accounts WHERE company_id = $1 FOR UPDATE', [input.companyId]);
        let balance = Number(acctRes.rows[0].balance_kobo) || 0;
        let held = Number(acctRes.rows[0].held_kobo) || 0;

        if (input.entryType === 'topup' || input.entryType === 'refund') {
          balance += amount;
        } else if (input.entryType === 'hold') {
          if (balance - held < amount) {
            await client.query('ROLLBACK');
            throw new Error('Insufficient available ad wallet balance for this hold.');
          }
          held += amount;
        } else if (input.entryType === 'release') {
          held = Math.max(0, held - amount);
        } else {
          // spend, mgmt_fee, deposit
          const totalDebit = amount + vat;
          if (balance < totalDebit) {
            await client.query('ROLLBACK');
            throw new Error('Insufficient ad wallet balance. Top up your wallet first.');
          }
          balance -= totalDebit;
          if (held > 0) held = Math.max(0, held - Math.min(held, amount));
        }

        await client.query(
          'UPDATE wallet_accounts SET balance_kobo = $2, held_kobo = $3, updated_at = NOW() WHERE company_id = $1',
          [input.companyId, balance, held]
        );
        const ins = await client.query(
          `INSERT INTO wallet_ledger (id, company_id, idempotency_key, entry_type, amount_kobo, vat_kobo, balance_after_kobo, reference, description, metadata)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
          [id, input.companyId, input.idempotencyKey, input.entryType, amount, vat, balance, ref, input.description, JSON.stringify(input.metadata || {})]
        );
        await client.query('COMMIT');
        return { duplicate: false, entry: ins.rows[0] };
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    }

    const db = this.readJson();
    const existing = db.walletLedger.find((l: any) => l.idempotencyKey === input.idempotencyKey);
    if (existing) return { duplicate: true, entry: existing };
    const w = db.wallets[input.companyId] || { balanceKobo: 0, heldKobo: 0 };
    if (input.entryType === 'topup' || input.entryType === 'refund') w.balanceKobo += amount;
    else if (input.entryType === 'hold') {
      if (w.balanceKobo - w.heldKobo < amount) throw new Error('Insufficient available ad wallet balance.');
      w.heldKobo += amount;
    } else if (input.entryType === 'release') {
      w.heldKobo = Math.max(0, w.heldKobo - amount);
    } else {
      if (w.balanceKobo < amount + vat) throw new Error('Insufficient ad wallet balance.');
      w.balanceKobo -= amount + vat;
    }
    db.wallets[input.companyId] = w;
    const entry = {
      id,
      companyId: input.companyId,
      idempotencyKey: input.idempotencyKey,
      entryType: input.entryType,
      amountKobo: amount,
      vatKobo: vat,
      balanceAfterKobo: w.balanceKobo,
      reference: ref,
      description: input.description,
      createdAt: new Date().toISOString()
    };
    db.walletLedger.unshift(entry);
    this.writeJson(db);
    return { duplicate: false, entry };
  }

  // -------------------- PRYCE ADVISOR (ADV-1..7, OPS-3) --------------------
  async createAdvisorSession(intake: AdvisorIntake, companyId?: string | null) {
    const id = `adv_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const recommendation = buildAdvisorRecommendation(intake);
    if (isPostgresActive()) {
      const res = await getPool()!.query(
        `INSERT INTO advisor_sessions (id, company_id, email, phone, business_name, intake, recommendation, status, version)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'completed',1) RETURNING *`,
        [id, companyId || null, intake.email || '', intake.phone || '', intake.businessName || '', JSON.stringify(intake), JSON.stringify(recommendation)]
      );
      return this.mapAdvisorRow(res.rows[0]);
    }
    const db = this.readJson();
    const row = {
      id,
      companyId: companyId || null,
      email: intake.email || '',
      phone: intake.phone || '',
      businessName: intake.businessName || '',
      intake,
      recommendation,
      status: 'completed',
      version: 1,
      expertNotes: '',
      reviewedBy: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    db.advisorSessions.unshift(row);
    this.writeJson(db);
    return row;
  }

  private mapAdvisorRow(r: any) {
    return {
      id: r.id,
      companyId: r.company_id || null,
      email: r.email || '',
      phone: r.phone || '',
      businessName: r.business_name || '',
      intake: r.intake || {},
      recommendation: r.recommendation || {},
      status: r.status,
      version: Number(r.version) || 1,
      expertNotes: r.expert_notes || '',
      reviewedBy: r.reviewed_by || '',
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString()
    };
  }

  async listAdvisorSessions(companyId?: string) {
    if (isPostgresActive()) {
      const res = companyId
        ? await getPool()!.query('SELECT * FROM advisor_sessions WHERE company_id = $1 ORDER BY created_at DESC LIMIT 50', [companyId])
        : await getPool()!.query('SELECT * FROM advisor_sessions ORDER BY created_at DESC LIMIT 100');
      return res.rows.map((r: any) => this.mapAdvisorRow(r));
    }
    const db = this.readJson();
    return companyId ? db.advisorSessions.filter((s: any) => s.companyId === companyId) : db.advisorSessions;
  }

  async updateAdvisorStatus(id: string, patch: { status?: string; expertNotes?: string; reviewedBy?: string; expectedVersion?: number }) {
    if (isPostgresActive()) {
      const pool = getPool()!;
      const cur = await pool.query('SELECT * FROM advisor_sessions WHERE id = $1', [id]);
      if (cur.rows.length === 0) return null;
      const currentVersion = Number(cur.rows[0].version) || 1;
      if (patch.expectedVersion !== undefined && patch.expectedVersion !== currentVersion) {
        throw new Error(`VERSION_CONFLICT: Plan was updated to v${currentVersion}. Reload before saving.`);
      }
      const res = await pool.query(
        `UPDATE advisor_sessions
         SET status = COALESCE($2, status),
             expert_notes = COALESCE($3, expert_notes),
             reviewed_by = COALESCE($4, reviewed_by),
             version = version + 1,
             updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [id, patch.status || null, patch.expertNotes ?? null, patch.reviewedBy ?? null]
      );
      return this.mapAdvisorRow(res.rows[0]);
    }
    const db = this.readJson();
    const idx = db.advisorSessions.findIndex((s: any) => s.id === id);
    if (idx === -1) return null;
    db.advisorSessions[idx] = {
      ...db.advisorSessions[idx],
      ...(patch.status ? { status: patch.status } : {}),
      ...(patch.expertNotes !== undefined ? { expertNotes: patch.expertNotes } : {}),
      ...(patch.reviewedBy !== undefined ? { reviewedBy: patch.reviewedBy } : {}),
      version: (db.advisorSessions[idx].version || 1) + 1,
      updatedAt: new Date().toISOString()
    };
    this.writeJson(db);
    return db.advisorSessions[idx];
  }

  // -------------------- SUPER ADMIN PARTNER INTEGRATION GATEWAY (ADM-1, INT-1, INT-4, OPS-7) --------------------
  private maskConfig(cfg: Record<string, any>) {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(cfg || {})) {
      if (typeof v === 'string' && /key|secret|token/i.test(k) && v.length > 0) {
        out[k] = `${v.slice(0, 6)}••••${v.slice(-4)}`;
        out[`${k}Set`] = true;
      } else {
        out[k] = v;
      }
    }
    return out;
  }

  async listPartnerIntegrations() {
    if (isPostgresActive()) {
      const res = await getPool()!.query('SELECT * FROM partner_integrations ORDER BY category, display_name');
      return res.rows.map((r: any) => ({
        partnerId: r.partner_id,
        displayName: r.display_name,
        category: r.category,
        mode: r.mode,
        configMasked: this.maskConfig(r.config || {}),
        healthStatus: r.health_status,
        lastTestedAt: r.last_tested_at ? new Date(r.last_tested_at).toISOString() : null,
        lastError: r.last_error || '',
        updatedAt: new Date(r.updated_at).toISOString()
      }));
    }
    const db = this.readJson();
    return PARTNER_DEFINITIONS.map((def) => {
      const saved = db.partners[def.partnerId] || {};
      return {
        partnerId: def.partnerId,
        displayName: def.displayName,
        category: def.category,
        mode: saved.mode || 'test',
        configMasked: this.maskConfig(saved.config || { testBaseUrl: def.defaultTestUrl, liveBaseUrl: def.defaultLiveUrl }),
        healthStatus: saved.healthStatus || 'unconfigured',
        lastTestedAt: saved.lastTestedAt || null,
        lastError: saved.lastError || '',
        updatedAt: saved.updatedAt || new Date().toISOString()
      };
    });
  }

  async savePartnerIntegration(partnerId: string, patch: { mode?: 'test' | 'live'; config?: Record<string, string> }) {
    const def = PARTNER_DEFINITIONS.find((d) => d.partnerId === partnerId);
    if (!def) throw new Error('Unknown partner integration.');

    if (isPostgresActive()) {
      const pool = getPool()!;
      const curRes = await pool.query('SELECT * FROM partner_integrations WHERE partner_id = $1', [partnerId]);
      const existingCfg = curRes.rows[0]?.config || { testBaseUrl: def.defaultTestUrl, liveBaseUrl: def.defaultLiveUrl };
      const mergedCfg = { ...existingCfg };
      for (const [k, v] of Object.entries(patch.config || {})) {
        if (typeof v === 'string' && v.trim() !== '') mergedCfg[k] = v.trim();
      }
      const nextMode = patch.mode === 'live' ? 'live' : patch.mode === 'test' ? 'test' : curRes.rows[0]?.mode || 'test';
      const hasSecret = Object.entries(mergedCfg).some(([k, v]) => /key|secret|token/i.test(k) && Boolean(v));
      const health = hasSecret ? 'configured' : 'unconfigured';

      const res = await pool.query(
        `INSERT INTO partner_integrations (partner_id, display_name, category, mode, config, health_status, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,NOW())
         ON CONFLICT (partner_id) DO UPDATE
         SET mode = EXCLUDED.mode, config = EXCLUDED.config, health_status = EXCLUDED.health_status, updated_at = NOW()
         RETURNING *`,
        [partnerId, def.displayName, def.category, nextMode, JSON.stringify(mergedCfg), health]
      );
      const r = res.rows[0];
      return {
        partnerId: r.partner_id,
        displayName: r.display_name,
        category: r.category,
        mode: r.mode,
        configMasked: this.maskConfig(r.config || {}),
        healthStatus: r.health_status,
        lastTestedAt: r.last_tested_at ? new Date(r.last_tested_at).toISOString() : null
      };
    }

    const db = this.readJson();
    const cur = db.partners[partnerId] || { mode: 'test', config: { testBaseUrl: def.defaultTestUrl, liveBaseUrl: def.defaultLiveUrl } };
    const mergedCfg = { ...cur.config };
    for (const [k, v] of Object.entries(patch.config || {})) {
      if (typeof v === 'string' && v.trim() !== '') mergedCfg[k] = v.trim();
    }
    db.partners[partnerId] = {
      ...cur,
      mode: patch.mode || cur.mode,
      config: mergedCfg,
      healthStatus: 'configured',
      updatedAt: new Date().toISOString()
    };
    this.writeJson(db);
    return { partnerId, displayName: def.displayName, mode: db.partners[partnerId].mode, configMasked: this.maskConfig(mergedCfg), healthStatus: 'configured' };
  }

  // -------------------- KYB / CAC & NDPA CONSENT (ACC-2, ACC-5, INT-10) --------------------
  async getKyb(companyId: string) {
    if (isPostgresActive()) {
      const res = await getPool()!.query('SELECT * FROM kyb_verifications WHERE company_id = $1', [companyId]);
      if (res.rows.length === 0) return { companyId, rcNumber: '', businessType: 'Limited Liability (RC)', tin: '', registeredName: '', status: 'unverified', notes: '', documentUrl: '', documents: [] };
      const r = res.rows[0];
      return {
        companyId: r.company_id,
        rcNumber: r.rc_number,
        businessType: r.business_type,
        tin: r.tin,
        registeredName: r.registered_name,
        provider: r.provider,
        status: r.status,
        documentUrl: r.document_url,
        documents: Array.isArray(r.documents) ? r.documents : [],
        notes: r.notes,
        verifiedBy: r.verified_by,
        updatedAt: new Date(r.updated_at).toISOString()
      };
    }
    const db = this.readJson();
    return db.kyb[companyId] || { companyId, rcNumber: '', businessType: 'Limited Liability (RC)', tin: '', registeredName: '', status: 'unverified', notes: '', documentUrl: '', documents: [] };
  }

  async upsertKyb(companyId: string, data: Record<string, any>) {
    const docsArray = Array.isArray(data.documents) ? data.documents : null;
    if (isPostgresActive()) {
      const res = await getPool()!.query(
        `INSERT INTO kyb_verifications (company_id, rc_number, business_type, tin, registered_name, status, document_url, documents, notes, verified_by, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW())
         ON CONFLICT (company_id) DO UPDATE SET
           rc_number = COALESCE(NULLIF($2,''), kyb_verifications.rc_number),
           business_type = COALESCE(NULLIF($3,''), kyb_verifications.business_type),
           tin = COALESCE(NULLIF($4,''), kyb_verifications.tin),
           registered_name = COALESCE(NULLIF($5,''), kyb_verifications.registered_name),
           status = COALESCE(NULLIF($6,''), kyb_verifications.status),
           document_url = COALESCE(NULLIF($7,''), kyb_verifications.document_url),
           documents = CASE WHEN $8::jsonb IS NOT NULL THEN $8::jsonb ELSE kyb_verifications.documents END,
           notes = COALESCE($9, kyb_verifications.notes),
           verified_by = COALESCE(NULLIF($10,''), kyb_verifications.verified_by),
           updated_at = NOW()
         RETURNING *`,
        [
          companyId,
          data.rcNumber || '',
          data.businessType || 'Limited Liability (RC)',
          data.tin || '',
          data.registeredName || '',
          data.status || 'pending',
          data.documentUrl || '',
          docsArray !== null ? JSON.stringify(docsArray) : null,
          data.notes ?? '',
          data.verifiedBy || ''
        ]
      );
      return res.rows[0];
    }
    const db = this.readJson();
    db.kyb[companyId] = {
      ...(db.kyb[companyId] || {}),
      ...data,
      documents: docsArray !== null ? docsArray : db.kyb[companyId]?.documents || [],
      companyId,
      updatedAt: new Date().toISOString()
    };
    this.writeJson(db);
    return db.kyb[companyId];
  }

  async listConsents(companyId: string) {
    if (isPostgresActive()) {
      const res = await getPool()!.query('SELECT * FROM consent_records WHERE company_id = $1 ORDER BY created_at DESC LIMIT 100', [companyId]);
      return res.rows.map((r: any) => ({
        id: r.id,
        recordType: r.record_type,
        version: r.version,
        lawfulBasis: r.lawful_basis,
        contactIdentifier: r.contact_identifier,
        details: r.details || {},
        createdAt: new Date(r.created_at).toISOString()
      }));
    }
    return this.readJson().consents.filter((c: any) => c.companyId === companyId);
  }

  async addConsent(companyId: string, input: { recordType: 'dpa' | 'list_upload' | 'opt_out'; version?: string; lawfulBasis?: string; contactIdentifier?: string; details?: Record<string, unknown> }) {
    const id = `cns_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    if (isPostgresActive()) {
      const res = await getPool()!.query(
        `INSERT INTO consent_records (id, company_id, record_type, version, lawful_basis, contact_identifier, details)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [id, companyId, input.recordType, input.version || '2026-v1', input.lawfulBasis || 'Explicit Consent / Contract', input.contactIdentifier || '', JSON.stringify(input.details || {})]
      );
      return res.rows[0];
    }
    const db = this.readJson();
    const rec = { id, companyId, ...input, createdAt: new Date().toISOString() };
    db.consents.unshift(rec);
    this.writeJson(db);
    return rec;
  }

  // -------------------- PHASE 2 OUTDOOR & BROADCAST MEDIA (MED-1..7, OPS-2) --------------------
  async listMediaInventory() {
    if (isPostgresActive()) {
      const pool = getPool()!;
      // OPS-2: Automatically release expired 48-hour holds
      await pool.query(`UPDATE media_inventory SET availability = 'available', held_until = NULL, held_by_company_id = NULL WHERE availability = 'held' AND held_until < NOW()`);
      const res = await pool.query('SELECT * FROM media_inventory ORDER BY state, media_type, title');
      return res.rows.map((r: any) => ({
        id: r.id,
        mediaType: r.media_type,
        title: r.title,
        state: r.state,
        city: r.city,
        lga: r.lga,
        format: r.format,
        rateKobo: Number(r.rate_kobo),
        estimatedReach: Number(r.estimated_reach),
        cpmKobo: Number(r.cpm_kobo),
        availability: r.availability,
        heldUntil: r.held_until ? new Date(r.held_until).toISOString() : null,
        arconRequired: Boolean(r.arcon_required),
        lasaaRequired: Boolean(r.lasaa_required),
        photoUrl: r.photo_url
      }));
    }
    return this.readJson().mediaInventory || DEFAULT_MEDIA_INVENTORY;
  }

  async createMediaBooking(companyId: string, itemIds: string[], flightStart: string, flightEnd: string) {
    const inventory = await this.listMediaInventory();
    const selected = inventory.filter((m: any) => itemIds.includes(m.id));
    if (selected.length === 0) throw new Error('Select at least one media slot.');

    const subtotalKobo = selected.reduce((s: number, m: any) => s + Number(m.rateKobo), 0);
    const vatKobo = calcVatKobo(subtotalKobo);
    const totalKobo = subtotalKobo + vatKobo;
    const depositPct = 50;
    const depositKobo = Math.round((totalKobo * depositPct) / 100);
    const id = `mbk_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

    if (isPostgresActive()) {
      const pool = getPool()!;
      // Place 48-hour hold (OPS-2)
      for (const m of selected) {
        await pool.query(
          `UPDATE media_inventory SET availability = 'held', held_until = NOW() + INTERVAL '48 hours', held_by_company_id = $2 WHERE id = $1 AND availability = 'available'`,
          [m.id, companyId]
        );
      }
      const res = await pool.query(
        `INSERT INTO media_bookings (id, company_id, items, subtotal_kobo, vat_kobo, total_kobo, deposit_pct, deposit_kobo, status, flight_start, flight_end)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'quote_requested',$9,$10) RETURNING *`,
        [id, companyId, JSON.stringify(selected), subtotalKobo, vatKobo, totalKobo, depositPct, depositKobo, flightStart, flightEnd]
      );
      return res.rows[0];
    }

    const db = this.readJson();
    const rec = {
      id,
      companyId,
      items: selected,
      subtotalKobo,
      vatKobo,
      totalKobo,
      depositPct,
      depositKobo,
      status: 'quote_requested',
      flightStart,
      flightEnd,
      arconRef: '',
      lasaaPermit: '',
      proofUrls: [],
      createdAt: new Date().toISOString()
    };
    db.mediaBookings.unshift(rec);
    this.writeJson(db);
    return rec;
  }

  async listMediaBookings(companyId?: string) {
    if (isPostgresActive()) {
      const res = companyId
        ? await getPool()!.query('SELECT * FROM media_bookings WHERE company_id = $1 ORDER BY created_at DESC', [companyId])
        : await getPool()!.query('SELECT * FROM media_bookings ORDER BY created_at DESC LIMIT 100');
      return res.rows.map((r: any) => ({
        id: r.id,
        companyId: r.company_id,
        items: r.items || [],
        subtotalKobo: Number(r.subtotal_kobo),
        vatKobo: Number(r.vat_kobo),
        totalKobo: Number(r.total_kobo),
        depositPct: Number(r.deposit_pct),
        depositKobo: Number(r.deposit_kobo),
        status: r.status,
        arconRef: r.arcon_ref || '',
        lasaaPermit: r.lasaa_permit || '',
        proofUrls: r.proof_urls || [],
        flightStart: r.flight_start || '',
        flightEnd: r.flight_end || '',
        createdAt: new Date(r.created_at).toISOString()
      }));
    }
    const db = this.readJson();
    return companyId ? db.mediaBookings.filter((b: any) => b.companyId === companyId) : db.mediaBookings;
  }

  // -------------------- PRYCE REACH B2B (RCH-1..4) --------------------
  async listReachCampaigns(companyId: string) {
    if (isPostgresActive()) {
      const res = await getPool()!.query('SELECT * FROM reach_campaigns WHERE company_id = $1 ORDER BY created_at DESC', [companyId]);
      return res.rows.map((r: any) => ({
        id: r.id,
        name: r.name,
        filters: r.filters || {},
        estimatedContacts: Number(r.estimated_contacts),
        estimatedCostKobo: Number(r.estimated_cost_kobo),
        sequenceSteps: r.sequence_steps || [],
        status: r.status,
        contactsReached: Number(r.contacts_reached),
        replies: Number(r.replies),
        meetingsBooked: Number(r.meetings_booked),
        createdAt: new Date(r.created_at).toISOString()
      }));
    }
    return this.readJson().reachCampaigns.filter((c: any) => c.companyId === companyId);
  }

  async createReachCampaign(companyId: string, input: { name: string; industry: string; state: string; lga?: string; targetCount: number; sequenceSteps: string[] }) {
    const contacts = Math.max(50, Math.min(50000, Math.round(input.targetCount || 500)));
    const costKobo = contacts * 4500; // ₦45 per enriched multi-channel contact
    const id = `rch_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const filters = { industry: input.industry, state: input.state, lga: input.lga || 'All LGAs', rawExportDisabled: true };

    if (isPostgresActive()) {
      const res = await getPool()!.query(
        `INSERT INTO reach_campaigns (id, company_id, name, filters, estimated_contacts, estimated_cost_kobo, sequence_steps, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'active') RETURNING *`,
        [id, companyId, input.name, JSON.stringify(filters), contacts, costKobo, JSON.stringify(input.sequenceSteps)]
      );
      return res.rows[0];
    }
    const db = this.readJson();
    const rec = { id, companyId, name: input.name, filters, estimatedContacts: contacts, estimatedCostKobo: costKobo, sequenceSteps: input.sequenceSteps, status: 'active', contactsReached: 0, replies: 0, meetingsBooked: 0, createdAt: new Date().toISOString() };
    db.reachCampaigns.unshift(rec);
    this.writeJson(db);
    return rec;
  }

  // -------------------- PRYCE LOYALTY (LOY-1..6, OPS-4) --------------------
  async getLoyalty(companyId: string, brandName: string) {
    if (isPostgresActive()) {
      const pool = getPool()!;
      await pool.query(
        `INSERT INTO loyalty_programs (company_id, brand_name, token_name, earn_rate_naira, token_value_kobo, expiry_months, daily_cap_tokens, prepaid_credit_kobo, tiers)
         VALUES ($1,$2,$3,100,100,12,500,0,$4) ON CONFLICT (company_id) DO NOTHING`,
        [companyId, brandName, `${brandName} Tokens`, JSON.stringify([{ name: 'Bronze', minTokens: 0 }, { name: 'Silver', minTokens: 500 }, { name: 'Gold', minTokens: 2000 }])]
      );
      const [progRes, ledRes] = await Promise.all([
        pool.query('SELECT * FROM loyalty_programs WHERE company_id = $1', [companyId]),
        pool.query('SELECT * FROM loyalty_ledger WHERE company_id = $1 ORDER BY created_at DESC LIMIT 100', [companyId])
      ]);
      const p = progRes.rows[0];
      const issued = ledRes.rows.filter((r: any) => r.entry_type === 'earn').reduce((s: number, r: any) => s + Number(r.tokens), 0);
      const redeemed = ledRes.rows.filter((r: any) => r.entry_type === 'redeem').reduce((s: number, r: any) => s + Number(r.tokens), 0);
      return {
        program: {
          brandName: p.brand_name,
          tokenName: p.token_name,
          earnRateNaira: Number(p.earn_rate_naira),
          tokenValueKobo: Number(p.token_value_kobo),
          expiryMonths: Number(p.expiry_months),
          dailyCapTokens: Number(p.daily_cap_tokens),
          prepaidCreditKobo: Number(p.prepaid_credit_kobo),
          tiers: p.tiers || []
        },
        summary: {
          issuedTokens: issued,
          redeemedTokens: redeemed,
          outstandingTokens: Math.max(0, issued - redeemed),
          liabilityKobo: Math.max(0, issued - redeemed) * Number(p.token_value_kobo)
        },
        ledger: ledRes.rows.map((r: any) => ({
          id: r.id,
          customerPhone: r.customer_phone,
          entryType: r.entry_type,
          tokens: Number(r.tokens),
          receiptHash: r.receipt_hash,
          verificationStatus: r.verification_status,
          channel: r.channel,
          reference: r.reference,
          createdAt: new Date(r.created_at).toISOString()
        }))
      };
    }
    const db = this.readJson();
    const prog = db.loyaltyPrograms[companyId] || { brandName, tokenName: `${brandName} Tokens`, earnRateNaira: 100, tokenValueKobo: 100, expiryMonths: 12, dailyCapTokens: 500, prepaidCreditKobo: 0, tiers: [] };
    const ledger = db.loyaltyLedger.filter((l: any) => l.companyId === companyId);
    return { program: prog, summary: { issuedTokens: 0, redeemedTokens: 0, outstandingTokens: 0, liabilityKobo: 0 }, ledger };
  }

  async updateLoyaltyProgram(companyId: string, patch: Record<string, any>) {
    if (isPostgresActive()) {
      await getPool()!.query(
        `UPDATE loyalty_programs
         SET token_name = COALESCE($2, token_name),
             earn_rate_naira = COALESCE($3, earn_rate_naira),
             token_value_kobo = COALESCE($4, token_value_kobo),
             expiry_months = COALESCE($5, expiry_months),
             daily_cap_tokens = COALESCE($6, daily_cap_tokens),
             updated_at = NOW()
         WHERE company_id = $1`,
        [companyId, patch.tokenName || null, patch.earnRateNaira || null, patch.tokenValueKobo || null, patch.expiryMonths || null, patch.dailyCapTokens || null]
      );
      return;
    }
    const db = this.readJson();
    db.loyaltyPrograms[companyId] = { ...(db.loyaltyPrograms[companyId] || {}), ...patch };
    this.writeJson(db);
  }

  async postLoyaltyEvent(companyId: string, input: { customerPhone: string; entryType: 'earn' | 'redeem'; tokens: number; receiptRef?: string; channel?: string }) {
    const id = `loy_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const tokens = Math.max(1, Math.round(input.tokens));
    const receiptHash = input.receiptRef ? crypto.createHash('sha256').update(`${companyId}:${input.receiptRef.trim().toLowerCase()}`).digest('hex') : null;

    if (isPostgresActive()) {
      try {
        const res = await getPool()!.query(
          `INSERT INTO loyalty_ledger (id, company_id, customer_phone, entry_type, tokens, receipt_hash, verification_status, channel, reference)
           VALUES ($1,$2,$3,$4,$5,$6,'approved',$7,$8) RETURNING *`,
          [id, companyId, input.customerPhone.trim(), input.entryType, tokens, receiptHash, input.channel || 'whatsapp', input.receiptRef || id]
        );
        return res.rows[0];
      } catch (err: any) {
        if (err?.code === '23505') throw new Error('Duplicate receipt detected (LOY-6 fraud protection: one receipt can only be claimed once).');
        throw err;
      }
    }
    const db = this.readJson();
    const rec = { id, companyId, customerPhone: input.customerPhone, entryType: input.entryType, tokens, receiptHash, verificationStatus: 'approved', channel: input.channel || 'whatsapp', reference: input.receiptRef || id, createdAt: new Date().toISOString() };
    db.loyaltyLedger.unshift(rec);
    this.writeJson(db);
    return rec;
  }

  // -------------------- RESTRICTED-CATEGORY COMPLIANCE QUEUE (ADM-4) --------------------
  async listRestrictedReviews(companyId?: string) {
    if (isPostgresActive()) {
      const res = companyId
        ? await getPool()!.query('SELECT * FROM restricted_reviews WHERE company_id = $1 ORDER BY created_at DESC', [companyId])
        : await getPool()!.query('SELECT * FROM restricted_reviews ORDER BY created_at DESC LIMIT 100');
      return res.rows.map((r: any) => ({
        id: r.id,
        companyId: r.company_id,
        companyName: r.company_name,
        campaignTitle: r.campaign_title,
        category: r.category,
        arconRef: r.arcon_ref,
        nafdacRef: r.nafdac_ref,
        status: r.status,
        reviewerEmail: r.reviewer_email,
        reviewerNotes: r.reviewer_notes,
        createdAt: new Date(r.created_at).toISOString()
      }));
    }
    const db = this.readJson();
    return companyId ? db.restrictedReviews.filter((r: any) => r.companyId === companyId) : db.restrictedReviews;
  }

  async createRestrictedReview(input: { companyId: string; companyName: string; campaignTitle: string; category: string; arconRef?: string; nafdacRef?: string }) {
    const id = `rvw_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    if (isPostgresActive()) {
      const res = await getPool()!.query(
        `INSERT INTO restricted_reviews (id, company_id, company_name, campaign_title, category, arcon_ref, nafdac_ref, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'pending') RETURNING *`,
        [id, input.companyId, input.companyName, input.campaignTitle, input.category, input.arconRef || '', input.nafdacRef || '']
      );
      return res.rows[0];
    }
    const db = this.readJson();
    const rec = { id, ...input, status: 'pending', reviewerEmail: '', reviewerNotes: '', createdAt: new Date().toISOString() };
    db.restrictedReviews.unshift(rec);
    this.writeJson(db);
    return rec;
  }

  async resolveRestrictedReview(id: string, status: 'approved' | 'rejected', reviewerEmail: string, reviewerNotes: string) {
    if (isPostgresActive()) {
      const res = await getPool()!.query(
        `UPDATE restricted_reviews SET status = $2, reviewer_email = $3, reviewer_notes = $4, updated_at = NOW() WHERE id = $1 RETURNING *`,
        [id, status, reviewerEmail, reviewerNotes]
      );
      return res.rows[0] || null;
    }
    const db = this.readJson();
    const idx = db.restrictedReviews.findIndex((r: any) => r.id === id);
    if (idx === -1) return null;
    db.restrictedReviews[idx] = { ...db.restrictedReviews[idx], status, reviewerEmail, reviewerNotes };
    this.writeJson(db);
    return db.restrictedReviews[idx];
  }
}
