import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  HelpCircle,
  Settings,
  LayoutGrid,
  Info,
  UserCheck,
  Database,
  GraduationCap,
  Megaphone,
  Package,
  Bot,
  Lock,
  CheckCircle2,
  ArrowUpRight,
  Plus,
  LogOut,
  Menu,
  X,
  Phone,
  MessageSquare,
  Globe,
  ShieldCheck,
  FolderOpen,
  ArrowRight,
  AlertTriangle
} from 'lucide-react';
import { useAuth, ModuleId } from '../context/AuthContext';

type NavView = 'overview' | ModuleId;

interface SidebarModule {
  id: NavView;
  label: string;
  description: string;
  icon: React.ReactNode;
  isCoreModule?: boolean;
  alwaysAfterTrial?: boolean;
}

const SIDEBAR_ITEMS: SidebarModule[] = [
  {
    id: 'overview',
    label: 'My Workspace',
    description: 'Unified command center across all 6 Pryce subscription pillars',
    icon: <FolderOpen className="w-4 h-4 shrink-0" />
  },
  {
    id: 'recruitment-kym',
    label: 'Recruitment & KYM',
    description: 'Vetted marketers, background checks, QR Digital IDs & NDAs',
    icon: <UserCheck className="w-4 h-4 shrink-0" />,
    isCoreModule: true,
    alwaysAfterTrial: true
  },
  {
    id: 'crm-erp',
    label: 'CRM & Commissions',
    description: 'Lead pipeline, Sales Performance Reports & automated bank payouts',
    icon: <Database className="w-4 h-4 shrink-0" />,
    isCoreModule: true,
    alwaysAfterTrial: true
  },
  {
    id: 'brand-training',
    label: 'Brand Training',
    description: 'Custom LMS curriculum, brand voice & CRM tool certification',
    icon: <GraduationCap className="w-4 h-4 shrink-0" />,
    isCoreModule: true
  },
  {
    id: 'marketing-tools',
    label: 'AI Marketing Suite',
    description: 'Email Engine, E-Brochures, AI Digital Engine, AI Social & E-Flyers',
    icon: <Megaphone className="w-4 h-4 shrink-0" />,
    isCoreModule: true
  },
  {
    id: 'inventory-movement',
    label: 'Stock & Movement',
    description: 'Warehouse inventory, van allocations & product movement audit trail',
    icon: <Package className="w-4 h-4 shrink-0" />,
    isCoreModule: true
  },
  {
    id: 'shotora-ai',
    label: 'ShotoraAI Care',
    description: 'Dedicated Phone Number, WhatsApp Business & Website AI Chat',
    icon: <Bot className="w-4 h-4 shrink-0" />,
    isCoreModule: true
  }
];

export const DashboardPage: React.FC = () => {
  const { company, access, loading, logout, activateSubscription, mutateWorkspace } = useAuth();
  const navigate = useNavigate();

  const [activeView, setActiveView] = useState<NavView>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showStatusInfo, setShowStatusInfo] = useState(false);
  const [selectedTier, setSelectedTier] = useState<'growth' | 'scale' | 'enterprise'>('scale');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Create record modal form states
  const [createTarget, setCreateTarget] = useState<ModuleId>('recruitment-kym');
  const [marketerForm, setMarketerForm] = useState({ name: '', role: 'Field Marketer', territory: '' });
  const [leadForm, setLeadForm] = useState({ clientName: '', channel: 'ShotoraAI WhatsApp', stage: 'New', value: '' });
  const [campaignForm, setCampaignForm] = useState({ name: '', tool: 'AI Digital Engine', reach: '' });
  const [stockForm, setStockForm] = useState({ sku: '', product: '', warehouseStock: '', allocatedToMarketers: '0' });
  const [trainingForm, setTrainingForm] = useState({ title: '', category: 'Product Curriculum', progressPct: '0', status: 'Scheduled' });
  const [shotoraForm, setShotoraForm] = useState({ phoneNumber: '', whatsappLine: '', webChatStatus: 'Active' });

  useEffect(() => {
    document.title = company ? `${company.companyName} | Pryce Workspace` : 'Workspace | Pryce';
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

  const isUnlocked = (id: NavView) => {
    if (id === 'overview') return true;
    return access ? access.unlockedModules.includes(id) : false;
  };

  const openCreateForCurrentView = () => {
    const target: ModuleId = activeView === 'overview' ? 'recruitment-kym' : activeView;
    if (!isUnlocked(target)) {
      setShowUpgradeModal(true);
      return;
    }
    setCreateTarget(target);
    if (target === 'shotora-ai' && company) {
      setShotoraForm({
        phoneNumber: company.workspace.shotoraChannels.phoneNumber,
        whatsappLine: company.workspace.shotoraChannels.whatsappLine,
        webChatStatus: company.workspace.shotoraChannels.webChatStatus
      });
    }
    setShowCreateModal(true);
  };

  // Unified records list for Overview "ALL RECORDS" table
  const unifiedRecords = useMemo(() => {
    if (!company) return [];
    const rows: {
      id: string;
      name: string;
      moduleId: ModuleId;
      moduleLabel: string;
      owner: string;
      detail: string;
      status: string;
      color: string;
    }[] = [];

    company.workspace.marketers.forEach((m) =>
      rows.push({
        id: m.id,
        name: `${m.name} (${m.qrId})`,
        moduleId: 'recruitment-kym',
        moduleLabel: 'Recruitment & KYM',
        owner: m.territory,
        detail: m.role,
        status: m.kymStatus,
        color: 'bg-blue-600'
      })
    );
    company.workspace.leads.forEach((l) =>
      rows.push({
        id: l.id,
        name: l.clientName,
        moduleId: 'crm-erp',
        moduleLabel: 'CRM & Commissions',
        owner: l.assignedTo,
        detail: `$${l.value.toLocaleString()} · ${l.channel}`,
        status: l.stage,
        color: 'bg-emerald-600'
      })
    );
    company.workspace.campaigns.forEach((c) =>
      rows.push({
        id: c.id,
        name: c.name,
        moduleId: 'marketing-tools',
        moduleLabel: 'AI Marketing Suite',
        owner: c.tool,
        detail: c.reach,
        status: c.status,
        color: 'bg-indigo-600'
      })
    );
    company.workspace.inventory.forEach((i) =>
      rows.push({
        id: i.id,
        name: `${i.product} (${i.sku})`,
        moduleId: 'inventory-movement',
        moduleLabel: 'Stock & Movement',
        owner: `${i.allocatedToMarketers} allocated`,
        detail: `${i.warehouseStock} units in stock`,
        status: i.status,
        color: 'bg-amber-500'
      })
    );
    (company.workspace.training || []).forEach((t) =>
      rows.push({
        id: t.id,
        name: t.title,
        moduleId: 'brand-training',
        moduleLabel: 'Brand Training',
        owner: t.category,
        detail: `${t.progressPct}% completed`,
        status: t.status,
        color: 'bg-sky-600'
      })
    );

    const q = searchQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.moduleLabel.toLowerCase().includes(q) ||
        r.owner.toLowerCase().includes(q) ||
        r.detail.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
    );
  }, [company, searchQuery]);

  if (loading || !company || !access) {
    return (
      <div className="min-h-screen w-full bg-white flex items-center justify-center text-sm font-medium text-slate-500">
        Loading your Pryce workspace...
      </div>
    );
  }

  const initials = company.contactName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const activeMeta = SIDEBAR_ITEMS.find((i) => i.id === activeView)!;
  const activeLocked = !isUnlocked(activeView);

  const modulesPct = Math.round((access.unlockedModules.length / 6) * 100);
  const trialPct =
    access.effectiveStatus === 'active'
      ? 100
      : Math.min(100, Math.round((access.trialDaysRemaining / 7) * 100));

  const primaryActionLabel: Record<NavView, string> = {
    overview: '+ New Workspace Item',
    'recruitment-kym': '+ Add Marketer',
    'crm-erp': '+ Add CRM Lead',
    'brand-training': '+ Add Training Course',
    'marketing-tools': '+ Launch Campaign',
    'inventory-movement': '+ Log Stock Item',
    'shotora-ai': 'Configure ShotoraAI'
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    let payload: Record<string, unknown> = {};
    if (createTarget === 'recruitment-kym') payload = marketerForm;
    if (createTarget === 'crm-erp') payload = { ...leadForm, value: Number(leadForm.value) || 0 };
    if (createTarget === 'marketing-tools') payload = campaignForm;
    if (createTarget === 'inventory-movement') {
      payload = {
        ...stockForm,
        warehouseStock: Number(stockForm.warehouseStock) || 0,
        allocatedToMarketers: Number(stockForm.allocatedToMarketers) || 0
      };
    }
    if (createTarget === 'brand-training') {
      payload = { ...trainingForm, progressPct: Number(trainingForm.progressPct) || 0 };
    }
    if (createTarget === 'shotora-ai') payload = shotoraForm;

    const res = await mutateWorkspace(createTarget, payload);
    setSubmitting(false);

    if (res.ok) {
      setShowCreateModal(false);
      setMarketerForm({ name: '', role: 'Field Marketer', territory: '' });
      setLeadForm({ clientName: '', channel: 'ShotoraAI WhatsApp', stage: 'New', value: '' });
      setCampaignForm({ name: '', tool: 'AI Digital Engine', reach: '' });
      setStockForm({ sku: '', product: '', warehouseStock: '', allocatedToMarketers: '0' });
      setTrainingForm({ title: '', category: 'Product Curriculum', progressPct: '0', status: 'Scheduled' });
      showNotice('Saved to your company database.');
    } else {
      showNotice(res.message || 'Unable to save record.');
    }
  };

  const handleActivateSubscription = async () => {
    setSubmitting(true);
    const res = await activateSubscription(selectedTier, billingCycle);
    setSubmitting(false);
    if (res.ok) {
      setShowUpgradeModal(false);
      showNotice(res.message || 'Subscription activated! All 6 modules are now unlocked.');
    } else {
      showNotice(res.message || 'Subscription activation failed.');
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredMarketers = company.workspace.marketers.filter(
    (m) => !q || m.name.toLowerCase().includes(q) || m.territory.toLowerCase().includes(q) || m.qrId.toLowerCase().includes(q)
  );
  const filteredLeads = company.workspace.leads.filter(
    (l) => !q || l.clientName.toLowerCase().includes(q) || l.channel.toLowerCase().includes(q) || l.assignedTo.toLowerCase().includes(q)
  );
  const filteredCampaigns = company.workspace.campaigns.filter(
    (c) => !q || c.name.toLowerCase().includes(q) || c.tool.toLowerCase().includes(q)
  );
  const filteredInventory = company.workspace.inventory.filter(
    (i) => !q || i.product.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q)
  );
  const filteredTraining = (company.workspace.training || []).filter(
    (t) => !q || t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)
  );

  // Quick Access Folder Cards (matching the 4 folder-tab cards in the reference UI)
  const quickAccessFolders: {
    id: ModuleId;
    eyebrow: string;
    title: string;
    countLabel: string;
    badges: string[];
    featured?: boolean;
  }[] = [
    {
      id: 'recruitment-kym',
      eyebrow: 'PILLAR 1 & 2',
      title: 'Recruitment & KYM',
      countLabel: `${company.workspace.marketers.length} Marketers`,
      badges: ['ID', 'QR', 'KYM'],
      featured: true
    },
    {
      id: 'crm-erp',
      eyebrow: 'PILLAR 5',
      title: 'CRM & Commissions',
      countLabel: `${company.workspace.leads.length} Leads`,
      badges: ['CRM', 'KPI', 'PAY']
    },
    {
      id: 'marketing-tools',
      eyebrow: 'PILLAR 4',
      title: 'AI Marketing Suite',
      countLabel: `${company.workspace.campaigns.length} Campaigns`,
      badges: ['EM', 'AI', 'SM']
    },
    {
      id: 'shotora-ai',
      eyebrow: 'PILLAR 6',
      title: 'ShotoraAI Care',
      countLabel: company.workspace.shotoraChannels.webChatStatus,
      badges: ['PH', 'WA', 'WC']
    }
  ];

  const SidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div>
        {/* Primary White Pill Action Button (matching "Upload New Files") */}
        <button
          type="button"
          onClick={() => {
            setMobileSidebarOpen(false);
            openCreateForCurrentView();
          }}
          className="w-full bg-white hover:bg-blue-50 text-[#2563eb] font-bold text-xs sm:text-sm py-3 px-4 rounded-full shadow-md transition-all mb-7 flex items-center justify-center space-x-1.5"
        >
          <span>{primaryActionLabel[activeView]}</span>
        </button>

        {/* Navigation Links */}
        <nav className="space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const unlocked = isUnlocked(item.id);
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveView(item.id);
                  setMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all ${
                  active
                    ? 'bg-white/20 text-white font-bold shadow-xs'
                    : unlocked
                    ? 'text-blue-100 hover:bg-white/10 hover:text-white'
                    : 'text-blue-200/70 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center space-x-3 min-w-0">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {!unlocked && <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Subscription & Trial Details (matching "STORAGE DETAILS" progress bars) */}
      <div className="pt-6 mt-6 border-t border-white/15 space-y-4 text-xs">
        <div className="text-[10px] font-bold uppercase tracking-widest text-blue-200">
          Subscription Details
        </div>

        {/* Progress Bar 1: Modules Unlocked */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-white font-semibold">
            <span>Active Modules</span>
            <span>{access.unlockedModules.length} of 6</span>
          </div>
          <div className="w-full h-1.5 bg-white/25 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all duration-500"
              style={{ width: `${modulesPct}%` }}
            />
          </div>
          <div className="text-[10px] text-blue-100/90">
            {access.effectiveStatus === 'limited'
              ? 'Limited to 2 modules until subscribed'
              : 'All 6 subscription pillars unlocked'}
          </div>
        </div>

        {/* Progress Bar 2: 7-Day Trial / Plan */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-white font-semibold">
            <span>{access.effectiveStatus === 'active' ? 'Plan Status' : '7-Day Trial'}</span>
            <span>
              {access.effectiveStatus === 'active'
                ? (company.subscriptionTier || 'Scale').toUpperCase()
                : `${access.trialDaysRemaining}d left`}
            </span>
          </div>
          <div className="w-full h-1.5 bg-white/25 rounded-full overflow-hidden">
            <div
              className="h-full bg-cyan-300 rounded-full transition-all duration-500"
              style={{ width: `${trialPct}%` }}
            />
          </div>
        </div>

        {/* Upgrade Link + Logout */}
        <div className="pt-1 flex items-center justify-between">
          {access.effectiveStatus !== 'active' ? (
            <button
              type="button"
              onClick={() => {
                setMobileSidebarOpen(false);
                setShowUpgradeModal(true);
              }}
              className="inline-flex items-center space-x-1 text-xs font-bold text-white hover:text-cyan-200 transition-colors"
            >
              <span>Upgrade Plan</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <span className="inline-flex items-center space-x-1 text-xs font-bold text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Subscribed</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="inline-flex items-center space-x-1 text-[11px] text-blue-100 hover:text-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-white flex flex-col">
      {/* Full-Width Top Header Bar (matching reference UI) */}
      <header className="h-16 sm:h-20 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-100 flex items-center justify-between gap-4 sticky top-0 z-30">
        {/* Left: Brand & Mobile Toggle */}
        <div className="flex items-center space-x-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
            aria-label="Open workspace menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link to="/" className="flex items-center space-x-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-pryce-navy flex items-center justify-center shadow-sm">
              <img src="/assets/favicon-128x128.png" alt="Pryce" className="w-6 h-6 object-contain" />
            </div>
            <div className="flex flex-col">
              <span className="text-lg sm:text-xl font-black font-display text-[#1d4ed8] leading-none">
                Pryce
              </span>
              <span className="text-[10px] font-semibold text-slate-400 truncate max-w-[140px] sm:max-w-[200px]">
                {company.companyName}
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Pill Search Bar */}
        <div className="hidden md:flex flex-1 max-w-md mx-4">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search marketers, leads, campaigns, stock..."
              className="w-full bg-[#f1f5f9] hover:bg-slate-200/70 focus:bg-white border border-transparent focus:border-[#2563eb]/40 rounded-full pl-11 pr-4 py-2.5 text-sm text-slate-700 placeholder-slate-400 focus:outline-none transition-all"
            />
          </div>
        </div>

        {/* Right: Utility Icons & User Profile Pill */}
        <div className="flex items-center space-x-2 sm:space-x-4 shrink-0">
          <button
            type="button"
            onClick={() => setShowStatusInfo(!showStatusInfo)}
            className="relative p-2 rounded-full text-slate-600 hover:bg-slate-100 transition-colors"
            title="Trial & Subscription Status"
          >
            <Bell className="w-5 h-5" />
            {access.effectiveStatus !== 'active' && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#2563eb]" />
            )}
          </button>

          <Link
            to="/how-we-work"
            className="hidden sm:inline-flex p-2 rounded-full text-slate-600 hover:bg-slate-100 transition-colors"
            title="How Pryce Works"
          >
            <HelpCircle className="w-5 h-5" />
          </Link>

          <button
            type="button"
            onClick={() => setShowUpgradeModal(true)}
            className="p-2 rounded-full text-slate-600 hover:bg-slate-100 transition-colors"
            title="Subscription & Plan Settings"
          >
            <Settings className="w-5 h-5" />
          </button>

          <div className="flex items-center space-x-2.5 pl-1 sm:pl-2">
            <span className="hidden sm:inline text-sm font-semibold text-slate-700 max-w-[140px] truncate">
              {company.contactName}
            </span>
            <div className="w-9 h-9 rounded-full bg-[#2563eb] text-white font-bold text-xs flex items-center justify-center shadow-sm">
              {initials}
            </div>
          </div>
        </div>
      </header>

      {/* Main Full-Screen Split Layout */}
      <div className="flex-1 flex w-full relative">
        {/* Desktop Curved Royal-Blue Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 xl:w-72 shrink-0 bg-[#2563eb] text-white rounded-tr-[2.25rem] p-6 shadow-lg">
          {SidebarContent}
        </aside>

        {/* Mobile Slide-Over Sidebar */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="w-72 max-w-[85vw] bg-[#2563eb] text-white p-6 flex flex-col h-full shadow-2xl">
              <div className="flex items-center justify-between mb-5">
                <span className="font-bold text-base">Pryce Workspace</span>
                <button
                  onClick={() => setMobileSidebarOpen(false)}
                  className="p-1.5 rounded-lg bg-white/15 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">{SidebarContent}</div>
            </div>
            <div
              className="flex-1 bg-slate-900/40 backdrop-blur-xs"
              onClick={() => setMobileSidebarOpen(false)}
            />
          </div>
        )}

        {/* Right Main White Workspace Canvas */}
        <main className="flex-1 min-w-0 px-4 sm:px-8 lg:px-10 py-6 sm:py-8 space-y-7 bg-white">
          {/* Mobile Search Input */}
          <div className="md:hidden">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search workspace..."
                className="w-full bg-[#f1f5f9] rounded-full pl-10 pr-4 py-2 text-xs text-slate-700 focus:outline-none"
              />
            </div>
          </div>

          {/* Toast Notification */}
          {toast && (
            <div className="p-3.5 rounded-2xl bg-[#1d4ed8] text-white text-xs sm:text-sm font-semibold flex items-center justify-between shadow-md">
              <span>{toast}</span>
              <button onClick={() => setToast(null)} className="text-white/80 hover:text-white ml-4">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Trial / Post-Trial Status Strip (when expired or toggled via Bell) */}
          {(access.effectiveStatus === 'limited' || showStatusInfo) && (
            <div
              className={`p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm ${
                access.effectiveStatus === 'limited'
                  ? 'bg-amber-50 border border-amber-200 text-amber-900'
                  : 'bg-blue-50 border border-blue-100 text-pryce-navy'
              }`}
            >
              <div className="flex items-start space-x-2.5">
                {access.effectiveStatus === 'limited' ? (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-[#2563eb] shrink-0 mt-0.5" />
                )}
                <div>
                  {access.effectiveStatus === 'active' ? (
                    <span>
                      <strong>Active Subscription:</strong> Pryce {(company.subscriptionTier || 'scale').toUpperCase()} — all 6 modules are permanently unlocked.
                    </span>
                  ) : access.effectiveStatus === 'trial' ? (
                    <span>
                      <strong>7-Day Full Trial Active:</strong> {access.trialDaysRemaining} day{access.trialDaysRemaining === 1 ? '' : 's'} remaining (ends{' '}
                      {new Date(access.trialEndsAt).toLocaleDateString()}). After 7 days, access narrows to 2 modules until you subscribe.
                    </span>
                  ) : (
                    <span>
                      <strong>7-Day Trial Expired:</strong> Access is currently limited to 2 modules (Recruitment &amp; KYM and CRM &amp; Commissions). Subscribe to unlock all 6 modules.
                    </span>
                  )}
                </div>
              </div>
              {access.effectiveStatus !== 'active' && (
                <button
                  onClick={() => setShowUpgradeModal(true)}
                  className="shrink-0 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-4 py-2 rounded-full transition-colors"
                >
                  Subscribe Now
                </button>
              )}
            </div>
          )}

          {/* Workspace Header Row (matching "My Drive [Blue Icon]" + right grid/info icons) */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <h1 className="text-2xl sm:text-3xl font-bold font-display text-[#1d4ed8] tracking-tight">
                {activeMeta.label}
              </h1>
              <button
                type="button"
                onClick={openCreateForCurrentView}
                className="w-9 h-9 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white flex items-center justify-center shadow-sm transition-colors"
                title={primaryActionLabel[activeView]}
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setActiveView('overview')}
                className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                  activeView === 'overview'
                    ? 'bg-blue-50 text-[#2563eb]'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
                title="Workspace Overview"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowStatusInfo(!showStatusInfo)}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
                title="Subscription Info"
              >
                <Info className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* QUICK ACCESS Folder-Tab Row (matching reference UI's 4 folder cards) */}
          <section className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Quick Access
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
              {quickAccessFolders.map((folder) => {
                const unlocked = isUnlocked(folder.id);
                const isBlueCard = activeView === folder.id || (activeView === 'overview' && folder.featured);

                return (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => setActiveView(folder.id)}
                    className="text-left group focus:outline-none"
                  >
                    {/* Folder Tab Notch */}
                    <div
                      className={`w-20 h-3 rounded-t-xl transition-colors ${
                        isBlueCard ? 'bg-[#2563eb]' : 'bg-[#f1f5f9] group-hover:bg-blue-100'
                      }`}
                    />
                    {/* Folder Body */}
                    <div
                      className={`rounded-b-2xl rounded-tr-2xl p-5 transition-all h-[132px] flex flex-col justify-between ${
                        isBlueCard
                          ? 'bg-[#2563eb] text-white shadow-lg shadow-blue-600/20'
                          : 'bg-[#f1f5f9] group-hover:bg-[#e8f0fe] text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider ${
                            isBlueCard ? 'text-blue-100' : 'text-slate-500'
                          }`}
                        >
                          {folder.eyebrow}
                        </span>
                        {!unlocked ? (
                          <Lock className={`w-3.5 h-3.5 ${isBlueCard ? 'text-amber-300' : 'text-amber-500'}`} />
                        ) : (
                          <div className="flex -space-x-1.5">
                            {folder.badges.map((b, i) => (
                              <span
                                key={i}
                                className={`w-6 h-6 rounded-full text-[9px] font-bold flex items-center justify-center border-2 ${
                                  isBlueCard
                                    ? 'bg-white/20 text-white border-[#2563eb]'
                                    : 'bg-white text-[#1d4ed8] border-[#f1f5f9]'
                                }`}
                              >
                                {b}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <div
                          className={`text-[10px] font-bold uppercase tracking-wider ${
                            isBlueCard ? 'text-blue-200' : 'text-slate-400'
                          }`}
                        >
                          {folder.countLabel}
                        </div>
                        <div
                          className={`text-sm sm:text-base font-bold font-display mt-0.5 ${
                            isBlueCard ? 'text-white' : 'text-[#1d4ed8]'
                          }`}
                        >
                          {folder.title}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Locked Module Gate */}
          {activeLocked ? (
            <div className="rounded-3xl border border-amber-200 bg-amber-50/60 p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 mx-auto flex items-center justify-center">
                <Lock className="w-7 h-7" />
              </div>
              <h2 className="text-2xl font-black font-display text-pryce-navy">
                {activeMeta.label} Is Locked
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Your 7-day full trial has ended. Unsubscribed companies retain access to{' '}
                <strong>2 modules</strong> (Recruitment &amp; KYM and CRM &amp; Commissions). Subscribe to unlock all 6 modules immediately.
              </p>
              <button
                onClick={() => setShowUpgradeModal(true)}
                className="inline-flex items-center space-x-2 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm px-7 py-3 rounded-full shadow-md transition-colors"
              >
                <span>Upgrade &amp; Unlock All Modules</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            /* ALL RECORDS / MODULE DATA TABLE (matching "ALL FILES" in reference UI) */
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {activeView === 'overview' ? 'All Workspace Records' : `${activeMeta.label} Records`}
                </div>
                <button
                  type="button"
                  onClick={openCreateForCurrentView}
                  className="text-xs font-bold text-[#2563eb] hover:text-[#1d4ed8] inline-flex items-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{primaryActionLabel[activeView].replace(/^\+\s*/, '')}</span>
                </button>
              </div>

              {/* VIEW 0: OVERVIEW */}
              {activeView === 'overview' && (
                <div className="overflow-x-auto">
                  {unifiedRecords.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3">
                      <p className="text-sm font-semibold text-slate-700">
                        Your production workspace is ready.
                      </p>
                      <p className="text-xs text-slate-500 max-w-md mx-auto">
                        Add your first marketer for KYM verification, log a CRM lead, launch an AI marketing campaign, or track warehouse inventory.
                      </p>
                      <button
                        onClick={openCreateForCurrentView}
                        className="inline-flex items-center space-x-1.5 bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full shadow-sm"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add First Record</span>
                      </button>
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse min-w-[620px]">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          <th className="py-3 px-4">Name</th>
                          <th className="py-3 px-4">Module</th>
                          <th className="py-3 px-4">Owner / Scope</th>
                          <th className="py-3 px-4">Details</th>
                          <th className="py-3 px-4 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                        {unifiedRecords.map((row) => (
                          <tr
                            key={row.id}
                            onClick={() => setActiveView(row.moduleId)}
                            className="hover:bg-[#eef4ff] cursor-pointer transition-colors"
                          >
                            <td className="py-3.5 px-4 font-semibold text-slate-800 flex items-center space-x-3">
                              <span className={`w-2.5 h-2.5 rounded-sm ${row.color} shrink-0`} />
                              <span>{row.name}</span>
                            </td>
                            <td className="py-3.5 px-4 text-slate-500">{row.moduleLabel}</td>
                            <td className="py-3.5 px-4 text-slate-600">{row.owner}</td>
                            <td className="py-3.5 px-4 text-slate-500">{row.detail}</td>
                            <td className="py-3.5 px-4 text-right">
                              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-[#1d4ed8]">
                                {row.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* VIEW 1: RECRUITMENT & KYM */}
              {activeView === 'recruitment-kym' && (
                <div className="overflow-x-auto">
                  {filteredMarketers.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3">
                      <p className="text-sm font-semibold text-slate-700">No marketers onboarded yet.</p>
                      <button
                        onClick={openCreateForCurrentView}
                        className="inline-flex items-center space-x-1.5 bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Marketer for KYM Verification</span>
                      </button>
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse min-w-[580px]">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          <th className="py-3 px-4">Marketer Name</th>
                          <th className="py-3 px-4">Role</th>
                          <th className="py-3 px-4">Territory</th>
                          <th className="py-3 px-4">QR Digital ID</th>
                          <th className="py-3 px-4 text-right">KYM Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                        {filteredMarketers.map((m) => (
                          <tr key={m.id} className="hover:bg-[#eef4ff] transition-colors">
                            <td className="py-3.5 px-4 font-bold text-slate-800">{m.name}</td>
                            <td className="py-3.5 px-4 text-slate-600">{m.role}</td>
                            <td className="py-3.5 px-4 text-slate-500">{m.territory}</td>
                            <td className="py-3.5 px-4 font-mono text-xs text-[#2563eb]">{m.qrId}</td>
                            <td className="py-3.5 px-4 text-right">
                              <span
                                className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                                  m.kymStatus === 'Verified'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {m.kymStatus}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* VIEW 2: CRM & COMMISSIONS */}
              {activeView === 'crm-erp' && (
                <div className="overflow-x-auto">
                  {filteredLeads.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3">
                      <p className="text-sm font-semibold text-slate-700">No CRM leads recorded yet.</p>
                      <button
                        onClick={openCreateForCurrentView}
                        className="inline-flex items-center space-x-1.5 bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add First CRM Lead</span>
                      </button>
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse min-w-[580px]">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          <th className="py-3 px-4">Client / Prospect</th>
                          <th className="py-3 px-4">Channel</th>
                          <th className="py-3 px-4">Assigned Marketer</th>
                          <th className="py-3 px-4">Deal Value</th>
                          <th className="py-3 px-4 text-right">Stage</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                        {filteredLeads.map((l) => (
                          <tr key={l.id} className="hover:bg-[#eef4ff] transition-colors">
                            <td className="py-3.5 px-4 font-bold text-slate-800">{l.clientName}</td>
                            <td className="py-3.5 px-4 text-slate-600">{l.channel}</td>
                            <td className="py-3.5 px-4 text-slate-500">{l.assignedTo}</td>
                            <td className="py-3.5 px-4 font-bold text-slate-800">${l.value.toLocaleString()}</td>
                            <td className="py-3.5 px-4 text-right">
                              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-[#1d4ed8]">
                                {l.stage}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* VIEW 3: BRAND TRAINING */}
              {activeView === 'brand-training' && (
                <div className="overflow-x-auto">
                  {filteredTraining.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3">
                      <p className="text-sm font-semibold text-slate-700">No brand training modules added yet.</p>
                      <button
                        onClick={openCreateForCurrentView}
                        className="inline-flex items-center space-x-1.5 bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Brand / Product Course</span>
                      </button>
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse min-w-[540px]">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          <th className="py-3 px-4">Training Module</th>
                          <th className="py-3 px-4">Category</th>
                          <th className="py-3 px-4">Progress</th>
                          <th className="py-3 px-4 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                        {filteredTraining.map((t) => (
                          <tr key={t.id} className="hover:bg-[#eef4ff] transition-colors">
                            <td className="py-3.5 px-4 font-bold text-slate-800">{t.title}</td>
                            <td className="py-3.5 px-4 text-slate-600">{t.category}</td>
                            <td className="py-3.5 px-4 text-slate-600">{t.progressPct}%</td>
                            <td className="py-3.5 px-4 text-right">
                              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                                {t.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* VIEW 4: AI MARKETING SUITE */}
              {activeView === 'marketing-tools' && (
                <div className="overflow-x-auto">
                  {filteredCampaigns.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3">
                      <p className="text-sm font-semibold text-slate-700">No marketing campaigns or collateral launched yet.</p>
                      <button
                        onClick={openCreateForCurrentView}
                        className="inline-flex items-center space-x-1.5 bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Launch Campaign / E-Brochure / E-Flyer</span>
                      </button>
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse min-w-[540px]">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          <th className="py-3 px-4">Campaign / Asset</th>
                          <th className="py-3 px-4">Marketing Tool</th>
                          <th className="py-3 px-4">Reach</th>
                          <th className="py-3 px-4 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                        {filteredCampaigns.map((c) => (
                          <tr key={c.id} className="hover:bg-[#eef4ff] transition-colors">
                            <td className="py-3.5 px-4 font-bold text-slate-800">{c.name}</td>
                            <td className="py-3.5 px-4 text-slate-600">{c.tool}</td>
                            <td className="py-3.5 px-4 text-slate-500">{c.reach}</td>
                            <td className="py-3.5 px-4 text-right">
                              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                                {c.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* VIEW 5: STOCK & MOVEMENT */}
              {activeView === 'inventory-movement' && (
                <div className="overflow-x-auto">
                  {filteredInventory.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3">
                      <p className="text-sm font-semibold text-slate-700">No inventory SKUs logged yet.</p>
                      <button
                        onClick={openCreateForCurrentView}
                        className="inline-flex items-center space-x-1.5 bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Product Stock</span>
                      </button>
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse min-w-[580px]">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          <th className="py-3 px-4">SKU</th>
                          <th className="py-3 px-4">Product</th>
                          <th className="py-3 px-4">Warehouse Stock</th>
                          <th className="py-3 px-4">Allocated to Marketers</th>
                          <th className="py-3 px-4 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                        {filteredInventory.map((i) => (
                          <tr key={i.id} className="hover:bg-[#eef4ff] transition-colors">
                            <td className="py-3.5 px-4 font-mono text-xs text-[#2563eb]">{i.sku}</td>
                            <td className="py-3.5 px-4 font-bold text-slate-800">{i.product}</td>
                            <td className="py-3.5 px-4 text-slate-700 font-semibold">{i.warehouseStock} units</td>
                            <td className="py-3.5 px-4 text-slate-500">{i.allocatedToMarketers} units</td>
                            <td className="py-3.5 px-4 text-right">
                              <span
                                className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                                  i.status === 'Healthy'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-rose-50 text-rose-700'
                                }`}
                              >
                                {i.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* VIEW 6: SHOTORA-AI CALL CENTER */}
              {activeView === 'shotora-ai' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="p-6 rounded-2xl bg-[#f1f5f9] space-y-2">
                    <Phone className="w-6 h-6 text-[#2563eb]" />
                    <div className="text-[11px] font-bold uppercase text-slate-400">Assigned Phone Number</div>
                    <div className="text-base font-bold text-slate-800">
                      {company.workspace.shotoraChannels.phoneNumber}
                    </div>
                  </div>
                  <div className="p-6 rounded-2xl bg-[#f1f5f9] space-y-2">
                    <MessageSquare className="w-6 h-6 text-emerald-600" />
                    <div className="text-[11px] font-bold uppercase text-slate-400">WhatsApp Business AI</div>
                    <div className="text-base font-bold text-slate-800">
                      {company.workspace.shotoraChannels.whatsappLine}
                    </div>
                  </div>
                  <div className="p-6 rounded-2xl bg-[#f1f5f9] space-y-2">
                    <Globe className="w-6 h-6 text-sky-600" />
                    <div className="text-[11px] font-bold uppercase text-slate-400">Website AI Chat Widget</div>
                    <div className="text-base font-bold text-slate-800">
                      {company.workspace.shotoraChannels.webChatStatus} ({company.workspace.shotoraChannels.avgResponseSec}s avg)
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}
        </main>
      </div>

      {/* Create / Configure Record Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-[#2563eb] px-6 py-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">Add Record to Production Database</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Module</label>
                <select
                  value={createTarget}
                  onChange={(e) => setCreateTarget(e.target.value as ModuleId)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                >
                  {access.unlockedModules.map((m) => (
                    <option key={m} value={m}>
                      {SIDEBAR_ITEMS.find((s) => s.id === m)?.label}
                    </option>
                  ))}
                </select>
              </div>

              {createTarget === 'recruitment-kym' && (
                <>
                  <input
                    required
                    placeholder="Marketer full name"
                    value={marketerForm.name}
                    onChange={(e) => setMarketerForm({ ...marketerForm, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                  <input
                    placeholder="Role (e.g. Field Marketer / BDR)"
                    value={marketerForm.role}
                    onChange={(e) => setMarketerForm({ ...marketerForm, role: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                  <input
                    placeholder="Territory (e.g. Lagos / Abuja)"
                    value={marketerForm.territory}
                    onChange={(e) => setMarketerForm({ ...marketerForm, territory: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </>
              )}

              {createTarget === 'crm-erp' && (
                <>
                  <input
                    required
                    placeholder="Client / Prospect name"
                    value={leadForm.clientName}
                    onChange={(e) => setLeadForm({ ...leadForm, clientName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                  <select
                    value={leadForm.channel}
                    onChange={(e) => setLeadForm({ ...leadForm, channel: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="ShotoraAI WhatsApp">ShotoraAI WhatsApp</option>
                    <option value="ShotoraAI Phone">ShotoraAI Phone</option>
                    <option value="Web Chat">Web Chat</option>
                    <option value="Field Marketer">Field Marketer</option>
                    <option value="Email Campaign">Email Campaign</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Deal Value (USD)"
                    value={leadForm.value}
                    onChange={(e) => setLeadForm({ ...leadForm, value: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </>
              )}

              {createTarget === 'marketing-tools' && (
                <>
                  <input
                    required
                    placeholder="Campaign / E-Brochure / E-Flyer title"
                    value={campaignForm.name}
                    onChange={(e) => setCampaignForm({ ...campaignForm, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                  <select
                    value={campaignForm.tool}
                    onChange={(e) => setCampaignForm({ ...campaignForm, tool: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="Email Engine">A. Email Engine</option>
                    <option value="E-Brochure">B. E-Brochure</option>
                    <option value="AI Digital Engine">C. AI Digital Engine</option>
                    <option value="AI Social Media">D. AI Social Media</option>
                    <option value="E-Flyer">E. E-Flyer</option>
                  </select>
                  <input
                    placeholder="Target reach (e.g. 5,000 prospects)"
                    value={campaignForm.reach}
                    onChange={(e) => setCampaignForm({ ...campaignForm, reach: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </>
              )}

              {createTarget === 'inventory-movement' && (
                <>
                  <input
                    placeholder="SKU code"
                    value={stockForm.sku}
                    onChange={(e) => setStockForm({ ...stockForm, sku: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                  <input
                    required
                    placeholder="Product name"
                    value={stockForm.product}
                    onChange={(e) => setStockForm({ ...stockForm, product: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                  <input
                    type="number"
                    required
                    placeholder="Warehouse stock units"
                    value={stockForm.warehouseStock}
                    onChange={(e) => setStockForm({ ...stockForm, warehouseStock: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </>
              )}

              {createTarget === 'brand-training' && (
                <>
                  <input
                    required
                    placeholder="Course / curriculum title"
                    value={trainingForm.title}
                    onChange={(e) => setTrainingForm({ ...trainingForm, title: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                  <input
                    placeholder="Category (e.g. Brand Voice, CRM Training)"
                    value={trainingForm.category}
                    onChange={(e) => setTrainingForm({ ...trainingForm, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </>
              )}

              {createTarget === 'shotora-ai' && (
                <>
                  <input
                    placeholder="Assigned Phone Number"
                    value={shotoraForm.phoneNumber}
                    onChange={(e) => setShotoraForm({ ...shotoraForm, phoneNumber: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                  <input
                    placeholder="WhatsApp Business Line"
                    value={shotoraForm.whatsappLine}
                    onChange={(e) => setShotoraForm({ ...shotoraForm, whatsappLine: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                  <select
                    value={shotoraForm.webChatStatus}
                    onChange={(e) => setShotoraForm({ ...shotoraForm, webChatStatus: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="Active">Web Chat Active</option>
                    <option value="Pending Setup">Pending Setup</option>
                  </select>
                </>
              )}

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-full shadow-sm disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subscription Upgrade Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="bg-[#2563eb] px-6 py-5 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">Activate Pryce Subscription</h3>
                <p className="text-xs text-blue-100 mt-0.5">Unlock all 6 modules for {company.companyName}</p>
              </div>
              <button onClick={() => setShowUpgradeModal(false)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex gap-2 p-1 bg-slate-100 rounded-full">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`flex-1 py-2 text-xs font-bold rounded-full ${
                    billingCycle === 'monthly' ? 'bg-[#2563eb] text-white' : 'text-slate-600'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('annual')}
                  className={`flex-1 py-2 text-xs font-bold rounded-full ${
                    billingCycle === 'annual' ? 'bg-[#2563eb] text-white' : 'text-slate-600'
                  }`}
                >
                  Annual (Save 15%)
                </button>
              </div>

              <div className="space-y-2.5">
                {[
                  { id: 'growth' as const, name: 'Pryce Growth (1–5 Marketers)', desc: 'All 6 modules + ShotoraAI Web Chat' },
                  { id: 'scale' as const, name: 'Pryce Scale (6–25 Marketers)', desc: 'Full ERP + ShotoraAI Phone, WhatsApp & Web Chat' },
                  { id: 'enterprise' as const, name: 'Pryce Enterprise (25+ Marketers)', desc: 'Multi-warehouse stock, treasury rails & Enterprise ShotoraAI' }
                ].map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setSelectedTier(tier.id)}
                    className={`w-full text-left p-4 rounded-2xl border-2 transition-all ${
                      selectedTier === tier.id ? 'border-[#2563eb] bg-blue-50/50' : 'border-slate-200'
                    }`}
                  >
                    <div className="font-bold text-sm text-pryce-navy">{tier.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{tier.desc}</div>
                  </button>
                ))}
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUpgradeModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleActivateSubscription}
                  className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm px-6 py-2.5 rounded-full shadow-md disabled:opacity-50"
                >
                  {submitting ? 'Activating...' : 'Activate Subscription'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
