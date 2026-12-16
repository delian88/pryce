import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  PlugZap,
  RefreshCw,
  ShieldCheck,
  Webhook
} from 'lucide-react';
import { ADMIN_TOKEN_KEY } from '../../pages/AdminLoginPage';
import { useToast } from '../../context/ToastContext';
import { useSiteConfig } from '../../context/SiteConfigContext';

type ShotoraMode = 'test' | 'live';

interface AdminShotoraConfig {
  mode: ShotoraMode;
  liveBaseUrl: string;
  liveKeySet: boolean;
  liveKeyMasked: string;
  liveWebhookSet: boolean;
  testBaseUrl: string;
  testKeySet: boolean;
  testKeyMasked: string;
  testWebhookSet: boolean;
  activeConfigured: boolean;
}

interface PartnerUsage {
  month?: string;
  currency?: string;
  vendors?: Array<{
    ref: string;
    name: string;
    conversations: number;
    callMinutes: number;
    callChargeMinor: number;
  }>;
  totals?: {
    conversations?: number;
    callMinutes?: number;
    callChargeMinor?: number;
  };
}

export const AdminShotoraPanel: React.FC = () => {
  const toast = useToast();
  const { formatCurrency } = useSiteConfig();

  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<AdminShotoraConfig | null>(null);
  const [webhookUrl, setWebhookUrl] = useState('https://gopryce.com/api/webhooks/shotora');

  const [formMode, setFormMode] = useState<ShotoraMode>('test');
  const [testBaseUrl, setTestBaseUrl] = useState('https://api.shotoraai.com');
  const [testApiKey, setTestApiKey] = useState('');
  const [testWebhookSecret, setTestWebhookSecret] = useState('');
  const [liveBaseUrl, setLiveBaseUrl] = useState('https://api.shotoraai.com');
  const [liveApiKey, setLiveApiKey] = useState('');
  const [liveWebhookSecret, setLiveWebhookSecret] = useState('');
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});

  const [saving, setSaving] = useState(false);
  const [switchingMode, setSwitchingMode] = useState(false);
  const [testingConn, setTestingConn] = useState(false);
  const [connStatus, setConnStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const [usageMonth, setUsageMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [usage, setUsage] = useState<PartnerUsage | null>(null);
  const [loadingUsage, setLoadingUsage] = useState(false);

  const adminHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem(ADMIN_TOKEN_KEY) || ''}`
  });

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/shotora/config', { headers: adminHeaders() });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Unable to load Shotora AI config.');
      setConfig(data.config);
      setWebhookUrl(data.webhookUrl || 'https://gopryce.com/api/webhooks/shotora');
      setFormMode(data.config.mode);
      setTestBaseUrl(data.config.testBaseUrl || 'https://api.shotoraai.com');
      setLiveBaseUrl(data.config.liveBaseUrl || 'https://api.shotoraai.com');
    } catch (err: any) {
      toast.error(err.message || 'Failed to load Shotora AI config.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const copyText = (val: string, label: string) => {
    navigator.clipboard?.writeText(val);
    toast.success(`${label} copied to clipboard.`);
  };

  const quickToggleMode = async (nextMode: ShotoraMode) => {
    if (!config || config.mode === nextMode) return;
    setSwitchingMode(true);
    try {
      const res = await fetch('/api/admin/shotora/config', {
        method: 'PUT',
        headers: adminHeaders(),
        body: JSON.stringify({ mode: nextMode })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Mode switch failed.');
      setConfig(data.config);
      setFormMode(nextMode);
      setConnStatus(null);
      toast.success(data.message || `Switched to ${nextMode.toUpperCase()} mode.`);
    } catch (err: any) {
      toast.error(err.message || 'Unable to switch mode.');
    } finally {
      setSwitchingMode(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, string> = {
        mode: formMode,
        testBaseUrl: testBaseUrl.trim(),
        liveBaseUrl: liveBaseUrl.trim()
      };
      if (testApiKey.trim()) payload.testApiKey = testApiKey.trim();
      if (testWebhookSecret.trim()) payload.testWebhookSecret = testWebhookSecret.trim();
      if (liveApiKey.trim()) payload.liveApiKey = liveApiKey.trim();
      if (liveWebhookSecret.trim()) payload.liveWebhookSecret = liveWebhookSecret.trim();

      const res = await fetch('/api/admin/shotora/config', {
        method: 'PUT',
        headers: adminHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Failed to save configuration.');
      setConfig(data.config);
      setTestApiKey('');
      setTestWebhookSecret('');
      setLiveApiKey('');
      setLiveWebhookSecret('');
      setConnStatus(null);
      toast.success(data.message || 'Shotora AI Partner keys saved.');
    } catch (err: any) {
      toast.error(err.message || 'Failed to save Shotora AI keys.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setTestingConn(true);
    setConnStatus(null);
    try {
      const res = await fetch('/api/admin/shotora/test-connection', {
        method: 'POST',
        headers: adminHeaders()
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Connection test failed.');
      setConnStatus({ ok: true, message: data.message });
      toast.success(data.message);
    } catch (err: any) {
      setConnStatus({ ok: false, message: err.message });
      toast.error(err.message || 'Connection test failed.');
    } finally {
      setTestingConn(false);
    }
  };

  const loadUsage = async (monthStr?: string) => {
    setLoadingUsage(true);
    try {
      const m = monthStr ?? usageMonth;
      const res = await fetch(`/api/admin/shotora/usage${m ? `?month=${encodeURIComponent(m)}` : ''}`, {
        headers: adminHeaders()
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Unable to fetch usage.');
      setUsage(data.usage || null);
    } catch (err: any) {
      setUsage(null);
      toast.error(err.message || 'Failed to fetch partner usage.');
    } finally {
      setLoadingUsage(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center text-slate-500 text-sm gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#2563eb]" />
        Loading Shotora AI Partner configuration...
      </div>
    );
  }

  const isLive = config?.mode === 'live';

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#1e2756] via-[#253b80] to-[#2563eb] p-6 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg sm:text-xl font-bold text-white">Shotora AI Partner API (Super Admin)</h2>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                  isLive
                    ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-300/40'
                    : 'bg-amber-400/20 text-amber-100 border border-amber-300/40'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald-400' : 'bg-amber-300'}`} />
                {isLive ? 'LIVE MODE' : 'TEST MODE'}
              </span>
              {config?.activeConfigured ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/15 text-white">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                  Active Key Ready
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-500/30 text-rose-100 border border-rose-300/40">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Key Not Set
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-blue-100 mt-1.5 max-w-2xl">
              Only Super Admins can configure Shotora AI Partner keys and switch between Test and Live environments. Subscribed vendor accounts automatically use the active environment configured here.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center bg-slate-900/35 p-1 rounded-xl border border-white/15">
              <button
                type="button"
                disabled={switchingMode}
                onClick={() => quickToggleMode('test')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  !isLive ? 'bg-amber-400 text-slate-900 shadow-sm' : 'text-blue-100 hover:text-white'
                }`}
              >
                Test Mode
              </button>
              <button
                type="button"
                disabled={switchingMode}
                onClick={() => quickToggleMode('live')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  isLive ? 'bg-emerald-400 text-slate-900 shadow-sm' : 'text-blue-100 hover:text-white'
                }`}
              >
                Live Mode
              </button>
            </div>
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={testingConn}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/20 disabled:opacity-60"
            >
              {testingConn ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PlugZap className="w-3.5 h-3.5" />}
              Test Connection
            </button>
          </div>
        </div>

        {connStatus && (
          <div
            className={`mt-4 px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
              connStatus.ok
                ? 'bg-emerald-500/20 text-emerald-100 border border-emerald-400/30'
                : 'bg-rose-500/25 text-rose-100 border border-rose-400/30'
            }`}
          >
            {connStatus.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{connStatus.message}</span>
          </div>
        )}
      </div>

      {/* Keys Form */}
      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Partner Secret Keys & Webhook Secrets (§1 & §6)</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Leave a key field blank to keep the currently saved key in PostgreSQL.
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 shrink-0">
            <button
              type="button"
              onClick={() => setFormMode('test')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                formMode === 'test' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              Test Mode
            </button>
            <button
              type="button"
              onClick={() => setFormMode('live')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                formMode === 'live' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              Live Mode
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Test Credentials */}
          <div
            className={`p-5 rounded-2xl border-2 space-y-4 ${
              formMode === 'test' ? 'border-amber-400 bg-amber-50/30' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold uppercase">
                  Test / Sandbox
                </span>
                <h4 className="text-sm font-bold text-slate-900 mt-1">Test Environment Keys</h4>
              </div>
              {config?.testKeySet && (
                <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg font-semibold">
                  {config.testKeyMasked}
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Test API Base URL</label>
              <input
                type="url"
                value={testBaseUrl}
                onChange={(e) => setTestBaseUrl(e.target.value)}
                placeholder="https://api.shotoraai.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Test Secret Key</label>
              <div className="relative">
                <input
                  type={showSecrets.testKey ? 'text' : 'password'}
                  value={testApiKey}
                  onChange={(e) => setTestApiKey(e.target.value)}
                  placeholder={config?.testKeySet ? '•••••••••••••••• (saved)' : 'sk_test_...'}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowSecrets((p) => ({ ...p, testKey: !p.testKey }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showSecrets.testKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Test Webhook Secret {config?.testWebhookSet && <span className="text-emerald-600">(Configured)</span>}
              </label>
              <div className="relative">
                <input
                  type={showSecrets.testWh ? 'text' : 'password'}
                  value={testWebhookSecret}
                  onChange={(e) => setTestWebhookSecret(e.target.value)}
                  placeholder={config?.testWebhookSet ? '•••••••••••••••• (saved)' : 'whsec_...'}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowSecrets((p) => ({ ...p, testWh: !p.testWh }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showSecrets.testWh ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Live Credentials */}
          <div
            className={`p-5 rounded-2xl border-2 space-y-4 ${
              formMode === 'live' ? 'border-emerald-500 bg-emerald-50/30' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold uppercase">
                  Production / Live
                </span>
                <h4 className="text-sm font-bold text-slate-900 mt-1">Live Environment Keys</h4>
              </div>
              {config?.liveKeySet && (
                <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg font-semibold">
                  {config.liveKeyMasked}
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Live API Base URL</label>
              <input
                type="url"
                value={liveBaseUrl}
                onChange={(e) => setLiveBaseUrl(e.target.value)}
                placeholder="https://api.shotoraai.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Live Secret Key (sk_live_…)</label>
              <div className="relative">
                <input
                  type={showSecrets.liveKey ? 'text' : 'password'}
                  value={liveApiKey}
                  onChange={(e) => setLiveApiKey(e.target.value)}
                  placeholder={config?.liveKeySet ? '•••••••••••••••• (saved)' : 'sk_live_...'}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowSecrets((p) => ({ ...p, liveKey: !p.liveKey }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showSecrets.liveKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Live Webhook Secret {config?.liveWebhookSet && <span className="text-emerald-600">(Configured)</span>}
              </label>
              <div className="relative">
                <input
                  type={showSecrets.liveWh ? 'text' : 'password'}
                  value={liveWebhookSecret}
                  onChange={(e) => setLiveWebhookSecret(e.target.value)}
                  placeholder={config?.liveWebhookSet ? '•••••••••••••••• (saved)' : 'whsec_...'}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowSecrets((p) => ({ ...p, liveWh: !p.liveWh }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showSecrets.liveWh ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Webhook URL */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Webhook className="w-5 h-5 text-[#2563eb] mt-0.5 shrink-0" />
            <div>
              <div className="text-xs font-bold text-slate-800">Shotora AI Webhook Receiver URL (§6)</div>
              <div className="text-xs font-mono text-[#2563eb] break-all mt-0.5">{webhookUrl}</div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Provide this HTTPS endpoint to Shotora AI staff. Incoming events are HMAC-SHA256 verified and routed automatically to the matching vendor workspace.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => copyText(webhookUrl, 'Webhook URL')}
            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700"
          >
            <Copy className="w-3.5 h-3.5" /> Copy URL
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={testingConn}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
          >
            {testingConn ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PlugZap className="w-3.5 h-3.5" />}
            Test Connection
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold shadow-sm disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
            Save Keys & Apply {formMode.toUpperCase()} Mode
          </button>
        </div>
      </form>

      {/* Partner-Wide Usage (§8) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Activity className="w-5 h-5 text-[#2563eb]" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Partner-Wide Usage Across All Vendors (§8)</h3>
              <p className="text-xs text-slate-500">Live usage from Shotora AI metered across all subscribed companies.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="month"
              value={usageMonth}
              onChange={(e) => setUsageMonth(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold"
            />
            <button
              type="button"
              onClick={() => loadUsage(usageMonth)}
              disabled={loadingUsage}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-60"
            >
              {loadingUsage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Fetch Usage
            </button>
          </div>
        </div>

        {usage ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] font-bold uppercase text-slate-400">Total Conversations</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">{usage.totals?.conversations ?? 0}</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] font-bold uppercase text-slate-400">Total Call Minutes</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">{usage.totals?.callMinutes ?? 0} min</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] font-bold uppercase text-slate-400">Total Call Charges</div>
                <div className="text-2xl font-extrabold text-[#2563eb] mt-1">
                  {formatCurrency((usage.totals?.callChargeMinor ?? 0) / 100)}
                </div>
              </div>
            </div>
            {(usage.vendors || []).length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-400">
                      <th className="py-2 px-3">Vendor</th>
                      <th className="py-2 px-3">Ref</th>
                      <th className="py-2 px-3 text-right">Conversations</th>
                      <th className="py-2 px-3 text-right">Call Min</th>
                      <th className="py-2 px-3 text-right">Call Charge</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(usage.vendors || []).map((v) => (
                      <tr key={v.ref}>
                        <td className="py-2.5 px-3 font-bold text-slate-800">{v.name}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-500">{v.ref}</td>
                        <td className="py-2.5 px-3 text-right font-semibold">{v.conversations}</td>
                        <td className="py-2.5 px-3 text-right font-semibold">{v.callMinutes}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#2563eb]">
                          {formatCurrency((v.callChargeMinor || 0) / 100)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-slate-50 text-xs text-slate-500">
            Click <strong>Fetch Usage</strong> once your active Shotora AI key is configured to inspect partner-wide usage.
          </div>
        )}
      </div>
    </div>
  );
};
