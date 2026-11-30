import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { consultingDetail } from '../data/content';
import { Compass, CheckCircle2, ArrowRight, LineChart, FileText, Settings, ShieldCheck } from 'lucide-react';

interface Props {
  onOpenEvaluation: () => void;
}

export const ConsultingPage: React.FC<Props> = ({ onOpenEvaluation }) => {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Commercial & CX Consulting | Pryce Intercontinental Services Ltd";
  }, []);

  return (
    <div className="pt-8 pb-20">
      {/* Hero Banner */}
      <section className="bg-gradient-to-b from-slate-50 via-white to-white py-16 lg:py-24 xl:py-28 2xl:py-32 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-purple-100 text-xs font-bold text-purple-800 uppercase tracking-wider">
              <Compass className="w-4 h-4 text-purple-600" />
              <span>Revenue Operations & Advisory</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl xl:text-7xl font-black font-display text-pryce-navy tracking-tight leading-[1.15]">
              {consultingDetail.headline}
            </h1>

            <p className="text-lg text-slate-600 leading-relaxed font-normal">
              {consultingDetail.overview}
            </p>

            <div className="pt-2 flex flex-wrap gap-4">
              <button
                onClick={onOpenEvaluation}
                className="inline-flex items-center space-x-2 bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white font-bold text-base px-7 py-3.5 rounded-xl shadow-md transition-all"
              >
                <span>Request Commercial Funnel Audit</span>
                <ArrowRight className="w-5 h-5 text-pryce-cyan" />
              </button>
              <Link
                to="/contact"
                className="inline-flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-base px-6 py-3.5 rounded-xl transition-colors"
              >
                <span>Book Leadership Strategy Call</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Advisory Scope */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-pryce-blue">
              Strategic Diagnostic Framework
            </span>
            <h2 className="text-3xl sm:text-4xl font-black font-display text-pryce-navy">
              Advisory Scope
            </h2>
            <p className="text-sm text-slate-600">
              Audit your marketing-to-sales funnel, eliminate conversion bottlenecks, and optimize revenue operations through data-backed strategy and QA frameworks.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-8">
            {consultingDetail.advisoryScope.map((item, idx) => (
              <div
                key={idx}
                className="bg-slate-50/80 rounded-3xl p-8 border border-slate-200/80 shadow-xs hover:shadow-card hover:bg-white hover:border-purple-400/40 transition-all duration-300"
              >
                <div className="w-12 h-12 rounded-2xl bg-purple-900 text-white flex items-center justify-center font-bold text-lg mb-6">
                  0{idx + 1}
                </div>
                <h3 className="text-xl font-bold font-display text-pryce-navy mb-3">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed font-normal">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Consulting Deliverables Checklist */}
      <section className="py-16 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <h3 className="text-2xl sm:text-3xl font-black font-display text-pryce-navy mb-2">
              Measurable Strategic Deliverables
            </h3>
            <p className="text-sm text-slate-600">
              Tangible playbooks and governance matrices delivered to your executive board.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <LineChart className="w-7 h-7 text-pryce-blue mb-3" />
              <div className="font-bold text-sm text-slate-800">Funnel Leakage Matrix</div>
              <p className="text-xs text-slate-500 mt-1">Quantified conversion drop-offs from MQL to SQL to Closed Won.</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <FileText className="w-7 h-7 text-purple-600 mb-3" />
              <div className="font-bold text-sm text-slate-800">Outbound Sales Playbook</div>
              <p className="text-xs text-slate-500 mt-1">Ready-to-execute cadence scripts, objection matrices, and talk tracks.</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <Settings className="w-7 h-7 text-emerald-600 mb-3" />
              <div className="font-bold text-sm text-slate-800">CRM Automation Schema</div>
              <p className="text-xs text-slate-500 mt-1">Lead routing rules, SLA escalations, and automated task workflows.</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <ShieldCheck className="w-7 h-7 text-sky-600 mb-3" />
              <div className="font-bold text-sm text-slate-800">QA & SLA Scorecards</div>
              <p className="text-xs text-slate-500 mt-1">Quality benchmarks, agent call review rubrics, and KPI boards.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-6 sm:p-10 rounded-3xl bg-gradient-to-r from-pryce-dark via-pryce-navy to-purple-900 text-white space-y-6 shadow-xl text-center">
            <h3 className="text-3xl font-black font-display text-white">
              Diagnose Bottlenecks Before Spending More on Acquisition
            </h3>
            <p className="text-sm text-slate-200 max-w-2xl mx-auto leading-relaxed">
              Pryce partners with leadership teams to diagnose funnel drop-offs, refine go-to-market playbooks, and implement measurable performance governance.
            </p>
            <div>
              <button
                onClick={onOpenEvaluation}
                className="bg-white hover:bg-slate-100 text-pryce-navy font-bold text-sm px-8 py-3.5 rounded-xl shadow-md transition-all"
              >
                Request Commercial & CX Audit
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
