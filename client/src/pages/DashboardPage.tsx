import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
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
  AlertTriangle,
  TrendingUp,
  Wallet,
  ListChecks,
  Building2,
  ChevronDown
} from 'lucide-react';
import { useAuth, ModuleId } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useToast } from '../context/ToastContext';
import { AnimatedLogo } from '../components/AnimatedLogo';
import { TenantOverview } from '../components/tenant/TenantOverview';
import { SalesOrdersSection, EnquiriesSection, TasksSection, SettingsSection, SETTINGS_TABS } from '../components/tenant/TenantSections';
import { MarketingHubTabs } from '../components/tenant/MarketingHubTabs';
import { RolesUsersHub } from '../components/tenant/RolesUsersHub';
import { RecruitmentKymHub, MyKymPortal } from '../components/tenant/RecruitmentKymHub';
import { CrmCommissionHub } from '../components/tenant/CrmCommissionHub';
import { BrandTrainingHub } from '../components/tenant/BrandTrainingHub';
import { InventoryMovementHub } from '../components/tenant/InventoryMovementHub';
import { ShotoraAiHub } from '../components/tenant/ShotoraAiHub';
import { AdvisorPage } from '../pages/AdvisorPage';
import { AdWalletHub, MediaConfiguratorHub, ReachLoyaltyHub, KybComplianceHub } from '../components/tenant/GrowthModulesHub';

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
    label: 'Marketing Hub',
    description: 'Campaign management, budget allocation, approval workflow, ROI tracking & reports',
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

const MARKETING_SUBMENU: { id: string; label: string; to: string }[] = [
  { id: 'campaigns', label: 'Campaigns', to: '/dashboard/marketing-tools' },
  { id: 'email', label: 'Email Engine', to: '/dashboard/marketing-tools/email' },
  { id: 'collateral', label: 'E-Brochures & E-Flyers', to: '/dashboard/marketing-tools/collateral' },
  { id: 'social', label: 'Social Media Management', to: '/dashboard/marketing-tools/social' },
  { id: 'ai-studio', label: 'AI Content Studio', to: '/dashboard/marketing-tools/ai-studio' }
];

const TENANT_ITEMS: { id: string; label: string; description: string; icon: React.ReactNode }[] = [
  { id: 'advisor', label: 'Pryce Advisor', description: 'AI marketing consultation, 90-day roadmap, cost split & expert review desk', icon: <TrendingUp className="w-4 h-4 shrink-0" /> },
  { id: 'ad-wallet', label: 'Prepaid Ad Wallet', description: 'Integer-kobo double-entry ad wallet, Uverus virtual account & campaign holds', icon: <Wallet className="w-4 h-4 shrink-0" /> },
  { id: 'media-outdoor', label: 'Outdoor & Broadcast', description: 'Phase 2 Billboards, LED, Radio, TV & Transit configurator with 48h holds', icon: <Globe className="w-4 h-4 shrink-0" /> },
  { id: 'reach-loyalty', label: 'Reach & Loyalty', description: 'Pryce Reach B2B outreach sequences & white-label Loyalty token ledger', icon: <Megaphone className="w-4 h-4 shrink-0" /> },
  { id: 'kyb-compliance', label: 'KYB & Compliance', description: 'CAC KYB verification, NDPA consent / opt-outs & ARCON/NAFDAC reviews', icon: <ShieldCheck className="w-4 h-4 shrink-0" /> },
  { id: 'sales', label: 'Sales & Orders', description: 'Record sales, track orders and monitor revenue', icon: <Wallet className="w-4 h-4 shrink-0" /> },
  { id: 'enquiries', label: 'Customer Enquiries', description: 'Log enquiries and see how ShotoraAI and your team resolve them', icon: <MessageSquare className="w-4 h-4 shrink-0" /> },
  { id: 'tasks', label: 'Tasks & Team Activity', description: 'Pending tasks and marketing team activity log', icon: <ListChecks className="w-4 h-4 shrink-0" /> },
  { id: 'team', label: 'Users & Roles', description: 'Create company users, manage roles, and assign granular permissions', icon: <ShieldCheck className="w-4 h-4 shrink-0" /> },
  { id: 'my-kym', label: 'My KYM & Verification', description: 'Record your marketer profile, guarantor, bank details & upload KYM verification documents', icon: <UserCheck className="w-4 h-4 shrink-0" /> },
  { id: 'settings', label: 'Business Settings', description: 'Company profile, branches, employees, roles, brand and billing', icon: <Building2 className="w-4 h-4 shrink-0" /> }
];

export const DashboardPage: React.FC = () => {
  const { company, access, employee, hasPermission, loading, logout, activateSubscription, mutateWorkspace } = useAuth();
  const { settings, packages: livePackages, formatCurrency } = useSiteConfig();
  const toast = useToast();
  const navigate = useNavigate();
  const { section, sub } = useParams<{ section?: string; sub?: string }>();
  const tenantItem = TENANT_ITEMS.find((t) => t.id === section);
  const tenantView = tenantItem ? tenantItem.id : null;

  const validNavIds = useMemo(() => new Set<string>(SIDEBAR_ITEMS.map((i) => i.id)), []);
  const activeView: NavView = section && validNavIds.has(section) ? (section as NavView) : 'overview';
  const getSectionPath = (id: NavView) => (id === 'overview' ? '/dashboard' : `/dashboard/${id}`);
  const goToView = (id: NavView) => navigate(getSectionPath(id));

  const [searchQuery, setSearchQuery] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [marketingMenuOpen, setMarketingMenuOpen] = useState(true);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [recruitModalTrigger, setRecruitModalTrigger] = useState(0);
  const [trainingModalTrigger, setTrainingModalTrigger] = useState(0);
  const [crmModalTrigger, setCrmModalTrigger] = useState(0);
  const [stockModalTrigger, setStockModalTrigger] = useState(0);
  const [shotoraModalTrigger, setShotoraModalTrigger] = useState(0);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showStatusInfo, setShowStatusInfo] = useState(false);
  const [selectedTier, setSelectedTier] = useState<'growth' | 'scale' | 'enterprise'>('scale');
  const [billingCycle, setBillingCycle] = useState<'weekly' | 'monthly' | 'annual'>('monthly');
  const [submitting, setSubmitting] = useState(false);

  const [createTarget, setCreateTarget] = useState<ModuleId>('recruitment-kym');
  const [marketerForm, setMarketerForm] = useState({ name: '', role: 'Field Marketer', territory: '' });
  const [leadForm, setLeadForm] = useState({ clientName: '', channel: 'ShotoraAI WhatsApp', stage: 'New', value: '' });
  const [campaignForm, setCampaignForm] = useState({ name: '', tool: 'AI Digital Engine', reach: '' });
  const [stockForm, setStockForm] = useState({ sku: '', product: '', warehouseStock: '', allocatedToMarketers: '0', unitPrice: '' });
  const [trainingForm, setTrainingForm] = useState({ title: '', category: 'Product Curriculum', progressPct: '0', status: 'Scheduled' });
  const [shotoraForm, setShotoraForm] = useState({ phoneNumber: '', whatsappLine: '', webChatStatus: 'Active' });

  useEffect(() => {
    const currentMeta = SIDEBAR_ITEMS.find((i) => i.id === activeView);
    const sectionPrefix = tenantItem
      ? `${tenantItem.label} | `
      : activeView === 'overview' || !currentMeta
      ? ''
      : `${currentMeta.label} | `;
    document.title = company ? `${sectionPrefix}${company.companyName} | Pryce Workspace` : 'Workspace | Pryce';
  }, [company, activeView, tenantItem]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!loading && !company) {
      navigate('/login', { replace: true });
    }
  }, [loading, company, navigate]);

  const showNotice = (msg: string, variant: 'success' | 'error' | 'info' = 'success') => {
    toast.notify(msg, variant);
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
    if (activeView === 'recruitment-kym') {
      setRecruitModalTrigger((n) => n + 1);
      return;
    }
    if (activeView === 'brand-training') {
      setTrainingModalTrigger((n) => n + 1);
      return;
    }
    if (activeView === 'crm-erp') {
      setCrmModalTrigger((n) => n + 1);
      return;
    }
    if (activeView === 'inventory-movement') {
      setStockModalTrigger((n) => n + 1);
      return;
    }
    if (activeView === 'shotora-ai') {
      setShotoraModalTrigger((n) => n + 1);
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
        detail: `${formatCurrency(l.value)} · ${l.channel}`,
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
      <div className="min-h-screen w-full bg-white flex flex-col items-center justify-center space-y-4">
        <AnimatedLogo subtitle="Loading Workspace" />
        <div className="w-40 h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            animate={{ x: ['-100%', '100%'] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
            className="w-1/2 h-full bg-gradient-to-r from-[#2563eb] to-pryce-cyan rounded-full"
          />
        </div>
      </div>
    );
  }

  const displayName = employee ? employee.name : company.contactName;
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const canAccessNav = (id: NavView): boolean => {
    if (!employee) return true;
    if (id === 'overview') return hasPermission('View dashboard');
    if (id === 'recruitment-kym') return hasPermission('Manage marketers');
    if (id === 'brand-training') return hasPermission('Manage marketers', 'View dashboard', 'Manage campaigns');
    if (id === 'crm-erp') return hasPermission('Manage CRM & leads');
    if (id === 'marketing-tools') return hasPermission('Manage campaigns');
    if (id === 'inventory-movement') return hasPermission('Manage inventory');
    if (id === 'shotora-ai') return hasPermission('Handle enquiries');
    return true;
  };

  const canAccessTenant = (id: string): boolean => {
    if (!employee) return true;
    if (id === 'sales') return hasPermission('Manage sales', 'Manage orders');
    if (id === 'enquiries') return hasPermission('Handle enquiries');
    if (id === 'tasks') return hasPermission('View dashboard');
    if (id === 'team') return hasPermission('Manage employees', 'Manage settings');
    if (id === 'settings') return hasPermission('Manage settings', 'Manage employees', 'Manage billing', 'Manage campaigns');
    return true;
  };

  const canAccessSettingsTab = (tabId: string): boolean => {
    if (!employee) return true;
    if (tabId === 'employees') return hasPermission('Manage employees');
    if (tabId === 'roles') return hasPermission('Manage employees', 'Manage settings');
    if (tabId === 'social') return hasPermission('Manage campaigns', 'Manage settings');
    if (tabId === 'billing') return hasPermission('Manage billing');
    return hasPermission('Manage settings');
  };

  const visibleSidebarItems = SIDEBAR_ITEMS.filter((i) => canAccessNav(i.id));
  const visibleTenantItems = TENANT_ITEMS.filter((i) => canAccessTenant(i.id));
  const visibleSettingsSubmenu = SETTINGS_TABS.filter((t) => canAccessSettingsTab(t.id));

  const activeMeta = SIDEBAR_ITEMS.find((i) => i.id === activeView)!;
  const activeLocked = !isUnlocked(activeView);

  const modulesPct = Math.round((access.unlockedModules.length / 6) * 100);
  const totalTrialMs = 7 * 24 * 60 * 60 * 1000;
  const trialEndMs = Date.parse(access.trialEndsAt);
  const msRemaining = Number.isFinite(trialEndMs) ? Math.max(0, trialEndMs - nowMs) : 0;
  const remDays = Math.floor(msRemaining / (24 * 60 * 60 * 1000));
  const remHours = Math.floor((msRemaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const remMins = Math.floor((msRemaining % (60 * 60 * 1000)) / (60 * 1000));
  const remSecs = Math.floor((msRemaining % (60 * 1000)) / 1000);
  const liveTrialLabel =
    msRemaining <= 0
      ? 'Ended'
      : remDays > 0
      ? `${remDays}d ${remHours}h ${remMins}m`
      : `${remHours}h ${remMins}m ${remSecs}s`;
  const trialPct =
    access.effectiveStatus === 'active'
      ? 100
      : Math.max(0, Math.min(100, (msRemaining / totalTrialMs) * 100));

  const marketerNames = company.workspace.marketers.map((m) => m.name);
  const subscriptionLabel =
    access.effectiveStatus === 'active'
      ? `Pryce ${(company.subscriptionTier || 'scale').toUpperCase()} (${company.billingCycle || 'monthly'})`
      : access.effectiveStatus === 'trial'
      ? `Free trial — ${access.trialDaysRemaining} day(s) left`
      : 'Limited access (trial ended)';

  const totalPipeline = company.workspace.leads.reduce((s, l) => s + (l.value || 0), 0);
  const totalStock = company.workspace.inventory.reduce((s, i) => s + (i.warehouseStock || 0), 0);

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
        allocatedToMarketers: Number(stockForm.allocatedToMarketers) || 0,
        unitPrice: Number(stockForm.unitPrice) || 0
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
      setStockForm({ sku: '', product: '', warehouseStock: '', allocatedToMarketers: '0', unitPrice: '' });
      setTrainingForm({ title: '', category: 'Product Curriculum', progressPct: '0', status: 'Scheduled' });
      showNotice('Saved to your company database.', 'success');
    } else {
      showNotice(res.message || 'Unable to save record.', 'error');
    }
  };

  const handleActivateSubscription = async () => {
    setSubmitting(true);
    const res = await activateSubscription(selectedTier, billingCycle);
    setSubmitting(false);
    if (res.ok) {
      setShowUpgradeModal(false);
      showNotice(res.message || 'Subscription activated! All 6 modules are now unlocked.', 'success');
    } else {
      showNotice(res.message || 'Subscription activation failed.', 'error');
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
    <div className="flex flex-col justify-between h-full relative z-10">
      <div>
        {/* Tactile White Pill Action Button */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.03, y: -1 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            setMobileSidebarOpen(false);
            openCreateForCurrentView();
          }}
          className="w-full bg-white hover:bg-blue-50 text-[#1d4ed8] font-bold text-xs sm:text-sm py-3 px-4 rounded-full shadow-lg shadow-blue-950/20 transition-colors mb-7 flex items-center justify-center space-x-1.5"
        >
          <span>{primaryActionLabel[activeView]}</span>
        </motion.button>

        {/* Animated Navigation Links with Sliding Active Pill (dedicated URL routes) */}
        <nav className="space-y-1">
          {visibleSidebarItems.map((item) => {
            const unlocked = isUnlocked(item.id);
            const active = !tenantView && activeView === item.id;
            const isMarketing = item.id === 'marketing-tools';
            const activeMarketingSub = sub && ['email', 'collateral', 'social', 'ai-studio'].includes(sub) ? sub : 'campaigns';
            return (
              <div key={item.id} className="space-y-1">
                <div className="relative flex items-center">
                  <Link
                    to={getSectionPath(item.id)}
                    onClick={() => {
                      if (isMarketing) setMarketingMenuOpen(true);
                      setMobileSidebarOpen(false);
                    }}
                    className={`relative w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                      active
                        ? 'text-white font-bold'
                        : unlocked
                        ? 'text-blue-100/90 hover:text-white hover:bg-white/10'
                        : 'text-blue-200/65 hover:bg-white/10'
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="activeSidebarPill"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        className="absolute inset-0 bg-white/20 backdrop-blur-xs rounded-xl border border-white/15 shadow-xs"
                      />
                    )}
                    <span className="relative z-10 flex items-center space-x-3 min-w-0">
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="relative z-10 flex items-center space-x-1 shrink-0">
                      {!unlocked && <Lock className="w-3.5 h-3.5 text-amber-300" />}
                      {isMarketing && unlocked && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setMarketingMenuOpen((prev) => !prev);
                          }}
                          className="p-0.5 rounded hover:bg-white/15"
                          aria-label="Toggle Marketing Hub submenu"
                        >
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${
                              marketingMenuOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      )}
                    </span>
                  </Link>
                </div>

                {isMarketing && unlocked && (marketingMenuOpen || active) && (
                  <div className="pl-7 pr-2 space-y-0.5">
                    {MARKETING_SUBMENU.map((sm) => {
                      const subActive = active && activeMarketingSub === sm.id;
                      return (
                        <Link
                          key={sm.id}
                          to={sm.to}
                          onClick={() => setMobileSidebarOpen(false)}
                          className={`block px-3 py-1.5 rounded-lg text-xs transition-colors truncate ${
                            subActive
                              ? 'bg-white/20 text-white font-bold'
                              : 'text-blue-100/80 hover:text-white hover:bg-white/10'
                          }`}
                        >
                          {sm.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {visibleTenantItems.length > 0 && (
          <>
            <div className="text-[10px] font-bold uppercase tracking-widest text-blue-200 mt-6 mb-2 px-3.5">Business</div>
            <nav className="space-y-1">
              {visibleTenantItems.map((item) => {
                const active = tenantView === item.id;
                const isSettings = item.id === 'settings';
                const activeSettingsSub = sub || 'profile';
                return (
                  <div key={item.id} className="space-y-1">
                    <Link
                      to={isSettings ? '/dashboard/settings/profile' : `/dashboard/${item.id}`}
                      onClick={() => {
                        if (isSettings) setSettingsMenuOpen(true);
                        setMobileSidebarOpen(false);
                      }}
                      className={`relative w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                        active ? 'text-white font-bold' : 'text-blue-100/90 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {active && (
                        <motion.div
                          layoutId="activeSidebarPill"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className="absolute inset-0 bg-white/20 backdrop-blur-xs rounded-xl border border-white/15 shadow-xs"
                        />
                      )}
                      <span className="relative z-10 flex items-center space-x-3 min-w-0">
                        {item.icon}
                        <span className="truncate">{item.label}</span>
                      </span>
                      {isSettings && visibleSettingsSubmenu.length > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setSettingsMenuOpen((prev) => !prev);
                          }}
                          className="relative z-10 p-0.5 rounded hover:bg-white/15 shrink-0"
                          aria-label="Toggle Business Settings submenu"
                        >
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${
                              settingsMenuOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      )}
                    </Link>

                    {isSettings && visibleSettingsSubmenu.length > 0 && (settingsMenuOpen || active) && (
                      <div className="pl-7 pr-2 space-y-0.5">
                        {visibleSettingsSubmenu.map((st) => {
                          const subActive = active && activeSettingsSub === st.id;
                          return (
                            <Link
                              key={st.id}
                              to={`/dashboard/settings/${st.id}`}
                              onClick={() => setMobileSidebarOpen(false)}
                              className={`block px-3 py-1.5 rounded-lg text-xs transition-colors truncate ${
                                subActive
                                  ? 'bg-white/20 text-white font-bold'
                                  : 'text-blue-100/80 hover:text-white hover:bg-white/10'
                              }`}
                            >
                              {st.label}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </>
        )}
      </div>

      {/* Bottom Subscription & Trial Details with Animated Progress Bars */}
      <div className="pt-6 mt-6 border-t border-white/15 space-y-4 text-xs">
        <div className="text-[10px] font-bold uppercase tracking-widest text-blue-200">
          Subscription Details
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-white font-semibold">
            <span>Active Modules</span>
            <span>{access.unlockedModules.length} of 6</span>
          </div>
          <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${modulesPct}%` }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="h-full bg-white rounded-full"
            />
          </div>
          <div className="text-[10px] text-blue-100/85">
            {access.effectiveStatus === 'limited'
              ? 'Limited to 2 modules until subscribed'
              : 'All 6 subscription pillars unlocked'}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-white font-semibold">
            <span>{access.effectiveStatus === 'active' ? 'Plan Status' : '7-Day Trial'}</span>
            <span className="font-mono text-[11px]">
              {access.effectiveStatus === 'active'
                ? (company.subscriptionTier || 'Scale').toUpperCase()
                : liveTrialLabel}
            </span>
          </div>
          <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${trialPct}%` }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className={`h-full rounded-full ${
                trialPct <= 20 && access.effectiveStatus !== 'active'
                  ? 'bg-amber-300'
                  : 'bg-gradient-to-r from-cyan-300 to-sky-200'
              }`}
            />
          </div>
          {access.effectiveStatus !== 'active' && (
            <div className="text-[10px] text-blue-100/80 flex items-center justify-between">
              <span>{msRemaining > 0 ? `${Math.round(trialPct)}% remaining` : 'Trial expired'}</span>
              {Number.isFinite(trialEndMs) && <span>Ends {new Date(trialEndMs).toLocaleDateString()}</span>}
            </div>
          )}
        </div>

        <div className="pt-1 flex items-center justify-between">
          {access.effectiveStatus !== 'active' ? (
            <motion.button
              type="button"
              whileHover={{ x: 2 }}
              onClick={() => {
                setMobileSidebarOpen(false);
                setShowUpgradeModal(true);
              }}
              className="inline-flex items-center space-x-1 text-xs font-bold text-white hover:text-cyan-200 transition-colors"
            >
              <span>Upgrade Plan</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </motion.button>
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
              toast.info('You have been logged out.');
              navigate('/login');
            }}
            className="inline-flex items-center space-x-1 text-[11px] text-blue-100/90 hover:text-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-[#fafcff] flex flex-col">
      {/* Fixed Full-Width Top Header Bar (Desktop & Mobile) */}
      <header className="fixed top-0 left-0 right-0 h-16 sm:h-20 px-4 sm:px-6 lg:px-8 bg-white/95 backdrop-blur-md border-b border-slate-100/90 flex items-center justify-between gap-4 z-40">
        {/* Left: Animated Brand Logo & Mobile Toggle */}
        <div className="flex items-center space-x-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
            aria-label="Open workspace menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link to="/" className="shrink-0">
            <AnimatedLogo subtitle={company.companyName} size="sm" variant="dashboard" />
          </Link>
        </div>

        {/* Center: Smooth Pill Search Bar */}
        <div className="hidden md:flex flex-1 max-w-md mx-4">
          <div className="relative w-full group">
            <Search className="w-4 h-4 text-slate-400 group-focus-within:text-[#2563eb] absolute left-4 top-1/2 -translate-y-1/2 transition-colors" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search marketers, leads, campaigns, stock..."
              className="w-full bg-[#f1f5f9] hover:bg-slate-200/70 focus:bg-white border border-transparent focus:border-[#2563eb]/40 focus:shadow-md focus:shadow-blue-500/5 rounded-full pl-11 pr-4 py-2.5 text-sm text-slate-700 placeholder-slate-400 focus:outline-none transition-all"
            />
          </div>
        </div>

        {/* Right: Utility Icons & Animated User Avatar Pill */}
        <div className="flex items-center space-x-1.5 sm:space-x-3 shrink-0">
          <motion.button
            type="button"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => setShowStatusInfo(!showStatusInfo)}
            className="relative p-2 rounded-full text-slate-600 hover:bg-blue-50 hover:text-[#2563eb] transition-colors"
            title="Trial & Subscription Status"
          >
            <Bell className="w-5 h-5" />
            {access.effectiveStatus !== 'active' && (
              <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pryce-cyan opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#2563eb]" />
              </span>
            )}
          </motion.button>

          <Link
            to="/how-we-work"
            className="hidden sm:inline-flex p-2 rounded-full text-slate-600 hover:bg-blue-50 hover:text-[#2563eb] transition-colors"
            title="How Pryce Works"
          >
            <HelpCircle className="w-5 h-5" />
          </Link>

          <motion.button
            type="button"
            whileHover={{ rotate: 45 }}
            transition={{ duration: 0.25 }}
            onClick={() => setShowUpgradeModal(true)}
            className="p-2 rounded-full text-slate-600 hover:bg-blue-50 hover:text-[#2563eb] transition-colors"
            title="Subscription & Plan Settings"
          >
            <Settings className="w-5 h-5" />
          </motion.button>

          <div className="flex items-center space-x-2.5 pl-1 sm:pl-2">
            <div className="hidden sm:block text-right max-w-[160px]">
              <div className="text-sm font-semibold text-slate-700 truncate">{displayName}</div>
              {employee && (
                <div className="text-[10px] font-bold text-[#2563eb] uppercase tracking-wider truncate">
                  {employee.role || 'Employee'}
                </div>
              )}
            </div>
            <motion.div
              whileHover={{ scale: 1.08 }}
              className="w-9 h-9 rounded-full bg-gradient-to-br from-[#2563eb] to-pryce-navy text-white font-bold text-xs flex items-center justify-center shadow-md ring-2 ring-blue-100"
            >
              {initials}
            </motion.div>
            <button
              type="button"
              onClick={() => {
                logout();
                toast.info('You have been logged out.');
                navigate('/login');
              }}
              className="inline-flex items-center space-x-1.5 text-xs font-bold bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-700 px-3 py-2 rounded-full transition-colors"
              title="Log out of your workspace"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Full-Screen Split Layout (offset for fixed header) */}
      <div className="flex-1 flex w-full relative pt-16 sm:pt-20">
        {/* Desktop Curved Gradient Royal-Blue Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 xl:w-72 shrink-0 bg-gradient-to-b from-[#2563eb] via-[#1d4ed8] to-[#1e3a8a] text-white rounded-tr-[2.25rem] p-6 shadow-xl relative overflow-hidden">
          {/* Subtle decorative ambient blobs inside sidebar */}
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-pryce-cyan/20 blur-3xl pointer-events-none" />
          <div className="absolute bottom-12 -left-16 w-44 h-44 rounded-full bg-blue-400/15 blur-3xl pointer-events-none" />
          {SidebarContent}
        </aside>

        {/* Mobile Slide-Over Sidebar */}
        <AnimatePresence>
          {mobileSidebarOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex">
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                className="w-72 max-w-[85vw] bg-gradient-to-b from-[#2563eb] via-[#1d4ed8] to-[#1e3a8a] text-white p-6 flex flex-col h-full shadow-2xl relative overflow-hidden"
              >
                <div className="flex items-center justify-between mb-5 relative z-10">
                  <span className="font-bold text-base">Pryce Workspace</span>
                  <button
                    onClick={() => setMobileSidebarOpen(false)}
                    className="p-1.5 rounded-lg bg-white/15 text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto relative z-10">{SidebarContent}</div>
              </motion.div>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 bg-slate-900/40 backdrop-blur-xs"
                onClick={() => setMobileSidebarOpen(false)}
              />
            </div>
          )}
        </AnimatePresence>

        {/* Right Main White Workspace Canvas */}
        <main className="flex-1 min-w-0 px-4 sm:px-8 lg:px-10 py-6 sm:py-8 space-y-7 bg-[#fafcff]">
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

          {/* Animated Trial / Post-Trial Status Banner */}
          <AnimatePresence>
            {(access.effectiveStatus === 'limited' || showStatusInfo) && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className={`p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm shadow-xs ${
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
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setShowUpgradeModal(true)}
                    className="shrink-0 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-4 py-2 rounded-full transition-colors shadow-sm"
                  >
                    Subscribe Now
                  </motion.button>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {tenantView && tenantItem ? (
            <div className="space-y-5">
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
                <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-400 mb-1">
                  <Link to="/dashboard" className="hover:text-[#2563eb] transition-colors">My Workspace</Link>
                  <span>/</span>
                  <span className="text-[#2563eb]">{tenantItem.label}</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black font-display bg-clip-text text-transparent bg-gradient-to-r from-[#1d4ed8] to-pryce-navy tracking-tight">{tenantItem.label}</h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">{tenantItem.description}</p>
              </motion.div>
              {tenantView === 'advisor' && <AdvisorPage embedded />}
              {tenantView === 'ad-wallet' && <AdWalletHub />}
              {tenantView === 'media-outdoor' && <MediaConfiguratorHub />}
              {tenantView === 'reach-loyalty' && <ReachLoyaltyHub />}
              {tenantView === 'kyb-compliance' && <KybComplianceHub />}
              {tenantView === 'sales' && <SalesOrdersSection marketers={marketerNames} />}
              {tenantView === 'enquiries' && <EnquiriesSection />}
              {tenantView === 'tasks' && <TasksSection marketers={marketerNames} />}
              {tenantView === 'team' && <RolesUsersHub initialTab={sub === 'roles' ? 'roles' : 'users'} />}
              {tenantView === 'my-kym' && <MyKymPortal />}
              {tenantView === 'settings' && (
                <SettingsSection
                  sub={sub || 'profile'}
                  companyName={company.companyName}
                  email={company.email}
                  subscriptionLabel={subscriptionLabel}
                  onUpgrade={() => setShowUpgradeModal(true)}
                />
              )}
            </div>
          ) : (
          <>
          {/* Workspace Header Row */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              {activeView !== 'overview' && (
                <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-400 mb-1">
                  <Link to="/dashboard" className="hover:text-[#2563eb] transition-colors">
                    My Workspace
                  </Link>
                  <span>/</span>
                  <span className="text-[#2563eb]">{activeMeta.label}</span>
                </div>
              )}
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl sm:text-3xl font-black font-display bg-clip-text text-transparent bg-gradient-to-r from-[#1d4ed8] to-pryce-navy tracking-tight">
                  {activeMeta.label}
                </h1>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08, rotate: 90 }}
                  whileTap={{ scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                  onClick={openCreateForCurrentView}
                  className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] text-white flex items-center justify-center shadow-md shadow-blue-600/25"
                  title={primaryActionLabel[activeView]}
                >
                  <Plus className="w-5 h-5" />
                </motion.button>
              </div>
              {activeView !== 'overview' && (
                <p className="text-xs sm:text-sm text-slate-500 mt-1">{activeMeta.description}</p>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <Link
                to="/dashboard"
                className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                  activeView === 'overview'
                    ? 'bg-blue-100/80 text-[#2563eb]'
                    : 'bg-white border border-slate-200/70 text-slate-500 hover:bg-slate-100'
                }`}
                title="Workspace Overview"
              >
                <LayoutGrid className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => setShowStatusInfo(!showStatusInfo)}
                className="w-9 h-9 rounded-xl bg-white border border-slate-200/70 hover:bg-slate-100 text-slate-500 flex items-center justify-center transition-colors"
                title="Subscription Info"
              >
                <Info className="w-4 h-4" />
              </button>
            </div>
          </motion.div>

          {/* Overview-Only KPI Strip & Quick Access Folder-Tab Row */}
          {activeView === 'overview' && (
            <>
              <TenantOverview />

              {/* QUICK ACCESS Animated Folder-Tab Row */}
              <section className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Quick Access
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
                  {quickAccessFolders.map((folder, idx) => {
                    const unlocked = isUnlocked(folder.id);
                    const isBlueCard = folder.featured;

                    return (
                      <motion.button
                        key={folder.id}
                        type="button"
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.08 + idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                        whileHover={{ y: -5, scale: 1.015 }}
                        whileTap={{ scale: 0.985 }}
                        onClick={() => goToView(folder.id)}
                        className="text-left group focus:outline-none"
                      >
                        {/* Folder Tab Notch */}
                        <div
                          className={`w-20 h-3 rounded-t-xl transition-colors ${
                            isBlueCard ? 'bg-[#2563eb]' : 'bg-[#eef3fb] group-hover:bg-blue-100'
                          }`}
                        />
                        {/* Folder Body */}
                        <div
                          className={`rounded-b-2xl rounded-tr-2xl p-5 transition-all h-[134px] flex flex-col justify-between relative overflow-hidden ${
                            isBlueCard
                              ? 'bg-gradient-to-br from-[#2563eb] via-[#1d4ed8] to-[#1e40af] text-white shadow-xl shadow-blue-600/25'
                              : 'bg-[#eef3fb] group-hover:bg-[#e3ecfc] text-slate-800 border border-slate-200/60'
                          }`}
                        >
                          {isBlueCard && (
                            <div className="absolute -right-8 -bottom-8 w-28 h-28 rounded-full bg-pryce-cyan/25 blur-2xl pointer-events-none" />
                          )}

                          <div className="flex items-center justify-between relative z-10">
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
                                        : 'bg-white text-[#1d4ed8] border-[#eef3fb] shadow-2xs'
                                    }`}
                                  >
                                    {b}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="relative z-10">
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
                      </motion.button>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {/* Animated Module Content Area */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView + (activeLocked ? '-locked' : '-open')}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              {activeLocked ? (
                <div className="rounded-3xl border border-amber-200 bg-gradient-to-b from-amber-50/80 to-white p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-4 shadow-soft">
                  <motion.div
                    animate={{ rotate: [0, -6, 6, 0] }}
                    transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 2 }}
                    className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 mx-auto flex items-center justify-center"
                  >
                    <Lock className="w-7 h-7" />
                  </motion.div>
                  <h2 className="text-2xl font-black font-display text-pryce-navy">
                    {activeMeta.label} Is Locked
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Your 7-day full trial has ended. Unsubscribed companies retain access to{' '}
                    <strong>2 modules</strong> (Recruitment &amp; KYM and CRM &amp; Commissions). Subscribe to unlock all 6 modules immediately.
                  </p>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setShowUpgradeModal(true)}
                    className="inline-flex items-center space-x-2 bg-gradient-to-r from-[#2563eb] to-pryce-navy text-white font-bold text-sm px-7 py-3 rounded-full shadow-md"
                  >
                    <span>Upgrade &amp; Unlock All Modules</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              ) : (
                <section className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      {activeView === 'overview' ? 'All Workspace Records' : `${activeMeta.label} Records`}
                    </div>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={openCreateForCurrentView}
                      className="text-xs font-bold text-[#2563eb] hover:text-[#1d4ed8] bg-blue-50 hover:bg-blue-100 px-3.5 py-1.5 rounded-full inline-flex items-center space-x-1 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{primaryActionLabel[activeView].replace(/^\+\s*/, '')}</span>
                    </motion.button>
                  </div>

                  {/* VIEW 0: OVERVIEW */}
                  {activeView === 'overview' && (
                    <div className="overflow-x-auto">
                      {unifiedRecords.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3 bg-slate-50/50">
                          <p className="text-sm font-bold text-pryce-navy">
                            Welcome to {company.companyName}’s Workspace
                          </p>
                          <p className="text-xs text-slate-500 max-w-md mx-auto">
                            Add your first marketer for KYM verification, log a CRM lead, launch an AI marketing campaign, or track warehouse inventory.
                          </p>
                          <motion.button
                            whileHover={{ scale: 1.04 }}
                            whileTap={{ scale: 0.96 }}
                            onClick={openCreateForCurrentView}
                            className="inline-flex items-center space-x-1.5 bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full shadow-md shadow-blue-600/20"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add First Record</span>
                          </motion.button>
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
                            {unifiedRecords.map((row, idx) => (
                              <motion.tr
                                key={row.id}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.25, delay: idx * 0.03 }}
                                onClick={() => goToView(row.moduleId)}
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
                              </motion.tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}

                  {/* VIEW 1: RECRUITMENT & KYM */}
                  {activeView === 'recruitment-kym' && (
                    <div className="space-y-6">
                      <RecruitmentKymHub searchQuery={searchQuery} openRecruitTrigger={recruitModalTrigger} />
                      {filteredMarketers.length > 0 && (
                        <div className="overflow-x-auto pt-4 border-t border-slate-100">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                            Marketer Roster Summary
                          </div>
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
                        </div>
                      )}
                    </div>
                  )}

                  {/* VIEW 2: CRM & COMMISSIONS */}
                  {activeView === 'crm-erp' && (
                    <div className="space-y-6">
                      <CrmCommissionHub
                        legacyMarketers={marketerNames}
                        searchQuery={searchQuery}
                        openCreateTrigger={crmModalTrigger}
                      />
                      {filteredLeads.length > 0 && (
                        <div className="overflow-x-auto pt-4 border-t border-slate-100">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                            Quick CRM Leads
                          </div>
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
                                  <td className="py-3.5 px-4 font-bold text-slate-800">{formatCurrency(l.value)}</td>
                                  <td className="py-3.5 px-4 text-right">
                                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-[#1d4ed8]">
                                      {l.stage}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* VIEW 3: BRAND TRAINING */}
                  {activeView === 'brand-training' && (
                    <div className="space-y-6">
                      <BrandTrainingHub
                        legacyMarketers={marketerNames}
                        searchQuery={searchQuery}
                        openCreateTrigger={trainingModalTrigger}
                      />
                      {filteredTraining.length > 0 && (
                        <div className="overflow-x-auto pt-4 border-t border-slate-100">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                            Quick Training Modules
                          </div>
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
                        </div>
                      )}
                    </div>
                  )}

                  {/* VIEW 4: MARKETING MANAGEMENT HUB (4.1 CAMPAIGN MANAGEMENT) */}
                  {activeView === 'marketing-tools' && (
                    <div className="space-y-6">
                      <MarketingHubTabs sub={sub} marketers={marketerNames} searchQuery={searchQuery} />
                      {filteredCampaigns.length > 0 && (
                        <div className="overflow-x-auto pt-4 border-t border-slate-100">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                            Marketing Collateral &amp; Quick Assets
                          </div>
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
                        </div>
                      )}
                    </div>
                  )}

                  {/* VIEW 5: STOCK & MOVEMENT */}
                  {activeView === 'inventory-movement' && (
                    <div className="space-y-6">
                      <InventoryMovementHub
                        legacyMarketers={marketerNames}
                        searchQuery={searchQuery}
                        openCreateTrigger={stockModalTrigger}
                      />
                      {filteredInventory.length > 0 && (
                        <div className="overflow-x-auto pt-4 border-t border-slate-100">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                            Quick Stock Entries
                          </div>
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
                        </div>
                      )}
                    </div>
                  )}

                  {/* VIEW 6: SHOTORA-AI CALL CENTER */}
                  {activeView === 'shotora-ai' && (
                    <ShotoraAiHub
                      channels={company.workspace.shotoraChannels}
                      companyName={company.companyName}
                      industry={company.industry || ''}
                      openConfigTrigger={shotoraModalTrigger}
                      onUpdateChannels={async (patch) => {
                        const res = await mutateWorkspace('shotora-ai', patch);
                        if (res.ok) {
                          showNotice('ShotoraAI channel lines updated.');
                        } else {
                          showNotice(res.message || 'Failed to update ShotoraAI channels.', 'error');
                        }
                      }}
                    />
                  )}
                </section>
              )}
            </motion.div>
          </AnimatePresence>
          </>
          )}
        </main>
      </div>

      {/* Animated Create / Configure Record Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden"
            >
              <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-4 text-white flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-white">Add Record</h3>
                  <p className="text-[11px] text-blue-100 mt-0.5">Save a new entry to your company workspace</p>
                </div>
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
                    className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-blue-100"
                  >
                    {access.unlockedModules.map((m) => (
                      <option key={m} value={m}>
                        {SIDEBAR_ITEMS.find((s) => s.id === m)?.label}
                      </option>
                    ))}
                  </select>
                </div>

                {createTarget === 'recruitment-kym' && (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-100 flex items-center justify-between gap-3">
                      <div className="text-xs text-slate-600">
                        Need guarantor, bank details, KYM documents &amp; marketer login?
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowCreateModal(false);
                          navigate('/dashboard/recruitment-kym');
                          setRecruitModalTrigger((n) => n + 1);
                        }}
                        className="shrink-0 bg-[#2563eb] text-white text-[11px] font-bold px-3 py-1.5 rounded-full"
                      >
                        Full Form
                      </button>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">Marketer Full Name *</label>
                      <input
                        required
                        placeholder="e.g. Chinedu Okafor"
                        value={marketerForm.name}
                        onChange={(e) => setMarketerForm({ ...marketerForm, name: e.target.value })}
                        className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">Role</label>
                      <input
                        placeholder="e.g. Field Marketer / BDR"
                        value={marketerForm.role}
                        onChange={(e) => setMarketerForm({ ...marketerForm, role: e.target.value })}
                        className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">Assigned Territory</label>
                      <input
                        placeholder="e.g. Lagos / Abuja"
                        value={marketerForm.territory}
                        onChange={(e) => setMarketerForm({ ...marketerForm, territory: e.target.value })}
                        className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb]"
                      />
                    </div>
                  </div>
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
                      placeholder={`Deal Value (${settings.defaultCurrency})`}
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
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="Unit price (for inventory valuation)"
                      value={stockForm.unitPrice}
                      onChange={(e) => setStockForm({ ...stockForm, unitPrice: e.target.value })}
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
                  <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100 space-y-3 text-center">
                    <p className="text-xs font-semibold text-slate-700">
                      Manage your ShotoraAI Phone, WhatsApp, and Web Chat lines, activate your vendor profile, sync support agents, and test live AI chat in the ShotoraAI hub.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreateModal(false);
                        goToView('shotora-ai');
                        setTimeout(() => setShotoraModalTrigger((n) => n + 1), 60);
                      }}
                      className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold shadow-sm"
                    >
                      Open ShotoraAI Channels
                    </button>
                  </div>
                )}

                <div className="flex justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                  <motion.button
                    type="submit"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    disabled={submitting}
                    className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-full shadow-sm disabled:opacity-50"
                  >
                    {submitting ? 'Saving...' : 'Save'}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Animated Subscription Upgrade Modal */}
      <AnimatePresence>
        {showUpgradeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden"
            >
              <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-5 text-white flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">Activate Pryce Subscription</h3>
                  <p className="text-xs text-blue-100 mt-0.5">Unlock all 6 modules for {company.companyName}</p>
                </div>
                <button onClick={() => setShowUpgradeModal(false)} className="text-white/80 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="flex gap-1.5 p-1 bg-slate-100 rounded-full">
                  <button
                    type="button"
                    onClick={() => setBillingCycle('weekly')}
                    className={`flex-1 py-2 text-xs font-bold rounded-full transition-colors ${
                      billingCycle === 'weekly' ? 'bg-[#2563eb] text-white' : 'text-slate-600'
                    }`}
                  >
                    Weekly
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle('monthly')}
                    className={`flex-1 py-2 text-xs font-bold rounded-full transition-colors ${
                      billingCycle === 'monthly' ? 'bg-[#2563eb] text-white' : 'text-slate-600'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle('annual')}
                    className={`flex-1 py-2 text-xs font-bold rounded-full transition-colors ${
                      billingCycle === 'annual' ? 'bg-[#2563eb] text-white' : 'text-slate-600'
                    }`}
                  >
                    Yearly (-15%)
                  </button>
                </div>

                <div className="space-y-2.5">
                  {[
                    {
                      id: 'growth' as const,
                      name: 'Pryce Growth (1–5 Marketers)',
                      desc: 'All 6 modules + ShotoraAI Web Chat',
                      fb: { weekly: 45000, monthly: 150000, annual: 1530000 }
                    },
                    {
                      id: 'scale' as const,
                      name: 'Pryce Scale (6–25 Marketers)',
                      desc: 'Full ERP + ShotoraAI Phone, WhatsApp & Web Chat',
                      fb: { weekly: 110000, monthly: 380000, annual: 3876000 }
                    },
                    {
                      id: 'enterprise' as const,
                      name: 'Pryce Enterprise (25+ Marketers)',
                      desc: 'Multi-warehouse stock, treasury rails & Enterprise ShotoraAI',
                      fb: { weekly: 260000, monthly: 900000, annual: 9180000 }
                    }
                  ].map((tier) => {
                    const livePkg = livePackages.find((p) => p.slug === tier.id);
                    const price =
                      billingCycle === 'weekly'
                        ? livePkg?.weeklyPrice || tier.fb.weekly
                        : billingCycle === 'annual'
                          ? livePkg?.annualPrice || tier.fb.annual
                          : livePkg?.monthlyPrice || tier.fb.monthly;
                    const suffix = billingCycle === 'weekly' ? '/wk' : billingCycle === 'annual' ? '/yr' : '/mo';
                    return (
                      <motion.button
                        key={tier.id}
                        type="button"
                        whileHover={{ scale: 1.01 }}
                        onClick={() => setSelectedTier(tier.id)}
                        className={`w-full text-left p-4 rounded-2xl border-2 transition-all flex items-center justify-between gap-3 ${
                          selectedTier === tier.id ? 'border-[#2563eb] bg-blue-50/50' : 'border-slate-200'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-sm text-pryce-navy">{tier.name}</div>
                          <div className="text-xs text-slate-500 mt-0.5">{tier.desc}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-black text-sm text-[#2563eb]">
                            {formatCurrency(price, livePkg?.currency)}
                          </div>
                          <div className="text-[10px] font-semibold text-slate-400">{suffix}</div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="flex justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowUpgradeModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    disabled={submitting}
                    onClick={handleActivateSubscription}
                    className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm px-6 py-2.5 rounded-full shadow-md disabled:opacity-50"
                  >
                    {submitting ? 'Activating...' : 'Activate Subscription'}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
