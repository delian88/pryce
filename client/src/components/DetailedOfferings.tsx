import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  marketingOutsourcingDetail,
  salesRepOutsourcingDetail,
  omnichannelCxDetail,
  consultingDetail
} from '../data/content';
import {
  Megaphone,
  Users,
  Headphones,
  Compass,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  TrendingUp,
  BarChart2,
  ShieldCheck
} from 'lucide-react';

interface DetailedOfferingsProps {
  onOpenEvaluation: () => void;
}

export const DetailedOfferings: React.FC<DetailedOfferingsProps> = ({ onOpenEvaluation }) => {
  const [activeTab, setActiveTab] = useState<'marketing' | 'salesReps' | 'cx' | 'consulting'>('marketing');

  return (
    <section className="py-20 lg:py-28 xl:py-32 2xl:py-36 bg-white relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-14 space-y-4">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-slate-100 text-xs font-bold text-pryce-navy uppercase tracking-wider">
            <span>Detailed Operational Frameworks</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-black font-display text-pryce-navy tracking-tight">
            Deep-Dive Into Our Core Capabilities
          </h2>

          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            Explore the exact workflows, squads, and governance models we deploy to transform your commercial operations.
          </p>
        </div>

        {/* Tab Navigation Pill Bar matching Elementor JetTabs */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-10 sm:mb-12">
          <button
            onClick={() => setActiveTab('marketing')}
            className={`flex items-center space-x-1.5 sm:space-x-2.5 px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 ${
              activeTab === 'marketing'
                ? 'bg-pryce-navy text-white shadow-card scale-105'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Megaphone className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-pryce-cyan shrink-0" />
            <span>Marketing Outsourcing</span>
            <span className="text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 rounded-full bg-blue-500/30 text-cyan-200">
              Flagship
            </span>
          </button>

          <button
            onClick={() => setActiveTab('salesReps')}
            className={`flex items-center space-x-1.5 sm:space-x-2.5 px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 ${
              activeTab === 'salesReps'
                ? 'bg-pryce-navy text-white shadow-card scale-105'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Users className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-pryce-cyan shrink-0" />
            <span>Sales Reps & BDRs</span>
          </button>

          <button
            onClick={() => setActiveTab('cx')}
            className={`flex items-center space-x-1.5 sm:space-x-2.5 px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 ${
              activeTab === 'cx'
                ? 'bg-pryce-navy text-white shadow-card scale-105'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Headphones className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-pryce-cyan shrink-0" />
            <span>Omnichannel CX & Retention</span>
          </button>

          <button
            onClick={() => setActiveTab('consulting')}
            className={`flex items-center space-x-1.5 sm:space-x-2.5 px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 ${
              activeTab === 'consulting'
                ? 'bg-pryce-navy text-white shadow-card scale-105'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Compass className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-pryce-cyan shrink-0" />
            <span>Commercial & CX Consulting</span>
          </button>
        </div>

        {/* Tab 1: Marketing Outsourcing */}
        {activeTab === 'marketing' && (
          <div className="bg-slate-50 rounded-3xl p-5 sm:p-12 border border-slate-200/80 shadow-soft animate-in fade-in duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-6">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-100 text-pryce-blue text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Flagship Commercial Offering</span>
                </div>

                <h3 className="text-3xl font-black font-display text-pryce-navy leading-tight">
                  {marketingOutsourcingDetail.headline}
                </h3>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {marketingOutsourcingDetail.overview}
                </p>

                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={onOpenEvaluation}
                    className="inline-flex items-center justify-center space-x-2 bg-pryce-navy hover:bg-pryce-dark text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md transition-colors"
                  >
                    <span>Deploy Marketing Squad</span>
                    <ArrowRight className="w-4 h-4 text-pryce-cyan" />
                  </button>

                  <Link
                    to="/services/marketing-outsourcing"
                    className="inline-flex items-center justify-center text-sm font-bold text-pryce-blue hover:text-pryce-navy px-4 py-3"
                  >
                    View Full Service Details →
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
                {marketingOutsourcingDetail.whatWeDeliver.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-white p-6 rounded-2xl border border-slate-200/70 shadow-xs hover:border-pryce-blue/40 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-pryce-blue flex items-center justify-center mb-4 font-bold text-sm">
                      0{idx + 1}
                    </div>
                    <h4 className="text-base font-bold font-display text-pryce-navy mb-2">
                      {item.title}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed font-normal">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Sales Reps & BDRs */}
        {activeTab === 'salesReps' && (
          <div className="bg-slate-50 rounded-3xl p-5 sm:p-12 border border-slate-200/80 shadow-soft animate-in fade-in duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-6">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-100 text-sky-800 text-xs font-bold">
                  <Users className="w-3.5 h-3.5" />
                  <span>Outbound Sales Acceleration</span>
                </div>

                <h3 className="text-3xl font-black font-display text-pryce-navy leading-tight">
                  {salesRepOutsourcingDetail.headline}
                </h3>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {salesRepOutsourcingDetail.overview}
                </p>

                {/* Key Business Outcomes */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Key Business Outcomes
                  </h4>
                  {salesRepOutsourcingDetail.keyOutcomes.map((out, idx) => (
                    <div key={idx} className="flex items-start space-x-2.5 text-xs text-slate-700 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{out}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <Link
                    to="/services/sales-rep-outsourcing"
                    className="inline-flex items-center space-x-2 bg-pryce-navy hover:bg-pryce-dark text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md transition-colors"
                  >
                    <span>Hire Dedicated BDRs</span>
                    <ArrowRight className="w-4 h-4 text-pryce-cyan" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <h4 className="text-sm font-bold text-pryce-navy uppercase tracking-wider">
                  Core Capabilities
                </h4>
                {salesRepOutsourcingDetail.coreCapabilities.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-white p-6 rounded-2xl border border-slate-200/70 shadow-xs flex items-start space-x-4"
                  >
                    <div className="w-10 h-10 rounded-xl bg-cyan-50 text-pryce-blue flex items-center justify-center shrink-0 font-bold">
                      {idx + 1}
                    </div>
                    <div>
                      <h4 className="text-base font-bold font-display text-pryce-navy mb-1.5">
                        {item.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Omnichannel CX */}
        {activeTab === 'cx' && (
          <div className="bg-slate-50 rounded-3xl p-5 sm:p-12 border border-slate-200/80 shadow-soft animate-in fade-in duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-6">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                  <Headphones className="w-3.5 h-3.5" />
                  <span>Lifecycle Retention Engine</span>
                </div>

                <h3 className="text-3xl font-black font-display text-pryce-navy leading-tight">
                  {omnichannelCxDetail.headline}
                </h3>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {omnichannelCxDetail.overview}
                </p>

                <div className="pt-2">
                  <Link
                    to="/services/omnichannel-cx"
                    className="inline-flex items-center space-x-2 bg-pryce-navy hover:bg-pryce-dark text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md transition-colors"
                  >
                    <span>Explore CX Operations</span>
                    <ArrowRight className="w-4 h-4 text-pryce-cyan" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-5">
                {omnichannelCxDetail.whatWeDeliver.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-white p-7 rounded-2xl border border-slate-200/70 shadow-xs"
                  >
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">
                        {idx + 1}
                      </div>
                      <h4 className="text-lg font-bold font-display text-pryce-navy">
                        {item.title}
                      </h4>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed pl-11">
                      {item.description}
                    </p>
                  </div>
                ))}

                <div className="p-6 rounded-2xl bg-gradient-to-r from-pryce-dark to-pryce-navy text-white flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-pryce-cyan uppercase">
                      24/7 Global SLA
                    </div>
                    <div className="text-sm font-semibold text-slate-200">
                      Live Chat, WhatsApp, Email, & Voice across 28+ languages
                    </div>
                  </div>
                  <ShieldCheck className="w-8 h-8 text-cyan-400 shrink-0 ml-4" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Commercial & CX Consulting */}
        {activeTab === 'consulting' && (
          <div className="bg-slate-50 rounded-3xl p-5 sm:p-12 border border-slate-200/80 shadow-soft animate-in fade-in duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-6">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-bold">
                  <Compass className="w-3.5 h-3.5" />
                  <span>Strategic Funnel Optimization</span>
                </div>

                <h3 className="text-3xl font-black font-display text-pryce-navy leading-tight">
                  {consultingDetail.headline}
                </h3>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {consultingDetail.overview}
                </p>

                <div className="pt-2">
                  <Link
                    to="/services/commercial-consulting"
                    className="inline-flex items-center space-x-2 bg-pryce-navy hover:bg-pryce-dark text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md transition-colors"
                  >
                    <span>Request Funnel Audit</span>
                    <ArrowRight className="w-4 h-4 text-pryce-cyan" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <h4 className="text-sm font-bold text-pryce-navy uppercase tracking-wider">
                  Advisory Scope
                </h4>
                {consultingDetail.advisoryScope.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-white p-6 rounded-2xl border border-slate-200/70 shadow-xs flex items-start space-x-4"
                  >
                    <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0 font-bold">
                      {idx + 1}
                    </div>
                    <div>
                      <h4 className="text-base font-bold font-display text-pryce-navy mb-1.5">
                        {item.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>
    </section>
  );
};
