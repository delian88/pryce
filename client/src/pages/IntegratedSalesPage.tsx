import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, CheckCircle2, ArrowRight, TrendingUp, Users, Target, ShieldCheck } from 'lucide-react';

interface Props {
  onOpenEvaluation: () => void;
}

export const IntegratedSalesPage: React.FC<Props> = ({ onOpenEvaluation }) => {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Integrated B2B & B2C Sales Outsourcing | Pryce";
  }, []);

  return (
    <div className="pt-8 pb-20">
      {/* Hero Banner */}
      <section className="bg-gradient-to-b from-slate-50 via-white to-white py-16 lg:py-24 xl:py-28 2xl:py-32 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-blue-100 text-xs font-bold text-pryce-blue uppercase tracking-wider">
              <BarChart3 className="w-4 h-4 text-pryce-cyan" />
              <span>Revenue Conversion Engine</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl xl:text-7xl font-black font-display text-pryce-navy tracking-tight leading-[1.15]">
              Accelerate Pipeline Velocity & Revenue Conversion
            </h1>

            <p className="text-lg text-slate-600 leading-relaxed font-normal">
              Accelerate pipeline velocity and revenue conversion with end-to-end inside sales teams trained in lead qualification, outbound acquisition, consultative closing, and account growth.
            </p>

            <div className="pt-2 flex flex-wrap gap-4">
              <button
                onClick={onOpenEvaluation}
                className="inline-flex items-center space-x-2 bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white font-bold text-base px-7 py-3.5 rounded-xl shadow-md transition-all"
              >
                <span>Deploy Inside Sales Unit</span>
                <ArrowRight className="w-5 h-5 text-pryce-cyan" />
              </button>
              <Link
                to="/contact"
                className="inline-flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-base px-6 py-3.5 rounded-xl transition-colors"
              >
                <span>Discuss Commission & Retainer Models</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Pillars of Integrated Sales */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-pryce-blue">
              Comprehensive Sales Architecture
            </span>
            <h2 className="text-3xl sm:text-4xl font-black font-display text-pryce-navy">
              End-to-End Inside Sales Execution
            </h2>
            <p className="text-sm text-slate-600">
              From the moment an inbound MQL enters your CRM to proactive contract renewals and account expansion.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8">
            <div className="bg-slate-50/80 rounded-3xl p-8 border border-slate-200/80 shadow-xs hover:shadow-card hover:bg-white hover:border-pryce-blue/40 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-pryce-navy text-white flex items-center justify-center font-bold text-lg mb-6">
                01
              </div>
              <h3 className="text-2xl font-bold font-display text-pryce-navy mb-3">
                Lead Qualification & Rapid Response
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed font-normal mb-6">
                5-minute inbound speed-to-lead cadences that connect with high-intent decision-makers before competitors even review their notifications.
              </p>
              <div className="flex items-center space-x-2 text-xs font-semibold text-pryce-blue">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>BANT & MEDDPICC Lead Vetting</span>
              </div>
            </div>

            <div className="bg-slate-50/80 rounded-3xl p-8 border border-slate-200/80 shadow-xs hover:shadow-card hover:bg-white hover:border-pryce-blue/40 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-pryce-navy text-white flex items-center justify-center font-bold text-lg mb-6">
                02
              </div>
              <h3 className="text-2xl font-bold font-display text-pryce-navy mb-3">
                Consultative Inside Closing
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed font-normal mb-6">
                Seasoned commercial account executives conducting live discovery calls, tailored product demonstrations, objection handling, and proposal generation.
              </p>
              <div className="flex items-center space-x-2 text-xs font-semibold text-pryce-blue">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Higher Win-Rates and Shortened Cycles</span>
              </div>
            </div>

            <div className="bg-slate-50/80 rounded-3xl p-8 border border-slate-200/80 shadow-xs hover:shadow-card hover:bg-white hover:border-pryce-blue/40 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-pryce-navy text-white flex items-center justify-center font-bold text-lg mb-6">
                03
              </div>
              <h3 className="text-2xl font-bold font-display text-pryce-navy mb-3">
                Outbound Acquisition & Multi-Touch Cadences
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed font-normal mb-6">
                Disciplined omnichannel sequences combining personalized cold calling, video messaging, LinkedIn social touches, and hyper-targeted email follow-ups.
              </p>
              <div className="flex items-center space-x-2 text-xs font-semibold text-pryce-blue">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Predictable Commercial Pipeline</span>
              </div>
            </div>

            <div className="bg-slate-50/80 rounded-3xl p-8 border border-slate-200/80 shadow-xs hover:shadow-card hover:bg-white hover:border-pryce-blue/40 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-pryce-navy text-white flex items-center justify-center font-bold text-lg mb-6">
                04
              </div>
              <h3 className="text-2xl font-bold font-display text-pryce-navy mb-3">
                Account Growth & Retention
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed font-normal mb-6">
                Dedicated customer success and upsell specialists ensuring high net revenue retention (NRR), proactive renewals, and cross-selling across existing accounts.
              </p>
              <div className="flex items-center space-x-2 text-xs font-semibold text-pryce-blue">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Maximized Customer Lifetime Value</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-6 sm:p-10 rounded-3xl bg-gradient-to-r from-pryce-dark via-pryce-navy to-pryce-blue text-white space-y-6 shadow-xl text-center">
            <h3 className="text-3xl font-black font-display text-white">
              Scale Your Sales Capacity Without Payroll Risk
            </h3>
            <p className="text-sm text-slate-200 max-w-2xl mx-auto leading-relaxed">
              Pryce recruits, onboards, and manages dedicated inside sales teams mapped strictly to your conversion metrics and closed revenue targets.
            </p>
            <div>
              <button
                onClick={onOpenEvaluation}
                className="bg-white hover:bg-slate-100 text-pryce-navy font-bold text-sm px-8 py-3.5 rounded-xl shadow-md transition-all"
              >
                Get a Free Inside Sales Assessment
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
