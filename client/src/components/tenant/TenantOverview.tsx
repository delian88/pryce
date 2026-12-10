import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Wallet,
  Users,
  Megaphone,
  Share2,
  Activity,
  Boxes,
  ShoppingCart,
  MessageSquare,
  Bot,
  Trophy,
  CreditCard,
  Bell,
  ListChecks,
  AlertTriangle,
  Info
} from 'lucide-react';
import { tenantFetch } from '../../lib/tenantApi';
import { useSiteConfig } from '../../context/SiteConfigContext';

interface Overview {
  sales: { totalRevenue: number; salesCount: number; averageOrderValue: number; revenueSeries: { label: string; value: number }[] };
  leads: { total: number; pipelineValue: number; stages: { stage: string; count: number; value: number }[]; customers: number };
  campaigns: { active: number; total: number };
  social: {
    accounts: number;
    connected: number;
    totalFollowers: number;
    avgEngagement: number;
    platforms: { id: string; platform: string; handle: string; followers: number; engagement: number }[];
  };
  teamActivities: { id: string; marketer: string; activity: string; date: string }[];
  inventory: { valuation: number; allocatedValue: number; items: number; units: number; lowStock: number };
  orders: { pendingCount: number; pendingValue: number; total: number };
  enquiries: { open: number; total: number };
  ai: {
    totalEnquiries: number;
    aiHandled: number;
    humanHandled: number;
    aiSharePct: number;
    resolutionRatePct: number;
    avgResponseSec: number;
    phoneNumber: string;
    whatsappLine: string;
    webChatStatus: string;
  };
  marketerPerformance: {
    id: string;
    name: string;
    role: string;
    territory: string;
    kymStatus: string;
    leads: number;
    closedWon: number;
    conversionPct: number;
    revenue: number;
  }[];
  subscription: {
    status: string;
    tier: string | null;
    billingCycle: string | null;
    trialDaysRemaining: number;
    modulesUnlocked: number;
    modulesTotal: number;
    usage: Record<string, number>;
  };
  pendingTasks: { id: string; title: string; due: string; priority: string }[];
  notifications: { id: string; severity: 'info' | 'warning' | 'danger'; title: string; detail: string; link: string }[];
}

const Card: React.FC<{
  title: string;
  icon: React.ReactNode;
  to?: string;
  delay?: number;
  className?: string;
  children: React.ReactNode;
}> = ({ title, icon, to, delay = 0, className = '', children }) => (
  <motion.div
    initial={{ opacity: 0, y: 14 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.35, delay }}
    className={`bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 flex flex-col ${className}`}
  >
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center space-x-2.5">
        <span className="w-8 h-8 rounded-xl bg-blue-50 text-[#2563eb] flex items-center justify-center">{icon}</span>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">{title}</h3>
      </div>
      {to && (
        <Link to={to} className="text-[11px] font-bold text-[#2563eb] hover:underline">
          Manage
        </Link>
      )}
    </div>
    {children}
  </motion.div>
);

const Stat: React.FC<{ label: string; value: React.ReactNode; accent?: string }> = ({ label, value, accent = 'text-pryce-navy' }) => (
  <div>
    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</div>
    <div className={`text-lg sm:text-xl font-black font-display ${accent}`}>{value}</div>
  </div>
);

const Empty: React.FC<{ text: string }> = ({ text }) => <p className="text-xs text-slate-400 py-3">{text}</p>;

export const TenantOverview: React.FC = () => {
  const { formatCurrency } = useSiteConfig();
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    tenantFetch<{ overview: Overview }>('/overview').then((r) => {
      if (!alive) return;
      if (r.ok) setData(r.data.overview);
      else setError(r.data.message || 'Unable to load overview.');
    });
    return () => {
      alive = false;
    };
  }, []);

  if (error) return <div className="rounded-2xl bg-rose-50 text-rose-700 text-sm p-4">{error}</div>;
  if (!data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-44 rounded-3xl bg-slate-100 animate-pulse" />
        ))}
      </div>
    );
  }

  const maxRev = Math.max(1, ...data.sales.revenueSeries.map((s) => s.value));
  const maxStage = Math.max(1, ...data.leads.stages.map((s) => s.count));
  const sevIcon = (s: string) =>
    s === 'danger' ? <AlertTriangle className="w-4 h-4 text-rose-500" /> : s === 'warning' ? <AlertTriangle className="w-4 h-4 text-amber-500" /> : <Info className="w-4 h-4 text-[#2563eb]" />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <Card title="Revenue & Sales" icon={<Wallet className="w-4 h-4" />} to="/dashboard/sales" delay={0.02} className="xl:col-span-2">
          <div className="grid grid-cols-3 gap-3 mb-4">
            <Stat label="Total Revenue" value={formatCurrency(data.sales.totalRevenue)} accent="text-emerald-600" />
            <Stat label="Sales Count" value={data.sales.salesCount} />
            <Stat label="Avg. Sale" value={formatCurrency(Math.round(data.sales.averageOrderValue))} />
          </div>
          <div className="flex items-end gap-2 h-28">
            {data.sales.revenueSeries.map((s) => (
              <div key={s.label} className="flex-1 flex flex-col items-center justify-end h-full" title={formatCurrency(s.value)}>
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${Math.max(4, (s.value / maxRev) * 100)}%` }}
                  transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full rounded-t-lg bg-gradient-to-t from-[#2563eb] to-pryce-cyan opacity-90"
                />
                <span className="text-[10px] text-slate-400 mt-1">{s.label}</span>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-slate-400 mt-2">Recorded sales plus fulfilled orders, last 6 months.</p>
        </Card>

        <Card title="Subscription & Usage" icon={<CreditCard className="w-4 h-4" />} to="/dashboard/settings/billing" delay={0.05}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-black font-display text-pryce-navy uppercase">
              {data.subscription.status === 'active' ? data.subscription.tier || 'Active' : data.subscription.status === 'trial' ? 'Free Trial' : 'Limited'}
            </span>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-[#1d4ed8]">
              {data.subscription.status === 'active' ? data.subscription.billingCycle || 'monthly' : `${data.subscription.trialDaysRemaining}d left`}
            </span>
          </div>
          <div className="space-y-1.5 text-xs text-slate-600">
            <div className="flex justify-between"><span>Modules unlocked</span><strong>{data.subscription.modulesUnlocked}/{data.subscription.modulesTotal}</strong></div>
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-[#2563eb] rounded-full" style={{ width: `${(data.subscription.modulesUnlocked / data.subscription.modulesTotal) * 100}%` }} />
            </div>
            {[
              ['Marketers', 'marketers'],
              ['Leads', 'leads'],
              ['Campaigns', 'campaigns'],
              ['Stock items', 'inventoryItems'],
              ['Employees', 'employees'],
              ['Branches', 'branches']
            ].map(([label, key]) => (
              <div key={key} className="flex justify-between"><span>{label}</span><strong>{data.subscription.usage[key] ?? 0}</strong></div>
            ))}
          </div>
        </Card>

        <Card title="Leads & Customers" icon={<Users className="w-4 h-4" />} to="/dashboard/crm-erp" delay={0.08}>
          <div className="grid grid-cols-3 gap-3 mb-3">
            <Stat label="Leads" value={data.leads.total} accent="text-[#2563eb]" />
            <Stat label="Customers" value={data.leads.customers} accent="text-emerald-600" />
            <Stat label="Pipeline" value={formatCurrency(data.leads.pipelineValue)} />
          </div>
          <div className="space-y-1.5">
            {data.leads.stages.map((s) => (
              <div key={s.stage} className="flex items-center gap-2 text-[11px]">
                <span className="w-20 text-slate-500 shrink-0">{s.stage}</span>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${(s.count / maxStage) * 100}%` }} transition={{ duration: 0.6 }} className="h-full bg-[#2563eb] rounded-full" />
                </div>
                <span className="w-6 text-right font-bold text-slate-700">{s.count}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Marketing Campaigns" icon={<Megaphone className="w-4 h-4" />} to="/dashboard/marketing-tools" delay={0.11}>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Active" value={data.campaigns.active} accent="text-indigo-600" />
            <Stat label="Total" value={data.campaigns.total} />
          </div>
          {data.campaigns.total === 0 && <Empty text="No campaigns launched yet." />}
        </Card>

        <Card title="Social Media Performance" icon={<Share2 className="w-4 h-4" />} to="/dashboard/settings/social" delay={0.14}>
          <div className="grid grid-cols-3 gap-3 mb-2">
            <Stat label="Accounts" value={data.social.accounts} />
            <Stat label="Followers" value={data.social.totalFollowers.toLocaleString()} accent="text-[#2563eb]" />
            <Stat label="Engagement" value={`${data.social.avgEngagement.toFixed(1)}%`} accent="text-emerald-600" />
          </div>
          {data.social.platforms.length === 0 ? (
            <Empty text="Connect social accounts in Business Settings." />
          ) : (
            <ul className="space-y-1 text-xs">
              {data.social.platforms.slice(0, 4).map((p) => (
                <li key={p.id} className="flex justify-between text-slate-600">
                  <span>{p.platform} {p.handle && <span className="text-slate-400">{p.handle}</span>}</span>
                  <strong>{p.followers.toLocaleString()}</strong>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Marketing Team Activities" icon={<Activity className="w-4 h-4" />} to="/dashboard/tasks" delay={0.17}>
          {data.teamActivities.length === 0 ? (
            <Empty text="No team activity logged yet." />
          ) : (
            <ul className="space-y-2 text-xs">
              {data.teamActivities.slice(0, 5).map((a) => (
                <li key={a.id} className="flex justify-between gap-2">
                  <span className="text-slate-700 truncate"><strong>{a.marketer || 'Team'}</strong> — {a.activity}</span>
                  <span className="text-slate-400 shrink-0">{a.date}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Inventory Valuation" icon={<Boxes className="w-4 h-4" />} to="/dashboard/inventory-movement" delay={0.2}>
          <Stat label="Stock value" value={formatCurrency(data.inventory.valuation)} accent="text-amber-600" />
          <div className="grid grid-cols-3 gap-2 mt-3 text-xs text-slate-600">
            <div><div className="text-[10px] text-slate-400">Items</div><strong>{data.inventory.items}</strong></div>
            <div><div className="text-[10px] text-slate-400">Units</div><strong>{data.inventory.units.toLocaleString()}</strong></div>
            <div><div className="text-[10px] text-slate-400">Low stock</div><strong className={data.inventory.lowStock ? 'text-rose-600' : ''}>{data.inventory.lowStock}</strong></div>
          </div>
        </Card>

        <Card title="Pending Orders" icon={<ShoppingCart className="w-4 h-4" />} to="/dashboard/sales" delay={0.23}>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Pending" value={data.orders.pendingCount} accent="text-amber-600" />
            <Stat label="Value" value={formatCurrency(data.orders.pendingValue)} />
          </div>
          <p className="text-[11px] text-slate-400 mt-2">{data.orders.total} order(s) in total.</p>
        </Card>

        <Card title="Customer Enquiries" icon={<MessageSquare className="w-4 h-4" />} to="/dashboard/enquiries" delay={0.26}>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Open" value={data.enquiries.open} accent="text-rose-600" />
            <Stat label="Total" value={data.enquiries.total} />
          </div>
        </Card>

        <Card title="AI Customer Service" icon={<Bot className="w-4 h-4" />} to="/dashboard/shotora-ai" delay={0.29}>
          <div className="grid grid-cols-3 gap-3">
            <Stat label="AI share" value={`${data.ai.aiSharePct}%`} accent="text-[#2563eb]" />
            <Stat label="Resolved" value={`${data.ai.resolutionRatePct}%`} accent="text-emerald-600" />
            <Stat label="Avg reply" value={`${data.ai.avgResponseSec}s`} />
          </div>
          <ul className="mt-3 space-y-1 text-[11px] text-slate-500">
            <li>Phone: <strong className="text-slate-700">{data.ai.phoneNumber}</strong></li>
            <li>WhatsApp: <strong className="text-slate-700">{data.ai.whatsappLine}</strong></li>
            <li>Web chat: <strong className="text-slate-700">{data.ai.webChatStatus}</strong></li>
          </ul>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card title="Marketer Performance" icon={<Trophy className="w-4 h-4" />} to="/dashboard/recruitment-kym" delay={0.3} className="xl:col-span-2">
          {data.marketerPerformance.length === 0 ? (
            <Empty text="Add marketers to see performance rankings." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[460px]">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <th className="py-2 pr-2">Marketer</th>
                    <th className="py-2 pr-2">Leads</th>
                    <th className="py-2 pr-2">Won</th>
                    <th className="py-2 pr-2">Conv.</th>
                    <th className="py-2 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.marketerPerformance.slice(0, 6).map((m, i) => (
                    <tr key={m.id}>
                      <td className="py-2 pr-2 font-semibold text-slate-800">{i + 1}. {m.name}<div className="text-[10px] font-normal text-slate-400">{m.territory}</div></td>
                      <td className="py-2 pr-2">{m.leads}</td>
                      <td className="py-2 pr-2">{m.closedWon}</td>
                      <td className="py-2 pr-2">{m.conversionPct}%</td>
                      <td className="py-2 text-right font-bold text-slate-800">{formatCurrency(m.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card title="Notifications" icon={<Bell className="w-4 h-4" />} delay={0.32}>
            {data.notifications.length === 0 ? (
              <Empty text="You're all caught up." />
            ) : (
              <ul className="space-y-2.5">
                {data.notifications.slice(0, 6).map((n) => (
                  <li key={n.id}>
                    <Link to={n.link} className="flex items-start space-x-2 group">
                      <span className="mt-0.5 shrink-0">{sevIcon(n.severity)}</span>
                      <span className="text-xs">
                        <span className="font-bold text-slate-800 group-hover:text-[#2563eb]">{n.title}</span>
                        <span className="block text-slate-500">{n.detail}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Pending Tasks" icon={<ListChecks className="w-4 h-4" />} to="/dashboard/tasks" delay={0.35}>
            {data.pendingTasks.length === 0 ? (
              <Empty text="No pending tasks." />
            ) : (
              <ul className="space-y-2 text-xs">
                {data.pendingTasks.slice(0, 5).map((t) => (
                  <li key={t.id} className="flex justify-between gap-2">
                    <span className="text-slate-700 truncate">{t.title}</span>
                    <span className="text-slate-400 shrink-0">{t.due || t.priority}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
