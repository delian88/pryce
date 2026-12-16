import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Bot,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Loader2,
  MessageSquare,
  Phone,
  PlugZap,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  Webhook,
  X
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { tenantFetch, TenantRecordRow } from '../../lib/tenantApi';

async function shotoraApi<T = any>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await tenantFetch<T>(path, init);
  if (!res.ok) {
    throw new Error(res.data?.message || 'Request failed.');
  }
  return res.data;
}

type ShotoraMode = 'test' | 'live';
type ShotoraTab = 'overview' | 'keys' | 'chat' | 'staff' | 'usage';

interface PublicShotoraConfig {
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

interface VendorInfo {
  id?: string;
  vendorRef: string;
  businessId: string;
  name: string;
  industry?: string;
  mode: ShotoraMode;
  status: string;
  deletedAt?: string;
  provisionedAt?: string;
}

interface ShotoraChannels {
  phoneNumber: string;
  whatsappLine: string;
  webChatStatus: string;
  avgResponseSec: number;
}

interface ChatBubble {
  id: string;
  role: 'customer' | 'ai' | 'system';
  text: string;
  mode?: 'AI' | 'HUMAN';
  handoff?: boolean;
  at: string;
}

interface ShotoraUsage {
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

interface Props {
  channels: ShotoraChannels;
  companyName: string;
  industry: string;
  openConfigTrigger?: number;
  onUpdateChannels?: (patch: { phoneNumber: string; whatsappLine: string; webChatStatus: string }) => Promise<void>;
}

export const ShotoraAiHub: React.FC<Props> = ({
  channels,
  companyName,
  industry,
  openConfigTrigger = 0,
  onUpdateChannels
}) => {
  const toast = useToast();
  const { formatCurrency } = useSiteConfig();

  const [activeTab, setActiveTab] = useState<ShotoraTab>('overview');
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<PublicShotoraConfig | null>(null);
  const [webhookUrl, setWebhookUrl] = useState('https://gopryce.com/api/webhooks/shotora');
  const [defaultVendorRef, setDefaultVendorRef] = useState('');
  const [vendor, setVendor] = useState<VendorInfo | null>(null);

  // Mode switching & connection testing
  const [switchingMode, setSwitchingMode] = useState(false);
  const [testingConn, setTestingConn] = useState(false);
  const [connStatus, setConnStatus] = useState<{ ok: boolean; message: string } | null>(null);

  // Keys form
  const [formMode, setFormMode] = useState<ShotoraMode>('test');
  const [testBaseUrl, setTestBaseUrl] = useState('https://api.shotoraai.com');
  const [testApiKey, setTestApiKey] = useState('');
  const [testWebhookSecret, setTestWebhookSecret] = useState('');
  const [liveBaseUrl, setLiveBaseUrl] = useState('https://api.shotoraai.com');
  const [liveApiKey, setLiveApiKey] = useState('');
  const [liveWebhookSecret, setLiveWebhookSecret] = useState('');
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [savingKeys, setSavingKeys] = useState(false);

  // Vendor provisioning & channels
  const [vendorRefInput, setVendorRefInput] = useState('');
  const [vendorNameInput, setVendorNameInput] = useState(companyName);
  const [vendorIndustryInput, setVendorIndustryInput] = useState(industry);
  const [provisioning, setProvisioning] = useState(false);
  const [channelForm, setChannelForm] = useState({
    phoneNumber: channels.phoneNumber,
    whatsappLine: channels.whatsappLine,
    webChatStatus: channels.webChatStatus
  });
  const [savingChannels, setSavingChannels] = useState(false);

  // Access token minter
  const [mintingToken, setMintingToken] = useState(false);
  const [mintedToken, setMintedToken] = useState<{
    accessToken: string;
    expiresIn: number;
    businessId: string;
    mode: string;
  } | null>(null);

  // Live AI Chat tester (§5)
  const [customerRef, setCustomerRef] = useState('cust_1001');
  const [customerName, setCustomerName] = useState('Ada Okafor');
  const [conversationId, setConversationId] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [messages, setMessages] = useState<ChatBubble[]>([]);

  // Staff sync (§4)
  const [staffList, setStaffList] = useState<Array<{ ref: string; firstName: string; lastName: string; email: string; source: string }>>([]);
  const [staffRoles, setStaffRoles] = useState<Record<string, 'OWNER' | 'ADMIN' | 'AGENT'>>({});
  const [syncingStaffRef, setSyncingStaffRef] = useState<string | null>(null);
  const [customStaff, setCustomStaff] = useState({ staffRef: '', firstName: '', lastName: '', role: 'AGENT' as 'OWNER' | 'ADMIN' | 'AGENT' });

  // Usage & Webhooks (§6 & §8)
  const [usageMonth, setUsageMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [usage, setUsage] = useState<ShotoraUsage | null>(null);
  const [loadingUsage, setLoadingUsage] = useState(false);
  const [events, setEvents] = useState<TenantRecordRow[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);

  useEffect(() => {
    if (openConfigTrigger > 0) {
      setShowConfigModal(true);
    }
  }, [openConfigTrigger]);

  useEffect(() => {
    setChannelForm({
      phoneNumber: channels.phoneNumber,
      whatsappLine: channels.whatsappLine,
      webChatStatus: channels.webChatStatus
    });
  }, [channels]);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const data = await shotoraApi<any>('/shotora/config');
      setConfig(data.config);
      setWebhookUrl(data.webhookUrl || 'https://gopryce.com/api/webhooks/shotora');
      setDefaultVendorRef(data.defaultVendorRef || '');
      setVendor(data.vendor || null);
      setFormMode(data.config.mode);
      setTestBaseUrl(data.config.testBaseUrl || 'https://api.shotoraai.com');
      setLiveBaseUrl(data.config.liveBaseUrl || 'https://api.shotoraai.com');
      setVendorRefInput(data.vendor?.vendorRef || data.defaultVendorRef || '');
      setVendorNameInput(data.vendor?.name || companyName);
      setVendorIndustryInput(data.vendor?.industry || industry);
    } catch (err: any) {
      toast.error(err.message || 'Unable to load Shotora AI config.');
    } finally {
      setLoading(false);
    }
  }, [companyName, industry, toast]);

  const loadStaff = useCallback(async () => {
    try {
      const [empRes, mktRes] = await Promise.all([
        tenantFetch<{ records: TenantRecordRow[] }>('/records/employee'),
        tenantFetch<{ records: TenantRecordRow[] }>('/records/marketer_kym')
      ]);
      const employees = empRes.ok ? empRes.data.records || [] : [];
      const marketers = mktRes.ok ? mktRes.data.records || [] : [];
      const combined: Array<{ ref: string; firstName: string; lastName: string; email: string; source: string }> = [];
      const seen = new Set<string>();
      const pushPerson = (id: string, fullName: string, email: string, source: string) => {
        const ref = `staff_${id.replace(/[^a-zA-Z0-9._:-]/g, '_')}`.slice(0, 80);
        if (seen.has(ref)) return;
        seen.add(ref);
        const parts = String(fullName || 'Agent').trim().split(/\s+/);
        combined.push({
          ref,
          firstName: parts[0] || 'Agent',
          lastName: parts.slice(1).join(' ') || '-',
          email: String(email || ''),
          source
        });
      };
      employees.forEach((e: TenantRecordRow) => pushPerson(e.id, String(e.data.name || ''), String(e.data.email || ''), 'Employee'));
      marketers.forEach((m: TenantRecordRow) => pushPerson(m.id, String(m.data.fullName || ''), String(m.data.email || ''), 'Marketer'));
      setStaffList(combined);
    } catch {
      // non-fatal
    }
  }, []);

  const loadEvents = useCallback(async () => {
    setLoadingEvents(true);
    try {
      const res = await shotoraApi<{ events: TenantRecordRow[] }>('/shotora/events');
      setEvents(res.events || []);
    } catch {
      setEvents([]);
    } finally {
      setLoadingEvents(false);
    }
  }, []);

  const loadUsage = useCallback(async (monthStr?: string) => {
    setLoadingUsage(true);
    try {
      const m = monthStr ?? usageMonth;
      const res = await shotoraApi<{ usage: ShotoraUsage }>(`/shotora/usage${m ? `?month=${encodeURIComponent(m)}` : ''}`);
      setUsage(res.usage || null);
    } catch (err: any) {
      setUsage(null);
      toast.error(err.message || 'Unable to fetch usage.');
    } finally {
      setLoadingUsage(false);
    }
  }, [usageMonth, toast]);

  useEffect(() => {
    loadConfig();
    loadStaff();
    loadEvents();
  }, [loadConfig, loadStaff, loadEvents]);

  const copyText = (val: string, label: string) => {
    navigator.clipboard?.writeText(val);
    toast.success(`${label} copied to clipboard.`);
  };

  const quickToggleMode = async (nextMode: ShotoraMode) => {
    if (!config || config.mode === nextMode) return;
    setSwitchingMode(true);
    try {
      const res = await shotoraApi<any>('/shotora/config', {
        method: 'PUT',
        body: { mode: nextMode }
      });
      setConfig(res.config);
      setFormMode(nextMode);
      setConnStatus(null);
      toast.success(res.message || `Switched to ${nextMode.toUpperCase()} mode.`);
      loadConfig();
    } catch (err: any) {
      toast.error(err.message || 'Mode switch failed.');
    } finally {
      setSwitchingMode(false);
    }
  };

  const saveKeysAndMode = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingKeys(true);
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

      const res = await shotoraApi<any>('/shotora/config', {
        method: 'PUT',
        body: payload
      });
      setConfig(res.config);
      setTestApiKey('');
      setTestWebhookSecret('');
      setLiveApiKey('');
      setLiveWebhookSecret('');
      setConnStatus(null);
      toast.success(res.message || 'Shotora AI keys saved.');
      loadConfig();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save keys.');
    } finally {
      setSavingKeys(false);
    }
  };

  const testConnection = async () => {
    setTestingConn(true);
    setConnStatus(null);
    try {
      const res = await shotoraApi<any>('/shotora/test-connection', { method: 'POST' });
      setConnStatus({ ok: true, message: res.message });
      toast.success(res.message || 'Shotora AI connected.');
    } catch (err: any) {
      setConnStatus({ ok: false, message: err.message });
      toast.error(err.message || 'Connection test failed.');
    } finally {
      setTestingConn(false);
    }
  };

  const provisionVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    setProvisioning(true);
    try {
      const res = await shotoraApi<any>('/shotora/provision', {
        method: 'POST',
        body: {
          ref: vendorRefInput.trim() || defaultVendorRef,
          name: vendorNameInput.trim() || companyName,
          industry: vendorIndustryInput.trim()
        }
      });
      setVendor(res.vendor);
      toast.success(res.message || 'Vendor provisioned.');
    } catch (err: any) {
      toast.error(err.message || 'Provisioning failed.');
    } finally {
      setProvisioning(false);
    }
  };

  const suspendOrRestoreVendor = async (action: 'suspend' | 'restore') => {
    setProvisioning(true);
    try {
      const res =
        action === 'suspend'
          ? await shotoraApi<any>('/shotora/vendor', { method: 'DELETE' })
          : await shotoraApi<any>('/shotora/vendor/restore', { method: 'POST' });
      toast.success(res.message || `Vendor ${action}ed.`);
      loadConfig();
    } catch (err: any) {
      toast.error(err.message || 'Action failed.');
    } finally {
      setProvisioning(false);
    }
  };

  const saveChannels = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateChannels) return;
    setSavingChannels(true);
    try {
      await onUpdateChannels(channelForm);
    } finally {
      setSavingChannels(false);
    }
  };

  const mintToken = async (staffRef?: string) => {
    setMintingToken(true);
    try {
      const res = await shotoraApi<any>('/shotora/token', {
        method: 'POST',
        body: staffRef ? { staffRef } : {}
      });
      setMintedToken({
        accessToken: res.accessToken,
        expiresIn: res.expiresIn,
        businessId: res.businessId,
        mode: res.mode
      });
      toast.success(`Access token minted — valid for ${Math.round((res.expiresIn || 900) / 60)} min (${res.mode.toUpperCase()}).`);
    } catch (err: any) {
      toast.error(err.message || 'Unable to mint access token.');
    } finally {
      setMintingToken(false);
    }
  };

  const sendCustomerMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput('');
    setMessages((prev) => [
      ...prev,
      { id: `local_${Date.now()}`, role: 'customer', text, at: new Date().toLocaleTimeString() }
    ]);
    setSendingMsg(true);
    try {
      const res = await shotoraApi<any>('/shotora/messages', {
        method: 'POST',
        body: {
          customerRef: customerRef.trim() || 'cust_1001',
          customerName: customerName.trim() || 'Customer',
          conversationId: conversationId || undefined,
          text
        }
      });
      if (res.conversationId) setConversationId(res.conversationId);
      if (res.reply?.text) {
        setMessages((prev) => [
          ...prev,
          {
            id: res.reply.id || `ai_${Date.now()}`,
            role: 'ai',
            text: res.reply.text,
            mode: res.conversationMode,
            handoff: res.handoff,
            at: new Date().toLocaleTimeString()
          }
        ]);
      } else if (res.conversationMode === 'HUMAN') {
        setMessages((prev) => [
          ...prev,
          {
            id: `sys_${Date.now()}`,
            role: 'system',
            text: 'Conversation is currently handled by a human agent (AI is silent). Replies will arrive via webhook.',
            mode: 'HUMAN',
            handoff: res.handoff,
            at: new Date().toLocaleTimeString()
          }
        ]);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        { id: `err_${Date.now()}`, role: 'system', text: `Error: ${err.message}`, at: new Date().toLocaleTimeString() }
      ]);
      toast.error(err.message || 'Message failed.');
    } finally {
      setSendingMsg(false);
    }
  };

  const syncStaffMember = async (staffRef: string, firstName: string, lastName: string, role: 'OWNER' | 'ADMIN' | 'AGENT') => {
    setSyncingStaffRef(staffRef);
    try {
      const res = await shotoraApi<any>('/shotora/staff/sync', {
        method: 'POST',
        body: { staffRef, firstName, lastName, role }
      });
      toast.success(res.message || 'Staff synced to Shotora AI.');
    } catch (err: any) {
      toast.error(err.message || 'Staff sync failed.');
    } finally {
      setSyncingStaffRef(null);
    }
  };

  const removeStaffMember = async (staffRef: string) => {
    setSyncingStaffRef(staffRef);
    try {
      const res = await shotoraApi<any>(`/shotora/staff/${encodeURIComponent(staffRef)}`, { method: 'DELETE' });
      toast.success(res.message || 'Staff removed from vendor.');
    } catch (err: any) {
      toast.error(err.message || 'Removal failed.');
    } finally {
      setSyncingStaffRef(null);
    }
  };

  const isLive = config?.mode === 'live';

  return (
    <div className="space-y-6">
      {/* Top Banner: Live / Test Mode Switcher & Connection Status */}
      <div className="rounded-2xl bg-gradient-to-r from-[#1e2756] via-[#253b80] to-[#2563eb] p-5 sm:p-6 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                Shotora AI Partner Call Center
              </h3>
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
                  Key Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-500/30 text-rose-100 border border-rose-300/40">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Key Required
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-blue-100 mt-1.5 max-w-2xl">
              Manage your Shotora AI Partner API keys, switch between Test and Live environments, provision your company vendor, sync support agents, test AI customer chat, and monitor metered usage & webhooks.
            </p>
          </div>

          {/* One-Click Test <-> Live Switch */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center bg-slate-900/35 p-1 rounded-xl border border-white/15">
              <button
                type="button"
                disabled={switchingMode || loading}
                onClick={() => quickToggleMode('test')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  !isLive
                    ? 'bg-amber-400 text-slate-900 shadow-sm'
                    : 'text-blue-100 hover:text-white'
                }`}
              >
                Test Mode
              </button>
              <button
                type="button"
                disabled={switchingMode || loading}
                onClick={() => quickToggleMode('live')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  isLive
                    ? 'bg-emerald-400 text-slate-900 shadow-sm'
                    : 'text-blue-100 hover:text-white'
                }`}
              >
                Live Mode
              </button>
            </div>

            <button
              type="button"
              onClick={testConnection}
              disabled={testingConn || loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/20 transition-all disabled:opacity-60"
            >
              {testingConn ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PlugZap className="w-3.5 h-3.5" />}
              Test Connection
            </button>
          </div>
        </div>

        {/* Status strip */}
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

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'overview' as ShotoraTab, label: 'Overview & Channels', icon: <Bot className="w-4 h-4" /> },
          { id: 'keys' as ShotoraTab, label: 'API Keys & Live/Test', icon: <KeyRound className="w-4 h-4" /> },
          { id: 'chat' as ShotoraTab, label: 'Live AI Chat', icon: <MessageSquare className="w-4 h-4" /> },
          { id: 'staff' as ShotoraTab, label: 'Staff Sync', icon: <Users className="w-4 h-4" /> },
          { id: 'usage' as ShotoraTab, label: 'Webhooks & Usage', icon: <Activity className="w-4 h-4" /> }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              if (tab.id === 'usage' && !usage) loadUsage();
              if (tab.id === 'usage') loadEvents();
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeTab === tab.id
                ? 'bg-[#2563eb] text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 flex items-center justify-center text-slate-500 text-sm gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-[#2563eb]" />
          Loading Shotora AI configuration...
        </div>
      ) : (
        <>
          {/* TAB 1: OVERVIEW & CHANNELS */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Assigned Channels */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-2xl bg-[#f1f5f9] border border-slate-200/70 space-y-1.5">
                  <Phone className="w-5 h-5 text-[#2563eb]" />
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Assigned Phone Number</div>
                  <div className="text-base font-bold text-slate-800">{channels.phoneNumber}</div>
                </div>
                <div className="p-5 rounded-2xl bg-[#f1f5f9] border border-slate-200/70 space-y-1.5">
                  <MessageSquare className="w-5 h-5 text-emerald-600" />
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">WhatsApp Business AI</div>
                  <div className="text-base font-bold text-slate-800">{channels.whatsappLine}</div>
                </div>
                <div className="p-5 rounded-2xl bg-[#f1f5f9] border border-slate-200/70 space-y-1.5">
                  <Globe className="w-5 h-5 text-sky-600" />
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Website AI Chat Widget</div>
                  <div className="text-base font-bold text-slate-800">
                    {channels.webChatStatus} ({channels.avgResponseSec}s avg)
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Vendor Provisioning (§3) */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Shotora AI Vendor Record (§3)</h4>
                      <p className="text-xs text-slate-500">
                        Each company is provisioned as a dedicated Shotora AI vendor with its own <code className="text-[11px] bg-slate-100 px-1 py-0.5 rounded">X-Business-Id</code>.
                      </p>
                    </div>
                    {vendor && (
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          vendor.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {vendor.status}
                      </span>
                    )}
                  </div>

                  {vendor && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-semibold">Vendor Ref:</span>
                        <button
                          type="button"
                          onClick={() => copyText(vendor.vendorRef, 'Vendor Ref')}
                          className="font-mono font-bold text-[#2563eb] inline-flex items-center gap-1 hover:underline"
                        >
                          {vendor.vendorRef} <Copy className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-semibold">Business ID (X-Business-Id):</span>
                        <button
                          type="button"
                          onClick={() => copyText(vendor.businessId, 'Business ID')}
                          className="font-mono font-bold text-slate-800 inline-flex items-center gap-1 hover:underline"
                        >
                          {vendor.businessId || 'Pending'} <Copy className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-semibold">Environment:</span>
                        <span className="font-bold uppercase text-slate-700">{vendor.mode}</span>
                      </div>
                    </div>
                  )}

                  <form onSubmit={provisionVendor} className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Vendor Ref</label>
                      <input
                        type="text"
                        value={vendorRefInput}
                        onChange={(e) => setVendorRefInput(e.target.value)}
                        placeholder={defaultVendorRef || 'pryce_company_id'}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Business Name</label>
                        <input
                          type="text"
                          value={vendorNameInput}
                          onChange={(e) => setVendorNameInput(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Industry (optional)</label>
                        <input
                          type="text"
                          value={vendorIndustryInput}
                          onChange={(e) => setVendorIndustryInput(e.target.value)}
                          placeholder="e.g. FMCG, Fintech"
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb]"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={provisioning}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-60"
                      >
                        {provisioning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        {vendor ? 'Sync / Re-verify Vendor' : 'Provision Vendor in Shotora AI'}
                      </button>
                      {vendor && vendor.status === 'Active' && (
                        <button
                          type="button"
                          disabled={provisioning}
                          onClick={() => suspendOrRestoreVendor('suspend')}
                          className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
                        >
                          Suspend Vendor
                        </button>
                      )}
                      {vendor && vendor.status !== 'Active' && (
                        <button
                          type="button"
                          disabled={provisioning}
                          onClick={() => suspendOrRestoreVendor('restore')}
                          className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold"
                        >
                          Restore Vendor
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                {/* Access Token Minter (§2) + Channel Line Settings */}
                <div className="space-y-5">
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">Dashboard & GraphQL Access Token (§2)</h4>
                        <p className="text-xs text-slate-500">
                          Mint a short-lived 15-minute JWT for REST <code className="text-[11px] bg-slate-100 px-1 rounded">/v1/*</code>, GraphQL <code className="text-[11px] bg-slate-100 px-1 rounded">/v1/graphql</code>, or Socket.IO <code className="text-[11px] bg-slate-100 px-1 rounded">/dashboard</code>.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={mintingToken}
                        onClick={() => mintToken()}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-60"
                      >
                        {mintingToken ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
                        Mint Owner Token
                      </button>
                    </div>

                    {mintedToken && (
                      <div className="p-3 rounded-xl bg-slate-900 text-slate-100 text-xs space-y-2 font-mono">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>Expires in {mintedToken.expiresIn}s · {mintedToken.mode.toUpperCase()}</span>
                          <button
                            type="button"
                            onClick={() => copyText(mintedToken.accessToken, 'Access Token')}
                            className="text-sky-300 hover:text-white inline-flex items-center gap-1 font-sans font-bold"
                          >
                            <Copy className="w-3 h-3" /> Copy Token
                          </button>
                        </div>
                        <div className="break-all text-[11px] text-emerald-300 max-h-20 overflow-y-auto">
                          {mintedToken.accessToken}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Update Displayed Omnichannel Numbers */}
                  <form onSubmit={saveChannels} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
                    <h4 className="text-sm font-bold text-slate-900">Assigned Omnichannel Lines</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                        <input
                          type="text"
                          value={channelForm.phoneNumber}
                          onChange={(e) => setChannelForm((p) => ({ ...p, phoneNumber: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#2563eb]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp Business Line</label>
                        <input
                          type="text"
                          value={channelForm.whatsappLine}
                          onChange={(e) => setChannelForm((p) => ({ ...p, whatsappLine: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#2563eb]"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <select
                        value={channelForm.webChatStatus}
                        onChange={(e) => setChannelForm((p) => ({ ...p, webChatStatus: e.target.value }))}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#2563eb]"
                      >
                        <option value="Active">Web Chat: Active</option>
                        <option value="Paused">Web Chat: Paused</option>
                        <option value="Provisioning">Web Chat: Provisioning</option>
                      </select>
                      <button
                        type="submit"
                        disabled={savingChannels || !onUpdateChannels}
                        className="px-4 py-2 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-60"
                      >
                        {savingChannels ? 'Saving...' : 'Save Channel Lines'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: API KEYS & LIVE/TEST MODE */}
          {activeTab === 'keys' && (
            <form onSubmit={saveKeysAndMode} className="space-y-6">
              {/* Active Environment Selector */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Active Environment Mode</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Switch seamlessly between <strong>Test Mode</strong> (sandbox/staging keys) and <strong>Live Mode</strong> (production <code className="bg-slate-200/70 px-1 rounded">sk_live_…</code> key).
                  </p>
                </div>
                <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setFormMode('test')}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                      formMode === 'test'
                        ? 'bg-amber-500 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Test Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormMode('live')}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                      formMode === 'live'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Live Mode
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Test Credentials Card */}
                <div
                  className={`p-5 rounded-2xl border-2 transition-all space-y-4 ${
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
                        Saved: {config.testKeyMasked}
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
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono focus:outline-none focus:border-[#2563eb]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Test Secret Key <span className="text-slate-400 font-normal">(leave blank to keep existing)</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showSecrets.testKey ? 'text' : 'password'}
                        value={testApiKey}
                        onChange={(e) => setTestApiKey(e.target.value)}
                        placeholder={config?.testKeySet ? '•••••••••••••••• (saved)' : 'sk_test_... or sk_live_...'}
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono focus:outline-none focus:border-[#2563eb]"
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
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono focus:outline-none focus:border-[#2563eb]"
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

                {/* Live Credentials Card */}
                <div
                  className={`p-5 rounded-2xl border-2 transition-all space-y-4 ${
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
                        Saved: {config.liveKeyMasked}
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
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono focus:outline-none focus:border-[#2563eb]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Live Secret Key <span className="text-slate-400 font-normal">(sk_live_…)</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showSecrets.liveKey ? 'text' : 'password'}
                        value={liveApiKey}
                        onChange={(e) => setLiveApiKey(e.target.value)}
                        placeholder={config?.liveKeySet ? '•••••••••••••••• (saved)' : 'sk_live_...'}
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono focus:outline-none focus:border-[#2563eb]"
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
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono focus:outline-none focus:border-[#2563eb]"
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

              {/* Webhook Endpoint Box */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Webhook className="w-5 h-5 text-[#2563eb] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-800">Your Shotora AI Webhook Endpoint (§6)</div>
                    <div className="text-xs font-mono text-[#2563eb] break-all mt-0.5">{webhookUrl}</div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Give this HTTPS URL to Shotora AI staff. Signatures (<code className="bg-slate-200/70 px-1 rounded">X-Shotora-Signature</code>) are verified with constant-time HMAC-SHA256.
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
                  onClick={testConnection}
                  disabled={testingConn}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
                >
                  {testingConn ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PlugZap className="w-3.5 h-3.5" />}
                  Test Active Connection
                </button>
                <button
                  type="submit"
                  disabled={savingKeys}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold shadow-sm disabled:opacity-60"
                >
                  {savingKeys ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                  Save Keys & Apply {formMode.toUpperCase()} Mode
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: LIVE IN-APP AI CHAT TESTER (§5) */}
          {activeTab === 'chat' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Customer Context (§5)</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Send messages to <code className="bg-slate-200/70 px-1 rounded">/v1/partner/vendors/{'{ref}'}/messages</code>. Allow up to 60 seconds for AI reasoning.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Customer Ref (X-Customer-Id)</label>
                  <input
                    type="text"
                    value={customerRef}
                    onChange={(e) => setCustomerRef(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Customer Name</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Active Conversation ID</label>
                  <div className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-[11px] font-mono text-slate-600 truncate">
                    {conversationId || 'Will be assigned on first message'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setConversationId('');
                    setMessages([]);
                  }}
                  className="w-full py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700"
                >
                  Start New Conversation
                </button>
              </div>

              <div className="lg:col-span-2 flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden h-[460px]">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bot className="w-4 h-4 text-[#2563eb]" />
                    <span className="text-xs font-bold text-slate-800">
                      In-App Customer Chat ({isLive ? 'LIVE' : 'TEST'})
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-mono">
                    Vendor: {vendor?.vendorRef || defaultVendorRef}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/40">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 text-xs px-6">
                      <MessageSquare className="w-8 h-8 mb-2 text-slate-300" />
                      <p className="font-semibold text-slate-500">No messages yet</p>
                      <p className="mt-1">Type a customer question below (e.g., &ldquo;When do you open on Saturday?&rdquo;) to test your Shotora AI agent live.</p>
                    </div>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex flex-col ${
                          m.role === 'customer' ? 'items-end' : m.role === 'system' ? 'items-center' : 'items-start'
                        }`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                            m.role === 'customer'
                              ? 'bg-[#2563eb] text-white'
                              : m.role === 'system'
                              ? 'bg-amber-50 border border-amber-200 text-amber-800'
                              : 'bg-white border border-slate-200 text-slate-800 shadow-sm'
                          }`}
                        >
                          {m.text}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                          <span>{m.at}</span>
                          {m.mode && <span className="font-bold uppercase text-[#2563eb]">{m.mode}</span>}
                          {m.handoff && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">HANDOFF</span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                  {sendingMsg && (
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Loader2 className="w-4 h-4 animate-spin text-[#2563eb]" />
                      Shotora AI is thinking...
                    </div>
                  )}
                </div>

                <form onSubmit={sendCustomerMessage} className="p-3 border-t border-slate-200 bg-white flex items-center gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Type a message as the customer..."
                    disabled={sendingMsg}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#2563eb]"
                  />
                  <button
                    type="submit"
                    disabled={sendingMsg || !chatInput.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" /> Send
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 4: STAFF SYNC (§4) */}
          {activeTab === 'staff' && (
            <div className="space-y-6">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-sm font-bold text-slate-900">Sync Custom Staff Member (§4)</h4>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                  <input
                    type="text"
                    placeholder="staffRef (e.g. staff_7)"
                    value={customStaff.staffRef}
                    onChange={(e) => setCustomStaff((p) => ({ ...p, staffRef: e.target.value }))}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                  />
                  <input
                    type="text"
                    placeholder="First Name"
                    value={customStaff.firstName}
                    onChange={(e) => setCustomStaff((p) => ({ ...p, firstName: e.target.value }))}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Last Name"
                    value={customStaff.lastName}
                    onChange={(e) => setCustomStaff((p) => ({ ...p, lastName: e.target.value }))}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                  <select
                    value={customStaff.role}
                    onChange={(e) => setCustomStaff((p) => ({ ...p, role: e.target.value as 'OWNER' | 'ADMIN' | 'AGENT' }))}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                  >
                    <option value="AGENT">AGENT (Inbox)</option>
                    <option value="ADMIN">ADMIN (Setup + Inbox)</option>
                    <option value="OWNER">OWNER (Full)</option>
                  </select>
                  <button
                    type="button"
                    disabled={syncingStaffRef === customStaff.staffRef || !customStaff.staffRef.trim() || !customStaff.firstName.trim()}
                    onClick={() => syncStaffMember(customStaff.staffRef, customStaff.firstName, customStaff.lastName, customStaff.role)}
                    className="px-4 py-2 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50"
                  >
                    Sync to Shotora
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="w-full text-left border-collapse min-w-[640px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Team Member</th>
                      <th className="py-3 px-4">Shotora Staff Ref</th>
                      <th className="py-3 px-4">Shotora Role</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {staffList.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-400">
                          No employees or marketers found in your workspace yet. Use the form above or add staff in Users & Roles.
                        </td>
                      </tr>
                    ) : (
                      staffList.map((person) => {
                        const role = staffRoles[person.ref] || 'AGENT';
                        const busy = syncingStaffRef === person.ref;
                        return (
                          <tr key={person.ref} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4">
                              <div className="font-bold text-slate-800">{person.firstName} {person.lastName}</div>
                              <div className="text-[11px] text-slate-400">{person.email || person.source}</div>
                            </td>
                            <td className="py-3 px-4 font-mono text-[11px] text-slate-600">{person.ref}</td>
                            <td className="py-3 px-4">
                              <select
                                value={role}
                                onChange={(e) => setStaffRoles((p) => ({ ...p, [person.ref]: e.target.value as 'OWNER' | 'ADMIN' | 'AGENT' }))}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                              >
                                <option value="AGENT">AGENT</option>
                                <option value="ADMIN">ADMIN</option>
                                <option value="OWNER">OWNER</option>
                              </select>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => syncStaffMember(person.ref, person.firstName, person.lastName, role)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2563eb] hover:bg-blue-700 text-white font-bold disabled:opacity-50"
                                >
                                  {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <UserCheck className="w-3 h-3" />}
                                  Sync
                                </button>
                                <button
                                  type="button"
                                  disabled={mintingToken}
                                  onClick={() => mintToken(person.ref)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                                  title="Mint staff access token"
                                >
                                  Token
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => removeStaffMember(person.ref)}
                                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                                  title="Remove from vendor"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: WEBHOOKS & USAGE (§6 & §8) */}
          {activeTab === 'usage' && (
            <div className="space-y-6">
              {/* Monthly Usage (§8) */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Partner Usage & Metered Calls (§8)</h4>
                    <p className="text-xs text-slate-500">Live usage from <code className="bg-slate-100 px-1 rounded">GET /v1/partner/usage</code> (amounts converted from kobo to NGN).</p>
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
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="text-[11px] font-bold uppercase text-slate-400">Conversations ({usage.month || usageMonth})</div>
                      <div className="text-2xl font-extrabold text-slate-900 mt-1">{usage.totals?.conversations ?? 0}</div>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="text-[11px] font-bold uppercase text-slate-400">Metered Call Minutes</div>
                      <div className="text-2xl font-extrabold text-slate-900 mt-1">{usage.totals?.callMinutes ?? 0} min</div>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="text-[11px] font-bold uppercase text-slate-400">Call Charges</div>
                      <div className="text-2xl font-extrabold text-[#2563eb] mt-1">
                        {formatCurrency(((usage.totals?.callChargeMinor ?? 0) / 100))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 text-xs text-slate-500">
                    Click <strong>Fetch Usage</strong> once your active Shotora AI key is configured to view monthly conversation & call metrics.
                  </div>
                )}
              </div>

              {/* Webhook Event Log (§6) */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Incoming Webhook Events (§6)</h4>
                    <p className="text-xs text-slate-500">
                      Real-time events delivered to <code className="bg-slate-100 px-1 rounded">{webhookUrl}</code>. Handoffs & callbacks automatically create Customer Enquiries.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={loadEvents}
                    disabled={loadingEvents}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingEvents ? 'animate-spin' : ''}`} /> Refresh
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[560px]">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="py-2.5 px-3">Event Type</th>
                        <th className="py-2.5 px-3">Conversation / Reason</th>
                        <th className="py-2.5 px-3">Message</th>
                        <th className="py-2.5 px-3 text-right">Received</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {events.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-slate-400">
                            No Shotora AI webhook events received yet.
                          </td>
                        </tr>
                      ) : (
                        events.map((ev) => (
                          <tr key={ev.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3">
                              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#2563eb] font-mono font-bold text-[11px]">
                                {String(ev.data.type || 'event')}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                              {String(ev.data.reason || ev.data.conversationId || '—')}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 max-w-xs truncate">
                              {String(ev.data.messageText || '—')}
                            </td>
                            <td className="py-2.5 px-3 text-right text-slate-400">
                              {new Date(String(ev.data.createdAt || ev.createdAt)).toLocaleString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Configure ShotoraAI Modal (triggered by Configure ShotoraAI button) */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-[#1e2756] via-[#253b80] to-[#2563eb] px-6 py-4 text-white flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-bold text-base sm:text-lg text-white">Configure ShotoraAI</h3>
                <p className="text-xs text-blue-100 mt-0.5">
                  Switch between Test and Live mode, enter Partner API keys, and update omnichannel lines.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowConfigModal(false)}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingKeys(true);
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

                  const res = await shotoraApi<any>('/shotora/config', {
                    method: 'PUT',
                    body: payload
                  });
                  setConfig(res.config);
                  setTestApiKey('');
                  setTestWebhookSecret('');
                  setLiveApiKey('');
                  setLiveWebhookSecret('');

                  if (onUpdateChannels) {
                    await onUpdateChannels(channelForm);
                  }
                  toast.success(res.message || `ShotoraAI saved (${formMode.toUpperCase()} mode).`);
                  setShowConfigModal(false);
                  loadConfig();
                } catch (err: any) {
                  toast.error(err.message || 'Failed to save ShotoraAI configuration.');
                } finally {
                  setSavingKeys(false);
                }
              }}
              className="p-6 overflow-y-auto space-y-5"
            >
              {/* Environment Mode Switch */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-800">Active Environment Mode</div>
                  <div className="text-[11px] text-slate-500">
                    Choose Test for sandbox keys or Live for production traffic.
                  </div>
                </div>
                <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setFormMode('test')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      formMode === 'test' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Test Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormMode('live')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      formMode === 'live' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Live Mode
                  </button>
                </div>
              </div>

              {/* API Keys Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Test Keys */}
                <div className={`p-4 rounded-2xl border-2 space-y-3 ${formMode === 'test' ? 'border-amber-400 bg-amber-50/30' : 'border-slate-200 bg-white'}`}>
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                      Test Mode Keys
                    </span>
                    {config?.testKeySet && (
                      <span className="text-[10px] font-mono text-emerald-700 font-bold">Saved</span>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Test API Base URL</label>
                    <input
                      type="url"
                      value={testBaseUrl}
                      onChange={(e) => setTestBaseUrl(e.target.value)}
                      placeholder="https://api.shotoraai.com"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Test Secret Key</label>
                    <div className="relative">
                      <input
                        type={showSecrets.mTestKey ? 'text' : 'password'}
                        value={testApiKey}
                        onChange={(e) => setTestApiKey(e.target.value)}
                        placeholder={config?.testKeySet ? config.testKeyMasked : 'sk_test_...'}
                        className="w-full pl-3 pr-9 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecrets((p) => ({ ...p, mTestKey: !p.mTestKey }))}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showSecrets.mTestKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Test Webhook Secret</label>
                    <div className="relative">
                      <input
                        type={showSecrets.mTestWh ? 'text' : 'password'}
                        value={testWebhookSecret}
                        onChange={(e) => setTestWebhookSecret(e.target.value)}
                        placeholder={config?.testWebhookSet ? '•••••••• (saved)' : 'whsec_...'}
                        className="w-full pl-3 pr-9 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecrets((p) => ({ ...p, mTestWh: !p.mTestWh }))}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showSecrets.mTestWh ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Live Keys */}
                <div className={`p-4 rounded-2xl border-2 space-y-3 ${formMode === 'live' ? 'border-emerald-500 bg-emerald-50/30' : 'border-slate-200 bg-white'}`}>
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase">
                      Live Mode Keys
                    </span>
                    {config?.liveKeySet && (
                      <span className="text-[10px] font-mono text-emerald-700 font-bold">Saved</span>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Live API Base URL</label>
                    <input
                      type="url"
                      value={liveBaseUrl}
                      onChange={(e) => setLiveBaseUrl(e.target.value)}
                      placeholder="https://api.shotoraai.com"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Live Secret Key (sk_live_…)</label>
                    <div className="relative">
                      <input
                        type={showSecrets.mLiveKey ? 'text' : 'password'}
                        value={liveApiKey}
                        onChange={(e) => setLiveApiKey(e.target.value)}
                        placeholder={config?.liveKeySet ? config.liveKeyMasked : 'sk_live_...'}
                        className="w-full pl-3 pr-9 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecrets((p) => ({ ...p, mLiveKey: !p.mLiveKey }))}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showSecrets.mLiveKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Live Webhook Secret</label>
                    <div className="relative">
                      <input
                        type={showSecrets.mLiveWh ? 'text' : 'password'}
                        value={liveWebhookSecret}
                        onChange={(e) => setLiveWebhookSecret(e.target.value)}
                        placeholder={config?.liveWebhookSet ? '•••••••• (saved)' : 'whsec_...'}
                        className="w-full pl-3 pr-9 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecrets((p) => ({ ...p, mLiveWh: !p.mLiveWh }))}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showSecrets.mLiveWh ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Omnichannel Lines */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="text-xs font-bold text-slate-800">Assigned Omnichannel Lines</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Phone Number</label>
                    <input
                      type="text"
                      value={channelForm.phoneNumber}
                      onChange={(e) => setChannelForm((p) => ({ ...p, phoneNumber: e.target.value }))}
                      placeholder="+234 ..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">WhatsApp Business Line</label>
                    <input
                      type="text"
                      value={channelForm.whatsappLine}
                      onChange={(e) => setChannelForm((p) => ({ ...p, whatsappLine: e.target.value }))}
                      placeholder="+234 ..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Web Chat Status</label>
                    <select
                      value={channelForm.webChatStatus}
                      onChange={(e) => setChannelForm((p) => ({ ...p, webChatStatus: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                    >
                      <option value="Active">Active</option>
                      <option value="Paused">Paused</option>
                      <option value="Pending Setup">Pending Setup</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Webhook URL */}
              <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-slate-700">Webhook URL (§6)</div>
                  <div className="text-[11px] font-mono text-[#2563eb] truncate">{webhookUrl}</div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(webhookUrl, 'Webhook URL')}
                  className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-blue-200 text-[11px] font-bold text-[#2563eb] hover:bg-blue-50"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
              </div>

              {/* Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={testConnection}
                  disabled={testingConn}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
                >
                  {testingConn ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PlugZap className="w-3.5 h-3.5" />}
                  Test Connection
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowConfigModal(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingKeys}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold shadow-sm disabled:opacity-60"
                  >
                    {savingKeys ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                    Save ({formMode.toUpperCase()} Mode)
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
