import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  Loader2,
  PlugZap,
  ShieldCheck,
  XCircle
} from 'lucide-react';
import { ADMIN_TOKEN_KEY } from '../../pages/AdminLoginPage';
import { useToast } from '../../context/ToastContext';

interface PartnerDef {
  partnerId: string;
  displayName: string;
  category: string;
  defaultTestUrl: string;
  defaultLiveUrl: string;
  fields: string[];
}

interface PartnerRow {
  partnerId: string;
  displayName: string;
  category: string;
  mode: 'test' | 'live';
  configMasked: Record<string, any>;
  healthStatus: string;
  lastTestedAt: string | null;
}

interface AdvisorRow {
  id: string;
  businessName: string;
  email: string;
  status: string;
  version: number;
  expertNotes: string;
  reviewedBy: string;
  recommendation: {
    recommendedName?: string;
    pricing?: { monthlyTotalKobo?: number };
  };
  createdAt: string;
}

interface RestrictedRow {
  id: string;
  companyName: string;
  campaignTitle: string;
  category: string;
  arconRef: string;
  nafdacRef: string;
  status: string;
  reviewerNotes: string;
  createdAt: string;
}

export const AdminGatewayHub: React.FC = () => {
  const toast = useToast();
  const [subTab, setSubTab] = useState<'partners' | 'advisor' | 'compliance'>('partners');
  const [loading, setLoading] = useState(true);
  const [definitions, setDefinitions] = useState<PartnerDef[]>([]);
  const [integrations, setIntegrations] = useState<PartnerRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { mode: 'test' | 'live'; fields: Record<string, string> }>>({});
  const [showKey, setShowKey] = useState<Record<string, boolean>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const [advisorList, setAdvisorList] = useState<AdvisorRow[]>([]);
  const [expertNotes, setExpertNotes] = useState<Record<string, string>>({});
  const [reviews, setReviews] = useState<RestrictedRow[]>([]);

  const headers = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem(ADMIN_TOKEN_KEY) || ''}`
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [intRes, advRes, revRes] = await Promise.all([
        fetch('/api/admin/integrations', { headers: headers() }).then((r) => r.json()),
        fetch('/api/admin/advisor', { headers: headers() }).then((r) => r.json()),
        fetch('/api/admin/restricted-reviews', { headers: headers() }).then((r) => r.json())
      ]);
      if (intRes.success) {
        setDefinitions(intRes.definitions || []);
        setIntegrations(intRes.integrations || []);
        const initDrafts: Record<string, { mode: 'test' | 'live'; fields: Record<string, string> }> = {};
        (intRes.integrations || []).forEach((row: PartnerRow) => {
          initDrafts[row.partnerId] = { mode: row.mode || 'test', fields: {} };
        });
        setDrafts(initDrafts);
      }
      if (advRes.success) setAdvisorList(advRes.sessions || []);
      if (revRes.success) setReviews(revRes.reviews || []);
    } catch {
      toast.error('Unable to load Partner Gateway & Compliance Desk.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const savePartner = async (partnerId: string) => {
    setSavingId(partnerId);
    try {
      const d = drafts[partnerId] || { mode: 'test', fields: {} };
      const res = await fetch(`/api/admin/integrations/${partnerId}`, {
        method: 'PUT',
        headers: headers(),
        body: JSON.stringify({ mode: d.mode, config: d.fields })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Save failed.');
      toast.success(data.message);
      loadAll();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSavingId(null);
    }
  };

  const approveAdvisor = async (row: AdvisorRow) => {
    try {
      const res = await fetch(`/api/admin/advisor/${row.id}`, {
        method: 'PATCH',
        headers: headers(),
        body: JSON.stringify({
          status: 'expert_reviewed',
          expertNotes: expertNotes[row.id] ?? row.expertNotes ?? 'Reviewed and approved by Pryce Strategist.',
          expectedVersion: row.version
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Review failed.');
      toast.success('Plan marked as Expert Reviewed.');
      loadAll();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const resolveReview = async (id: string, status: 'approved' | 'rejected') => {
    try {
      const res = await fetch(`/api/admin/restricted-reviews/${id}`, {
        method: 'PATCH',
        headers: headers(),
        body: JSON.stringify({ status, reviewerNotes: status === 'approved' ? 'ARCON/NAFDAC compliance verified.' : 'Compliance documentation incomplete.' })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message);
      toast.success(`Campaign ${status}.`);
      loadAll();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#1e2756] via-[#253b80] to-[#2563eb] p-6 text-white">
        <h2 className="text-lg sm:text-xl font-bold text-white">Partner Integration Gateway &amp; Compliance Desk</h2>
        <p className="text-xs sm:text-sm text-blue-100 mt-1 max-w-3xl">
          Centralized vault for IgniteERP, Uverus Banking, Paystack, Flutterwave, Termii SMS, Dojah KYB, Ad Platforms, and AI engines — plus the Strategist Advisor Review Desk (ADV-6) and Restricted-Category Queue (ADM-4).
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'partners' as const, label: `Partner Connectors (${integrations.length})`, icon: <PlugZap className="w-4 h-4" /> },
          { id: 'advisor' as const, label: `Strategist Review Desk (${advisorList.length})`, icon: <ClipboardCheck className="w-4 h-4" /> },
          { id: 'compliance' as const, label: `Restricted-Category Queue (${reviews.filter((r) => r.status === 'pending').length})`, icon: <AlertTriangle className="w-4 h-4" /> }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              subTab === t.id ? 'bg-[#2563eb] text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-14 flex items-center justify-center text-slate-500 text-sm gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-[#2563eb]" />
          Loading Gateway...
        </div>
      ) : (
        <>
          {subTab === 'partners' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {definitions.map((def) => {
                const row = integrations.find((i) => i.partnerId === def.partnerId);
                const draft = drafts[def.partnerId] || { mode: row?.mode || 'test', fields: {} };
                const isLive = draft.mode === 'live';
                return (
                  <div key={def.partnerId} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          {def.category}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 mt-1">{def.displayName}</h3>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                          row?.healthStatus === 'configured'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {row?.healthStatus || 'unconfigured'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between bg-slate-50 rounded-xl p-2 border border-slate-200/80">
                      <span className="text-[11px] font-bold text-slate-600 pl-1">Environment</span>
                      <div className="inline-flex bg-white p-0.5 rounded-lg border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setDrafts((p) => ({ ...p, [def.partnerId]: { ...draft, mode: 'test' } }))}
                          className={`px-3 py-1 rounded-md text-[11px] font-bold ${!isLive ? 'bg-amber-500 text-white' : 'text-slate-500'}`}
                        >
                          Test
                        </button>
                        <button
                          type="button"
                          onClick={() => setDrafts((p) => ({ ...p, [def.partnerId]: { ...draft, mode: 'live' } }))}
                          className={`px-3 py-1 rounded-md text-[11px] font-bold ${isLive ? 'bg-emerald-600 text-white' : 'text-slate-500'}`}
                        >
                          Live
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {def.fields.map((field) => {
                        const fieldKey = `${def.partnerId}_${field}`;
                        const isSecret = /key|secret|token/i.test(field);
                        const savedVal = row?.configMasked?.[field];
                        return (
                          <div key={field}>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              {field} {savedVal && <span className="text-emerald-600 font-mono">({savedVal})</span>}
                            </label>
                            <div className="relative">
                              <input
                                type={isSecret && !showKey[fieldKey] ? 'password' : 'text'}
                                value={draft.fields[field] || ''}
                                onChange={(e) =>
                                  setDrafts((p) => ({
                                    ...p,
                                    [def.partnerId]: {
                                      ...draft,
                                      fields: { ...draft.fields, [field]: e.target.value }
                                    }
                                  }))
                                }
                                placeholder={savedVal ? '•••••••• (leave blank to keep)' : `Enter ${field}`}
                                className="w-full pl-3 pr-9 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                              />
                              {isSecret && (
                                <button
                                  type="button"
                                  onClick={() => setShowKey((p) => ({ ...p, [fieldKey]: !p[fieldKey] }))}
                                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                                >
                                  {showKey[fieldKey] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={savingId === def.partnerId}
                      onClick={() => savePartner(def.partnerId)}
                      className="w-full py-2 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                    >
                      {savingId === def.partnerId ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                      Save {def.partnerId.replace(/_/g, ' ')} ({draft.mode.toUpperCase()})
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {subTab === 'advisor' && (
            <div className="space-y-4">
              {advisorList.length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-white border border-slate-200 text-xs text-slate-500">
                  No Pryce Advisor consultations recorded yet.
                </div>
              ) : (
                advisorList.map((row) => (
                  <div key={row.id} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-sm font-bold text-slate-900">{row.businessName}</span>
                        <span className="ml-2 text-xs text-slate-500">{row.email}</span>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
                          row.status === 'expert_reviewed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : row.status === 'expert_requested'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-blue-50 text-[#2563eb]'
                        }`}
                      >
                        {row.status} · v{row.version}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600">
                      Recommended: <strong>{row.recommendation?.recommendedName || 'Custom Plan'}</strong> · Created {new Date(row.createdAt).toLocaleString()}
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        placeholder="Add strategist review notes..."
                        value={expertNotes[row.id] ?? row.expertNotes ?? ''}
                        onChange={(e) => setExpertNotes((p) => ({ ...p, [row.id]: e.target.value }))}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => approveAdvisor(row)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Expert Reviewed
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {subTab === 'compliance' && (
            <div className="space-y-4">
              {reviews.length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-white border border-slate-200 text-xs text-slate-500">
                  No restricted-category campaigns (loans, betting, health claims, alcohol) awaiting review.
                </div>
              ) : (
                reviews.map((r) => (
                  <div key={r.id} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{r.campaignTitle}</span>
                        <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold uppercase">{r.category}</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {r.companyName} · ARCON: <span className="font-mono">{r.arconRef || 'N/A'}</span> · NAFDAC: <span className="font-mono">{r.nafdacRef || 'N/A'}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {r.status === 'pending' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => resolveReview(r.id, 'approved')}
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => resolveReview(r.id, 'rejected')}
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </>
                      ) : (
                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${r.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          {r.status}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
