import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Loader2,
  MapPin,
  Megaphone,
  Radio,
  RotateCcw,
  ShieldCheck,
  TrendingUp
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useAuth } from '../context/AuthContext';
import { tenantFetch } from '../lib/tenantApi';

const AUTOSAVE_KEY = 'pryce_advisor_draft_v1';

interface AdvisorResult {
  id: string;
  status: string;
  version: number;
  businessName: string;
  recommendation: {
    recommendedSlug: string;
    recommendedName: string;
    category: 'digital' | 'mother';
    rationale: string;
    pricing: {
      currency: string;
      monthlyFeeKobo: number;
      vatKobo: number;
      monthlyTotalKobo: number;
      quarterlyTotalKobo: number;
      annualTotalKobo: number;
      suggestedAdWalletKobo: number;
    };
    expectedResults: {
      estimatedMonthlyLeads: number;
      estimatedMonthlyReach: number;
      targetCostPerLeadNaira: number;
      timeToLiveDays: number;
    };
    roadmap90Days: Array<{ phase: string; focus: string; deliverables: string[] }>;
    campaignCalendar: Array<{ week: string; startDate: string; channel: string; activity: string }>;
    offlineBasket: Array<{ id: string; title: string; mediaType: string; state: string; rateKobo: number; estimatedReach: number }>;
    adScripts: { radio30s: string; ugcHook: string };
  };
}

export const AdvisorPage: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const { formatCurrency } = useSiteConfig();
  const { company } = useAuth();

  const [form, setForm] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(AUTOSAVE_KEY) || 'null');
      if (saved && typeof saved === 'object') return saved;
    } catch {
      // ignore
    }
    return {
      businessName: company?.companyName || '',
      website: '',
      industry: company?.industry || 'Retail & E-Commerce',
      monthlyRevenueBand: '₦1m – ₦15m / month',
      monthlyBudgetNaira: '250000',
      primaryGoal: 'Generate qualified leads & WhatsApp sales',
      targetAudience: 'Urban working professionals & SMEs',
      locations: 'Lagos, Abuja, Port Harcourt',
      currentChannels: ['Instagram', 'WhatsApp'],
      needsOfflineMedia: false,
      needsFieldMarketers: false,
      email: company?.email || '',
      phone: company?.phone || ''
    };
  });

  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<AdvisorResult | null>(null);
  const [requestingExpert, setRequestingExpert] = useState(false);

  useEffect(() => {
    if (!embedded) {
      document.title = 'Pryce Advisor — Free AI Marketing Plan & 90-Day Roadmap | Pryce';
    }
  }, [embedded]);

  useEffect(() => {
    try {
      localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(form));
    } catch {
      // ignore
    }
  }, [form]);

  const toggleChannel = (ch: string) => {
    setForm((p: any) => {
      const exists = (p.currentChannels || []).includes(ch);
      return {
        ...p,
        currentChannels: exists
          ? p.currentChannels.filter((c: string) => c !== ch)
          : [...(p.currentChannels || []), ch]
      };
    });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.businessName.trim()) {
      toast.error('Please enter your business name.');
      return;
    }
    setGenerating(true);
    try {
      const payload = {
        ...form,
        monthlyBudgetNaira: Number(form.monthlyBudgetNaira) || 150000
      };
      let session: AdvisorResult;
      if (company) {
        const res = await tenantFetch<{ session: AdvisorResult }>('/advisor', { method: 'POST', body: payload });
        if (!res.ok) throw new Error(res.data?.message || 'Unable to generate plan.');
        session = res.data.session;
      } else {
        const res = await fetch('/api/public/advisor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.message || 'Unable to generate plan.');
        session = data.session;
      }
      setResult(session);
      toast.success('Your 90-day Pryce marketing plan is ready!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to generate Advisor consultation.');
    } finally {
      setGenerating(false);
    }
  };

  const handleRequestExpert = async () => {
    if (!result) return;
    if (!company) {
      toast.info('Create your free 7-day workspace to submit this plan to a Pryce Strategist.');
      navigate(`/register?plan=${result.recommendation.recommendedSlug}`);
      return;
    }
    setRequestingExpert(true);
    try {
      const res = await tenantFetch<{ session: AdvisorResult }>(`/advisor/${result.id}/request-expert`, { method: 'POST' });
      if (!res.ok) throw new Error(res.data?.message || 'Unable to submit for expert review.');
      setResult(res.data.session);
      toast.success('Submitted to our Strategist Review Desk! You will be notified once marked Expert Reviewed.');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setRequestingExpert(false);
    }
  };

  return (
    <div className={embedded ? 'space-y-6' : 'pt-28 pb-20 bg-[#fafcff] min-h-screen'}>
      <div className={embedded ? '' : 'max-w-5xl mx-auto px-4 sm:px-6 space-y-8'}>
        {/* Header */}
        <div className="rounded-3xl bg-gradient-to-r from-[#1e2756] via-[#253b80] to-[#2563eb] p-6 sm:p-8 text-white shadow-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-bold uppercase tracking-wider mb-3">
            <Bot className="w-4 h-4 text-sky-300" />
            Free AI Consultation · Autosaves Progress
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Pryce Advisor — Get Your Custom 90-Day Marketing Plan
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-2 max-w-2xl">
            Answer 7 quick questions about your business. Our rules engine recommends the exact Pryce Digital bundle or Mother Subscription, calculates 7.5% VAT &amp; Ad Wallet budget, builds a dated campaign calendar, and drafts your radio &amp; UGC ad scripts.
          </p>
        </div>

        {!result ? (
          <form onSubmit={handleGenerate} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">1. Business Name *</label>
                <input
                  required
                  type="text"
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  placeholder="e.g. Zuri Foods Nigeria Ltd"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#2563eb]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">2. Website or Instagram / Social Link (Pre-fill)</label>
                <input
                  type="text"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  placeholder="https://yourbrand.com or @yourbrand"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#2563eb]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">3. Industry / Category *</label>
                <select
                  value={form.industry}
                  onChange={(e) => setForm({ ...form, industry: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option>Retail &amp; E-Commerce</option>
                  <option>FMCG &amp; Food / Beverage</option>
                  <option>Fintech &amp; Financial Services</option>
                  <option>Real Estate &amp; Construction</option>
                  <option>Healthcare &amp; Diagnostics</option>
                  <option>Education &amp; EdTech</option>
                  <option>Logistics &amp; Mobility</option>
                  <option>B2B SaaS / Enterprise Services</option>
                  <option>Fashion, Beauty &amp; Hospitality</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">4. Monthly Revenue Band</label>
                <select
                  value={form.monthlyRevenueBand}
                  onChange={(e) => setForm({ ...form, monthlyRevenueBand: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option>Under ₦1m / month</option>
                  <option>₦1m – ₦15m / month</option>
                  <option>₦15m – ₦50m / month</option>
                  <option>₦50m+ / month (Multi-city / National)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">5. Monthly Marketing Budget (₦ NGN)</label>
                <input
                  type="number"
                  min={50000}
                  step={10000}
                  value={form.monthlyBudgetNaira}
                  onChange={(e) => setForm({ ...form, monthlyBudgetNaira: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">6. Target Cities / States</label>
                <input
                  type="text"
                  value={form.locations}
                  onChange={(e) => setForm({ ...form, locations: e.target.value })}
                  placeholder="Lagos, Abuja, Port Harcourt, Kano..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">7. Primary 90-Day Goal</label>
                <input
                  type="text"
                  value={form.primaryGoal}
                  onChange={(e) => setForm({ ...form, primaryGoal: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Ideal Buyer / Audience</label>
                <input
                  type="text"
                  value={form.targetAudience}
                  onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Current Active Channels</label>
              <div className="flex flex-wrap gap-2">
                {['Instagram', 'WhatsApp', 'Facebook', 'TikTok', 'LinkedIn', 'Google Search', 'Email / SMS', 'Radio / Billboards'].map((ch) => {
                  const active = (form.currentChannels || []).includes(ch);
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => toggleChannel(ch)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                        active ? 'bg-[#2563eb] text-white border-[#2563eb]' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 bg-slate-50/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.needsFieldMarketers}
                  onChange={(e) => setForm({ ...form, needsFieldMarketers: e.target.checked })}
                  className="mt-1 accent-[#2563eb]"
                />
                <div>
                  <div className="text-xs font-bold text-slate-800">Include KYM-Vetted Marketers &amp; ERP (Mother Subscription)</div>
                  <div className="text-[11px] text-slate-500">Adds recruited marketers, IgniteERP sync, commissions &amp; ShotoraAI call center.</div>
                </div>
              </label>

              <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 bg-slate-50/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.needsOfflineMedia}
                  onChange={(e) => setForm({ ...form, needsOfflineMedia: e.target.checked })}
                  className="mt-1 accent-[#2563eb]"
                />
                <div>
                  <div className="text-xs font-bold text-slate-800">Include Phase 2 Billboards, LED &amp; Radio Media Plan</div>
                  <div className="text-[11px] text-slate-500">Pre-fills a Phase 2 outdoor/broadcast basket with live Naira rates &amp; scripts.</div>
                </div>
              </label>
            </div>

            {!company && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Work Email (to save your plan)</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@company.com"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp / Phone Number</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+234 80..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={generating}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#2563eb] hover:bg-blue-700 text-white text-sm font-bold shadow-md disabled:opacity-60"
              >
                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
                {generating ? 'Building Your 90-Day Plan...' : 'Generate My Free 90-Day Plan'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-6">
            {/* Recommended Plan Hero Card */}
            <div className="bg-white rounded-3xl border-2 border-[#2563eb] p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-[#2563eb] text-xs font-bold uppercase">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Recommended Plan · {result.status === 'expert_reviewed' ? 'Expert Reviewed' : 'Rules Engine + AI Blueprint'}
                  </div>
                  <h2 className="text-2xl font-extrabold text-slate-900 mt-2">{result.recommendation.recommendedName}</h2>
                  <p className="text-sm text-slate-600 mt-1 max-w-2xl">{result.recommendation.rationale}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setResult(null)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Edit Answers
                  </button>
                  <button
                    type="button"
                    disabled={requestingExpert || result.status === 'expert_requested'}
                    onClick={handleRequestExpert}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold disabled:opacity-60"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    {result.status === 'expert_requested' ? 'Sent to Strategist Desk' : 'Have an Expert Check This'}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(company ? '/dashboard/settings/billing' : `/register?plan=${result.recommendation.recommendedSlug}`)}
                    className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#2563eb] hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-md"
                  >
                    Buy Recommended Plan <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Cost Split + 7.5% VAT + Expected Results */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] font-bold uppercase text-slate-400">Monthly Plan (excl. VAT)</div>
                  <div className="text-xl font-extrabold text-slate-900 mt-1">
                    {formatCurrency(result.recommendation.pricing.monthlyFeeKobo / 100)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    +7.5% VAT: {formatCurrency(result.recommendation.pricing.vatKobo / 100)}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200">
                  <div className="text-[11px] font-bold uppercase text-[#2563eb]">Total Monthly (incl. VAT)</div>
                  <div className="text-xl font-extrabold text-[#1e2756] mt-1">
                    {formatCurrency(result.recommendation.pricing.monthlyTotalKobo / 100)}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Quarterly (5% off): {formatCurrency(result.recommendation.pricing.quarterlyTotalKobo / 100)}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] font-bold uppercase text-slate-400">Suggested Ad Wallet</div>
                  <div className="text-xl font-extrabold text-emerald-700 mt-1">
                    {formatCurrency(result.recommendation.pricing.suggestedAdWalletKobo / 100)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Passed through at cost · Never overspent</div>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] font-bold uppercase text-slate-400">Projected Monthly Output</div>
                  <div className="text-xl font-extrabold text-slate-900 mt-1">
                    {result.recommendation.expectedResults.estimatedMonthlyLeads.toLocaleString()} Leads
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    ~{result.recommendation.expectedResults.estimatedMonthlyReach.toLocaleString()} reach · Live in {result.recommendation.expectedResults.timeToLiveDays} days
                  </div>
                </div>
              </div>
            </div>

            {/* 90-Day Roadmap */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {result.recommendation.roadmap90Days.map((phase) => (
                <div key={phase.phase} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#2563eb]">{phase.phase}</div>
                  <p className="text-xs text-slate-500">{phase.focus}</p>
                  <ul className="space-y-2 pt-1">
                    {phase.deliverables.map((d) => (
                      <li key={d} className="flex items-start gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Dated Campaign Calendar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#2563eb]" />
                <h3 className="text-sm font-bold text-slate-900">Dated 90-Day Campaign Calendar</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-400">
                      <th className="py-2 px-3">Week</th>
                      <th className="py-2 px-3">Start Date</th>
                      <th className="py-2 px-3">Channel</th>
                      <th className="py-2 px-3">Activity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.recommendation.campaignCalendar.map((c) => (
                      <tr key={c.week}>
                        <td className="py-2.5 px-3 font-bold text-slate-800">{c.week}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-500">{c.startDate}</td>
                        <td className="py-2.5 px-3 font-semibold text-[#2563eb]">{c.channel}</td>
                        <td className="py-2.5 px-3 text-slate-700">{c.activity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pre-Filled Offline Basket + Ad Scripts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4 text-[#2563eb]" />
                  <h3 className="text-sm font-bold text-slate-900">Radio / Voice &amp; UGC Ad Scripts (ADV-5)</h3>
                </div>
                <pre className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                  {result.recommendation.adScripts.radio30s}
                </pre>
                <pre className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-100 text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                  {result.recommendation.adScripts.ugcHook}
                </pre>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-[#2563eb]" />
                  <h3 className="text-sm font-bold text-slate-900">Pre-Filled Phase 2 Offline Media Basket</h3>
                </div>
                {result.recommendation.offlineBasket.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Offline media was not selected. You can configure Billboards, LED Gantries, Radio, TV, and Transit anytime inside the Phase 2 Media Configurator.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {result.recommendation.offlineBasket.map((item) => (
                      <div key={item.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-xs font-bold text-slate-800">{item.title}</div>
                          <div className="text-[11px] text-slate-500 inline-flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3" /> {item.state} · {item.mediaType} · {item.estimatedReach.toLocaleString()} reach
                          </div>
                        </div>
                        <div className="text-xs font-extrabold text-[#2563eb] shrink-0">
                          {formatCurrency(item.rateKobo / 100)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="pt-2 flex items-center gap-2 text-[11px] text-slate-500">
                  <FileText className="w-3.5 h-3.5 text-[#2563eb]" />
                  Includes 48-hour slot holds, ARCON vetting tracking &amp; Proof of Performance.
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
