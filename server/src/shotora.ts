import crypto from 'crypto';
import { getPool, isPostgresActive } from './db.js';

export type ShotoraMode = 'test' | 'live';

export interface ShotoraPartnerConfig {
  mode: ShotoraMode;
  liveBaseUrl: string;
  liveApiKey: string;
  liveWebhookSecret: string;
  testBaseUrl: string;
  testApiKey: string;
  testWebhookSecret: string;
}

const DEFAULT_BASE_URL = 'https://api.shotoraai.com';

let dbConfig: ShotoraPartnerConfig | null = null;

function envDefaults(): ShotoraPartnerConfig {
  const mode: ShotoraMode = (process.env.SHOTORA_MODE || 'test').toLowerCase() === 'live' ? 'live' : 'test';
  return {
    mode,
    liveBaseUrl: (process.env.SHOTORA_LIVE_URL || process.env.SHOTORA_API_URL || DEFAULT_BASE_URL).replace(/\/+$/, ''),
    liveApiKey: (process.env.SHOTORA_LIVE_KEY || process.env.SHOTORA_API_KEY || '').trim(),
    liveWebhookSecret: (process.env.SHOTORA_LIVE_WEBHOOK_SECRET || process.env.SHOTORA_WEBHOOK_SECRET || '').trim(),
    testBaseUrl: (process.env.SHOTORA_TEST_URL || process.env.SHOTORA_API_URL || DEFAULT_BASE_URL).replace(/\/+$/, ''),
    testApiKey: (process.env.SHOTORA_TEST_KEY || '').trim(),
    testWebhookSecret: (process.env.SHOTORA_TEST_WEBHOOK_SECRET || '').trim()
  };
}

export function getShotoraConfig(): ShotoraPartnerConfig {
  const env = envDefaults();
  if (!dbConfig) return env;
  return {
    mode: dbConfig.mode || env.mode,
    liveBaseUrl: (dbConfig.liveBaseUrl || env.liveBaseUrl || DEFAULT_BASE_URL).replace(/\/+$/, ''),
    liveApiKey: dbConfig.liveApiKey || env.liveApiKey,
    liveWebhookSecret: dbConfig.liveWebhookSecret || env.liveWebhookSecret,
    testBaseUrl: (dbConfig.testBaseUrl || env.testBaseUrl || DEFAULT_BASE_URL).replace(/\/+$/, ''),
    testApiKey: dbConfig.testApiKey || env.testApiKey,
    testWebhookSecret: dbConfig.testWebhookSecret || env.testWebhookSecret
  };
}

export function getPublicShotoraConfig() {
  const cfg = getShotoraConfig();
  const mask = (k: string) => (k ? `${k.slice(0, 10)}••••${k.slice(-4)}` : '');
  return {
    mode: cfg.mode,
    liveBaseUrl: cfg.liveBaseUrl,
    liveKeySet: Boolean(cfg.liveApiKey),
    liveKeyMasked: mask(cfg.liveApiKey),
    liveWebhookSet: Boolean(cfg.liveWebhookSecret),
    testBaseUrl: cfg.testBaseUrl,
    testKeySet: Boolean(cfg.testApiKey),
    testKeyMasked: mask(cfg.testApiKey),
    testWebhookSet: Boolean(cfg.testWebhookSecret),
    activeConfigured: Boolean(cfg.mode === 'live' ? cfg.liveApiKey : cfg.testApiKey)
  };
}

export function getActiveShotoraCreds() {
  const cfg = getShotoraConfig();
  if (cfg.mode === 'live') {
    return {
      mode: 'live' as ShotoraMode,
      baseUrl: cfg.liveBaseUrl,
      apiKey: cfg.liveApiKey,
      webhookSecret: cfg.liveWebhookSecret
    };
  }
  return {
    mode: 'test' as ShotoraMode,
    baseUrl: cfg.testBaseUrl,
    apiKey: cfg.testApiKey,
    webhookSecret: cfg.testWebhookSecret
  };
}

export async function loadShotoraConfigFromDb(): Promise<void> {
  if (!isPostgresActive()) return;
  try {
    const res = await getPool()!.query('SELECT value FROM site_settings WHERE key = $1', ['shotora_partner']);
    if (res.rows.length > 0 && res.rows[0].value) {
      dbConfig = { ...envDefaults(), ...res.rows[0].value };
    }
  } catch (err) {
    console.error('[Shotora] Failed to load config from DB:', err);
  }
}

export async function saveShotoraConfigToDb(patch: Partial<ShotoraPartnerConfig>): Promise<ShotoraPartnerConfig> {
  const current = getShotoraConfig();
  const merged: ShotoraPartnerConfig = {
    mode: patch.mode === 'live' ? 'live' : patch.mode === 'test' ? 'test' : current.mode,
    liveBaseUrl: (patch.liveBaseUrl !== undefined ? patch.liveBaseUrl : current.liveBaseUrl || DEFAULT_BASE_URL).trim().replace(/\/+$/, ''),
    liveApiKey: patch.liveApiKey !== undefined && patch.liveApiKey !== '' ? patch.liveApiKey.trim() : current.liveApiKey,
    liveWebhookSecret:
      patch.liveWebhookSecret !== undefined && patch.liveWebhookSecret !== ''
        ? patch.liveWebhookSecret.trim()
        : current.liveWebhookSecret,
    testBaseUrl: (patch.testBaseUrl !== undefined ? patch.testBaseUrl : current.testBaseUrl || DEFAULT_BASE_URL).trim().replace(/\/+$/, ''),
    testApiKey: patch.testApiKey !== undefined && patch.testApiKey !== '' ? patch.testApiKey.trim() : current.testApiKey,
    testWebhookSecret:
      patch.testWebhookSecret !== undefined && patch.testWebhookSecret !== ''
        ? patch.testWebhookSecret.trim()
        : current.testWebhookSecret
  };
  dbConfig = merged;

  if (isPostgresActive()) {
    await getPool()!.query(
      `INSERT INTO site_settings (key, value, updated_at)
       VALUES ('shotora_partner', $1, NOW())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at`,
      [JSON.stringify(merged)]
    );
  }
  return merged;
}

export async function shotoraRequest<T = any>(
  endpoint: string,
  options: {
    method?: string;
    body?: unknown;
    timeoutMs?: number;
    bearerToken?: string;
    businessId?: string;
  } = {}
): Promise<{ ok: boolean; status: number; data: T & { message?: string; error?: string } }> {
  const active = getActiveShotoraCreds();
  const token = options.bearerToken || active.apiKey;
  if (!token) {
    return {
      ok: false,
      status: 400,
      data: { message: `Shotora AI ${active.mode.toUpperCase()} API key is not configured yet.` } as any
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs || 20000);
  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
    if (options.businessId) headers['X-Business-Id'] = options.businessId;

    const res = await fetch(`${active.baseUrl}${endpoint}`, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal
    });
    const text = await res.text();
    let parsed: any = {};
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch {
      parsed = { raw: text };
    }
    return { ok: res.ok, status: res.status, data: parsed };
  } catch (err: any) {
    return {
      ok: false,
      status: 502,
      data: {
        message:
          err?.name === 'AbortError'
            ? 'Shotora AI request timed out. Please try again.'
            : err?.message || 'Unable to reach Shotora AI API.'
      } as any
    };
  } finally {
    clearTimeout(timeout);
  }
}

/** Verify X-Shotora-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<rawBody>"> */
export function verifyShotoraSignature(rawBody: string, header: string, secret: string): boolean {
  if (!header || !secret) return false;
  try {
    const parts = Object.fromEntries(
      header.split(',').map((p) => {
        const idx = p.indexOf('=');
        return idx === -1 ? [p.trim(), ''] : [p.slice(0, idx).trim(), p.slice(idx + 1).trim()];
      })
    );
    const t = Number(parts.t);
    if (!Number.isFinite(t) || Math.abs(Date.now() / 1000 - t) > 300) return false;
    const expected = crypto.createHmac('sha256', secret).update(`${t}.${rawBody}`).digest('hex');
    const given = Buffer.from(parts.v1 ?? '', 'hex');
    const want = Buffer.from(expected, 'hex');
    return given.length === want.length && crypto.timingSafeEqual(given, want);
  } catch {
    return false;
  }
}
