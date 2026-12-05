import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { marketingOutsourcingDetail } from '../data/content';
import { Megaphone, CheckCircle2, ArrowRight, TrendingUp, BarChart3, Target, ShieldCheck } from 'lucide-react';

interface Props {
  onOpenEvaluation: () => void;
}

export const MarketingOutsourcingPage: React.FC<Props> = ({ onOpenEvaluation }) => {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Marketing Outsourcing | Pryce Intercontinental Services Ltd";
  }, []);

  return (
    <div className="pt-8 pb-20">
      {/* Hero Banner */}
      <section className="bg-gradient-to-b from-slate-50 via-white to-white py-14 lg:py-20 border-b border-slate-100">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-blue-100/80 text-xs font-bold text-pryce-blue uppercase tracking-wider">
              
              <span>Flagship Commercial Offering</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display text-pryce-navy tracking-tight leading-[1.15]">
              {marketingOutsourcingDetail.headline}
            </h1>

            <p className="text-lg text-slate-600 leading-relaxed font-normal">
              {marketingOutsourcingDetail.overview}
            </p>

            <div className="pt-2 flex flex-wrap gap-4">
              <button
                onClick={onOpenEvaluation}
                className="inline-flex items-center space-x-2 bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white font-bold text-base px-7 py-3.5 rounded-xl shadow-md transition-all"
              >
                <span>Request Custom Marketing Squad</span>
                <ArrowRight className="w-5 h-5 text-pryce-cyan" />
              </button>
              <Link
                to="/contact"
                className="inline-flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-base px-6 py-3.5 rounded-xl transition-colors"
              >
                <span>Talk With an Expert</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* What We Deliver Grid */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-pryce-blue">
              Comprehensive Full-Funnel Capabilities
            </span>
            <h2 className="text-3xl sm:text-4xl font-black font-display text-pryce-navy">
              What We Deliver
            </h2>
            <p className="text-sm text-slate-600">
              We manage the entire demand lifecycle, from initial impression to closed revenue attribution.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8">
            {marketingOutsourcingDetail.whatWeDeliver.map((item, idx) => (
              <div
                key={idx}
                className="bg-slate-50/80 rounded-3xl p-8 border border-slate-200/80 shadow-xs hover:shadow-card hover:bg-white hover:border-pryce-blue/40 transition-all duration-300"
              >
                <div className="w-12 h-12 rounded-2xl bg-pryce-navy text-white flex items-center justify-center font-bold text-lg mb-6">
                  0{idx + 1}
                </div>
                <h3 className="text-2xl font-bold font-display text-pryce-navy mb-3">
                  {item.title}
                </h3>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal mb-6">
                  {item.description}
                </p>
                <div className="flex items-center space-x-2 text-xs font-semibold text-pryce-blue">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>Integrated KPI & Revenue SLA</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Squad Sizing & Execution Model */}
      <section className="py-16 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200 shadow-soft">
              <div className="text-xs font-bold text-pryce-blue uppercase mb-2">Tier 1: Pryce Growth (1–5 Marketers)</div>
              <h4 className="text-xl font-bold font-display text-pryce-navy mb-3">Core AI Marketing Suite</h4>
              <p className="text-xs text-slate-600 mb-6 leading-relaxed">
                Ideal for SMEs, startups, and regional businesses launching structured B2B &amp; B2C outreach.
              </p>
              <ul className="space-y-2 text-xs text-slate-700 mb-6 font-medium">
                <li>✓ Up to 10,000 emails/mo + templates</li>
                <li>✓ Customizable E-Brochure &amp; E-Flyer templates</li>
                <li>✓ Basic AI Digital Marketing ad-copy generator</li>
                <li>✓ AI Social Media management (2 channels)</li>
              </ul>
              <button
                onClick={onOpenEvaluation}
                className="w-full bg-slate-100 hover:bg-pryce-navy hover:text-white text-slate-800 font-bold py-2.5 rounded-xl text-xs transition-colors"
              >
                Evaluate Fit
              </button>
            </div>

            <div className="bg-gradient-to-br from-pryce-navy to-pryce-dark text-white p-5 sm:p-8 rounded-3xl border border-blue-400/30 shadow-card">
              <div className="text-xs font-bold text-pryce-cyan uppercase mb-2">Tier 2: Pryce Scale — Most Popular (6–25 Marketers)</div>
              <h4 className="text-xl font-bold font-display text-white mb-3">Full-Funnel AI Marketing &amp; ERP</h4>
              <p className="text-xs text-slate-300 mb-6 leading-relaxed">
                Full-funnel AI marketing, brand-locked collateral, live inventory &amp; product movement tracking, and omnichannel ShotoraAI care.
              </p>
              <ul className="space-y-2 text-xs text-slate-200 mb-6 font-medium">
                <li>✓ Up to 50,000 automated drip emails/mo</li>
                <li>✓ Brand-locked E-Brochures &amp; QR E-Flyers</li>
                <li>✓ Full AI Digital Marketing Engine &amp; ROI Optimizer</li>
                <li>✓ AI Social Media across 5 channels + ShotoraAI</li>
              </ul>
              <button
                onClick={onOpenEvaluation}
                className="w-full bg-gradient-to-r from-pryce-blue to-cyan-500 hover:opacity-90 text-white font-bold py-2.5 rounded-xl text-xs transition-opacity shadow-md"
              >
                Deploy Flagship Squad
              </button>
            </div>

            <div className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200 shadow-soft">
              <div className="text-xs font-bold text-pryce-blue uppercase mb-2">Tier 3: Pryce Enterprise (25+ Marketers)</div>
              <h4 className="text-xl font-bold font-display text-pryce-navy mb-3">Unlimited Orchestration</h4>
              <p className="text-xs text-slate-600 mb-6 leading-relaxed">
                High-volume omnichannel automation, multi-warehouse stock governance, and predictive multi-market AI orchestration.
              </p>
              <ul className="space-y-2 text-xs text-slate-700 mb-6 font-medium">
                <li>✓ Unlimited email sending + dedicated IP</li>
                <li>✓ Interactive digital catalogs &amp; motion e-flyers</li>
                <li>✓ Predictive multi-market AI Digital Engine</li>
                <li>✓ Unlimited social handles + AI sentiment listening</li>
              </ul>
              <button
                onClick={onOpenEvaluation}
                className="w-full bg-slate-100 hover:bg-pryce-navy hover:text-white text-slate-800 font-bold py-2.5 rounded-xl text-xs transition-colors"
              >
                Inquire Enterprise
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-6 sm:p-10 rounded-3xl bg-gradient-to-r from-pryce-dark via-pryce-navy to-pryce-blue text-white text-center space-y-6 shadow-xl">
            <h3 className="text-3xl font-black font-display text-white">
              Stop Paying In-House Overhead for Slow Results
            </h3>
            <p className="text-sm text-slate-200 max-w-2xl mx-auto leading-relaxed">
              Pryce gives you immediate access to a complete, agile marketing engine—planning, launching, and optimizing multi-channel campaigns that build brand authority and feed your sales pipeline.
            </p>
            <div>
              <button
                onClick={onOpenEvaluation}
                className="bg-white hover:bg-slate-100 text-pryce-navy font-bold text-sm px-8 py-3.5 rounded-xl shadow-md transition-all"
              >
                Get a Free Marketing & Pipeline Evaluation
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
