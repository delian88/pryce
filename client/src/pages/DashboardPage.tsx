import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserCheck,
  GraduationCap,
  Megaphone,
  Database,
  Package,
  Bot,
  Lock,
  CheckCircle2,
  Clock,
  ShieldCheck,
  LogOut,
  Plus,
  Phone,
  MessageSquare,
  Globe,
  AlertTriangle,
  ArrowRight,
  CreditCard,
  X
} from 'lucide-react';
import { useAuth, ModuleId } from '../context/AuthContext';

interface ModuleMeta {
  id: ModuleId;
  label: string;
  shortLabel: string;
  description: string;
  alwaysIncludedAfterTrial?: boolean;
  icon: React.ReactNode;
}

const DASHBOARD_MODULES: ModuleMeta[] = [
  {
    id: 'recruitment-kym',
    label: 'Recruitment & KYM',
    shortLabel: 'Recruitment & KYM',
    description: 'Vetted marketers, background checks, QR Digital IDs & NDAs',
    alwaysIncludedAfterTrial: true,
    icon: <UserCheck className="w-4 h-4 shrink-0" />
  },
  {
    id: 'crm-erp',
    label: 'CRM, Sales & Commission ERP',
    shortLabel: 'CRM & Commissions',
    description: 'Lead pipeline, Sales & Staff reports, automated bank payouts',
    alwaysIncludedAfterTrial: true,
    icon: <Database className="w-4 h-4 shrink-0" />
  },
  {
    id: 'brand-training',
    label: 'Brand & Product Training',
    shortLabel: 'Brand Training',
    description: 'Custom LMS curriculum, brand voice & CRM tool certification',
    icon: <GraduationCap className="w-4 h-4 shrink-0" />
  },
  {
    id: 'marketing-tools',
    label: 'AI Marketing Tools Suite',
    shortLabel: 'AI Marketing Suite',
    description: 'Email, E-Brochures, AI Digital Engine, AI Social Media & E-Flyers',
    icon: <Megaphone className="w-4 h-4 shrink-0" />
  },
  {
    id: 'inventory-movement',
    label: 'Stock, Inventory & Movement',
    shortLabel: 'Stock & Movement',
    description: 'Live warehouse stock, van allocations & product movement audit trail',
    icon: <Package className="w-4 h-4 shrink-0" />
  },
  {
    id: 'shotora-ai',
    label: 'ShotoraAI Call Center',
    shortLabel: 'ShotoraAI Care',
    description: 'Dedicated Phone Number, WhatsApp Business & Website AI Chat',
    icon: <Bot className="w-4 h-4 shrink-0" />
  }
];

export const DashboardPage: React.FC = () => {
  const { company, access, loading, logout, activateSubscription, mutateWorkspace } = useAuth();
  const navigate = useNavigate();

  const [activeModule, setActiveModule] = useState<ModuleId>('recruitment-kym');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [selectedTier, setSelectedTier] = useState<'growth' | 'scale' | 'enterprise'>('scale');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [upgradeLoading, setUpgradeLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Quick-add form states
  const [newMarketer, setNewMarketer] = useState({ name: '', role: 'Field Marketer', territory: '' });
  const [newLead, setNewLead] = useState({ clientName: '', channel: 'ShotoraAI WhatsApp', value: '' });
  const [newCampaign, setNewCampaign] = useState({ name: '', tool: 'AI Digital Engine', reach: '' });
  const [newStock, setNewStock] = useState({ sku: '', product: '', warehouseStock: '' });

  useEffect(() => {
    document.title = company ? `${company.companyName} Dashboard | Pryce` : 'Company Dashboard | Pryce';
  }, [company]);

  useEffect(() => {
    if (!loading && !company) {
      navigate('/login', { replace: true });
    }
  }, [loading, company, navigate]);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  if (loading || !company || !access) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-500">
        Loading your company workspace...
      </div>
    );
  }

  const isModuleUnlocked = (id: ModuleId) => access.unlockedModules.includes(id);
  const activeMeta = DASHBOARD_MODULES.find((m) => m.id === activeModule)!;
  const activeLocked = !isModuleUnlocked(activeModule);

  const handleSubscribe = async () => {
    setUpgradeLoading(true);
    const res = await activateSubscription(selectedTier, billingCycle);
    setUpgradeLoading(false);
    if (res.ok) {
      setShowUpgradeModal(false);
      showNotice(res.message || 'Subscription activated! All 6 modules unlocked.');
    } else {
      showNotice(res.message || 'Could not activate subscription.');
    }
  };

  const handleAddMarketer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMarketer.name.trim()) return;
    const res = await mutateWorkspace('recruitment-kym', newMarketer);
    if (res.ok) {
      setNewMarketer({ name: '', role: 'Field Marketer', territory: '' });
      showNotice('Marketer request added and queued for KYM verification.');
    } else {
      showNotice(res.message || 'Action blocked.');
    }
  };

  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLead.clientName.trim()) return;
    const res = await mutateWorkspace('crm-erp', {
      ...newLead,
      value: Number(newLead.value) || 0
    });
    if (res.ok) {
      setNewLead({ clientName: '', channel: 'ShotoraAI WhatsApp', value: '' });
      showNotice('Lead added to your CRM pipeline.');
    } else {
      showNotice(res.message || 'Action blocked.');
    }
  };

  const handleAddCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampaign.name.trim()) return;
    const res = await mutateWorkspace('marketing-tools', newCampaign);
    if (res.ok) {
      setNewCampaign({ name: '', tool: 'AI Digital Engine', reach: '' });
      showNotice('Campaign created in AI Marketing Tools Suite.');
    } else {
      showNotice(res.message || 'Module locked.');
    }
  };

  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStock.product.trim()) return;
    const res = await mutateWorkspace('inventory-movement', {
      ...newStock,
      warehouseStock: Number(newStock.warehouseStock) || 0
    });
    if (res.ok) {
      setNewStock({ sku: '', product: '', warehouseStock: '' });
      showNotice('Product stock logged into Inventory & Product Movement.');
    } else {
      showNotice(res.message || 'Module locked.');
    }
  };

  const totalPipeline = company.workspace.leads.reduce((sum, l) => sum + (l.value || 0), 0);
  const closedRevenue = company.workspace.leads
    .filter((l) => l.stage === 'Closed Won')
    .reduce((sum, l) => sum + (l.value || 0), 0);

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-140px)] py-6 sm:py-8">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Toast Notice */}
        {toast && (
          <div className="p-3.5 rounded-2xl bg-pryce-navy text-white text-xs sm:text-sm font-semibold shadow-lg flex items-center justify-between">
            <span>{toast}</span>
            <button onClick={() => setToast(null)} className="text-white/70 hover:text-white ml-4">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Top Company Header & Trial / Subscription Banner */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-soft flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black font-display text-pryce-navy">
                {company.companyName}
              </h1>
              {access.effectiveStatus === 'active' && (
                <span className="inline-flex items-center space-x-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    Active · Pryce {(company.subscriptionTier || 'scale').toUpperCase()}
                  </span>
                </span>
              )}
              {access.effectiveStatus === 'trial' && (
                <span className="inline-flex items-center space-x-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-pryce-blue">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    7-Day Trial · {access.trialDaysRemaining} day{access.trialDaysRemaining === 1 ? '' : 's'} left
                  </span>
                </span>
              )}
              {access.effectiveStatus === 'limited' && (
                <span className="inline-flex items-center space-x-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Trial Ended · 2 of 6 Modules Unlocked</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Signed in as <span className="font-semibold text-slate-700">{company.contactName}</span> ({company.email})
              {company.industry ? ` · ${company.industry}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {access.effectiveStatus !== 'active' && (
              <button
                onClick={() => setShowUpgradeModal(true)}
                className="inline-flex items-center space-x-2 bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-md transition-all"
              >
                <CreditCard className="w-4 h-4 text-pryce-cyan" />
                <span>Subscribe &amp; Unlock All 6 Modules</span>
              </button>
            )}
            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="inline-flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs sm:text-sm px-3.5 py-2.5 rounded-xl transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Trial Countdown / Post-Trial Enforcement Notice */}
        {access.effectiveStatus === 'trial' && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-pryce-navy to-pryce-blue text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
            <div className="text-xs sm:text-sm">
              <strong>7-Day Full-Access Trial Active:</strong> All 6 modules are unlocked until{' '}
              <span className="underline">
                {new Date(access.trialEndsAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })}
              </span>
              . After 7 days, access automatically limits to 2 modules (Recruitment &amp; KYM and CRM &amp; Sales ERP) until you subscribe.
            </div>
            <button
              onClick={() => setShowUpgradeModal(true)}
              className="shrink-0 bg-white text-pryce-navy font-bold text-xs px-4 py-2 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Choose Plan Now
            </button>
          </div>
        )}

        {access.effectiveStatus === 'limited' && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start space-x-2.5 text-xs sm:text-sm">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Your 7-day full trial has expired.</strong> You currently have access to{' '}
                <strong>2 modules</strong> (Recruitment &amp; KYM and CRM &amp; Sales ERP). Subscribe to unlock Brand Training, AI Marketing Tools Suite, Stock &amp; Inventory Movement, and ShotoraAI Call Center.
              </div>
            </div>
            <button
              onClick={() => setShowUpgradeModal(true)}
              className="shrink-0 bg-pryce-navy text-white font-bold text-xs px-4 py-2.5 rounded-lg hover:bg-pryce-dark transition-colors"
            >
              Subscribe to Unlock All
            </button>
          </div>
        )}

        {/* Main Workspace Layout: Sidebar + Active Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Module Sidebar */}
          <aside className="lg:col-span-4 xl:col-span-3 bg-white rounded-3xl p-4 border border-slate-200/80 shadow-soft space-y-2">
            <div className="px-2 py-1 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Platform Modules ({access.unlockedModules.length}/6)
              </span>
            </div>

            {DASHBOARD_MODULES.map((mod) => {
              const unlocked = isModuleUnlocked(mod.id);
              const isSelected = activeModule === mod.id;
              return (
                <button
                  key={mod.id}
                  onClick={() => setActiveModule(mod.id)}
                  className={`w-full text-left p-3 rounded-2xl transition-all flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-pryce-navy text-white shadow-md'
                      : unlocked
                      ? 'hover:bg-slate-50 text-slate-700'
                      : 'bg-slate-50/70 text-slate-400 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <span className={isSelected ? 'text-pryce-cyan' : unlocked ? 'text-pryce-blue' : 'text-slate-400'}>
                      {mod.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold truncate">{mod.shortLabel}</div>
                      {mod.alwaysIncludedAfterTrial && access.effectiveStatus !== 'active' && (
                        <div
                          className={`text-[10px] ${
                            isSelected ? 'text-cyan-200' : 'text-emerald-600'
                          }`}
                        >
                          Included after trial
                        </div>
                      )}
                    </div>
                  </div>
                  {unlocked ? (
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${isSelected ? 'text-pryce-cyan' : 'text-emerald-500'}`}
                    />
                  ) : (
                    <Lock className="w-4 h-4 shrink-0 text-amber-500" />
                  )}
                </button>
              );
            })}
          </aside>

          {/* Module Content Panel */}
          <div className="lg:col-span-8 xl:col-span-9 bg-white rounded-3xl p-5 sm:p-8 border border-slate-200/80 shadow-soft min-h-[480px]">
            {/* Module Header */}
            <div className="pb-5 mb-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-pryce-blue">{activeMeta.icon}</span>
                  <h2 className="text-xl sm:text-2xl font-black font-display text-pryce-navy">
                    {activeMeta.label}
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">{activeMeta.description}</p>
              </div>
              {activeLocked ? (
                <span className="inline-flex items-center space-x-1.5 text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-800 shrink-0 self-start">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Subscription Required</span>
                </span>
              ) : (
                <span className="inline-flex items-center space-x-1.5 text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 shrink-0 self-start">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Unlocked</span>
                </span>
              )}
            </div>

            {/* Locked State Paywall */}
            {activeLocked ? (
              <div className="py-10 text-center max-w-lg mx-auto space-y-5">
                <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 mx-auto flex items-center justify-center">
                  <Lock className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-black font-display text-pryce-navy">
                  Subscribe to Unlock {activeMeta.label}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Your 7-day full-access trial has ended. Unsubscribed accounts retain access to <strong>2 core modules</strong> (Recruitment &amp; KYM and CRM &amp; Sales ERP). Activate a Pryce Growth, Scale, or Enterprise subscription to unlock all 6 modules immediately.
                </p>
                <div className="pt-2">
                  <button
                    onClick={() => setShowUpgradeModal(true)}
                    className="inline-flex items-center space-x-2 bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white font-bold text-sm px-7 py-3.5 rounded-xl shadow-md transition-all"
                  >
                    <span>Activate Subscription &amp; Unlock Now</span>
                    <ArrowRight className="w-4 h-4 text-pryce-cyan" />
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* MODULE 1: RECRUITMENT & KYM */}
                {activeModule === 'recruitment-kym' && (
                  <div className="space-y-6">
                    <form
                      onSubmit={handleAddMarketer}
                      className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80"
                    >
                      <input
                        type="text"
                        required
                        placeholder="Marketer full name"
                        value={newMarketer.name}
                        onChange={(e) => setNewMarketer({ ...newMarketer, name: e.target.value })}
                        className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                      />
                      <input
                        type="text"
                        placeholder="Role (e.g. BDR)"
                        value={newMarketer.role}
                        onChange={(e) => setNewMarketer({ ...newMarketer, role: e.target.value })}
                        className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                      />
                      <input
                        type="text"
                        placeholder="Territory (e.g. Lagos)"
                        value={newMarketer.territory}
                        onChange={(e) => setNewMarketer({ ...newMarketer, territory: e.target.value })}
                        className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center space-x-1.5 bg-pryce-navy hover:bg-pryce-dark text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-xl transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add for KYM</span>
                      </button>
                    </form>

                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full text-left border-collapse min-w-[540px] text-xs sm:text-sm">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="py-3 px-4 font-bold">Marketer</th>
                            <th className="py-3 px-4 font-bold">Role &amp; Territory</th>
                            <th className="py-3 px-4 font-bold">QR Digital ID</th>
                            <th className="py-3 px-4 font-bold">KYM Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {company.workspace.marketers.map((m) => (
                            <tr key={m.id}>
                              <td className="py-3 px-4 font-bold text-pryce-navy">{m.name}</td>
                              <td className="py-3 px-4 text-slate-600">
                                {m.role} · <span className="text-slate-400">{m.territory}</span>
                              </td>
                              <td className="py-3 px-4 font-mono text-xs text-pryce-blue">{m.qrId}</td>
                              <td className="py-3 px-4">
                                <span
                                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                                    m.kymStatus === 'Verified'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {m.kymStatus}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* MODULE 2: CRM, SALES & COMMISSION ERP */}
                {activeModule === 'crm-erp' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                        <div className="text-xs text-slate-500 font-semibold">Active Pipeline</div>
                        <div className="text-2xl font-black font-display text-pryce-navy mt-1">
                          ${totalPipeline.toLocaleString()}
                        </div>
                      </div>
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                        <div className="text-xs text-slate-500 font-semibold">Closed Revenue</div>
                        <div className="text-2xl font-black font-display text-emerald-600 mt-1">
                          ${closedRevenue.toLocaleString()}
                        </div>
                      </div>
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                        <div className="text-xs text-slate-500 font-semibold">Est. Commission Pool (10%)</div>
                        <div className="text-2xl font-black font-display text-pryce-blue mt-1">
                          ${Math.round(closedRevenue * 0.1).toLocaleString()}
                        </div>
                      </div>
                    </div>

                    <form
                      onSubmit={handleAddLead}
                      className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80"
                    >
                      <input
                        type="text"
                        required
                        placeholder="Prospect / Client name"
                        value={newLead.clientName}
                        onChange={(e) => setNewLead({ ...newLead, clientName: e.target.value })}
                        className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                      />
                      <select
                        value={newLead.channel}
                        onChange={(e) => setNewLead({ ...newLead, channel: e.target.value })}
                        className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                      >
                        <option value="ShotoraAI WhatsApp">ShotoraAI WhatsApp</option>
                        <option value="ShotoraAI Phone">ShotoraAI Phone</option>
                        <option value="Web Chat">Web Chat</option>
                        <option value="Field Marketer">Field Marketer</option>
                        <option value="Email Campaign">Email Campaign</option>
                      </select>
                      <input
                        type="number"
                        placeholder="Deal value (USD)"
                        value={newLead.value}
                        onChange={(e) => setNewLead({ ...newLead, value: e.target.value })}
                        className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center space-x-1.5 bg-pryce-navy hover:bg-pryce-dark text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-xl transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add CRM Lead</span>
                      </button>
                    </form>

                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full text-left border-collapse min-w-[540px] text-xs sm:text-sm">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="py-3 px-4 font-bold">Client</th>
                            <th className="py-3 px-4 font-bold">Source Channel</th>
                            <th className="py-3 px-4 font-bold">Stage</th>
                            <th className="py-3 px-4 font-bold">Value</th>
                            <th className="py-3 px-4 font-bold">Assigned Marketer</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {company.workspace.leads.map((l) => (
                            <tr key={l.id}>
                              <td className="py-3 px-4 font-bold text-pryce-navy">{l.clientName}</td>
                              <td className="py-3 px-4 text-slate-600">{l.channel}</td>
                              <td className="py-3 px-4">
                                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-pryce-blue">
                                  {l.stage}
                                </span>
                              </td>
                              <td className="py-3 px-4 font-bold text-slate-800">
                                ${l.value.toLocaleString()}
                              </td>
                              <td className="py-3 px-4 text-slate-600">{l.assignedTo}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* MODULE 3: BRAND & PRODUCT TRAINING */}
                {activeModule === 'brand-training' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      {
                        title: 'Product Specs & Pricing Immersion',
                        progress: '100% Certified',
                        detail: 'LMS modules covering SKU specifications, pricing tiers, and competitive positioning.'
                      },
                      {
                        title: 'Brand Voice & Discounting Guardrails',
                        progress: '100% Certified',
                        detail: 'Approved messaging scripts, objection-handling playbooks, and compliance rules.'
                      },
                      {
                        title: 'Pryce CRM & Mobile Order Capture',
                        progress: 'In Progress (85%)',
                        detail: 'Hands-on certification for lead logging, quote generation, and deal stage updates.'
                      },
                      {
                        title: 'GPS Field Check-In & Inventory Logging',
                        progress: 'Scheduled',
                        detail: 'Field accountability training for stock dispatch, samples, and customer deliveries.'
                      }
                    ].map((course, idx) => (
                      <div key={idx} className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-pryce-blue">Module 0{idx + 1}</span>
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                            {course.progress}
                          </span>
                        </div>
                        <h3 className="text-base font-bold font-display text-pryce-navy">{course.title}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed">{course.detail}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* MODULE 4: AI MARKETING TOOLS SUITE */}
                {activeModule === 'marketing-tools' && (
                  <div className="space-y-6">
                    <form
                      onSubmit={handleAddCampaign}
                      className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80"
                    >
                      <input
                        type="text"
                        required
                        placeholder="Campaign / asset title"
                        value={newCampaign.name}
                        onChange={(e) => setNewCampaign({ ...newCampaign, name: e.target.value })}
                        className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                      />
                      <select
                        value={newCampaign.tool}
                        onChange={(e) => setNewCampaign({ ...newCampaign, tool: e.target.value })}
                        className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                      >
                        <option value="Email Engine">A. Email Engine</option>
                        <option value="E-Brochure">B. E-Brochure</option>
                        <option value="AI Digital Engine">C. AI Digital Engine</option>
                        <option value="AI Social Media">D. AI Social Media</option>
                        <option value="E-Flyer">E. E-Flyer</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Target reach"
                        value={newCampaign.reach}
                        onChange={(e) => setNewCampaign({ ...newCampaign, reach: e.target.value })}
                        className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center space-x-1.5 bg-pryce-navy hover:bg-pryce-dark text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-xl transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Launch Asset</span>
                      </button>
                    </form>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {company.workspace.campaigns.map((cmp) => (
                        <div key={cmp.id} className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-pryce-blue">
                              {cmp.tool}
                            </span>
                            <span className="text-[11px] font-bold text-emerald-600">{cmp.status}</span>
                          </div>
                          <h4 className="text-sm sm:text-base font-bold text-pryce-navy">{cmp.name}</h4>
                          <p className="text-xs text-slate-500 mt-1">Reach: {cmp.reach}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* MODULE 5: STOCK, INVENTORY & PRODUCT MOVEMENT */}
                {activeModule === 'inventory-movement' && (
                  <div className="space-y-6">
                    <form
                      onSubmit={handleAddStock}
                      className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80"
                    >
                      <input
                        type="text"
                        placeholder="SKU code"
                        value={newStock.sku}
                        onChange={(e) => setNewStock({ ...newStock, sku: e.target.value })}
                        className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Product name"
                        value={newStock.product}
                        onChange={(e) => setNewStock({ ...newStock, product: e.target.value })}
                        className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                      />
                      <input
                        type="number"
                        required
                        placeholder="Warehouse units"
                        value={newStock.warehouseStock}
                        onChange={(e) => setNewStock({ ...newStock, warehouseStock: e.target.value })}
                        className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center space-x-1.5 bg-pryce-navy hover:bg-pryce-dark text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-xl transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Stock</span>
                      </button>
                    </form>

                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full text-left border-collapse min-w-[540px] text-xs sm:text-sm">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="py-3 px-4 font-bold">SKU</th>
                            <th className="py-3 px-4 font-bold">Product</th>
                            <th className="py-3 px-4 font-bold">Warehouse Stock</th>
                            <th className="py-3 px-4 font-bold">Allocated to Marketers</th>
                            <th className="py-3 px-4 font-bold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {company.workspace.inventory.map((inv) => (
                            <tr key={inv.id}>
                              <td className="py-3 px-4 font-mono text-xs text-pryce-blue">{inv.sku}</td>
                              <td className="py-3 px-4 font-bold text-pryce-navy">{inv.product}</td>
                              <td className="py-3 px-4 font-semibold">{inv.warehouseStock} units</td>
                              <td className="py-3 px-4 text-slate-600">{inv.allocatedToMarketers} units</td>
                              <td className="py-3 px-4">
                                <span
                                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                                    inv.status === 'Healthy'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-rose-100 text-rose-700'
                                  }`}
                                >
                                  {inv.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* MODULE 6: INTEGRATED SHOTORA-AI CALL CENTER */}
                {activeModule === 'shotora-ai' && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                        <Phone className="w-6 h-6 text-pryce-blue" />
                        <div className="text-xs font-bold uppercase text-slate-400">Assigned Phone Number</div>
                        <div className="text-sm font-bold text-pryce-navy">
                          {company.workspace.shotoraChannels.phoneNumber}
                        </div>
                        <div className="text-xs text-emerald-600 font-semibold">24/7 AI Voice Active</div>
                      </div>
                      <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                        <MessageSquare className="w-6 h-6 text-emerald-600" />
                        <div className="text-xs font-bold uppercase text-slate-400">WhatsApp Business AI</div>
                        <div className="text-sm font-bold text-pryce-navy">
                          {company.workspace.shotoraChannels.whatsappLine}
                        </div>
                        <div className="text-xs text-emerald-600 font-semibold">Auto-shares E-Brochures</div>
                      </div>
                      <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                        <Globe className="w-6 h-6 text-pryce-cyan" />
                        <div className="text-xs font-bold uppercase text-slate-400">Website AI Chat Widget</div>
                        <div className="text-sm font-bold text-pryce-navy">
                          Status: {company.workspace.shotoraChannels.webChatStatus}
                        </div>
                        <div className="text-xs text-slate-600">
                          Avg Response: {company.workspace.shotoraChannels.avgResponseSec}s (&lt; 5s SLA)
                        </div>
                      </div>
                    </div>

                    <div className="p-5 rounded-2xl bg-gradient-to-r from-pryce-dark to-pryce-navy text-white flex items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="text-xs font-bold uppercase tracking-wider text-pryce-cyan">
                          Native CRM Synchronization
                        </div>
                        <div className="text-sm text-slate-200">
                          All inbound calls, WhatsApp quotes, and web chat leads are automatically routed into your Pryce CRM with zero separate ShotoraAI vendor contract.
                        </div>
                      </div>
                      <ShieldCheck className="w-8 h-8 text-pryce-cyan shrink-0" />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* In-Dashboard Subscription Activation Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-pryce-deep/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-100 overflow-hidden">
            <div className="bg-gradient-to-r from-pryce-navy via-pryce-blue to-pryce-cyan px-6 py-5 text-white relative">
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="absolute top-4 right-4 text-white/80 hover:text-white bg-white/10 rounded-full p-1.5"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="text-xl font-black font-display text-white">
                Activate Pryce Subscription
              </h3>
              <p className="text-xs text-white/85 mt-1">
                Unlock all 6 modules permanently for {company.companyName}.
              </p>
            </div>

            <div className="p-6 space-y-5">
              {/* Billing Toggle */}
              <div className="flex items-center justify-center gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                    billingCycle === 'monthly' ? 'bg-pryce-navy text-white' : 'text-slate-600'
                  }`}
                >
                  Monthly Billing
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('annual')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                    billingCycle === 'annual' ? 'bg-pryce-navy text-white' : 'text-slate-600'
                  }`}
                >
                  Annual (Save 15%)
                </button>
              </div>

              {/* Tier Selector */}
              <div className="space-y-2.5">
                {[
                  {
                    id: 'growth' as const,
                    name: 'Pryce Growth',
                    desc: '1 – 5 Vetted Marketers · All 6 Modules + ShotoraAI Web Chat'
                  },
                  {
                    id: 'scale' as const,
                    name: 'Pryce Scale (Most Popular)',
                    desc: '6 – 25 Vetted Marketers · Full ERP + ShotoraAI Phone, WhatsApp & Web Chat'
                  },
                  {
                    id: 'enterprise' as const,
                    name: 'Pryce Enterprise',
                    desc: '25+ Marketers · Multi-Warehouse Stock, Treasury Rails & Enterprise ShotoraAI'
                  }
                ].map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setSelectedTier(tier.id)}
                    className={`w-full text-left p-4 rounded-2xl border-2 transition-all ${
                      selectedTier === tier.id
                        ? 'border-pryce-blue bg-blue-50/50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="font-bold text-sm text-pryce-navy">{tier.name}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{tier.desc}</div>
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUpgradeModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={upgradeLoading}
                  onClick={handleSubscribe}
                  className="inline-flex items-center space-x-2 bg-gradient-to-r from-pryce-navy to-pryce-blue text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md disabled:opacity-50"
                >
                  <span>{upgradeLoading ? 'Activating...' : 'Confirm & Unlock All 6 Modules'}</span>
                  <ArrowRight className="w-4 h-4 text-pryce-cyan" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
