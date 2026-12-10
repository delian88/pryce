import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserCheck,
  ShieldCheck,
  GraduationCap,
  Megaphone,
  Database,
  Bot,
  CheckCircle2,
  ArrowRight,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { subscriptionPillars, aboutContent } from '../data/content';

interface SubscriptionPillarsProps {
  onOpenEvaluation: (preset?: { tier?: string; billingCycle?: 'weekly' | 'monthly' | 'annual' }) => void;
}

const pillarIcons: Record<string, React.ReactNode> = {
  UserCheck: <UserCheck className="w-6 h-6 text-pryce-cyan" />,
  ShieldCheck: <ShieldCheck className="w-6 h-6 text-pryce-cyan" />,
  GraduationCap: <GraduationCap className="w-6 h-6 text-pryce-cyan" />,
  Megaphone: <Megaphone className="w-6 h-6 text-pryce-cyan" />,
  Database: <Database className="w-6 h-6 text-pryce-cyan" />,
  Bot: <Bot className="w-6 h-6 text-pryce-cyan" />
};

export const SubscriptionPillars: React.FC<SubscriptionPillarsProps> = ({ onOpenEvaluation }) => {
  const [expandedId, setExpandedId] = useState<string | null>('marketing-tools');

  return (
    <section id="subscription-pillars" className="py-16 lg:py-24 xl:py-28 bg-white relative overflow-hidden">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Platform Overview Header (Part 2.2 & 2.3) */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-4">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-xs font-bold text-pryce-navy uppercase tracking-wider">
            <span className="inline-block w-2 h-2 rounded-full bg-pryce-blue"></span>
            <span>Everything Included in Your Pryce Subscription</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display text-pryce-navy tracking-tight">
            6 Core Pillars Built Into One Commercial Subscription
          </h2>

          <p className="text-sm sm:text-base lg:text-lg text-slate-600 leading-relaxed">
            {aboutContent.body}
          </p>
        </div>

        {/* 6 Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 xl:gap-8">
          {subscriptionPillars.map((pillar) => {
            const isExpanded = expandedId === pillar.id;
            const isShotora = pillar.id === 'shotora-ai-call-center';

            return (
              <div
                key={pillar.id}
                className={`rounded-3xl p-5 sm:p-7 border transition-all duration-300 flex flex-col justify-between ${
                  isShotora
                    ? 'bg-gradient-to-br from-pryce-navy via-pryce-dark to-[#131640] text-white border-blue-400/30 shadow-card'
                    : 'bg-slate-50/80 hover:bg-white text-slate-800 border-slate-200/80 hover:border-pryce-blue/40 shadow-xs hover:shadow-card'
                }`}
              >
                <div>
                  {/* Card Top Row */}
                  <div className="flex items-start justify-between gap-3 mb-5">
                    <div
                      className={`w-13 h-13 p-3 rounded-2xl flex items-center justify-center shadow-md ${
                        isShotora ? 'bg-pryce-blue' : 'bg-pryce-navy'
                      }`}
                    >
                      {pillarIcons[pillar.iconName]}
                    </div>
                    <div className="flex items-center space-x-2">
                      {pillar.badge && (
                        <span
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                            isShotora
                              ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40'
                              : 'bg-blue-100 text-pryce-blue'
                          }`}
                        >
                          {pillar.badge}
                        </span>
                      )}
                      <span
                        className={`text-2xl font-black font-display ${
                          isShotora ? 'text-white/25' : 'text-slate-300'
                        }`}
                      >
                        {pillar.number}
                      </span>
                    </div>
                  </div>

                  {/* Title & Summary */}
                  <h3
                    className={`text-xl font-bold font-display mb-2.5 leading-snug ${
                      isShotora ? 'text-white' : 'text-pryce-navy'
                    }`}
                  >
                    {pillar.title}
                  </h3>

                  <p
                    className={`text-xs sm:text-sm leading-relaxed mb-5 ${
                      isShotora ? 'text-slate-200' : 'text-slate-600'
                    }`}
                  >
                    {pillar.summary}
                  </p>

                  {/* Sub-items list */}
                  <div className="space-y-2.5 mb-5">
                    {(isExpanded ? pillar.items : pillar.items.slice(0, 3)).map((item, idx) => (
                      <div key={idx} className="flex items-start space-x-2.5 text-xs">
                        {item.code ? (
                          <span
                            className={`w-5 h-5 rounded-md flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5 ${
                              isShotora
                                ? 'bg-cyan-400/20 text-cyan-200'
                                : 'bg-blue-100 text-pryce-blue'
                            }`}
                          >
                            {item.code}
                          </span>
                        ) : (
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              isShotora ? 'text-pryce-cyan' : 'text-emerald-500'
                            }`}
                          />
                        )}
                        <div>
                          <span
                            className={`font-bold ${isShotora ? 'text-white' : 'text-slate-800'}`}
                          >
                            {item.title}
                          </span>
                          {isExpanded && (
                            <p
                              className={`mt-0.5 leading-relaxed ${
                                isShotora ? 'text-slate-300' : 'text-slate-600'
                              }`}
                            >
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Expand / Collapse toggle */}
                <div
                  className={`pt-4 border-t flex items-center justify-between ${
                    isShotora ? 'border-white/15' : 'border-slate-200/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : pillar.id)}
                    className={`inline-flex items-center space-x-1.5 text-xs font-bold transition-colors ${
                      isShotora
                        ? 'text-cyan-300 hover:text-white'
                        : 'text-pryce-blue hover:text-pryce-navy'
                    }`}
                  >
                    <span>
                      {isExpanded
                        ? 'Show Less'
                        : `View All ${pillar.items.length} Deliverables`}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider ${
                      isShotora ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    Included
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* CTA Banner to Pricing & How We Work */}
        <div className="mt-12 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-pryce-dark via-pryce-navy to-pryce-blue text-white shadow-xl flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="space-y-1.5 text-center lg:text-left">
            <span className="text-xs font-bold uppercase tracking-wider text-pryce-cyan">
              Growth · Scale · Enterprise
            </span>
            <h3 className="text-2xl sm:text-3xl font-black font-display text-white">
              Ready to unlock all 6 pillars under one predictable subscription?
            </h3>
            <p className="text-xs sm:text-sm text-slate-200 max-w-2xl">
              Compare Pryce Growth (1–5 marketers), Pryce Scale (6–25 marketers), and Pryce Enterprise (25+ marketers) or deploy your first KYM-vetted cohort in 7–10 business days.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0 w-full sm:w-auto">
            <Link
              to="/pricing"
              className="inline-flex items-center justify-center space-x-2 bg-white hover:bg-slate-100 text-pryce-navy font-bold text-sm px-6 py-3.5 rounded-xl shadow-md transition-colors"
            >
              <span>View Pricing & Matrix</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              onClick={() => onOpenEvaluation()}
              className="inline-flex items-center justify-center space-x-2 bg-pryce-cyan/20 hover:bg-pryce-cyan/30 border border-pryce-cyan/40 text-white font-bold text-sm px-6 py-3.5 rounded-xl transition-colors"
            >
              <span>Start Subscription</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
