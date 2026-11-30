import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { salesRepOutsourcingDetail } from '../data/content';
import { Users, CheckCircle2, ArrowRight, ShieldCheck, Target, PhoneCall, Calendar, BarChart2 } from 'lucide-react';

interface Props {
  onOpenEvaluation: () => void;
}

export const SalesRepOutsourcingPage: React.FC<Props> = ({ onOpenEvaluation }) => {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Business Development Agents & Sales Rep Outsourcing | Pryce";
  }, []);

  return (
    <div className="pt-8 pb-20">
      {/* Hero Banner */}
      <section className="bg-gradient-to-b from-slate-50 via-white to-white py-16 lg:py-24 xl:py-28 2xl:py-32 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-cyan-100 text-xs font-bold text-sky-800 uppercase tracking-wider">
              <Users className="w-4 h-4 text-pryce-blue" />
              <span>Dedicated Outbound Sales Talent</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl xl:text-7xl font-black font-display text-pryce-navy tracking-tight leading-[1.15]">
              {salesRepOutsourcingDetail.headline}
            </h1>

            <p className="text-lg text-slate-600 leading-relaxed font-normal">
              {salesRepOutsourcingDetail.overview}
            </p>

            <div className="pt-2 flex flex-wrap gap-4">
              <button
                onClick={onOpenEvaluation}
                className="inline-flex items-center space-x-2 bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white font-bold text-base px-7 py-3.5 rounded-xl shadow-md transition-all"
              >
                <span>Deploy Dedicated BDRs</span>
                <ArrowRight className="w-5 h-5 text-pryce-cyan" />
              </button>
              <Link
                to="/contact"
                className="inline-flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-base px-6 py-3.5 rounded-xl transition-colors"
              >
                <span>Schedule a Sales Cadence Call</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-pryce-blue">
              Outbound Sales Excellence
            </span>
            <h2 className="text-3xl sm:text-4xl font-black font-display text-pryce-navy">
              Core Capabilities
            </h2>
            <p className="text-sm text-slate-600">
              Our BDR squads operate seamlessly inside your sales stack to keep your executive closers focused on high-intent deals.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-8">
            {salesRepOutsourcingDetail.coreCapabilities.map((item, idx) => (
              <div
                key={idx}
                className="bg-slate-50/80 rounded-3xl p-8 border border-slate-200/80 shadow-xs hover:shadow-card hover:bg-white hover:border-pryce-blue/40 transition-all duration-300"
              >
                <div className="w-12 h-12 rounded-2xl bg-pryce-navy text-white flex items-center justify-center font-bold text-lg mb-6">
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

      {/* Key Business Outcomes */}
      <section className="py-16 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <h2 className="text-3xl font-black font-display text-pryce-navy mb-4">
              Key Business Outcomes
            </h2>
            <p className="text-sm text-slate-600">
              Measurable operational and commercial advantages you achieve from month one.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-8">
            {salesRepOutsourcingDetail.keyOutcomes.map((outcome, idx) => (
              <div
                key={idx}
                className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200 shadow-soft flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-pryce-blue flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                  </div>
                  <h4 className="text-base font-bold text-slate-800 leading-relaxed mb-4">
                    {outcome}
                  </h4>
                </div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Guaranteed Operational Standard
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow Integration Details */}
      <section className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-6 sm:p-10 rounded-3xl bg-gradient-to-r from-pryce-dark via-pryce-navy to-pryce-blue text-white space-y-6 shadow-xl text-center">
            <h3 className="text-3xl font-black font-display text-white">
              Ready to Fill Your Pipeline With High-Intent Meetings?
            </h3>
            <p className="text-sm text-slate-200 max-w-2xl mx-auto leading-relaxed">
              Eliminate recruitment delays and fixed employment overhead. Deploy dedicated Business Development Agents trained on your value proposition today.
            </p>
            <div>
              <button
                onClick={onOpenEvaluation}
                className="bg-white hover:bg-slate-100 text-pryce-navy font-bold text-sm px-8 py-3.5 rounded-xl shadow-md transition-all"
              >
                Get a Sales Rep Outsourcing Assessment
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
