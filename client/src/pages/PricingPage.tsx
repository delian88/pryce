import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  ArrowRight,
  Layers,
  PlusCircle,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  ShieldCheck
} from 'lucide-react';
import {
  pricingTiers,
  featureMatrixGroups,
  modularAddOns,
  pricingFaqs
} from '../data/content';
import { useSiteConfig } from '../context/SiteConfigContext';

interface PricingPageProps {
  onOpenEvaluation: (preset?: { tier?: string; billingCycle?: 'weekly' | 'monthly' | 'annual' }) => void;
}

const FALLBACK_PRICES: Record<'growth' | 'scale' | 'enterprise', { weekly: number; monthly: number; annual: number }> = {
  growth: { weekly: 45000, monthly: 150000, annual: 1530000 },
  scale: { weekly: 110000, monthly: 380000, annual: 3876000 },
  enterprise: { weekly: 260000, monthly: 900000, annual: 9180000 }
};

export const PricingPage: React.FC<PricingPageProps> = ({ onOpenEvaluation }) => {
  const { packages: livePackages, formatCurrency } = useSiteConfig();
  const [billingCycle, setBillingCycle] = useState<'weekly' | 'monthly' | 'annual'>('monthly');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'Pricing & Subscription Plans | Pryce Intercontinental Services Ltd';
  }, []);

  const tierSelectValue = (id: 'growth' | 'scale' | 'enterprise') => {
    if (id === 'growth') return 'Pryce Growth (1–5 Marketers)';
    if (id === 'scale') return 'Pryce Scale (6–25 Marketers)';
    return 'Pryce Enterprise (25+ Marketers)';
  };

  return (
    <div className="pt-6 pb-20">
      {/* Hero Banner (Part 4.1) */}
      <section className="bg-gradient-to-b from-slate-50 via-white to-white py-14 lg:py-20 border-b border-slate-100">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-blue-100/80 text-xs font-bold text-pryce-blue uppercase tracking-wider">
              <Layers className="w-4 h-4 text-pryce-blue" />
              <span>Subscription Tiers &amp; Hybrid Pricing</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display text-pryce-navy tracking-tight leading-[1.15]">
              Predictable Subscriptions Built to Scale Your Revenue Engine
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              Replace scattered recruitment fees, disconnected marketing software, inventory spreadsheets, and call center overhead with one unified subscription. Choose the Pryce plan that fits your team size, channels, and growth stage.
            </p>

            {/* Weekly / Monthly / Yearly Billing Toggle */}
            <div className="pt-4 flex flex-col items-center space-y-3">
              <div className="inline-flex flex-wrap items-center justify-center gap-1 p-1.5 bg-slate-100 rounded-2xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setBillingCycle('weekly')}
                  className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                    billingCycle === 'weekly'
                      ? 'bg-pryce-navy text-white shadow-sm'
                      : 'text-slate-600 hover:text-pryce-navy'
                  }`}
                >
                  Weekly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                    billingCycle === 'monthly'
                      ? 'bg-pryce-navy text-white shadow-sm'
                      : 'text-slate-600 hover:text-pryce-navy'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('annual')}
                  className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center space-x-2 ${
                    billingCycle === 'annual'
                      ? 'bg-pryce-navy text-white shadow-sm'
                      : 'text-slate-600 hover:text-pryce-navy'
                  }`}
                >
                  <span>Yearly</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500 text-white font-bold">
                    Save 15%
                  </span>
                </button>
              </div>
              <p className="text-xs text-slate-500">
                {billingCycle === 'weekly'
                  ? 'Flexible weekly billing for rapid product launches and short-term campaigns.'
                  : billingCycle === 'annual'
                    ? 'Yearly billing saves 15% compared to standard monthly subscriptions.'
                    : 'Switch to Yearly Billing to save 15%, or choose Weekly for flexible short-term campaigns.'}
              </p>
            </div>
          </div>

          {/* Hybrid Pricing Explainer */}
          <div className="mt-10 max-w-4xl mx-auto p-5 sm:p-6 rounded-2xl bg-blue-50/70 border border-blue-100 text-left flex flex-col sm:flex-row items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-pryce-navy text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-pryce-cyan" />
            </div>
            <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              <span className="font-bold text-pryce-navy">How Pryce Pricing Works: </span>
              Every subscription combines two transparent components: <strong>(1) Monthly Platform &amp; AI Base Fee</strong> covering your Marketing Tools Suite, Administrative/ERP modules, and integrated ShotoraAI channel allocations, and <strong>(2) Per-Marketer Seat Fee</strong> covering recruitment, KYM background verification, QR Digital ID, brand &amp; CRM training, supervision, and bank payout administration.
            </div>
          </div>
        </div>
      </section>

      {/* 3-Tier Cards (Part 4.2) */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 xl:gap-8 items-stretch">
            {pricingTiers.map((tier) => (
              <div
                key={tier.id}
                className={`rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 ${
                  tier.popular
                    ? 'bg-gradient-to-br from-pryce-navy via-pryce-dark to-[#131640] text-white border-2 border-pryce-cyan/60 shadow-2xl relative'
                    : 'bg-slate-50/70 hover:bg-white text-slate-800 border border-slate-200/80 shadow-soft'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`text-xs font-bold uppercase tracking-wider ${
                        tier.popular ? 'text-pryce-cyan' : 'text-pryce-blue'
                      }`}
                    >
                      {tier.teamSize}
                    </span>
                    {tier.badge && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-cyan-400/20 text-cyan-200 border border-cyan-400/40">
                        {tier.badge}
                      </span>
                    )}
                  </div>

                  <h2
                    className={`text-2xl sm:text-3xl font-black font-display mb-2 ${
                      tier.popular ? 'text-white' : 'text-pryce-navy'
                    }`}
                  >
                    {tier.name}
                  </h2>

                  <p
                    className={`text-xs sm:text-sm leading-relaxed mb-6 ${
                      tier.popular ? 'text-slate-200' : 'text-slate-600'
                    }`}
                  >
                    {tier.tagline}
                  </p>

                  {/* Pricing Component Box (live from Admin packages & currency) */}
                  {(() => {
                    const livePkg = livePackages.find((p) => p.slug === tier.id);
                    const fb = FALLBACK_PRICES[tier.id];
                    const weeklyPrice = livePkg && livePkg.weeklyPrice > 0 ? livePkg.weeklyPrice : fb.weekly;
                    const monthlyPrice = livePkg && livePkg.monthlyPrice > 0 ? livePkg.monthlyPrice : fb.monthly;
                    const annualPrice = livePkg && livePkg.annualPrice > 0 ? livePkg.annualPrice : fb.annual;
                    const activePrice =
                      billingCycle === 'weekly'
                        ? weeklyPrice
                        : billingCycle === 'annual'
                          ? annualPrice
                          : monthlyPrice;
                    const cycleSuffix =
                      billingCycle === 'weekly' ? 'week' : billingCycle === 'annual' ? 'year' : 'month';
                    return (
                      <div
                        className={`p-4 rounded-2xl mb-6 ${
                          tier.popular
                            ? 'bg-white/10 border border-white/15'
                            : 'bg-white border border-slate-200/80'
                        }`}
                      >
                        <div
                          className={`text-xl sm:text-2xl font-black font-display ${
                            tier.popular ? 'text-white' : 'text-pryce-navy'
                          }`}
                        >
                          {formatCurrency(activePrice, livePkg?.currency)}
                          <span className={`text-xs sm:text-sm font-semibold ml-1 ${tier.popular ? 'text-cyan-200' : 'text-slate-500'}`}>
                            / {cycleSuffix}
                          </span>
                        </div>
                        <div
                          className={`text-[11px] font-semibold mt-1 ${
                            tier.popular ? 'text-cyan-200' : 'text-pryce-blue'
                          }`}
                        >
                          {billingCycle === 'weekly'
                            ? 'Flexible Weekly Plan'
                            : billingCycle === 'annual'
                              ? 'Yearly Plan · Save 15%'
                              : 'Standard Monthly Plan'}
                        </div>
                        <div
                          className={`mt-2.5 pt-2.5 border-t grid grid-cols-3 gap-1.5 text-[10px] ${
                            tier.popular ? 'border-white/10 text-slate-200' : 'border-slate-100 text-slate-500'
                          }`}
                        >
                          <div>
                            <div className="opacity-75">Weekly</div>
                            <div className="font-bold">{formatCurrency(weeklyPrice, livePkg?.currency)}</div>
                          </div>
                          <div>
                            <div className="opacity-75">Monthly</div>
                            <div className="font-bold">{formatCurrency(monthlyPrice, livePkg?.currency)}</div>
                          </div>
                          <div>
                            <div className="opacity-75">Yearly</div>
                            <div className="font-bold">{formatCurrency(annualPrice, livePkg?.currency)}</div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Highlights */}
                  <div className="space-y-4 mb-8">
                    {tier.highlights.map((h, i) => (
                      <div key={i} className="flex items-start space-x-2.5 text-xs">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            tier.popular ? 'text-pryce-cyan' : 'text-emerald-500'
                          }`}
                        />
                        <div>
                          <div
                            className={`font-bold mb-0.5 ${
                              tier.popular ? 'text-white' : 'text-pryce-navy'
                            }`}
                          >
                            {h.category}
                          </div>
                          <p
                            className={`leading-relaxed ${
                              tier.popular ? 'text-slate-300' : 'text-slate-600'
                            }`}
                          >
                            {h.detail}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() =>
                    onOpenEvaluation({
                      tier: tierSelectValue(tier.id),
                      billingCycle
                    })
                  }
                  className={`w-full inline-flex items-center justify-center space-x-2 font-bold text-sm py-3.5 px-6 rounded-xl transition-all shadow-md ${
                    tier.popular
                      ? 'bg-gradient-to-r from-pryce-blue to-cyan-500 hover:opacity-95 text-white'
                      : 'bg-pryce-navy hover:bg-pryce-dark text-white'
                  }`}
                >
                  <span>{tier.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Comprehensive 3-Tier Feature Matrix (Part 5) */}
      <section className="py-16 lg:py-24 bg-slate-50 border-y border-slate-200/80">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-pryce-blue">
              Module-by-Module Comparison
            </span>
            <h2 className="text-2xl sm:text-4xl font-black font-display text-pryce-navy">
              3-Tier Subscription Feature Matrix
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Allocations and SLA windows below reflect standard baseline configurations across Pryce Growth, Pryce Scale, and Pryce Enterprise; custom thresholds can be defined in your executed Order Form.
            </p>
          </div>

          <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-soft">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-pryce-navy text-white text-xs sm:text-sm font-display">
                  <th className="py-4 px-5 font-bold w-1/4">Feature / Capability</th>
                  <th className="py-4 px-5 font-bold w-1/4">Pryce Growth</th>
                  <th className="py-4 px-5 font-bold w-1/4 bg-pryce-blue/90">
                    Pryce Scale (Most Popular)
                  </th>
                  <th className="py-4 px-5 font-bold w-1/4">Pryce Enterprise</th>
                </tr>
              </thead>
              <tbody className="text-xs sm:text-sm divide-y divide-slate-200">
                {featureMatrixGroups.map((group, gIdx) => (
                  <React.Fragment key={gIdx}>
                    <tr className="bg-blue-50/90">
                      <td
                        colSpan={4}
                        className="py-3 px-5 text-xs font-black uppercase tracking-wider text-pryce-navy"
                      >
                        {group.groupTitle}
                      </td>
                    </tr>
                    {group.rows.map((row, rIdx) => (
                      <tr key={rIdx} className={rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                        <td className="py-3.5 px-5 font-bold text-slate-800">{row.feature}</td>
                        <td className="py-3.5 px-5 text-slate-600">{row.growth}</td>
                        <td className="py-3.5 px-5 text-slate-800 font-medium bg-blue-50/30">
                          {row.scale}
                        </td>
                        <td className="py-3.5 px-5 text-slate-700">{row.enterprise}</td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Modular Add-Ons & Billing FAQs (Part 4.3) */}
      <section className="py-16 lg:py-24 bg-white">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Modular Add-Ons */}
            <div className="lg:col-span-5 bg-slate-50 rounded-3xl p-6 sm:p-8 border border-slate-200/80 space-y-5">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-100 text-xs font-bold text-pryce-blue uppercase tracking-wider">
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Flexible Modular Add-Ons</span>
              </div>
              <h3 className="text-2xl font-black font-display text-pryce-navy">
                Expand Capacity Anytime
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Add prorated seats, AI call center top-ups, or treasury modules to any active Pryce subscription without renegotiating your core plan.
              </p>

              <ul className="space-y-3 pt-2">
                {modularAddOns.map((addon, idx) => (
                  <li
                    key={idx}
                    className="flex items-center space-x-3 bg-white p-3.5 rounded-xl border border-slate-200/70 text-xs sm:text-sm font-semibold text-pryce-navy"
                  >
                    <CheckCircle2 className="w-4 h-4 text-pryce-blue shrink-0" />
                    <span>{addon}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => onOpenEvaluation({ billingCycle })}
                className="w-full mt-2 bg-pryce-navy hover:bg-pryce-dark text-white font-bold text-sm py-3.5 rounded-xl shadow-md transition-colors"
              >
                Request Custom Proposal with Add-Ons
              </button>
            </div>

            {/* Billing & ShotoraAI FAQs */}
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-100 text-xs font-bold text-pryce-navy uppercase tracking-wider">
                <HelpCircle className="w-3.5 h-3.5 text-pryce-blue" />
                <span>Billing &amp; ShotoraAI FAQs</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black font-display text-pryce-navy mb-4">
                Frequently Asked Subscription Questions
              </h3>

              <div className="space-y-3">
                {pricingFaqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50/70 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-pryce-navy hover:bg-slate-100/70 transition-colors"
                      >
                        <span>{faq.q}</span>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-pryce-blue shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-200/60 pt-3 bg-white">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
