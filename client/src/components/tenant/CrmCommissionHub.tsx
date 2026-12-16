import React, { useMemo, useState } from 'react';
import {
  Database,
  Percent,
  Wallet,
  BarChart3,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Download,
  Printer,
  X,
  Save,
  Calendar,
  Phone,
  Mail,
  Building2,
  Clock
} from 'lucide-react';
import { tenantFetch, useTenantRecords, TenantRecordRow } from '../../lib/tenantApi';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';

type DealStage = 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Closed Won' | 'Closed Lost';
const STAGES: DealStage[] = ['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Closed Won', 'Closed Lost'];

const CHANNELS = [
  'ShotoraAI WhatsApp',
  'ShotoraAI Phone',
  'Web Chat',
  'Field Marketer',
  'Email Campaign',
  'Social Media',
  'Referral'
];

const STAGE_BADGE: Record<DealStage, string> = {
  New: 'bg-slate-100 text-slate-700',
  Contacted: 'bg-sky-50 text-sky-700',
  Qualified: 'bg-blue-50 text-[#1d4ed8]',
  Proposal: 'bg-indigo-50 text-indigo-700',
  Negotiation: 'bg-amber-50 text-amber-700',
  'Closed Won': 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  'Closed Lost': 'bg-rose-50 text-rose-700'
};

type CommStatus = 'Pending Approval' | 'Approved' | 'Paid' | 'On Hold';
const COMM_BADGE: Record<CommStatus, string> = {
  'Pending Approval': 'bg-amber-50 text-amber-700 border border-amber-200',
  Approved: 'bg-blue-50 text-[#1d4ed8] border border-blue-200',
  Paid: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  'On Hold': 'bg-rose-50 text-rose-700'
};

type SubTab = 'pipeline' | 'rates' | 'payouts' | 'reports';

const inputCls =
  'w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb] bg-white';

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const emptyDealForm = () => ({
  clientName: '',
  contactPerson: '',
  contactEmail: '',
  contactPhone: '',
  channel: 'Field Marketer',
  stage: 'New' as DealStage,
  value: '',
  assignedTo: '',
  priority: 'Medium',
  expectedCloseDate: '',
  nextFollowUp: '',
  notes: ''
});

interface Props {
  legacyMarketers: string[];
  searchQuery?: string;
  openCreateTrigger?: number;
}

export const CrmCommissionHub: React.FC<Props> = ({
  legacyMarketers,
  searchQuery = '',
  openCreateTrigger = 0
}) => {
  const { formatCurrency, settings } = useSiteConfig();
  const toast = useToast();

  const deals = useTenantRecords('crm_deal');
  const commissions = useTenantRecords('commission');
  const kymMarketers = useTenantRecords('marketer_kym');

  const [tab, setTab] = useState<SubTab>('pipeline');
  const [stageFilter, setStageFilter] = useState<'All' | DealStage>('All');
  const [commFilter, setCommFilter] = useState<'All' | CommStatus>('All');

  // Deal Modal
  const [showDealModal, setShowDealModal] = useState(false);
  const [editingDealId, setEditingDealId] = useState<string | null>(null);
  const [dealForm, setDealForm] = useState(emptyDealForm);
  const [savingDeal, setSavingDeal] = useState(false);

  // Manual Commission Modal
  const [showManualComm, setShowManualComm] = useState(false);
  const [manualComm, setManualComm] = useState({
    marketerName: '',
    clientName: 'Manual Incentive / Bonus',
    dealValue: '0',
    amount: '',
    note: ''
  });

  // Per-marketer inline commission rate editor state
  const [rateEdits, setRateEdits] = useState<
    Record<string, { commissionType: string; commissionRate: string; monthlyTarget: string }>
  >({});
  const [savingRateId, setSavingRateId] = useState<string | null>(null);

  const allMarketerNames = useMemo(() => {
    const names = new Set<string>(legacyMarketers);
    kymMarketers.records.forEach((m) => {
      if (m.data.fullName) names.add(String(m.data.fullName));
    });
    return Array.from(names).filter(Boolean);
  }, [legacyMarketers, kymMarketers.records]);

  React.useEffect(() => {
    if (openCreateTrigger > 0) {
      setEditingDealId(null);
      setDealForm({ ...emptyDealForm(), assignedTo: allMarketerNames[0] || '' });
      setShowDealModal(true);
    }
  }, [openCreateTrigger]);

  // Executive KPIs
  const kpis = useMemo(() => {
    let openPipeline = 0;
    let wonRevenue = 0;
    let wonCount = 0;
    deals.records.forEach((r) => {
      const val = num(r.data.value);
      if (r.data.stage === 'Closed Won') {
        wonRevenue += val;
        wonCount += 1;
      } else if (r.data.stage !== 'Closed Lost') {
        openPipeline += val;
      }
    });
    const convRate = deals.records.length > 0 ? (wonCount / deals.records.length) * 100 : 0;
    const totalComm = commissions.records.reduce((s, c) => s + num(c.data.amount), 0);
    const paidComm = commissions.records
      .filter((c) => c.data.status === 'Paid')
      .reduce((s, c) => s + num(c.data.amount), 0);
    const pendingComm = totalComm - paidComm;
    return { openPipeline, wonRevenue, wonCount, convRate, totalComm, paidComm, pendingComm };
  }, [deals.records, commissions.records]);

  const filteredDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deals.records.filter((r) => {
      const st = (r.data.stage || 'New') as DealStage;
      if (stageFilter !== 'All' && st !== stageFilter) return false;
      if (!q) return true;
      return (
        String(r.data.clientName || '').toLowerCase().includes(q) ||
        String(r.data.contactPerson || '').toLowerCase().includes(q) ||
        String(r.data.assignedTo || '').toLowerCase().includes(q) ||
        String(r.data.channel || '').toLowerCase().includes(q)
      );
    });
  }, [deals.records, stageFilter, searchQuery]);

  const filteredComms = useMemo(() => {
    return commissions.records.filter((c) => commFilter === 'All' || (c.data.status || 'Pending Approval') === commFilter);
  }, [commissions.records, commFilter]);

  /* ---------------- Deal CRUD & Close-Won Auto Commission ---------------- */
  const openCreateDeal = () => {
    setEditingDealId(null);
    setDealForm({ ...emptyDealForm(), assignedTo: allMarketerNames[0] || '' });
    setShowDealModal(true);
  };

  const openEditDeal = (row: TenantRecordRow) => {
    setEditingDealId(row.id);
    setDealForm({
      ...emptyDealForm(),
      ...row.data,
      value: String(row.data.value ?? '')
    });
    setShowDealModal(true);
  };

  const saveDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDeal(true);
    const payload = { ...dealForm, value: num(dealForm.value) };
    const r = await tenantFetch(editingDealId ? `/records/crm_deal/${editingDealId}` : '/records/crm_deal', {
      method: editingDealId ? 'PUT' : 'POST',
      body: payload
    });
    setSavingDeal(false);
    if (r.ok) {
      toast.success(editingDealId ? 'CRM deal updated.' : 'CRM deal added to pipeline.');
      setShowDealModal(false);
      await deals.reload();
    } else {
      toast.error(r.data.message || 'Unable to save deal.');
    }
  };

  const handleCloseWon = async (row: TenantRecordRow) => {
    const r = await tenantFetch(`/crm/deals/${row.id}/close-won`, { method: 'POST' });
    if (r.ok) {
      toast.success(r.data.message || 'Deal closed won & commission accrued!');
      await Promise.all([deals.reload(), commissions.reload()]);
    } else {
      toast.error(r.data.message || 'Could not close deal.');
    }
  };

  const handleStageChange = async (row: TenantRecordRow, nextStage: DealStage) => {
    if (nextStage === 'Closed Won') {
      await handleCloseWon(row);
      return;
    }
    const r = await tenantFetch(`/records/crm_deal/${row.id}`, {
      method: 'PUT',
      body: { ...row.data, stage: nextStage }
    });
    if (r.ok) {
      toast.success(`Stage updated to ${nextStage}.`);
      await deals.reload();
    }
  };

  /* ---------------- Per-Marketer Commission Rate Saving ---------------- */
  const getRateState = (m: TenantRecordRow) =>
    rateEdits[m.id] || {
      commissionType: String(m.data.commissionType || 'percentage'),
      commissionRate: String(m.data.commissionRate ?? '5'),
      monthlyTarget: String(m.data.monthlyTarget ?? '0')
    };

  const saveMarketerRate = async (m: TenantRecordRow) => {
    const st = getRateState(m);
    setSavingRateId(m.id);
    const r = await tenantFetch(`/marketers/${m.id}`, {
      method: 'PUT',
      body: {
        ...m.data,
        commissionType: st.commissionType,
        commissionRate: num(st.commissionRate),
        monthlyTarget: num(st.monthlyTarget)
      }
    });
    setSavingRateId(null);
    if (r.ok) {
      toast.success(`Commission rule saved for ${m.data.fullName}!`);
      await kymMarketers.reload();
    } else {
      toast.error(r.data.message || 'Unable to save commission rate.');
    }
  };

  /* ---------------- Commission Payout Actions ---------------- */
  const updateCommissionStatus = async (row: TenantRecordRow, status: CommStatus) => {
    let paymentReference: string | undefined;
    if (status === 'Paid') {
      const ref = window.prompt('Enter Bank Transfer / Payout Reference:', String(row.data.reference || `PAY-${Date.now().toString().slice(-6)}`));
      if (ref === null) return;
      paymentReference = ref;
    }
    const r = await tenantFetch(`/commissions/${row.id}/status`, {
      method: 'PATCH',
      body: { status, paymentReference }
    });
    if (r.ok) {
      toast.success(r.data.message || `Commission marked as ${status}.`);
      await commissions.reload();
    } else {
      toast.error(r.data.message || 'Unable to update commission.');
    }
  };

  const saveManualCommission = async (e: React.FormEvent) => {
    e.preventDefault();
    const matched = kymMarketers.records.find(
      (m) => String(m.data.fullName || '').toLowerCase() === manualComm.marketerName.trim().toLowerCase()
    );
    const r = await tenantFetch('/records/commission', {
      method: 'POST',
      body: {
        marketerName: manualComm.marketerName.trim(),
        marketerEmail: String(matched?.data.email || ''),
        clientName: manualComm.clientName.trim(),
        dealValue: num(manualComm.dealValue),
        commissionType: 'flat',
        commissionRate: num(manualComm.amount),
        amount: num(manualComm.amount),
        bankName: String(matched?.data.bankName || ''),
        accountNumber: String(matched?.data.accountNumber || ''),
        accountName: String(matched?.data.accountName || ''),
        status: 'Pending Approval',
        reference: `BON-${Date.now().toString().slice(-6)}`,
        note: manualComm.note.trim(),
        earnedAt: new Date().toISOString()
      }
    });
    if (r.ok) {
      toast.success('Manual commission / bonus recorded.');
      setShowManualComm(false);
      setManualComm({ marketerName: '', clientName: 'Manual Incentive / Bonus', dealValue: '0', amount: '', note: '' });
      await commissions.reload();
    } else {
      toast.error(r.data.message || 'Unable to record commission.');
    }
  };

  /* ---------------- CSV Exports ---------------- */
  const exportPayoutCsv = () => {
    const headers = ['Reference', 'Marketer', 'Client / Deal', 'Deal Value', 'Commission Amount', 'Bank Name', 'Account Number', 'Account Name', 'Status', 'Date'];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredComms.map((c) => {
      const d = c.data;
      return [d.reference, d.marketerName, d.clientName, num(d.dealValue), num(d.amount), d.bankName, d.accountNumber, d.accountName, d.status, d.earnedAt || c.createdAt]
        .map(esc)
        .join(',');
    });
    const csv = [headers.map(esc).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pryce-commission-payouts-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Bank payout schedule exported to CSV!');
  };

  /* ---------------- Marketer Sales & Commission Leaderboard ---------------- */
  const leaderboard = useMemo(() => {
    return allMarketerNames
      .map((name) => {
        const myDeals = deals.records.filter((d) => String(d.data.assignedTo || '').toLowerCase() === name.toLowerCase());
        const won = myDeals.filter((d) => d.data.stage === 'Closed Won');
        const revenue = won.reduce((s, d) => s + num(d.data.value), 0);
        const myComms = commissions.records.filter((c) => String(c.data.marketerName || '').toLowerCase() === name.toLowerCase());
        const earned = myComms.reduce((s, c) => s + num(c.data.amount), 0);
        const paid = myComms.filter((c) => c.data.status === 'Paid').reduce((s, c) => s + num(c.data.amount), 0);
        const kym = kymMarketers.records.find((m) => String(m.data.fullName || '').toLowerCase() === name.toLowerCase());
        const target = num(kym?.data.monthlyTarget);
        const targetPct = target > 0 ? Math.min(100, Math.round((revenue / target) * 100)) : 0;
        return {
          name,
          role: String(kym?.data.role || 'Field Marketer'),
          leads: myDeals.length,
          won: won.length,
          convPct: myDeals.length ? Math.round((won.length / myDeals.length) * 100) : 0,
          revenue,
          target,
          targetPct,
          earned,
          paid,
          pending: earned - paid
        };
      })
      .sort((a, b) => b.revenue - a.revenue || b.earned - a.earned);
  }, [allMarketerNames, deals.records, commissions.records, kymMarketers.records]);

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Open Pipeline</div>
          <div className="text-xl sm:text-2xl font-black font-display text-[#2563eb] mt-1">{formatCurrency(kpis.openPipeline)}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{deals.records.length} total CRM deals</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Closed Won Revenue</div>
          <div className="text-xl sm:text-2xl font-black font-display text-emerald-600 mt-1">{formatCurrency(kpis.wonRevenue)}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{kpis.wonCount} won ({kpis.convRate.toFixed(1)}% conv.)</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Commissions Accrued</div>
          <div className="text-xl sm:text-2xl font-black font-display text-pryce-navy mt-1">{formatCurrency(kpis.totalComm)}</div>
          <div className="text-[11px] text-amber-600 font-bold mt-0.5">{formatCurrency(kpis.pendingComm)} pending payout</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Commissions Paid</div>
          <div className="text-xl sm:text-2xl font-black font-display text-indigo-600 mt-1">{formatCurrency(kpis.paidComm)}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Settled to marketer banks</div>
        </div>
      </div>

      {/* Sub-Tabs Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-2xl">
          {[
            { id: 'pipeline' as const, label: `CRM Pipeline (${deals.records.length})`, icon: <Database className="w-3.5 h-3.5" /> },
            { id: 'rates' as const, label: `Commission Settings (${kymMarketers.records.length})`, icon: <Percent className="w-3.5 h-3.5" /> },
            { id: 'payouts' as const, label: `Commission Payouts (${commissions.records.length})`, icon: <Wallet className="w-3.5 h-3.5" /> },
            { id: 'reports' as const, label: 'Sales Reports', icon: <BarChart3 className="w-3.5 h-3.5" /> }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                tab === t.id ? 'bg-white text-[#2563eb] shadow-xs' : 'text-slate-600 hover:text-pryce-navy'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openCreateDeal}
          className="inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-4 py-2.5 rounded-full shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New CRM Deal</span>
        </button>
      </div>

      {/* ==================== TAB 1: CRM PIPELINE ==================== */}
      {tab === 'pipeline' && (
        <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', ...STAGES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                  stageFilter === st ? 'bg-[#2563eb] text-white' : 'bg-slate-100 text-slate-600 hover:bg-blue-50'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {deals.loading ? (
            <div className="h-28 rounded-2xl bg-slate-50 animate-pulse" />
          ) : filteredDeals.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3 bg-slate-50/50">
              <p className="text-sm font-bold text-pryce-navy">No CRM deals in this stage yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Add deals, assign them to your recruited marketers, and click <strong>Close Won</strong> to automatically calculate and accrue their commission.
              </p>
              <button type="button" onClick={openCreateDeal} className="bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full">
                Create First CRM Deal
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px] text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-3">Client / Contact</th>
                    <th className="py-3 px-3">Channel &amp; Marketer</th>
                    <th className="py-3 px-3">Deal Value</th>
                    <th className="py-3 px-3">Follow-Up</th>
                    <th className="py-3 px-3">Stage</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDeals.map((row) => {
                    const d = row.data;
                    const stage = (STAGES.includes(d.stage) ? d.stage : 'New') as DealStage;
                    return (
                      <tr key={row.id} className="hover:bg-[#eef4ff]/60 transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-bold text-pryce-navy">{d.clientName}</div>
                          <div className="text-[11px] text-slate-500">
                            {d.contactPerson || '—'} {d.contactPhone ? `· ${d.contactPhone}` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-700">{d.assignedTo || 'Unassigned'}</div>
                          <div className="text-[11px] text-slate-400">{d.channel || 'Field Marketer'}</div>
                        </td>
                        <td className="py-3 px-3 font-black text-pryce-navy">{formatCurrency(num(d.value))}</td>
                        <td className="py-3 px-3 text-xs text-slate-500">
                          {d.nextFollowUp ? (
                            <span className="inline-flex items-center space-x-1">
                              <Calendar className="w-3.5 h-3.5 text-slate-400" />
                              <span>{d.nextFollowUp}</span>
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <select
                            value={stage}
                            onChange={(e) => handleStageChange(row, e.target.value as DealStage)}
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-full border-0 cursor-pointer ${STAGE_BADGE[stage]}`}
                          >
                            {STAGES.map((s) => (
                              <option key={s} value={s} className="bg-white text-slate-800">
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {stage !== 'Closed Won' && (
                              <button
                                type="button"
                                onClick={() => handleCloseWon(row)}
                                className="inline-flex items-center space-x-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[11px] px-2.5 py-1 rounded-full"
                                title="Mark Closed Won & auto-accrue marketer commission"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Close Won</span>
                              </button>
                            )}
                            <button type="button" onClick={() => openEditDeal(row)} className="p-1.5 rounded-lg text-slate-400 hover:text-[#2563eb] hover:bg-blue-50">
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!window.confirm('Delete this CRM deal?')) return;
                                await tenantFetch(`/records/crm_deal/${row.id}`, { method: 'DELETE' });
                                toast.success('Deal deleted.');
                                await deals.reload();
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: COMMISSION SETTINGS PER MARKETER ==================== */}
      {tab === 'rates' && (
        <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-black font-display text-pryce-navy">Marketer Commission Rules &amp; Sales Targets</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure each marketer’s commission percentage or flat fee per closed deal, plus their monthly sales target. Applied automatically whenever a deal is marked Closed Won.
            </p>
          </div>

          {kymMarketers.records.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              No marketers recruited yet. Recruit marketers in <strong>Recruitment &amp; KYM</strong> to configure their commission rates and bank payout accounts.
            </div>
          ) : (
            <div className="space-y-3">
              {kymMarketers.records.map((m) => {
                const st = getRateState(m);
                const d = m.data;
                return (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-slate-200 p-4 bg-slate-50/50 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center"
                  >
                    <div className="lg:col-span-4 space-y-0.5">
                      <div className="font-bold text-sm text-pryce-navy">{d.fullName}</div>
                      <div className="text-[11px] text-slate-500">
                        {d.role || 'Field Marketer'} · {d.territory || 'No territory'}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Bank: <strong>{d.bankName ? `${d.bankName} (${d.accountNumber})` : 'Not set in KYM'}</strong>
                      </div>
                    </div>

                    <div className="lg:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Commission Type</label>
                      <select
                        value={st.commissionType}
                        onChange={(e) =>
                          setRateEdits((prev) => ({ ...prev, [m.id]: { ...st, commissionType: e.target.value } }))
                        }
                        className={inputCls}
                      >
                        <option value="percentage">Percentage (%)</option>
                        <option value="flat">Flat Fee ({settings.currencySymbol})</option>
                      </select>
                    </div>

                    <div className="lg:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        {st.commissionType === 'flat' ? `Flat Rate (${settings.currencySymbol})` : 'Rate (%)'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={st.commissionRate}
                        onChange={(e) =>
                          setRateEdits((prev) => ({ ...prev, [m.id]: { ...st, commissionRate: e.target.value } }))
                        }
                        className={inputCls}
                      />
                    </div>

                    <div className="lg:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Monthly Target ({settings.currencySymbol})
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={st.monthlyTarget}
                        onChange={(e) =>
                          setRateEdits((prev) => ({ ...prev, [m.id]: { ...st, monthlyTarget: e.target.value } }))
                        }
                        className={inputCls}
                      />
                    </div>

                    <div className="lg:col-span-2 flex justify-end">
                      <button
                        type="button"
                        disabled={savingRateId === m.id}
                        onClick={() => saveMarketerRate(m)}
                        className="inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-4 py-2.5 rounded-full disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingRateId === m.id ? 'Saving...' : 'Save Rate'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: COMMISSION PAYOUTS LEDGER ==================== */}
      {tab === 'payouts' && (
        <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Pending Approval', 'Approved', 'Paid', 'On Hold'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setCommFilter(st)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                    commFilter === st ? 'bg-[#2563eb] text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={exportPayoutCsv}
                disabled={filteredComms.length === 0}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Bank Payout CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setShowManualComm(true)}
                className="inline-flex items-center space-x-1.5 bg-[#2563eb] text-white text-xs font-bold px-4 py-2 rounded-full"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Manual Bonus</span>
              </button>
            </div>
          </div>

          {filteredComms.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              No commission payouts recorded yet. Close a CRM deal as Won or click <strong>Add Manual Bonus</strong>.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px] text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-3">Ref &amp; Marketer</th>
                    <th className="py-3 px-3">Deal / Client</th>
                    <th className="py-3 px-3">Bank Account</th>
                    <th className="py-3 px-3">Commission</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Workflow</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredComms.map((row) => {
                    const d = row.data;
                    const st = (d.status || 'Pending Approval') as CommStatus;
                    return (
                      <tr key={row.id} className="hover:bg-[#eef4ff]/60">
                        <td className="py-3 px-3">
                          <div className="font-bold text-pryce-navy">{d.marketerName}</div>
                          <div className="font-mono text-[11px] text-[#2563eb]">{d.reference}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-700">{d.clientName}</div>
                          <div className="text-[11px] text-slate-400">
                            Deal: {formatCurrency(num(d.dealValue))} ({d.commissionType === 'flat' ? 'Flat' : `${d.commissionRate}%`})
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600">
                          {d.bankName ? (
                            <>
                              <div className="font-bold">{d.bankName}</div>
                              <div className="font-mono text-[11px]">{d.accountNumber}</div>
                            </>
                          ) : (
                            <span className="text-slate-400">No bank set</span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-black text-emerald-700">{formatCurrency(num(d.amount))}</td>
                        <td className="py-3 px-3">
                          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${COMM_BADGE[st] || 'bg-slate-100'}`}>
                            {st}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {st === 'Pending Approval' && (
                              <button
                                type="button"
                                onClick={() => updateCommissionStatus(row, 'Approved')}
                                className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 hover:bg-blue-100 text-[#1d4ed8]"
                              >
                                Approve
                              </button>
                            )}
                            {st !== 'Paid' && (
                              <button
                                type="button"
                                onClick={() => updateCommissionStatus(row, 'Paid')}
                                className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white"
                              >
                                Mark Paid
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                if (!window.confirm('Delete this commission entry?')) return;
                                await tenantFetch(`/records/commission/${row.id}`, { method: 'DELETE' });
                                toast.success('Deleted.');
                                await commissions.reload();
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 4: SALES & COMMISSION REPORTS ==================== */}
      {tab === 'reports' && (
        <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black font-display text-pryce-navy">Sales &amp; Marketer Commission Performance</h2>
              <p className="text-xs text-slate-500">Live target attainment, revenue closed, and commission balances per marketer.</p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF Report</span>
            </button>
          </div>

          {leaderboard.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Recruit marketers and assign CRM deals to generate performance reports.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[700px] text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-3">Marketer</th>
                    <th className="py-3 px-3">Deals (Won)</th>
                    <th className="py-3 px-3">Closed Revenue &amp; Target</th>
                    <th className="py-3 px-3">Earned</th>
                    <th className="py-3 px-3">Paid</th>
                    <th className="py-3 px-3 text-right">Pending Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaderboard.map((row, idx) => (
                    <tr key={row.name} className="hover:bg-[#eef4ff]/60">
                      <td className="py-3 px-3">
                        <div className="font-bold text-pryce-navy">{idx + 1}. {row.name}</div>
                        <div className="text-[11px] text-slate-400">{row.role}</div>
                      </td>
                      <td className="py-3 px-3">
                        <strong>{row.leads}</strong> ({row.won} won · {row.convPct}%)
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-pryce-navy">{formatCurrency(row.revenue)}</div>
                        {row.target > 0 && (
                          <div className="mt-1">
                            <div className="text-[10px] text-slate-400">
                              {row.targetPct}% of {formatCurrency(row.target)} target
                            </div>
                            <div className="w-28 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-0.5">
                              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${row.targetPct}%` }} />
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-800">{formatCurrency(row.earned)}</td>
                      <td className="py-3 px-3 text-emerald-700 font-semibold">{formatCurrency(row.paid)}</td>
                      <td className="py-3 px-3 text-right font-black text-amber-600">{formatCurrency(row.pending)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* CREATE / EDIT CRM DEAL MODAL */}
      {showDealModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-base text-white">{editingDealId ? 'Edit CRM Deal' : 'Create CRM Deal / Lead'}</h3>
              <button type="button" onClick={() => setShowDealModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={saveDeal} className="p-6 space-y-4 overflow-y-auto text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center space-x-1"><Building2 className="w-3.5 h-3.5" /><span>Client / Company Name *</span></label>
                  <input required placeholder="e.g. Zenith Logistics Ltd" value={dealForm.clientName} onChange={(e) => setDealForm({ ...dealForm, clientName: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Contact Person</label>
                  <input placeholder="e.g. Mr. Adewale" value={dealForm.contactPerson} onChange={(e) => setDealForm({ ...dealForm, contactPerson: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center space-x-1"><Mail className="w-3.5 h-3.5" /><span>Contact Email</span></label>
                  <input type="email" placeholder="client@company.com" value={dealForm.contactEmail} onChange={(e) => setDealForm({ ...dealForm, contactEmail: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center space-x-1"><Phone className="w-3.5 h-3.5" /><span>Contact Phone</span></label>
                  <input placeholder="+234..." value={dealForm.contactPhone} onChange={(e) => setDealForm({ ...dealForm, contactPhone: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Deal Value ({settings.defaultCurrency}) *</label>
                  <input required type="number" min="0" step="any" placeholder="e.g. 500000" value={dealForm.value} onChange={(e) => setDealForm({ ...dealForm, value: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Assign Marketer</label>
                  <select value={dealForm.assignedTo} onChange={(e) => setDealForm({ ...dealForm, assignedTo: e.target.value })} className={inputCls}>
                    <option value="">— Unassigned —</option>
                    {allMarketerNames.map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Lead Source / Channel</label>
                  <select value={dealForm.channel} onChange={(e) => setDealForm({ ...dealForm, channel: e.target.value })} className={inputCls}>
                    {CHANNELS.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Pipeline Stage</label>
                  <select value={dealForm.stage} onChange={(e) => setDealForm({ ...dealForm, stage: e.target.value as DealStage })} className={inputCls}>
                    {STAGES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center space-x-1"><Clock className="w-3.5 h-3.5" /><span>Next Follow-Up Date</span></label>
                  <input type="date" value={dealForm.nextFollowUp} onChange={(e) => setDealForm({ ...dealForm, nextFollowUp: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Expected Close Date</label>
                  <input type="date" value={dealForm.expectedCloseDate} onChange={(e) => setDealForm({ ...dealForm, expectedCloseDate: e.target.value })} className={inputCls} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1">Deal Notes &amp; Activity Log</label>
                  <textarea rows={3} placeholder="Key buyer requirements, pricing discussed, next steps..." value={dealForm.notes} onChange={(e) => setDealForm({ ...dealForm, notes: e.target.value })} className={inputCls} />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowDealModal(false)} className="px-4 py-2 text-xs text-slate-600">Cancel</button>
                <button type="submit" disabled={savingDeal} className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-6 py-2.5 rounded-full disabled:opacity-50">
                  {savingDeal ? 'Saving...' : editingDealId ? 'Save Deal' : 'Add Deal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MANUAL COMMISSION / BONUS MODAL */}
      {showManualComm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-base text-white">Add Manual Commission / Bonus</h3>
              <button type="button" onClick={() => setShowManualComm(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={saveManualCommission} className="p-6 space-y-3 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Marketer *</label>
                <select required value={manualComm.marketerName} onChange={(e) => setManualComm({ ...manualComm, marketerName: e.target.value })} className={inputCls}>
                  <option value="">Select marketer</option>
                  {allMarketerNames.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Description / Client</label>
                <input value={manualComm.clientName} onChange={(e) => setManualComm({ ...manualComm, clientName: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Commission / Bonus Amount ({settings.defaultCurrency}) *</label>
                <input required type="number" min="0" step="any" value={manualComm.amount} onChange={(e) => setManualComm({ ...manualComm, amount: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Note</label>
                <input placeholder="e.g. Monthly target exceeded bonus" value={manualComm.note} onChange={(e) => setManualComm({ ...manualComm, note: e.target.value })} className={inputCls} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowManualComm(false)} className="px-4 py-2 text-xs text-slate-600">Cancel</button>
                <button type="submit" className="bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full">Save Commission</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
