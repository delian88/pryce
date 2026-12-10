import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Megaphone,
  TrendingUp,
  Wallet,
  Users,
  Calendar,
  CheckCircle2,
  XCircle,
  PauseCircle,
  PlayCircle,
  Send,
  FileBarChart2,
  Download,
  Printer,
  Pencil,
  Trash2,
  X,
  Target,
  BarChart3
} from 'lucide-react';
import { tenantFetch, useTenantRecords, TenantRecordRow } from '../../lib/tenantApi';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export type CampaignStatus = 'Draft' | 'Pending Approval' | 'Active' | 'Paused' | 'Completed';

const STATUSES: CampaignStatus[] = ['Draft', 'Pending Approval', 'Active', 'Paused', 'Completed'];

const OBJECTIVES = [
  'Lead Generation',
  'Brand Awareness',
  'Product Launch',
  'Sales Conversion',
  'Customer Retention',
  'Market Expansion'
];

const CHANNELS = [
  'Omnichannel',
  'AI Digital Engine',
  'Email Engine',
  'AI Social Media',
  'E-Brochure',
  'E-Flyer',
  'Field Activation'
];

const STATUS_STYLE: Record<CampaignStatus, string> = {
  Draft: 'bg-slate-100 text-slate-700',
  'Pending Approval': 'bg-amber-50 text-amber-700 border border-amber-200',
  Active: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  Paused: 'bg-sky-50 text-sky-700 border border-sky-200',
  Completed: 'bg-indigo-50 text-indigo-700 border border-indigo-200'
};

interface CampaignFormState {
  name: string;
  objective: string;
  description: string;
  channel: string;
  targetAudience: string;
  targetRegion: string;
  budget: string;
  spend: string;
  startDate: string;
  endDate: string;
  assignedMarketers: string[];
  status: CampaignStatus;
  impressions: string;
  clicks: string;
  leads: string;
  conversions: string;
  revenue: string;
  approvalNote: string;
}

const emptyForm = (): CampaignFormState => {
  const today = new Date().toISOString().slice(0, 10);
  const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return {
    name: '',
    objective: 'Lead Generation',
    description: '',
    channel: 'Omnichannel',
    targetAudience: '',
    targetRegion: '',
    budget: '',
    spend: '0',
    startDate: today,
    endDate: nextMonth,
    assignedMarketers: [],
    status: 'Draft',
    impressions: '0',
    clicks: '0',
    leads: '0',
    conversions: '0',
    revenue: '0',
    approvalNote: ''
  };
};

interface Props {
  marketers: string[];
  searchQuery?: string;
}

const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const computeMetrics = (d: Record<string, any>) => {
  const budget = num(d.budget);
  const spend = num(d.spend);
  const impressions = num(d.impressions);
  const clicks = num(d.clicks);
  const leads = num(d.leads);
  const conversions = num(d.conversions);
  const revenue = num(d.revenue);
  const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
  const convRate = leads > 0 ? (conversions / leads) * 100 : 0;
  const cpl = leads > 0 ? spend / leads : 0;
  const roi = spend > 0 ? ((revenue - spend) / spend) * 100 : 0;
  const roas = spend > 0 ? revenue / spend : 0;
  const budgetPct = budget > 0 ? Math.min(100, Math.round((spend / budget) * 100)) : 0;
  return { budget, spend, impressions, clicks, leads, conversions, revenue, ctr, convRate, cpl, roi, roas, budgetPct };
};

export const CampaignHub: React.FC<Props> = ({ marketers, searchQuery = '' }) => {
  const { formatCurrency } = useSiteConfig();
  const { company, employee } = useAuth();
  const toast = useToast();
  const { records, loading, reload } = useTenantRecords('campaign');

  const [statusFilter, setStatusFilter] = useState<'All' | CampaignStatus>('All');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CampaignFormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [reportRow, setReportRow] = useState<TenantRecordRow | null>(null);

  const actorEmail = employee?.email || company?.email || 'Owner';

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      const st = (r.data.status || 'Draft') as CampaignStatus;
      if (statusFilter !== 'All' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        String(r.data.name || '').toLowerCase().includes(q) ||
        String(r.data.objective || '').toLowerCase().includes(q) ||
        String(r.data.targetAudience || '').toLowerCase().includes(q) ||
        String(r.data.channel || '').toLowerCase().includes(q)
      );
    });
  }, [records, statusFilter, searchQuery]);

  const totals = useMemo(() => {
    let budget = 0;
    let spend = 0;
    let leads = 0;
    let conversions = 0;
    let revenue = 0;
    let active = 0;
    let pending = 0;
    records.forEach((r) => {
      const m = computeMetrics(r.data);
      budget += m.budget;
      spend += m.spend;
      leads += m.leads;
      conversions += m.conversions;
      revenue += m.revenue;
      if (r.data.status === 'Active') active += 1;
      if (r.data.status === 'Pending Approval') pending += 1;
    });
    const roi = spend > 0 ? ((revenue - spend) / spend) * 100 : 0;
    const roas = spend > 0 ? revenue / spend : 0;
    const utilPct = budget > 0 ? Math.min(100, Math.round((spend / budget) * 100)) : 0;
    return { budget, spend, leads, conversions, revenue, active, pending, roi, roas, utilPct };
  }, [records]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setShowModal(true);
  };

  const openEdit = (row: TenantRecordRow) => {
    const d = row.data || {};
    setEditingId(row.id);
    setForm({
      name: String(d.name || ''),
      objective: String(d.objective || 'Lead Generation'),
      description: String(d.description || ''),
      channel: String(d.channel || 'Omnichannel'),
      targetAudience: String(d.targetAudience || ''),
      targetRegion: String(d.targetRegion || ''),
      budget: String(d.budget ?? ''),
      spend: String(d.spend ?? '0'),
      startDate: String(d.startDate || ''),
      endDate: String(d.endDate || ''),
      assignedMarketers: Array.isArray(d.assignedMarketers) ? d.assignedMarketers : [],
      status: (STATUSES.includes(d.status) ? d.status : 'Draft') as CampaignStatus,
      impressions: String(d.impressions ?? '0'),
      clicks: String(d.clicks ?? '0'),
      leads: String(d.leads ?? '0'),
      conversions: String(d.conversions ?? '0'),
      revenue: String(d.revenue ?? '0'),
      approvalNote: String(d.approvalNote || '')
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload: Record<string, any> = {
      name: form.name.trim(),
      objective: form.objective,
      description: form.description.trim(),
      channel: form.channel,
      targetAudience: form.targetAudience.trim(),
      targetRegion: form.targetRegion.trim(),
      budget: num(form.budget),
      spend: num(form.spend),
      startDate: form.startDate,
      endDate: form.endDate,
      assignedMarketers: form.assignedMarketers,
      status: form.status,
      impressions: num(form.impressions),
      clicks: num(form.clicks),
      leads: num(form.leads),
      conversions: num(form.conversions),
      revenue: num(form.revenue),
      approvalNote: form.approvalNote.trim()
    };
    const r = await tenantFetch(editingId ? `/records/campaign/${editingId}` : '/records/campaign', {
      method: editingId ? 'PUT' : 'POST',
      body: payload
    });
    setSaving(false);
    if (r.ok) {
      toast.success(editingId ? 'Campaign updated.' : 'Marketing campaign created.');
      setShowModal(false);
      await reload();
    } else {
      toast.error(r.data.message || 'Unable to save campaign.');
    }
  };

  const transitionStatus = async (row: TenantRecordRow, nextStatus: CampaignStatus, note?: string) => {
    const patch: Record<string, any> = {
      ...row.data,
      status: nextStatus
    };
    if (nextStatus === 'Active' && row.data.status === 'Pending Approval') {
      patch.approvedBy = actorEmail;
      patch.approvedAt = new Date().toISOString();
      if (note) patch.approvalNote = note;
    } else if (note) {
      patch.approvalNote = note;
    }
    const r = await tenantFetch(`/records/campaign/${row.id}`, {
      method: 'PUT',
      body: patch
    });
    if (r.ok) {
      toast.success(`Campaign status updated to ${nextStatus}.`);
      await reload();
      if (reportRow?.id === row.id) setReportRow(r.data.record);
    } else {
      toast.error(r.data.message || 'Could not update campaign status.');
    }
  };

  const handleDelete = async (row: TenantRecordRow) => {
    if (!window.confirm(`Delete campaign "${row.data.name}"?`)) return;
    const r = await tenantFetch(`/records/campaign/${row.id}`, { method: 'DELETE' });
    if (r.ok) {
      toast.success('Campaign deleted.');
      if (reportRow?.id === row.id) setReportRow(null);
      await reload();
    } else {
      toast.error(r.data.message || 'Unable to delete campaign.');
    }
  };

  const exportCsv = () => {
    const headers = [
      'Campaign Name',
      'Status',
      'Objective',
      'Channel',
      'Target Audience',
      'Region',
      'Start Date',
      'End Date',
      'Assigned Marketers',
      'Budget',
      'Spend',
      'Impressions',
      'Clicks',
      'Leads',
      'Conversions',
      'Revenue',
      'ROI (%)'
    ];
    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filtered.map((r) => {
      const m = computeMetrics(r.data);
      return [
        r.data.name,
        r.data.status || 'Draft',
        r.data.objective,
        r.data.channel,
        r.data.targetAudience,
        r.data.targetRegion,
        r.data.startDate,
        r.data.endDate,
        Array.isArray(r.data.assignedMarketers) ? r.data.assignedMarketers.join('; ') : '',
        m.budget,
        m.spend,
        m.impressions,
        m.clicks,
        m.leads,
        m.conversions,
        m.revenue,
        m.roi.toFixed(1)
      ]
        .map(escape)
        .join(',');
    });
    const csv = [headers.map(escape).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pryce-campaigns-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Campaign report exported to CSV.');
  };

  const inputCls =
    'w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb] bg-white';

  return (
    <div className="space-y-5">
      {/* KPI & ROI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Campaigns</span>
            <Megaphone className="w-4 h-4 text-[#2563eb]" />
          </div>
          <div className="text-2xl font-black font-display text-pryce-navy mt-1">
            {totals.active}{' '}
            <span className="text-xs font-semibold text-slate-400">active / {records.length} total</span>
          </div>
          {totals.pending > 0 && (
            <div className="text-[11px] font-bold text-amber-600 mt-1">{totals.pending} pending approval</div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Budget vs Spend</span>
            <Wallet className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-lg sm:text-xl font-black font-display text-pryce-navy mt-1">
            {formatCurrency(totals.spend)}{' '}
            <span className="text-xs font-semibold text-slate-400">/ {formatCurrency(totals.budget)}</span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
            <div className="h-full bg-[#2563eb] rounded-full" style={{ width: `${totals.utilPct}%` }} />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Leads & Conversions</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black font-display text-emerald-600 mt-1">
            {totals.leads.toLocaleString()}{' '}
            <span className="text-xs font-semibold text-slate-400">({totals.conversions} won)</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Conv. rate: <strong>{totals.leads > 0 ? ((totals.conversions / totals.leads) * 100).toFixed(1) : '0.0'}%</strong>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Attributed Revenue & ROI</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-lg sm:text-xl font-black font-display text-pryce-navy mt-1">
            {formatCurrency(totals.revenue)}
          </div>
          <div className={`text-[11px] font-bold mt-1 ${totals.roi >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            ROI: {totals.roi >= 0 ? '+' : ''}
            {totals.roi.toFixed(1)}% · ROAS {totals.roas.toFixed(2)}x
          </div>
        </div>
      </div>

      {/* Toolbar: Status Filters & Actions */}
      <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', ...STATUSES] as const).map((st) => {
              const count =
                st === 'All'
                  ? records.length
                  : records.filter((r) => (r.data.status || 'Draft') === st).length;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                    statusFilter === st
                      ? 'bg-[#2563eb] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-blue-50'
                  }`}
                >
                  {st} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={exportCsv}
              disabled={filtered.length === 0}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Report</span>
            </button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={openCreate}
              className="inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-4 py-2 rounded-full shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Campaign</span>
            </motion.button>
          </div>
        </div>

        {/* Campaigns List */}
        {loading ? (
          <div className="h-32 rounded-2xl bg-slate-50 animate-pulse" />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3 bg-slate-50/50">
            <p className="text-sm font-bold text-pryce-navy">No marketing campaigns found</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Create your first campaign with objectives, budget allocation, target audience, assigned marketers, approval workflow, and live ROI tracking.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center space-x-1.5 bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First Campaign</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((row) => {
              const d = row.data;
              const status = (STATUSES.includes(d.status) ? d.status : 'Draft') as CampaignStatus;
              const m = computeMetrics(d);
              const assigned: string[] = Array.isArray(d.assignedMarketers) ? d.assignedMarketers : [];
              return (
                <div
                  key={row.id}
                  className="rounded-2xl border border-slate-200/80 hover:border-blue-200 bg-slate-50/40 p-4 sm:p-5 space-y-4 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-black font-display text-pryce-navy">{d.name}</h3>
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${STATUS_STYLE[status]}`}>
                          {status}
                        </span>
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d4ed8]">
                          {d.objective || 'Lead Generation'}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500">{d.channel || 'Omnichannel'}</span>
                      </div>
                      {d.description && <p className="text-xs text-slate-600 max-w-2xl">{d.description}</p>}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-1">
                        {d.targetAudience && (
                          <span className="inline-flex items-center space-x-1">
                            <Target className="w-3.5 h-3.5 text-[#2563eb]" />
                            <span>
                              {d.targetAudience}
                              {d.targetRegion ? ` · ${d.targetRegion}` : ''}
                            </span>
                          </span>
                        )}
                        {(d.startDate || d.endDate) && (
                          <span className="inline-flex items-center space-x-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>
                              {d.startDate || '—'} to {d.endDate || '—'}
                            </span>
                          </span>
                        )}
                        {assigned.length > 0 && (
                          <span className="inline-flex items-center space-x-1">
                            <Users className="w-3.5 h-3.5 text-slate-400" />
                            <span>{assigned.join(', ')}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {status === 'Draft' && (
                        <button
                          type="button"
                          onClick={() => transitionStatus(row, 'Pending Approval')}
                          className="inline-flex items-center space-x-1 text-[11px] font-bold px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-700"
                        >
                          <Send className="w-3 h-3" />
                          <span>Submit for Approval</span>
                        </button>
                      )}
                      {status === 'Pending Approval' && (
                        <>
                          <button
                            type="button"
                            onClick={() => transitionStatus(row, 'Active', 'Approved and launched')}
                            className="inline-flex items-center space-x-1 text-[11px] font-bold px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Approve &amp; Activate</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => transitionStatus(row, 'Draft', 'Returned to draft for revision')}
                            className="inline-flex items-center space-x-1 text-[11px] font-bold px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>Return to Draft</span>
                          </button>
                        </>
                      )}
                      {status === 'Active' && (
                        <>
                          <button
                            type="button"
                            onClick={() => transitionStatus(row, 'Paused')}
                            className="inline-flex items-center space-x-1 text-[11px] font-bold px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-700"
                          >
                            <PauseCircle className="w-3 h-3" />
                            <span>Pause</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => transitionStatus(row, 'Completed')}
                            className="inline-flex items-center space-x-1 text-[11px] font-bold px-3 py-1.5 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Complete</span>
                          </button>
                        </>
                      )}
                      {status === 'Paused' && (
                        <button
                          type="button"
                          onClick={() => transitionStatus(row, 'Active')}
                          className="inline-flex items-center space-x-1 text-[11px] font-bold px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                        >
                          <PlayCircle className="w-3 h-3" />
                          <span>Resume</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setReportRow(row)}
                        className="inline-flex items-center space-x-1 text-[11px] font-bold px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:bg-blue-50 text-[#1d4ed8]"
                      >
                        <FileBarChart2 className="w-3 h-3" />
                        <span>Report</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#2563eb] hover:bg-blue-50"
                        title="Edit campaign & performance metrics"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(row)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                        title="Delete campaign"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Performance & ROI Micro-Metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-slate-200/70 text-xs">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">Budget / Spend</div>
                      <div className="font-bold text-slate-800">
                        {formatCurrency(m.spend)} <span className="text-slate-400 font-normal">/ {formatCurrency(m.budget)}</span>
                      </div>
                      <div className="w-full h-1 bg-slate-200 rounded-full mt-1 overflow-hidden">
                        <div className="h-full bg-[#2563eb] rounded-full" style={{ width: `${m.budgetPct}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">Reach / Clicks</div>
                      <div className="font-bold text-slate-800">
                        {m.impressions.toLocaleString()} / {m.clicks.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-slate-400">CTR {m.ctr.toFixed(1)}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">Leads / Won</div>
                      <div className="font-bold text-slate-800">
                        {m.leads} / {m.conversions}
                      </div>
                      <div className="text-[10px] text-slate-400">Conv. {m.convRate.toFixed(1)}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">Revenue</div>
                      <div className="font-bold text-emerald-700">{formatCurrency(m.revenue)}</div>
                      <div className="text-[10px] text-slate-400">CPL {formatCurrency(Math.round(m.cpl))}</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">ROI / ROAS</div>
                      <div className={`font-black ${m.roi >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {m.roi >= 0 ? '+' : ''}
                        {m.roi.toFixed(1)}%
                      </div>
                      <div className="text-[10px] text-slate-400">ROAS {m.roas.toFixed(2)}x</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Campaign Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
            >
              <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-4 text-white flex items-center justify-between">
                <h3 className="font-bold text-base">
                  {editingId ? 'Edit Campaign & Performance Metrics' : 'Create Marketing Campaign'}
                </h3>
                <button type="button" onClick={() => setShowModal(false)} className="text-white/80 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 mb-1">Campaign Name *</label>
                    <input
                      required
                      placeholder="e.g. Q4 Lagos SME Acquisition Blitz"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Campaign Objective</label>
                    <select
                      value={form.objective}
                      onChange={(e) => setForm({ ...form, objective: e.target.value })}
                      className={inputCls}
                    >
                      {OBJECTIVES.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Primary Channel / Tool</label>
                    <select
                      value={form.channel}
                      onChange={(e) => setForm({ ...form, channel: e.target.value })}
                      className={inputCls}
                    >
                      {CHANNELS.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 mb-1">Description &amp; Execution Plan</label>
                    <textarea
                      rows={2}
                      placeholder="Describe messaging angle, deliverables, and KPIs..."
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Target Audience</label>
                    <input
                      placeholder="e.g. Retail store owners, B2B procurement leads"
                      value={form.targetAudience}
                      onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Target Territory / Region</label>
                    <input
                      placeholder="e.g. Lagos, Abuja, Nationwide"
                      value={form.targetRegion}
                      onChange={(e) => setForm({ ...form, targetRegion: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Allocated Budget</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="0"
                      value={form.budget}
                      onChange={(e) => setForm({ ...form, budget: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Actual Spend</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="0"
                      value={form.spend}
                      onChange={(e) => setForm({ ...form, spend: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Start Date</label>
                    <input
                      type="date"
                      value={form.startDate}
                      onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">End Date</label>
                    <input
                      type="date"
                      value={form.endDate}
                      onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Workflow Status</label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value as CampaignStatus })}
                      className={inputCls}
                    >
                      {STATUSES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Approval Note (Optional)</label>
                    <input
                      placeholder="Approval or revision comment"
                      value={form.approvalNote}
                      onChange={(e) => setForm({ ...form, approvalNote: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                </div>

                {/* Assign Marketers */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">Assign Marketers</label>
                  {marketers.length === 0 ? (
                    <p className="text-xs text-slate-400 bg-slate-50 rounded-xl p-3">
                      No KYM marketers added yet. Add marketers in Recruitment &amp; KYM to assign them here.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                      {marketers.map((m) => {
                        const checked = form.assignedMarketers.includes(m);
                        return (
                          <label key={m} className="flex items-center space-x-2 text-xs text-slate-700">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setForm({
                                  ...form,
                                  assignedMarketers: checked
                                    ? form.assignedMarketers.filter((x) => x !== m)
                                    : [...form.assignedMarketers, m]
                                })
                              }
                            />
                            <span className="truncate">{m}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Performance & ROI Tracking */}
                <div className="pt-2 border-t border-slate-100">
                  <div className="flex items-center space-x-1.5 text-xs font-bold text-pryce-navy mb-2">
                    <BarChart3 className="w-4 h-4 text-[#2563eb]" />
                    <span>Performance Monitoring &amp; ROI Tracking</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {[
                      ['impressions', 'Impressions'],
                      ['clicks', 'Clicks'],
                      ['leads', 'Leads'],
                      ['conversions', 'Conversions'],
                      ['revenue', 'Revenue']
                    ].map(([key, label]) => (
                      <div key={key}>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">{label}</label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={(form as any)[key]}
                          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                          className={inputCls}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-full disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : editingId ? 'Save Campaign' : 'Create Campaign'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Campaign Performance & ROI Report Modal */}
      <AnimatePresence>
        {reportRow && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            {(() => {
              const d = reportRow.data;
              const m = computeMetrics(d);
              const assigned: string[] = Array.isArray(d.assignedMarketers) ? d.assignedMarketers : [];
              return (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 12 }}
                  className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
                >
                  <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-5 text-white flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-blue-200">
                        Campaign Performance &amp; ROI Report
                      </div>
                      <h3 className="text-lg font-black font-display mt-0.5">{d.name}</h3>
                    </div>
                    <button type="button" onClick={() => setReportRow(null)} className="text-white/80 hover:text-white">
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="p-6 space-y-5 overflow-y-auto text-sm">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 rounded-2xl bg-slate-50">
                        <div className="text-[10px] font-bold uppercase text-slate-400">Budget</div>
                        <div className="text-base font-black text-pryce-navy">{formatCurrency(m.budget)}</div>
                      </div>
                      <div className="p-3 rounded-2xl bg-slate-50">
                        <div className="text-[10px] font-bold uppercase text-slate-400">Actual Spend</div>
                        <div className="text-base font-black text-pryce-navy">{formatCurrency(m.spend)}</div>
                      </div>
                      <div className="p-3 rounded-2xl bg-emerald-50">
                        <div className="text-[10px] font-bold uppercase text-emerald-700">Revenue</div>
                        <div className="text-base font-black text-emerald-700">{formatCurrency(m.revenue)}</div>
                      </div>
                      <div className="p-3 rounded-2xl bg-blue-50">
                        <div className="text-[10px] font-bold uppercase text-[#1d4ed8]">ROI / ROAS</div>
                        <div className="text-base font-black text-[#1d4ed8]">
                          {m.roi >= 0 ? '+' : ''}
                          {m.roi.toFixed(1)}% ({m.roas.toFixed(2)}x)
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-3 rounded-xl border border-slate-100">
                        <div className="text-slate-400">Impressions</div>
                        <div className="font-bold text-slate-800 text-sm">{m.impressions.toLocaleString()}</div>
                      </div>
                      <div className="p-3 rounded-xl border border-slate-100">
                        <div className="text-slate-400">Clicks (CTR)</div>
                        <div className="font-bold text-slate-800 text-sm">
                          {m.clicks.toLocaleString()} ({m.ctr.toFixed(1)}%)
                        </div>
                      </div>
                      <div className="p-3 rounded-xl border border-slate-100">
                        <div className="text-slate-400">Leads (CPL)</div>
                        <div className="font-bold text-slate-800 text-sm">
                          {m.leads} ({formatCurrency(Math.round(m.cpl))})
                        </div>
                      </div>
                      <div className="p-3 rounded-xl border border-slate-100">
                        <div className="text-slate-400">Conversions</div>
                        <div className="font-bold text-slate-800 text-sm">
                          {m.conversions} ({m.convRate.toFixed(1)}%)
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs text-slate-600 bg-slate-50 rounded-2xl p-4">
                      <div><strong>Objective:</strong> {d.objective || '—'} · <strong>Channel:</strong> {d.channel || '—'}</div>
                      <div><strong>Target Audience:</strong> {d.targetAudience || '—'} {d.targetRegion ? `(${d.targetRegion})` : ''}</div>
                      <div><strong>Schedule:</strong> {d.startDate || '—'} to {d.endDate || '—'}</div>
                      <div><strong>Assigned Marketers:</strong> {assigned.length ? assigned.join(', ') : 'None assigned'}</div>
                      {d.description && <div><strong>Description:</strong> {d.description}</div>}
                      {d.approvedBy && (
                        <div className="pt-2 border-t border-slate-200 text-emerald-700">
                          <strong>Approved by:</strong> {d.approvedBy} on {new Date(d.approvedAt).toLocaleString()}
                        </div>
                      )}
                      {d.approvalNote && <div><strong>Workflow Note:</strong> {d.approvalNote}</div>}
                    </div>

                    <div className="flex justify-end space-x-2">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print / Save PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportRow(null)}
                        className="px-5 py-2 rounded-full bg-[#2563eb] text-white text-xs font-bold"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
