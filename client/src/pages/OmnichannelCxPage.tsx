import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { omnichannelCxDetail } from '../data/content';
import { Headphones, CheckCircle2, ArrowRight, MessageSquare, Phone, Mail, HeartHandshake, ShieldCheck } from 'lucide-react';

interface Props {
  onOpenEvaluation: () => void;
}

export const OmnichannelCxPage: React.FC<Props> = ({ onOpenEvaluation }) => {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Omnichannel CX & Retention | Pryce Intercontinental Services Ltd";
  }, []);

  return (
    <div className="pt-8 pb-20">
      {/* Hero Banner */}
      <section className="bg-gradient-to-b from-slate-50 via-white to-white py-14 lg:py-20 border-b border-slate-100">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-emerald-100 text-xs font-bold text-emerald-800 uppercase tracking-wider">
              <Headphones className="w-4 h-4 text-emerald-600" />
              <span>Customer Experience & Retention</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display text-pryce-navy tracking-tight leading-[1.15]">
              {omnichannelCxDetail.headline}
            </h1>

            <p className="text-lg text-slate-600 leading-relaxed font-normal">
              {omnichannelCxDetail.overview}
            </p>

            <div className="pt-2 flex flex-wrap gap-4">
              <button
                onClick={onOpenEvaluation}
                className="inline-flex items-center space-x-2 bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white font-bold text-base px-7 py-3.5 rounded-xl shadow-md transition-all"
              >
                <span>Request Omnichannel CX Audit</span>
                <ArrowRight className="w-5 h-5 text-pryce-cyan" />
              </button>
              <Link
                to="/contact"
                className="inline-flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-base px-6 py-3.5 rounded-xl transition-colors"
              >
                <span>Speak With CX Director</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* What We Deliver */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-pryce-blue">
              Comprehensive Lifecycle Support
            </span>
            <h2 className="text-3xl sm:text-4xl font-black font-display text-pryce-navy">
              What We Deliver
            </h2>
            <p className="text-sm text-slate-600">
              Coordinated responsiveness across every digital, voice, and messaging channel your customers use.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8">
            {omnichannelCxDetail.whatWeDeliver.map((item, idx) => (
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
                <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-600">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>Sub-30 Second Average First Response SLA</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Supported Channels Grid */}
      <section className="py-16 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h3 className="text-2xl sm:text-3xl font-black font-display text-pryce-navy mb-2">
              Integrated ShotoraAI Omnichannel Infrastructure
            </h3>
            <p className="text-sm text-slate-600">
              Provisioned under your single Pryce subscription and synced directly into your CRM—no separate AI vendor contract required.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <Phone className="w-8 h-8 text-pryce-cyan mx-auto mb-3" />
              <div className="font-bold text-sm text-pryce-navy">Dedicated Phone Number</div>
              <div className="text-xs text-slate-500 mt-1">24/7 ShotoraAI Voice Agent</div>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <HeartHandshake className="w-8 h-8 text-emerald-500 mx-auto mb-3" />
              <div className="font-bold text-sm text-pryce-navy">WhatsApp Business AI</div>
              <div className="text-xs text-slate-500 mt-1">Auto-sends e-brochures &amp; quotes</div>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <MessageSquare className="w-8 h-8 text-pryce-blue mx-auto mb-3" />
              <div className="font-bold text-sm text-pryce-navy">Website AI Chat Widget</div>
              <div className="text-xs text-slate-500 mt-1">&lt; 5 sec automated response</div>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <Mail className="w-8 h-8 text-indigo-500 mx-auto mb-3" />
              <div className="font-bold text-sm text-pryce-navy">Live Pryce CRM Sync</div>
              <div className="text-xs text-slate-500 mt-1">Instant routing to human reps</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-6 sm:p-10 rounded-3xl bg-gradient-to-r from-pryce-dark via-pryce-navy to-pryce-blue text-white space-y-6 shadow-xl text-center">
            <h3 className="text-3xl font-black font-display text-white">
              Turn Customer Support into a Measurable Profit Center
            </h3>
            <p className="text-sm text-slate-200 max-w-2xl mx-auto leading-relaxed">
              Pryce unifies post-sale engagement across every touchpoint so customers experience consistent, high-trust support throughout their lifecycle.
            </p>
            <div>
              <button
                onClick={onOpenEvaluation}
                className="bg-white hover:bg-slate-100 text-pryce-navy font-bold text-sm px-8 py-3.5 rounded-xl shadow-md transition-all"
              >
                Schedule an Omnichannel Evaluation
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
