import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  Users,
  Layers,
  CreditCard,
  Palette,
  FileText,
  KeyRound,
  ShieldCheck,
  Search,
  LogOut,
  Plus,
  Trash2,
  RefreshCw,
  Upload,
  CheckCircle2,
  X,
  Menu,
  Database,
  DollarSign,
  Clock,
  Lock,
  Bot
} from 'lucide-react';
import { AnimatedLogo } from '../components/AnimatedLogo';
import { AdminShotoraPanel } from '../components/admin/AdminShotoraPanel';
import { AdminGatewayHub } from '../components/admin/AdminGatewayHub';
import { ADMIN_TOKEN_KEY } from './AdminLoginPage';
import {
  useSiteConfig,
  LiveSiteSettings,
  LivePackage,
  CURRENCY_PRESETS,
  getSymbolForCurrency
} from '../context/SiteConfigContext';
import { useToast } from '../context/ToastContext';

type AdminTab =
  | 'overview'
  | 'users'
  | 'subscriptions'
  | 'packages'
  | 'payments'
  | 'site-content'
  | 'shotora-ai'
  | 'gateway'
  | 'logins'
  | 'audit-logs';

interface AdminUserRow {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone?: string;
  industry?: string;
  createdAt: string;
  subscriptionStatus: 'trial' | 'active';
  subscriptionTier: string | null;
  billingCycle: string | null;
  access: {
    effectiveStatus: 'trial' | 'limited' | 'active';
    trialDaysRemaining: number;
    unlockedModules: string[];
  };
  workspace: {
    marketers: any[];
    leads: any[];
    campaigns: any[];
    inventory: any[];
  };
}

interface PaymentRow {
  id: string;
  companyId: string | null;
  companyName: string;
  tier: string;
  billingCycle: 'weekly' | 'monthly' | 'annual';
  amount: number;
  currency: string;
  status: 'Paid' | 'Pending' | 'Failed' | 'Refunded';
  reference: string;
  method: string;
  createdAt: string;
}

interface AuditLogRow {
  id: string;
  actorType: string;
  actorEmail: string;
  action: string;
  target: string;
  details: Record<string, unknown>;
  ipAddress?: string;
  createdAt: string;
}

const ADMIN_NAV: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Overview & Activities', icon: <Activity className="w-4 h-4 shrink-0" /> },
  { id: 'users', label: 'Users & Companies', icon: <Users className="w-4 h-4 shrink-0" /> },
  { id: 'subscriptions', label: 'Subscriptions', icon: <ShieldCheck className="w-4 h-4 shrink-0" /> },
  { id: 'packages', label: 'Packages & Pricing', icon: <Layers className="w-4 h-4 shrink-0" /> },
  { id: 'payments', label: 'Payments & Billing', icon: <CreditCard className="w-4 h-4 shrink-0" /> },
  { id: 'site-content', label: 'Site Contents & Logo', icon: <Palette className="w-4 h-4 shrink-0" /> },
  { id: 'shotora-ai', label: 'Shotora AI API', icon: <Bot className="w-4 h-4 shrink-0" /> },
  { id: 'gateway', label: 'Partner Gateway & Ops', icon: <Database className="w-4 h-4 shrink-0" /> },
  { id: 'logins', label: 'User Logins', icon: <KeyRound className="w-4 h-4 shrink-0" /> },
  { id: 'audit-logs', label: 'Audit Logs', icon: <FileText className="w-4 h-4 shrink-0" /> }
];

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { tab } = useParams<{ tab?: string }>();
  const { settings: liveSettings, formatCurrency, refreshSiteConfig } = useSiteConfig();
  const toast = useToast();

  const validAdminTabs = useMemo(() => new Set<string>(ADMIN_NAV.map((n) => n.id)), []);
  const activeTab: AdminTab = tab && validAdminTabs.has(tab) ? (tab as AdminTab) : 'overview';
  const getAdminTabPath = (id: AdminTab) => (id === 'overview' ? '/admin' : `/admin/${id}`);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [databaseMode, setDatabaseMode] = useState<'postgresql' | 'json'>('json');
  const [metrics, setMetrics] = useState({
    totalCompanies: 0,
    activeSubscriptions: 0,
    activeTrials: 0,
    limitedAccounts: 0,
    totalRevenue: 0,
    pendingRevenue: 0,
    totalPackages: 0,
    totalSubmissions: 0
  });
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [packages, setPackages] = useState<LivePackage[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [siteForm, setSiteForm] = useState<LiveSiteSettings | null>(null);

  // Modals
  const [showPkgModal, setShowPkgModal] = useState(false);
  const [pkgForm, setPkgForm] = useState({
    id: '',
    name: '',
    slug: '',
    badge: '',
    teamSize: '',
    tagline: '',
    weeklyPrice: '0',
    monthlyPrice: '0',
    annualPrice: '0',
    currency: 'NGN',
    featuresText: '',
    isActive: true,
    sortOrder: '1'
  });

  const [showPayModal, setShowPayModal] = useState(false);
  const [payForm, setPayForm] = useState({
    companyId: '',
    companyName: '',
    tier: 'scale',
    billingCycle: 'monthly' as 'weekly' | 'monthly' | 'annual',
    amount: '',
    currency: 'NGN',
    status: 'Paid' as 'Paid' | 'Pending' | 'Failed' | 'Refunded',
    method: 'Bank Transfer',
    reference: ''
  });

  const [auditFilter, setAuditFilter] = useState<string>('ALL');
  const [testEmailTo, setTestEmailTo] = useState('');
  const [sendingTestEmail, setSendingTestEmail] = useState(false);
  const [smtpForm, setSmtpForm] = useState({
    host: 'smtp.postmarkapp.com',
    port: '587',
    user: '',
    pass: '',
    from: 'info@gopryce.com'
  });
  const [savingSmtp, setSavingSmtp] = useState(false);

  const showNotice = (msg: string, variant: 'success' | 'error' | 'info' = 'success') => {
    toast.notify(msg, variant);
  };

  const handleAdminLogout = () => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    if (token) {
      fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => {});
    }
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    toast.info('Admin session signed out.');
    navigate('/admin/login');
  };

  const authHeaders = useCallback(() => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY) || '';
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    };
  }, []);

  const loadAdminData = useCallback(async () => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    if (!token) {
      navigate('/admin/login', { replace: true });
      return;
    }
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.status === 401) {
        localStorage.removeItem(ADMIN_TOKEN_KEY);
        navigate('/admin/login', { replace: true });
        return;
      }
      const data = await res.json();
      if (data.success) {
        setDatabaseMode(data.database);
        setMetrics(data.metrics);
        setUsers(data.users || []);
        setPackages(data.packages || []);
        setPayments(data.payments || []);
        setAuditLogs(data.auditLogs || []);
        setSubmissions(data.submissions || []);
        setSiteForm(data.settings);
      }
    } catch {
      showNotice('Failed to sync with Admin API.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [navigate]);

  useEffect(() => {
    document.title = 'Super Admin Dashboard | Pryce Control Center';
    loadAdminData();
  }, [loadAdminData]);

  const handleUpdateUserSub = async (
    companyId: string,
    mode: 'activate' | 'extend_trial' | 'limit',
    tier?: 'growth' | 'scale' | 'enterprise'
  ) => {
    const res = await fetch(`/api/admin/users/${companyId}/subscription`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ mode, tier, billingCycle: 'monthly', trialDays: 7 })
    });
    if (res.ok) {
      showNotice('Company subscription & access updated.');
      loadAdminData();
    } else {
      showNotice('Failed to update subscription.');
    }
  };

  const handleDeleteUser = async (companyId: string, name: string) => {
    if (!window.confirm(`Delete company account "${name}" permanently?`)) return;
    const res = await fetch(`/api/admin/users/${companyId}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    if (res.ok) {
      showNotice(`Deleted ${name}.`);
      loadAdminData();
    }
  };

  const openEditPackage = (pkg?: LivePackage) => {
    if (pkg) {
      setPkgForm({
        id: pkg.id,
        name: pkg.name,
        slug: pkg.slug,
        badge: pkg.badge || '',
        teamSize: pkg.teamSize,
        tagline: pkg.tagline,
        weeklyPrice: String(pkg.weeklyPrice || 0),
        monthlyPrice: String(pkg.monthlyPrice || 0),
        annualPrice: String(pkg.annualPrice || 0),
        currency: pkg.currency || 'NGN',
        featuresText: (pkg.features || []).join('\n'),
        isActive: pkg.isActive,
        sortOrder: String(pkg.sortOrder || 0)
      });
    } else {
      setPkgForm({
        id: '',
        name: '',
        slug: '',
        badge: '',
        teamSize: '1 to 10 Marketers',
        tagline: '',
        weeklyPrice: '0',
        monthlyPrice: '0',
        annualPrice: '0',
        currency: liveSettings.defaultCurrency || 'NGN',
        featuresText: '',
        isActive: true,
        sortOrder: String(packages.length + 1)
      });
    }
    setShowPkgModal(true);
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/packages', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        id: pkgForm.id || undefined,
        name: pkgForm.name,
        slug: pkgForm.slug || undefined,
        badge: pkgForm.badge || undefined,
        teamSize: pkgForm.teamSize,
        tagline: pkgForm.tagline,
        weeklyPrice: Number(pkgForm.weeklyPrice) || 0,
        monthlyPrice: Number(pkgForm.monthlyPrice) || 0,
        annualPrice: Number(pkgForm.annualPrice) || 0,
        currency: pkgForm.currency,
        features: pkgForm.featuresText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        isActive: pkgForm.isActive,
        sortOrder: Number(pkgForm.sortOrder) || 0
      })
    });
    if (res.ok) {
      setShowPkgModal(false);
      showNotice('Subscription package saved.');
      await loadAdminData();
      await refreshSiteConfig();
    } else {
      showNotice('Could not save package.');
    }
  };

  const handleDeletePackage = async (id: string) => {
    if (!window.confirm('Delete this subscription package?')) return;
    const res = await fetch(`/api/admin/packages/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    if (res.ok) {
      showNotice('Package deleted.');
      await loadAdminData();
      await refreshSiteConfig();
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/payments', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        ...payForm,
        companyId: payForm.companyId || null,
        amount: Number(payForm.amount) || 0
      })
    });
    if (res.ok) {
      setShowPayModal(false);
      setPayForm({
        companyId: '',
        companyName: '',
        tier: 'scale',
        billingCycle: 'monthly',
        amount: '',
        currency: liveSettings.defaultCurrency || 'NGN',
        status: 'Paid',
        method: 'Bank Transfer',
        reference: ''
      });
      showNotice('Payment recorded in database.');
      loadAdminData();
    } else {
      showNotice('Could not record payment.');
    }
  };

  const handlePaymentStatusChange = async (id: string, status: PaymentRow['status']) => {
    const res = await fetch(`/api/admin/payments/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status })
    });
    if (res.ok) {
      showNotice(`Payment marked as ${status}.`);
      loadAdminData();
    }
  };

  const handleSaveSmtp = async () => {
    setSavingSmtp(true);
    try {
      const res = await fetch('/api/admin/smtp', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ ...smtpForm, port: Number(smtpForm.port) || 587 })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showNotice(data.message || 'SMTP settings saved!', data.verified ? 'success' : 'info');
      } else {
        showNotice(data.message || 'Failed to save SMTP settings.', 'error');
      }
    } catch {
      showNotice('Could not reach SMTP config endpoint.', 'error');
    } finally {
      setSavingSmtp(false);
    }
  };

  const handleSendTestEmail = async () => {
    setSendingTestEmail(true);
    try {
      const res = await fetch('/api/admin/test-email', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ to: testEmailTo || undefined })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showNotice(data.message || 'Test email sent via Postmark SMTP!', 'success');
      } else {
        showNotice(data.message || 'SMTP test failed.', 'error');
      }
    } catch {
      showNotice('Could not reach SMTP test endpoint.', 'error');
    } finally {
      setSendingTestEmail(false);
    }
  };

  const handleSaveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteForm) return;
    const res = await fetch('/api/admin/site-settings', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(siteForm)
    });
    if (res.ok) {
      showNotice('Live website contents & logo updated!');
      await loadAdminData();
      await refreshSiteConfig();
    } else {
      showNotice('Failed to save site settings.');
    }
  };

  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !siteForm) return;
    if (file.size > 2 * 1024 * 1024) {
      showNotice('Please choose a logo image under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSiteForm({ ...siteForm, logoUrl: reader.result });
        showNotice('Logo loaded into preview — click Save Live Site Changes to publish.');
      }
    };
    reader.readAsDataURL(file);
  };

  const loginEvents = useMemo(
    () => auditLogs.filter((l) => l.action.includes('LOGIN') || l.action === 'COMPANY_REGISTERED'),
    [auditLogs]
  );

  const filteredAuditLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter((l) => {
      const matchesCat =
        auditFilter === 'ALL' || l.action.toUpperCase().includes(auditFilter);
      const matchesQ =
        !q ||
        l.actorEmail.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.target.toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [auditLogs, auditFilter, search]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.companyName.toLowerCase().includes(q) ||
        u.contactName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
    );
  }, [users, search]);

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-white flex flex-col items-center justify-center space-y-4">
        <AnimatedLogo subtitle="Super Admin Portal" variant="dashboard" />
        <p className="text-xs font-semibold text-slate-400">Loading administrative data...</p>
      </div>
    );
  }

  const SidebarInner = (
    <div className="flex flex-col justify-between h-full relative z-10">
      <div>
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            if (activeTab === 'packages') openEditPackage();
            else setShowPayModal(true);
          }}
          className="w-full bg-white hover:bg-blue-50 text-pryce-navy font-bold text-xs sm:text-sm py-3 px-4 rounded-full shadow-lg mb-6 flex items-center justify-center space-x-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>{activeTab === 'packages' ? 'New Package' : 'Record Payment'}</span>
        </button>

        <nav className="space-y-1">
          {ADMIN_NAV.map((item) => {
            const active = activeTab === item.id;
            return (
              <Link
                key={item.id}
                to={getAdminTabPath(item.id)}
                onClick={() => setMobileMenuOpen(false)}
                className={`relative w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                  active ? 'text-white font-bold' : 'text-blue-100/85 hover:text-white hover:bg-white/10'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="adminSidebarActive"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 bg-white/20 rounded-xl border border-white/15"
                  />
                )}
                <span className="relative z-10 flex items-center space-x-3">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* System Status Footer */}
      <div className="pt-5 mt-6 border-t border-white/15 space-y-3 text-xs">
        <div className="flex items-center justify-between text-blue-100">
          <span className="flex items-center space-x-1.5">
            <Database className="w-3.5 h-3.5 text-pryce-cyan" />
            <span>Database</span>
          </span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
              databaseMode === 'postgresql'
                ? 'bg-emerald-400/20 text-emerald-200'
                : 'bg-amber-400/20 text-amber-200'
            }`}
          >
            {databaseMode}
          </span>
        </div>

        <div className="flex items-center justify-between pt-1">
          <Link to="/" className="text-[11px] font-semibold text-blue-100 hover:text-white">
            View Live Site
          </Link>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="inline-flex items-center space-x-1 text-[11px] font-bold text-white hover:text-cyan-200"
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
      {/* Fixed Top Bar (Desktop & Mobile) */}
      <header className="fixed top-0 left-0 right-0 h-16 sm:h-20 px-4 sm:px-6 lg:px-8 bg-white/95 backdrop-blur-md border-b border-slate-100 flex items-center justify-between gap-4 z-40">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link to="/admin">
            <AnimatedLogo subtitle="Super Admin Control Center" size="sm" variant="dashboard" />
          </Link>
        </div>

        <div className="hidden md:flex flex-1 max-w-md mx-4">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search companies, emails, audit logs..."
              className="w-full bg-[#f1f5f9] focus:bg-white border border-transparent focus:border-[#2563eb]/40 rounded-full pl-11 pr-4 py-2.5 text-sm text-slate-700 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            type="button"
            onClick={loadAdminData}
            className="inline-flex items-center space-x-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-full transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-pryce-navy to-[#2563eb] text-white font-bold text-xs flex items-center justify-center shadow-md">
            SA
          </div>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="inline-flex items-center space-x-1.5 text-xs font-bold bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-700 px-3 py-2 rounded-full transition-colors"
            title="Sign out of Admin Portal"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex w-full relative pt-16 sm:pt-20">
        {/* Desktop Curved Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 xl:w-72 shrink-0 bg-gradient-to-b from-pryce-deep via-pryce-navy to-[#1d4ed8] text-white rounded-tr-[2.25rem] p-6 shadow-xl relative overflow-hidden">
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-pryce-cyan/15 blur-3xl pointer-events-none" />
          {SidebarInner}
        </aside>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex">
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                className="w-72 max-w-[85vw] bg-gradient-to-b from-pryce-deep via-pryce-navy to-[#1d4ed8] text-white p-6 flex flex-col h-full shadow-2xl"
              >
                <div className="flex items-center justify-between mb-5">
                  <span className="font-bold text-sm">Super Admin</span>
                  <button onClick={() => setMobileMenuOpen(false)} className="p-1.5 rounded-lg bg-white/15">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto">{SidebarInner}</div>
              </motion.div>
              <div className="flex-1 bg-slate-900/40" onClick={() => setMobileMenuOpen(false)} />
            </div>
          )}
        </AnimatePresence>

        {/* Main Admin Canvas */}
        <main className="flex-1 min-w-0 px-4 sm:px-8 lg:px-10 py-6 sm:py-8 space-y-6">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Companies', value: String(metrics.totalCompanies), sub: `${metrics.activeTrials} in 7-day trial`, icon: <Users className="w-4 h-4 text-[#2563eb]" />, bg: 'bg-blue-50' },
              { label: 'Active Subscriptions', value: String(metrics.activeSubscriptions), sub: `${metrics.limitedAccounts} limited (2 mods)`, icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />, bg: 'bg-emerald-50' },
              { label: 'Total Revenue Paid', value: formatCurrency(metrics.totalRevenue), sub: `${formatCurrency(metrics.pendingRevenue)} pending`, icon: <DollarSign className="w-4 h-4 text-indigo-600" />, bg: 'bg-indigo-50' },
              { label: 'Platform Inquiries', value: String(metrics.totalSubmissions), sub: `${packages.length} active packages`, icon: <Activity className="w-4 h-4 text-amber-600" />, bg: 'bg-amber-50' }
            ].map((k) => (
              <div key={k.label} className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/70 shadow-xs flex items-start justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{k.label}</div>
                  <div className="text-2xl font-black font-display text-pryce-navy mt-1">{k.value}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{k.sub}</div>
                </div>
                <div className={`w-10 h-10 rounded-xl ${k.bg} flex items-center justify-center shrink-0`}>{k.icon}</div>
              </div>
            ))}
          </div>

          {/* TAB 1: OVERVIEW & ACTIVITIES */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-7 bg-white rounded-3xl border border-slate-200/70 p-6 shadow-soft space-y-4">
                <h2 className="text-lg font-black font-display text-pryce-navy">Recent Platform Activities &amp; Inquiries</h2>
                {submissions.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No platform inquiries or activities recorded yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 text-xs sm:text-sm">
                    {submissions.slice(0, 12).map((s) => (
                      <div key={s.id} className="py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-800 truncate">
                            {s.companyName || s.fullName || s.email || s.type}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {s.email || s.workEmail || ''} {s.tier ? `· Tier: ${s.tier}` : ''} {s.service ? `· ${s.service}` : ''}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-blue-50 text-[#1d4ed8]">
                            {s.type}
                          </span>
                          <div className="text-[10px] text-slate-400 mt-1">
                            {new Date(s.timestamp).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="xl:col-span-5 bg-white rounded-3xl border border-slate-200/70 p-6 shadow-soft space-y-4">
                <h2 className="text-lg font-black font-display text-pryce-navy">Latest Security &amp; Audit Feed</h2>
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No audit events recorded yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 text-xs">
                    {auditLogs.slice(0, 10).map((log) => (
                      <div key={log.id} className="py-2.5 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-bold text-pryce-navy">{log.action}</div>
                          <div className="text-slate-500 truncate">{log.actorEmail} → {log.target}</div>
                        </div>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {new Date(log.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2 & 3: USERS & SUBSCRIPTIONS */}
          {(activeTab === 'users' || activeTab === 'subscriptions') && (
            <div className="bg-white rounded-3xl border border-slate-200/70 p-6 shadow-soft space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-black font-display text-pryce-navy">
                    {activeTab === 'users' ? 'Registered Companies & Users' : 'Subscription & Trial Management'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Activate subscriptions, extend 7-day trials, or restrict expired accounts to 2 modules.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                {filteredUsers.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">No companies registered yet.</p>
                ) : (
                  <table className="w-full text-left border-collapse min-w-[780px] text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="py-3 px-3">Company &amp; Contact</th>
                        <th className="py-3 px-3">Status &amp; Modules</th>
                        <th className="py-3 px-3">Plan / Trial</th>
                        <th className="py-3 px-3">Workspace Usage</th>
                        <th className="py-3 px-3 text-right">Admin Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-[#eef4ff]/60 transition-colors">
                          <td className="py-3.5 px-3">
                            <div className="font-bold text-pryce-navy">{u.companyName}</div>
                            <div className="text-xs text-slate-500">{u.contactName} · {u.email}</div>
                          </td>
                          <td className="py-3.5 px-3">
                            <span
                              className={`inline-flex items-center space-x-1 text-[11px] font-bold px-2.5 py-1 rounded-full ${
                                u.access.effectiveStatus === 'active'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : u.access.effectiveStatus === 'trial'
                                  ? 'bg-blue-50 text-[#1d4ed8]'
                                  : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {u.access.effectiveStatus === 'limited' ? (
                                <Lock className="w-3 h-3" />
                              ) : (
                                <Clock className="w-3 h-3" />
                              )}
                              <span>
                                {u.access.effectiveStatus.toUpperCase()} ({u.access.unlockedModules.length}/6)
                              </span>
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-xs text-slate-600">
                            {u.access.effectiveStatus === 'active'
                              ? `Pryce ${(u.subscriptionTier || 'scale').toUpperCase()} (${u.billingCycle || 'monthly'})`
                              : u.access.effectiveStatus === 'trial'
                              ? `${u.access.trialDaysRemaining} days left`
                              : 'Trial expired'}
                          </td>
                          <td className="py-3.5 px-3 text-xs text-slate-500">
                            {u.workspace.marketers.length} Mkt · {u.workspace.leads.length} Leads · {u.workspace.campaigns.length} Cmp
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              <button
                                onClick={() => handleUpdateUserSub(u.id, 'activate', 'scale')}
                                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
                              >
                                Activate Scale
                              </button>
                              <button
                                onClick={() => handleUpdateUserSub(u.id, 'extend_trial')}
                                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-blue-100 hover:bg-blue-200 text-[#1d4ed8]"
                              >
                                +7d Trial
                              </button>
                              <button
                                onClick={() => handleUpdateUserSub(u.id, 'limit')}
                                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800"
                              >
                                Limit (2)
                              </button>
                              <button
                                onClick={() => handleDeleteUser(u.id, u.companyName)}
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
                                title="Delete Company"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: PACKAGES & PRICING */}
          {activeTab === 'packages' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-black font-display text-pryce-navy">Subscription Packages</h2>
                  <p className="text-xs text-slate-500">Create, edit pricing, or toggle visibility of Pryce packages.</p>
                </div>
                <button
                  onClick={() => openEditPackage()}
                  className="inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-4 py-2.5 rounded-full shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Package</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {packages.map((pkg) => (
                  <div key={pkg.id} className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[11px] font-bold uppercase text-[#2563eb]">{pkg.teamSize}</span>
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            pkg.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {pkg.isActive ? 'Active' : 'Hidden'}
                        </span>
                      </div>
                      <h3 className="text-xl font-black font-display text-pryce-navy">{pkg.name}</h3>
                      <p className="text-xs text-slate-500 mt-1">{pkg.tagline}</p>
                      <div className="mt-4 p-3 rounded-2xl bg-slate-50 text-xs space-y-1">
                        <div>
                          Weekly: <strong>{pkg.weeklyPrice > 0 ? formatCurrency(pkg.weeklyPrice, pkg.currency) : 'Not set'}</strong>
                        </div>
                        <div>
                          Monthly: <strong>{pkg.monthlyPrice > 0 ? formatCurrency(pkg.monthlyPrice, pkg.currency) : 'Not set'}</strong>
                        </div>
                        <div>
                          Yearly: <strong>{pkg.annualPrice > 0 ? formatCurrency(pkg.annualPrice, pkg.currency) : 'Not set'}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                      <button
                        onClick={() => openEditPackage(pkg)}
                        className="text-xs font-bold text-[#2563eb] hover:underline"
                      >
                        Edit Package
                      </button>
                      <button
                        onClick={() => handleDeletePackage(pkg.id)}
                        className="text-xs font-semibold text-rose-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: PAYMENTS & BILLING */}
          {activeTab === 'payments' && (
            <div className="bg-white rounded-3xl border border-slate-200/70 p-6 shadow-soft space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-black font-display text-pryce-navy">Payments &amp; Subscription Billing</h2>
                  <p className="text-xs text-slate-500">Track invoices, bank transfers, and self-service subscription activations.</p>
                </div>
                <button
                  onClick={() => setShowPayModal(true)}
                  className="inline-flex items-center space-x-1.5 bg-[#2563eb] text-white font-bold text-xs px-4 py-2.5 rounded-full"
                >
                  <Plus className="w-4 h-4" />
                  <span>Record Payment</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                {payments.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">No payments recorded yet.</p>
                ) : (
                  <table className="w-full text-left border-collapse min-w-[680px] text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="py-3 px-3">Reference</th>
                        <th className="py-3 px-3">Company</th>
                        <th className="py-3 px-3">Tier &amp; Cycle</th>
                        <th className="py-3 px-3">Amount</th>
                        <th className="py-3 px-3">Method</th>
                        <th className="py-3 px-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payments.map((p) => (
                        <tr key={p.id} className="hover:bg-[#eef4ff]/60">
                          <td className="py-3 px-3 font-mono text-xs text-[#2563eb]">{p.reference}</td>
                          <td className="py-3 px-3 font-bold text-pryce-navy">{p.companyName}</td>
                          <td className="py-3 px-3 text-slate-600 uppercase text-xs">
                            {p.tier} ({p.billingCycle})
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-800">
                            {p.currency} {p.amount.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-500">{p.method}</td>
                          <td className="py-3 px-3 text-right">
                            <select
                              value={p.status}
                              onChange={(e) =>
                                handlePaymentStatusChange(p.id, e.target.value as PaymentRow['status'])
                              }
                              className="text-xs font-bold border border-slate-200 rounded-lg px-2 py-1 bg-white"
                            >
                              <option value="Paid">Paid</option>
                              <option value="Pending">Pending</option>
                              <option value="Failed">Failed</option>
                              <option value="Refunded">Refunded</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: SITE CONTENTS & LOGO */}
          {activeTab === 'site-content' && siteForm && (
            <form
              onSubmit={handleSaveSiteSettings}
              className="bg-white rounded-3xl border border-slate-200/70 p-6 sm:p-8 shadow-soft space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-black font-display text-pryce-navy">Live Site Contents &amp; Brand Logo</h2>
                  <p className="text-xs text-slate-500">
                    Changes saved here update the live Pryce website and dashboard logo immediately.
                  </p>
                </div>
                <button
                  type="submit"
                  className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-full shadow-md"
                >
                  Save Live Site Changes
                </button>
              </div>

              {/* Logo Upload & Preview */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center gap-5">
                <div className="w-16 h-16 rounded-2xl bg-pryce-navy flex items-center justify-center shadow-md shrink-0 overflow-hidden p-2">
                  <img
                    src={siteForm.logoUrl || '/assets/favicon-128x128.png'}
                    alt="Live Logo Preview"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex-1 w-full space-y-2">
                  <div className="text-xs font-bold text-pryce-navy">Brand Logo (Upload File or Paste URL)</div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={siteForm.logoUrl}
                      onChange={(e) => setSiteForm({ ...siteForm, logoUrl: e.target.value })}
                      placeholder="/assets/favicon-128x128.png or https://..."
                      className="flex-1 px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl"
                    />
                    <label className="inline-flex items-center justify-center space-x-1.5 bg-pryce-navy hover:bg-pryce-dark text-white font-bold text-xs px-4 py-2 rounded-xl cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Logo</span>
                      <input type="file" accept="image/*" onChange={handleLogoFileUpload} className="hidden" />
                    </label>
                  </div>
                </div>
              </div>

              {/* Platform Default Currency Control */}
              <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-100 space-y-3">
                <div className="text-xs font-bold text-pryce-navy uppercase tracking-wider">
                  Platform Default Currency (Default: Nigerian Naira ₦)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Quick Preset</label>
                    <select
                      value={
                        CURRENCY_PRESETS.some((c) => c.code === siteForm.defaultCurrency)
                          ? siteForm.defaultCurrency
                          : 'CUSTOM'
                      }
                      onChange={(e) => {
                        const code = e.target.value;
                        if (code === 'CUSTOM') return;
                        setSiteForm({
                          ...siteForm,
                          defaultCurrency: code,
                          currencySymbol: getSymbolForCurrency(code)
                        });
                      }}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    >
                      {CURRENCY_PRESETS.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.name}
                        </option>
                      ))}
                      <option value="CUSTOM">Custom Currency...</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Currency Code</label>
                    <input
                      value={siteForm.defaultCurrency || 'NGN'}
                      onChange={(e) =>
                        setSiteForm({ ...siteForm, defaultCurrency: e.target.value.toUpperCase() })
                      }
                      placeholder="NGN, USD, GBP..."
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Currency Symbol</label>
                    <input
                      value={siteForm.currencySymbol || '₦'}
                      onChange={(e) => setSiteForm({ ...siteForm, currencySymbol: e.target.value })}
                      placeholder="₦, $, £, €..."
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Postmark SMTP Configuration & Test Panel */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="text-xs font-bold text-pryce-navy uppercase tracking-wider">
                  Postmark SMTP Email Settings &amp; Verification
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <input
                    value={smtpForm.host}
                    onChange={(e) => setSmtpForm({ ...smtpForm, host: e.target.value })}
                    placeholder="smtp.postmarkapp.com"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                  <input
                    value={smtpForm.port}
                    onChange={(e) => setSmtpForm({ ...smtpForm, port: e.target.value })}
                    placeholder="587"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                  <input
                    value={smtpForm.from}
                    onChange={(e) => setSmtpForm({ ...smtpForm, from: e.target.value })}
                    placeholder="Verified Sender Email (e.g. info@gopryce.com)"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                  <input
                    value={smtpForm.user}
                    onChange={(e) => setSmtpForm({ ...smtpForm, user: e.target.value })}
                    placeholder="SMTP User / Postmark Token"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                  <input
                    type="password"
                    value={smtpForm.pass}
                    onChange={(e) => setSmtpForm({ ...smtpForm, pass: e.target.value })}
                    placeholder="SMTP Password / Postmark Token"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                  <button
                    type="button"
                    disabled={savingSmtp}
                    onClick={handleSaveSmtp}
                    className="bg-pryce-navy hover:bg-pryce-dark text-white font-bold px-4 py-2 rounded-xl disabled:opacity-50"
                  >
                    {savingSmtp ? 'Saving & Verifying...' : 'Save & Verify SMTP'}
                  </button>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-200/70">
                  <input
                    type="email"
                    value={testEmailTo}
                    onChange={(e) => setTestEmailTo(e.target.value)}
                    placeholder="Recipient email (defaults to admin email)"
                    className="flex-1 px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl"
                  />
                  <button
                    type="button"
                    disabled={sendingTestEmail}
                    onClick={handleSendTestEmail}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 py-2 rounded-xl disabled:opacity-50 shrink-0"
                  >
                    {sendingTestEmail ? 'Sending...' : 'Send Test Email'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Company Legal Name</label>
                  <input
                    value={siteForm.companyName}
                    onChange={(e) => setSiteForm({ ...siteForm, companyName: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Short Brand Name (Navbar)</label>
                  <input
                    value={siteForm.shortName}
                    onChange={(e) => setSiteForm({ ...siteForm, shortName: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hero Headline Prefix</label>
                  <input
                    value={siteForm.heroHeadlinePrefix}
                    onChange={(e) => setSiteForm({ ...siteForm, heroHeadlinePrefix: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hero Headline Suffix</label>
                  <input
                    value={siteForm.heroHeadlineSuffix}
                    onChange={(e) => setSiteForm({ ...siteForm, heroHeadlineSuffix: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Hero Subheadline</label>
                  <textarea
                    rows={3}
                    value={siteForm.heroSubheadline}
                    onChange={(e) => setSiteForm({ ...siteForm, heroSubheadline: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Contact Phone</label>
                  <input
                    value={siteForm.contactPhone}
                    onChange={(e) => setSiteForm({ ...siteForm, contactPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Contact Email</label>
                  <input
                    value={siteForm.contactEmail}
                    onChange={(e) => setSiteForm({ ...siteForm, contactEmail: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Footer Tagline</label>
                  <textarea
                    rows={2}
                    value={siteForm.footerTagline}
                    onChange={(e) => setSiteForm({ ...siteForm, footerTagline: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            </form>
          )}

          {/* TAB: SHOTORA AI PARTNER API */}
          {activeTab === 'shotora-ai' && <AdminShotoraPanel />}

          {/* TAB: PARTNER GATEWAY, STRATEGIST DESK & COMPLIANCE */}
          {activeTab === 'gateway' && <AdminGatewayHub />}

          {/* TAB 7: USER LOGINS */}
          {activeTab === 'logins' && (
            <div className="bg-white rounded-3xl border border-slate-200/70 p-6 shadow-soft space-y-4">
              <h2 className="text-lg font-black font-display text-pryce-navy">User &amp; Admin Login Activity</h2>
              <div className="overflow-x-auto">
                {loginEvents.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">No login events recorded yet.</p>
                ) : (
                  <table className="w-full text-left border-collapse min-w-[620px] text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="py-3 px-3">Timestamp</th>
                        <th className="py-3 px-3">Account Email</th>
                        <th className="py-3 px-3">Event</th>
                        <th className="py-3 px-3">Target</th>
                        <th className="py-3 px-3 text-right">IP Address</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {loginEvents.map((ev) => (
                        <tr key={ev.id} className="hover:bg-[#eef4ff]/60">
                          <td className="py-3 px-3 text-xs text-slate-500">
                            {new Date(ev.createdAt).toLocaleString()}
                          </td>
                          <td className="py-3 px-3 font-bold text-pryce-navy">{ev.actorEmail}</td>
                          <td className="py-3 px-3">
                            <span
                              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                                ev.action.includes('FAILED')
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {ev.action}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-slate-600">{ev.target}</td>
                          <td className="py-3 px-3 text-right font-mono text-xs text-slate-500">
                            {ev.ipAddress || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 8: AUDIT LOGS */}
          {activeTab === 'audit-logs' && (
            <div className="bg-white rounded-3xl border border-slate-200/70 p-6 shadow-soft space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-black font-display text-pryce-navy">Complete Audit Trail</h2>
                <div className="flex flex-wrap gap-1.5">
                  {['ALL', 'LOGIN', 'SUBSCRIPTION', 'PAYMENT', 'PACKAGE', 'SITE'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setAuditFilter(f)}
                      className={`text-[11px] font-bold px-3 py-1 rounded-full transition-colors ${
                        auditFilter === f
                          ? 'bg-[#2563eb] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[680px] text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="py-3 px-3">Time</th>
                      <th className="py-3 px-3">Actor</th>
                      <th className="py-3 px-3">Action</th>
                      <th className="py-3 px-3">Target</th>
                      <th className="py-3 px-3">IP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAuditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-[#eef4ff]/60">
                        <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-pryce-navy">{log.actorEmail}</span>
                          <span className="ml-1.5 text-[10px] uppercase text-slate-400">({log.actorType})</span>
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-[#1d4ed8]">{log.action}</td>
                        <td className="py-3 px-3 text-slate-700">{log.target}</td>
                        <td className="py-3 px-3 font-mono text-slate-400">{log.ipAddress || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Package Modal */}
      {showPkgModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="bg-pryce-navy px-6 py-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">{pkgForm.id ? 'Edit Package' : 'Create Package'}</h3>
              <button onClick={() => setShowPkgModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSavePackage} className="p-6 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Package Name"
                  value={pkgForm.name}
                  onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })}
                  className="px-3 py-2 border border-slate-200 rounded-xl"
                />
                <input
                  placeholder="Team Size (e.g. 6-25 Marketers)"
                  value={pkgForm.teamSize}
                  onChange={(e) => setPkgForm({ ...pkgForm, teamSize: e.target.value })}
                  className="px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Weekly Price</label>
                  <input
                    type="number"
                    placeholder="Weekly"
                    value={pkgForm.weeklyPrice}
                    onChange={(e) => setPkgForm({ ...pkgForm, weeklyPrice: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Monthly Price</label>
                  <input
                    type="number"
                    placeholder="Monthly"
                    value={pkgForm.monthlyPrice}
                    onChange={(e) => setPkgForm({ ...pkgForm, monthlyPrice: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Yearly Price</label>
                  <input
                    type="number"
                    placeholder="Yearly"
                    value={pkgForm.annualPrice}
                    onChange={(e) => setPkgForm({ ...pkgForm, annualPrice: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Currency</label>
                  <input
                    value={pkgForm.currency}
                    onChange={(e) => setPkgForm({ ...pkgForm, currency: e.target.value.toUpperCase() })}
                    placeholder="NGN, USD..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white uppercase font-mono"
                  />
                </div>
              </div>
              <input
                placeholder="Tagline"
                value={pkgForm.tagline}
                onChange={(e) => setPkgForm({ ...pkgForm, tagline: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
              <textarea
                rows={4}
                placeholder="One feature per line..."
                value={pkgForm.featuresText}
                onChange={(e) => setPkgForm({ ...pkgForm, featuresText: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
              />
              <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={pkgForm.isActive}
                  onChange={(e) => setPkgForm({ ...pkgForm, isActive: e.target.checked })}
                />
                <span>Visible on Pricing Page</span>
              </label>
              <div className="flex justify-end space-x-2 pt-2">
                <button type="button" onClick={() => setShowPkgModal(false)} className="px-4 py-2 text-xs text-slate-600">
                  Cancel
                </button>
                <button type="submit" className="bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full">
                  Save Package
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {showPayModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-pryce-navy px-6 py-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">Record Subscription Payment</h3>
              <button onClick={() => setShowPayModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleRecordPayment} className="p-6 space-y-3 text-sm">
              <select
                value={payForm.companyId}
                onChange={(e) => {
                  const sel = users.find((u) => u.id === e.target.value);
                  setPayForm({
                    ...payForm,
                    companyId: e.target.value,
                    companyName: sel ? sel.companyName : payForm.companyName
                  });
                }}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
              >
                <option value="">Select Registered Company (Optional)</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.companyName} ({u.email})
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Company Name"
                value={payForm.companyName}
                onChange={(e) => setPayForm({ ...payForm, companyName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={payForm.tier}
                  onChange={(e) => setPayForm({ ...payForm, tier: e.target.value })}
                  className="px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="growth">Pryce Growth</option>
                  <option value="scale">Pryce Scale</option>
                  <option value="enterprise">Pryce Enterprise</option>
                </select>
                <select
                  value={payForm.billingCycle}
                  onChange={(e) => setPayForm({ ...payForm, billingCycle: e.target.value as 'weekly' | 'monthly' | 'annual' })}
                  className="px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="annual">Yearly</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  type="number"
                  placeholder="Amount"
                  value={payForm.amount}
                  onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                  className="px-3 py-2 border border-slate-200 rounded-xl"
                />
                <input
                  value={payForm.currency}
                  onChange={(e) => setPayForm({ ...payForm, currency: e.target.value.toUpperCase() })}
                  placeholder="NGN, USD..."
                  className="px-3 py-2 border border-slate-200 rounded-xl bg-white uppercase font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Method (Bank Transfer / Card)"
                  value={payForm.method}
                  onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}
                  className="px-3 py-2 border border-slate-200 rounded-xl"
                />
                <select
                  value={payForm.status}
                  onChange={(e) => setPayForm({ ...payForm, status: e.target.value as PaymentRow['status'] })}
                  className="px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="Paid">Paid (Auto-activates)</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button type="button" onClick={() => setShowPayModal(false)} className="px-4 py-2 text-xs text-slate-600">
                  Cancel
                </button>
                <button type="submit" className="bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full">
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
