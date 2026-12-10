import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { subscriptionPillars } from '../data/content';
import {
  Megaphone,
  Database,
  ShieldCheck,
  Bot,
  ArrowRight,
  Phone,
  MessageSquare,
  Globe
} from 'lucide-react';

interface DetailedOfferingsProps {
  onOpenEvaluation: (preset?: { tier?: string; billingCycle?: 'weekly' | 'monthly' | 'annual' }) => void;
}

export const DetailedOfferings: React.FC<DetailedOfferingsProps> = ({ onOpenEvaluation }) => {
  const [activeTab, setActiveTab] = useState<'marketingTools' | 'adminErp' | 'kymTraining' | 'shotoraAi'>('marketingTools');

  const marketingPillar = subscriptionPillars.find((p) => p.id === 'marketing-tools')!;
  const erpPillar = subscriptionPillars.find((p) => p.id === 'administrative-erp')!;
  const kymPillar = subscriptionPillars.find((p) => p.id === 'background-kym')!;
  const trainingPillar = subscriptionPillars.find((p) => p.id === 'brand-training')!;
  const shotoraPillar = subscriptionPillars.find((p) => p.id === 'shotora-ai-call-center')!;

  return (
    <section className="py-16 lg:py-24 xl:py-28 bg-white relative">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-4">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-slate-100 text-xs font-bold text-pryce-navy uppercase tracking-wider">
            <span>Platform Architecture Deep-Dive</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display text-pryce-navy tracking-tight">
            Explore the Tools Included in Your Subscription
          </h2>

          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            Every Pryce subscription unlocks our AI Marketing Tools Suite, Administrative & Inventory ERP, KYM Verification & Training, and 24/7 ShotoraAI Customer Care.
          </p>
        </div>

        {/* Tab Navigation Pill Bar */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-10 sm:mb-12">
          <button
            onClick={() => setActiveTab('marketingTools')}
            className={`flex items-center space-x-1.5 sm:space-x-2.5 px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 ${
              activeTab === 'marketingTools'
                ? 'bg-pryce-navy text-white shadow-card scale-105'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Megaphone className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-pryce-cyan shrink-0" />
            <span>Marketing Tools (A–E)</span>
          </button>

          <button
            onClick={() => setActiveTab('adminErp')}
            className={`flex items-center space-x-1.5 sm:space-x-2.5 px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 ${
              activeTab === 'adminErp'
                ? 'bg-pryce-navy text-white shadow-card scale-105'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Database className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-pryce-cyan shrink-0" />
            <span>Admin & ERP Tools (A–F)</span>
          </button>

          <button
            onClick={() => setActiveTab('kymTraining')}
            className={`flex items-center space-x-1.5 sm:space-x-2.5 px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 ${
              activeTab === 'kymTraining'
                ? 'bg-pryce-navy text-white shadow-card scale-105'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <ShieldCheck className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-pryce-cyan shrink-0" />
            <span>KYM & Brand Training</span>
          </button>

          <button
            onClick={() => setActiveTab('shotoraAi')}
            className={`flex items-center space-x-1.5 sm:space-x-2.5 px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 ${
              activeTab === 'shotoraAi'
                ? 'bg-pryce-navy text-white shadow-card scale-105'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Bot className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-pryce-cyan shrink-0" />
            <span>ShotoraAI Call Center</span>
            <span className="text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 rounded-full bg-blue-500/30 text-cyan-200">
              24/7 AI
            </span>
          </button>
        </div>

        {/* Tab 1: Marketing Tools Suite (A-E) */}
        {activeTab === 'marketingTools' && (
          <div className="bg-slate-50 rounded-3xl p-5 sm:p-10 lg:p-12 border border-slate-200/80 shadow-soft animate-in fade-in duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-5">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-100 text-pryce-blue text-xs font-bold">
                  <Megaphone className="w-3.5 h-3.5" />
                  <span>Pillar 4 · AI-Powered Content & Campaign Engine</span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-black font-display text-pryce-navy leading-tight">
                  {marketingPillar.title}
                </h3>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {marketingPillar.overview}
                </p>

                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => onOpenEvaluation()}
                    className="inline-flex items-center justify-center space-x-2 bg-pryce-navy hover:bg-pryce-dark text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md transition-colors"
                  >
                    <span>Activate Marketing Suite</span>
                    <ArrowRight className="w-4 h-4 text-pryce-cyan" />
                  </button>
                  <Link
                    to="/pricing"
                    className="inline-flex items-center justify-center text-sm font-bold text-pryce-blue hover:text-pryce-navy px-4 py-3"
                  >
                    Compare Tier Allocations →
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {marketingPillar.items.map((item, idx) => (
                  <div
                    key={idx}
                    className={`bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/70 shadow-xs hover:border-pryce-blue/40 transition-colors ${
                      idx === marketingPillar.items.length - 1 ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-pryce-blue flex items-center justify-center mb-3 font-black text-sm">
                      {item.code || `0${idx + 1}`}
                    </div>
                    <h4 className="text-base font-bold font-display text-pryce-navy mb-1.5">
                      {item.title}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Administrative & ERP Tools (A-F) */}
        {activeTab === 'adminErp' && (
          <div className="bg-slate-50 rounded-3xl p-5 sm:p-10 lg:p-12 border border-slate-200/80 shadow-soft animate-in fade-in duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-4 space-y-5">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-bold">
                  <Database className="w-3.5 h-3.5" />
                  <span>Pillar 5 · Commercial ERP Backbone</span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-black font-display text-pryce-navy leading-tight">
                  {erpPillar.title}
                </h3>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {erpPillar.overview}
                </p>

                <div className="pt-2">
                  <Link
                    to="/how-we-work"
                    className="inline-flex items-center space-x-2 bg-pryce-navy hover:bg-pryce-dark text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md transition-colors"
                  >
                    <span>See 6-Step Operational Flow</span>
                    <ArrowRight className="w-4 h-4 text-pryce-cyan" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {erpPillar.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-white p-5 rounded-2xl border border-slate-200/70 shadow-xs hover:border-pryce-blue/40 transition-colors"
                  >
                    <div className="flex items-center space-x-3 mb-2.5">
                      <span className="w-8 h-8 rounded-lg bg-indigo-50 text-pryce-navy flex items-center justify-center font-black text-xs shrink-0">
                        {item.code}
                      </span>
                      <h4 className="text-sm sm:text-base font-bold font-display text-pryce-navy">
                        {item.title}
                      </h4>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: KYM & Brand Training */}
        {activeTab === 'kymTraining' && (
          <div className="bg-slate-50 rounded-3xl p-5 sm:p-10 lg:p-12 border border-slate-200/80 shadow-soft animate-in fade-in duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-5">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Pillars 1–3 · Talent Trust & Readiness</span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-black font-display text-pryce-navy leading-tight">
                  Know Your Marketer (KYM) Verification & Brand Certification
                </h3>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {kymPillar.overview}
                </p>

                <div className="pt-2">
                  <Link
                    to="/services/sales-rep-outsourcing"
                    className="inline-flex items-center space-x-2 bg-pryce-navy hover:bg-pryce-dark text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md transition-colors"
                  >
                    <span>Explore KYM & BDR Deployment</span>
                    <ArrowRight className="w-4 h-4 text-pryce-cyan" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {kymPillar.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="bg-white p-5 rounded-2xl border border-slate-200/70 shadow-xs"
                    >
                      <h4 className="text-sm font-bold font-display text-pryce-navy mb-1.5">
                        {item.title}
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="bg-white p-5 rounded-2xl border border-blue-100 shadow-xs">
                  <div className="text-xs font-bold uppercase tracking-wider text-pryce-blue mb-3">
                    Included Brand & Product Training Curriculum
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {trainingPillar.items.map((t, i) => (
                      <div key={i} className="text-xs">
                        <div className="font-bold text-pryce-navy mb-1">{t.title}</div>
                        <p className="text-slate-600 leading-relaxed">{t.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Integrated ShotoraAI Call Center */}
        {activeTab === 'shotoraAi' && (
          <div className="bg-gradient-to-br from-pryce-deep via-pryce-navy to-pryce-dark text-white rounded-3xl p-5 sm:p-10 lg:p-12 border border-blue-400/20 shadow-card animate-in fade-in duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-5">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-400/20 text-cyan-200 text-xs font-bold border border-cyan-400/30">
                  <Bot className="w-3.5 h-3.5" />
                  <span>Pillar 6 · Native Third-Party AI Integration</span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-black font-display text-white leading-tight">
                  Integrated AI Call Center Powered by ShotoraAI
                </h3>

                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  {shotoraPillar.overview}
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="inline-flex items-center space-x-1.5 text-xs font-semibold bg-white/10 px-3 py-1.5 rounded-full text-cyan-200">
                    <Phone className="w-3.5 h-3.5" />
                    <span>Dedicated Phone</span>
                  </span>
                  <span className="inline-flex items-center space-x-1.5 text-xs font-semibold bg-white/10 px-3 py-1.5 rounded-full text-cyan-200">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>WhatsApp Business</span>
                  </span>
                  <span className="inline-flex items-center space-x-1.5 text-xs font-semibold bg-white/10 px-3 py-1.5 rounded-full text-cyan-200">
                    <Globe className="w-3.5 h-3.5" />
                    <span>Website AI Chat</span>
                  </span>
                </div>

                <div className="pt-2">
                  <Link
                    to="/services/omnichannel-cx"
                    className="inline-flex items-center space-x-2 bg-white hover:bg-slate-100 text-pryce-navy font-bold text-sm px-6 py-3 rounded-xl shadow-md transition-colors"
                  >
                    <span>Explore ShotoraAI CX</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {shotoraPillar.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-white/10 backdrop-blur-md p-5 rounded-2xl border border-white/15"
                  >
                    <div className="w-8 h-8 rounded-lg bg-cyan-400/20 text-cyan-200 flex items-center justify-center font-bold text-xs mb-3">
                      0{idx + 1}
                    </div>
                    <h4 className="text-base font-bold font-display text-white mb-1.5">
                      {item.title}
                    </h4>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {item.description}
                    </p>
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
