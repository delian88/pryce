import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  ShieldCheck,
  Workflow
} from 'lucide-react';
import {
  lifecycleSteps,
  implementationTimeline,
  platformArchitectureTable,
  slaBenchmarks
} from '../data/content';

interface HowWeWorkPageProps {
  onOpenEvaluation: (preset?: { tier?: string; billingCycle?: 'weekly' | 'monthly' | 'annual' }) => void;
}

export const HowWeWorkPage: React.FC<HowWeWorkPageProps> = ({ onOpenEvaluation }) => {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'How We Work | Pryce Intercontinental Services Ltd';
  }, []);

  return (
    <div className="pt-6 pb-20">
      {/* Hero Banner (Part 3.1) */}
      <section className="bg-gradient-to-b from-slate-50 via-white to-white py-14 lg:py-20 border-b border-slate-100">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-blue-100/80 text-xs font-bold text-pryce-blue uppercase tracking-wider">
              <Workflow className="w-4 h-4 text-pryce-blue" />
              <span>6-Step Operational Workflow</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display text-pryce-navy tracking-tight leading-[1.15]">
              How Pryce Works: From Subscription to Live Market Execution
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              We unite KYM-vetted human marketers, AI marketing tools, administrative &amp; inventory controls, and integrated ShotoraAI customer care into a seamless six-step workflow—so you go to market faster with total visibility.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row gap-3 sm:gap-4">
              <button
                onClick={() => onOpenEvaluation()}
                className="inline-flex items-center justify-center space-x-2 bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white font-bold text-sm sm:text-base px-7 py-3.5 rounded-xl shadow-md transition-all"
              >
                <span>Schedule a Demo</span>
                <ArrowRight className="w-4 h-4 text-pryce-cyan" />
              </button>
              <Link
                to="/pricing"
                className="inline-flex items-center justify-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm sm:text-base px-6 py-3.5 rounded-xl transition-colors"
              >
                <span>View Subscription Tiers</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Step-by-Step Subscription Lifecycle (Part 3.2) */}
      <section className="py-16 lg:py-24 bg-white">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-pryce-blue">
              Step-by-Step Subscription Lifecycle
            </span>
            <h2 className="text-3xl sm:text-4xl font-black font-display text-pryce-navy">
              Six Steps to a Fully Managed Commercial Engine
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Every milestone from workspace configuration and KYM verification to live ShotoraAI care and automated bank payouts.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8">
            {lifecycleSteps.map((item) => (
              <div
                key={item.step}
                className="bg-slate-50/80 hover:bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 hover:border-pryce-blue/40 shadow-xs hover:shadow-card transition-all duration-300"
              >
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-pryce-navy text-white flex items-center justify-center font-black font-display text-base shrink-0">
                    {item.step}
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-pryce-blue">
                    Step {Number(item.step)}
                  </span>
                </div>

                <h3 className="text-xl font-bold font-display text-pryce-navy mb-3">
                  {item.title}
                </h3>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {item.description}
                </p>

                {item.bullets && (
                  <div className="mt-4 space-y-2.5 pt-4 border-t border-slate-200/70">
                    {item.bullets.map((b, idx) => (
                      <div key={idx} className="flex items-start space-x-2.5 text-xs sm:text-sm">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <p className="text-slate-600 leading-relaxed">
                          <span className="font-bold text-pryce-navy">{b.label}: </span>
                          {b.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7-10 Business Days Implementation Timeline (Part 6.3) */}
      <section className="py-16 lg:py-20 bg-slate-50 border-y border-slate-200/80">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-100 text-xs font-bold text-pryce-blue uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5" />
              <span>Rapid Rollout</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black font-display text-pryce-navy">
              7–10 Business Day Implementation Timeline
            </h2>
            <p className="text-sm text-slate-600">
              From kickoff workshop to live campaigns, KYM-verified field deployment, and active ShotoraAI channels.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {implementationTimeline.map((phase, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-soft flex flex-col justify-between"
              >
                <div>
                  <span className="inline-block text-xs font-bold px-3 py-1 rounded-full bg-pryce-navy text-white mb-4">
                    {phase.timeline}
                  </span>
                  <h3 className="text-base font-bold font-display text-pryce-navy mb-2">
                    {phase.phase}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {phase.milestones}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Platform Architecture Table (Part 3.3) */}
      <section className="py-16 lg:py-24 bg-white">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-100 text-xs font-bold text-pryce-navy uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5 text-pryce-blue" />
              <span>Platform Architecture</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black font-display text-pryce-navy">
              Everything Included Under One Roof
            </h2>
          </div>

          <div className="overflow-x-auto rounded-3xl border border-slate-200 shadow-soft">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-pryce-navy text-white text-xs sm:text-sm font-display">
                  <th className="py-4 px-5 font-bold">Subscription Pillar</th>
                  <th className="py-4 px-5 font-bold">Included Tools &amp; Managed Services</th>
                  <th className="py-4 px-5 font-bold">Commercial Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                {platformArchitectureTable.map((row, idx) => (
                  <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                    <td className="py-4 px-5 font-bold text-pryce-navy whitespace-nowrap">
                      {row.pillar}
                    </td>
                    <td className="py-4 px-5 text-slate-700">{row.tools}</td>
                    <td className="py-4 px-5 text-slate-600">{row.impact}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SLA Benchmarks (Part 7.4) */}
      <section className="py-16 bg-slate-50 border-t border-slate-200/80">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-100 text-xs font-bold text-emerald-800 uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Service Level Agreement (SLA)</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black font-display text-pryce-navy">
              Contractual Performance Standards &amp; Governance
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {slaBenchmarks.map((sla, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs"
              >
                <div className="text-xs font-bold uppercase tracking-wider text-pryce-blue mb-1">
                  {sla.area}
                </div>
                <div className="text-xl font-black font-display text-pryce-navy mb-2">
                  {sla.benchmark}
                </div>
                <p className="text-xs text-slate-600 mb-3">{sla.metric}</p>
                <div className="pt-3 border-t border-slate-100 text-[11px] font-medium text-emerald-700">
                  SLA Remedy: {sla.remedy}
                </div>
              </div>
            ))}
          </div>

          {/* Bottom CTA */}
          <div className="mt-14 p-6 sm:p-10 rounded-3xl bg-gradient-to-r from-pryce-dark via-pryce-navy to-pryce-blue text-white text-center space-y-5 shadow-xl">
            <h3 className="text-2xl sm:text-3xl font-black font-display text-white">
              Ready to Launch Your Commercial Workspace in 7–10 Days?
            </h3>
            <p className="text-sm text-slate-200 max-w-2xl mx-auto">
              Book a walkthrough of Pryce’s KYM verification, AI Marketing Suite, ERP inventory controls, and live ShotoraAI customer care.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                onClick={() => onOpenEvaluation()}
                className="w-full sm:w-auto bg-white hover:bg-slate-100 text-pryce-navy font-bold text-sm px-8 py-3.5 rounded-xl shadow-md transition-colors"
              >
                Start Your Subscription
              </button>
              <Link
                to="/pricing"
                className="w-full sm:w-auto bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-sm px-8 py-3.5 rounded-xl transition-colors"
              >
                Compare Pricing &amp; Tiers
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
