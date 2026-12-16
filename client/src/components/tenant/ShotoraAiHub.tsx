import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Bot,
  CheckCircle2,
  Copy,
  Globe,
  KeyRound,
  Loader2,
  MessageSquare,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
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
type ShotoraTab = 'overview' | 'chat' | 'staff' | 'usage';

interface VendorShotoraStatus {
  mode: ShotoraMode;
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
  const [status, setStatus] = useState<VendorShotoraStatus | null>(null);
  const [defaultVendorRef, setDefaultVendorRef] = useState('');
  const [vendor, setVendor] = useState<VendorInfo | null>(null);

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
  const [showChannelModal, setShowChannelModal] = useState(false);

  // Access token minter
  const [mintingToken, setMintingToken] = useState(false);
  const [mintedToken, setMintedToken] = useState<{
    accessToken: string;
    expiresIn: number;
    businessId: string;
    mode: string;
  } | null>(null);

  // Live AI Chat (§5)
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

  // Usage & Events (§6 & §8)
  const [usageMonth, setUsageMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [usage, setUsage] = useState<ShotoraUsage | null>(null);
  const [loadingUsage, setLoadingUsage] = useState(false);
  const [events, setEvents] = useState<TenantRecordRow[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  useEffect(() => {
    if (openConfigTrigger > 0) {
      setShowChannelModal(true);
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
      setStatus(data.config);
      setDefaultVendorRef(data.defaultVendorRef || '');
      setVendor(data.vendor || null);
      setVendorRefInput(data.vendor?.vendorRef || data.defaultVendorRef || '');
      setVendorNameInput(data.vendor?.name || companyName);
      setVendorIndustryInput(data.vendor?.industry || industry);
    } catch (err: any) {
      toast.error(err.message || 'Unable to load Shotora AI status.');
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
      toast.success(res.message || 'Vendor provisioned in Shotora AI.');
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
      setShowChannelModal(false);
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
      toast.success(`Access token minted — valid for ${Math.round((res.expiresIn || 900) / 60)} min.`);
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

  const isLive = status?.mode === 'live';

  return (
    <div className="space-y-6">
      {/* Top Banner (Read-only platform status; API keys managed by Super Admin) */}
      <div className="rounded-2xl bg-gradient-to-r from-[#1e2756] via-[#253b80] to-[#2563eb] p-5 sm:p-6 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                ShotoraAI Omnichannel Call Center
              </h3>
              {status?.activeConfigured ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-400/20 text-emerald-100 border border-emerald-300/40">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                  Connected · {isLive ? 'LIVE' : 'TEST'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-amber-400/20 text-amber-100 border border-amber-300/40">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Awaiting Platform Activation
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-blue-100 mt-1.5 max-w-2xl">
              Manage your company&apos;s AI phone, WhatsApp, and web chat lines, sync support agents, test live AI customer chat, and review your monthly usage &amp; handoff events.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowChannelModal(true)}
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#1e2756] hover:bg-blue-50 text-xs font-bold shadow-sm transition-all"
          >
            <Phone className="w-3.5 h-3.5" />
            Manage Channel Lines
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'overview' as ShotoraTab, label: 'Overview & Channels', icon: <Bot className="w-4 h-4" /> },
          { id: 'chat' as ShotoraTab, label: 'Live AI Chat', icon: <MessageSquare className="w-4 h-4" /> },
          { id: 'staff' as ShotoraTab, label: 'Staff Sync', icon: <Users className="w-4 h-4" /> },
          { id: 'usage' as ShotoraTab, label: 'Usage & Events', icon: <Activity className="w-4 h-4" /> }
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
          Loading ShotoraAI workspace...
        </div>
      ) : (
        <>
          {/* TAB 1: OVERVIEW & CHANNELS */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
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
                {/* Vendor Provisioning */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Your ShotoraAI Vendor Profile</h4>
                      <p className="text-xs text-slate-500">
                        Activate your company in ShotoraAI to enable AI chat, voice calls, WhatsApp, and staff inbox access.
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
                        <span className="text-slate-500 font-semibold">Business ID:</span>
                        <button
                          type="button"
                          onClick={() => copyText(vendor.businessId, 'Business ID')}
                          className="font-mono font-bold text-slate-800 inline-flex items-center gap-1 hover:underline"
                        >
                          {vendor.businessId || 'Pending'} <Copy className="w-3 h-3" />
                        </button>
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
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:border-[#2563eb]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Business Name</label>
                        <input
                          type="text"
                          value={vendorNameInput}
                          onChange={(e) => setVendorNameInput(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#2563eb]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Industry (optional)</label>
                        <input
                          type="text"
                          value={vendorIndustryInput}
                          onChange={(e) => setVendorIndustryInput(e.target.value)}
                          placeholder="e.g. FMCG, Fintech"
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#2563eb]"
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
                        {vendor ? 'Sync Vendor Profile' : 'Activate ShotoraAI Vendor'}
                      </button>
                      {vendor && vendor.status === 'Active' && (
                        <button
                          type="button"
                          disabled={provisioning}
                          onClick={() => suspendOrRestoreVendor('suspend')}
                          className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
                        >
                          Suspend
                        </button>
                      )}
                      {vendor && vendor.status !== 'Active' && (
                        <button
                          type="button"
                          disabled={provisioning}
                          onClick={() => suspendOrRestoreVendor('restore')}
                          className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold"
                        >
                          Restore
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                {/* Access Token Minter + Channel Lines */}
                <div className="space-y-5">
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">Vendor Dashboard Access Token</h4>
                        <p className="text-xs text-slate-500">
                          Generate a short-lived 15-minute access token scoped strictly to your business for widget or inbox integrations.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={mintingToken}
                        onClick={() => mintToken()}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-60"
                      >
                        {mintingToken ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
                        Mint Token
                      </button>
                    </div>

                    {mintedToken && (
                      <div className="p-3 rounded-xl bg-slate-900 text-slate-100 text-xs space-y-2 font-mono">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>Expires in {mintedToken.expiresIn}s</span>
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
                        <option value="Pending Setup">Web Chat: Pending Setup</option>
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

          {/* TAB 2: LIVE AI CHAT */}
          {activeTab === 'chat' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Customer Context</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Test your AI support agent live as a customer. Allow up to 60 seconds for AI reasoning.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Customer Ref</label>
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
                    {conversationId || 'Assigned on first message'}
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
                    <span className="text-xs font-bold text-slate-800">In-App Customer Chat</span>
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
                      <p className="mt-1">Send a customer question below to test your ShotoraAI agent live.</p>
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
                      ShotoraAI is thinking...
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

          {/* TAB 3: STAFF SYNC */}
          {activeTab === 'staff' && (
            <div className="space-y-6">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-sm font-bold text-slate-900">Sync Custom Support Agent</h4>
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
                    Sync to ShotoraAI
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="w-full text-left border-collapse min-w-[640px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Team Member</th>
                      <th className="py-3 px-4">Staff Ref</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {staffList.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-400">
                          No employees or marketers found yet. Use the form above or add team members in Users &amp; Roles.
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

          {/* TAB 4: USAGE & EVENTS */}
          {activeTab === 'usage' && (
            <div className="space-y-6">
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Your Monthly AI Usage</h4>
                    <p className="text-xs text-slate-500">Conversations and metered call minutes for your business.</p>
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
                        {formatCurrency((usage.totals?.callChargeMinor ?? 0) / 100)}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 text-xs text-slate-500">
                    Click <strong>Fetch Usage</strong> to view your business&apos;s monthly ShotoraAI metrics.
                  </div>
                )}
              </div>

              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Handoff &amp; Live Events</h4>
                    <p className="text-xs text-slate-500">
                      Incoming ShotoraAI handoffs and callback requests automatically create open Customer Enquiries.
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
                            No ShotoraAI events recorded for your business yet.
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

      {/* Vendor Channel Configuration Modal (NO Partner API keys) */}
      {showChannelModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-[#1e2756] via-[#253b80] to-[#2563eb] px-6 py-4 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-white">Configure ShotoraAI Channels</h3>
                <p className="text-xs text-blue-100 mt-0.5">
                  Update your assigned Phone, WhatsApp, and Web Chat settings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowChannelModal(false)}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={saveChannels} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Assigned Phone Number</label>
                <input
                  type="text"
                  value={channelForm.phoneNumber}
                  onChange={(e) => setChannelForm((p) => ({ ...p, phoneNumber: e.target.value }))}
                  placeholder="+234 ..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#2563eb]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp Business Line</label>
                <input
                  type="text"
                  value={channelForm.whatsappLine}
                  onChange={(e) => setChannelForm((p) => ({ ...p, whatsappLine: e.target.value }))}
                  placeholder="+234 ..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#2563eb]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Web Chat Status</label>
                <select
                  value={channelForm.webChatStatus}
                  onChange={(e) => setChannelForm((p) => ({ ...p, webChatStatus: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                >
                  <option value="Active">Active</option>
                  <option value="Paused">Paused</option>
                  <option value="Pending Setup">Pending Setup</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowChannelModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingChannels || !onUpdateChannels}
                  className="px-5 py-2.5 rounded-full bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold shadow-sm disabled:opacity-50"
                >
                  {savingChannels ? 'Saving...' : 'Save Channel Settings'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
