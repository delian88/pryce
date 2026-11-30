import React from 'react';
import { whyPartnerItems } from '../data/content';
import { TrendingUp, Target, Sliders, Zap, CheckCircle2 } from 'lucide-react';

const iconMap: Record<string, React.ReactNode> = {
  TrendingUp: <TrendingUp className="w-6 h-6 text-pryce-cyan" />,
  Target: <Target className="w-6 h-6 text-pryce-cyan" />,
  Sliders: <Sliders className="w-6 h-6 text-pryce-cyan" />,
  Zap: <Zap className="w-6 h-6 text-pryce-cyan" />
};

const numberAssetMap: Record<string, string> = {
  '01': '/assets/01-2.png',
  '02': '/assets/02-1.png',
  '03': '/assets/03-2.png',
  '04': '/assets/04-1.png'
};

export const WhyPartner: React.FC = () => {
  return (
    <section id="why-partner" className="py-16 lg:py-24 xl:py-28 bg-white relative overflow-hidden">
      {/* Background soft ambient dots */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-4">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-slate-100 text-xs font-bold text-pryce-navy uppercase tracking-wider">
            <span className="inline-block w-2 h-2 rounded-full bg-pryce-blue"></span>
            <span>Benefits of Partnering With Us</span>
          </div>
          
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display text-pryce-navy tracking-tight">
            Why Partner With Pryce?
          </h2>

          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            With our experts, you gain access to high-performance squads that align directly with your revenue targets, eliminate fixed employment overhead, and accelerate speed to market.
          </p>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 lg:gap-5 xl:gap-8">
          {whyPartnerItems.map((item, idx) => {
            const numAsset = numberAssetMap[item.number];
            return (
              <div
                key={item.id}
                className="group relative bg-slate-50/70 hover:bg-white rounded-3xl p-5 sm:p-8 border border-slate-200/80 hover:border-pryce-blue/40 shadow-xs hover:shadow-card transition-all duration-300 transform hover:-translate-y-1.5 flex flex-col justify-between"
              >
                {/* Top Row: Icon & Graphic Number Badge */}
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-14 h-14 rounded-2xl bg-pryce-navy text-white flex items-center justify-center shadow-md group-hover:bg-pryce-blue transition-colors duration-300">
                      {iconMap[item.iconName]}
                    </div>
                    
                    {/* Markam Solutions Number graphic badge */}
                    {numAsset ? (
                      <img
                        src={numAsset}
                        alt={item.number}
                        className="h-10 w-auto object-contain opacity-80 group-hover:opacity-100 transition-opacity"
                      />
                    ) : (
                      <span className="text-3xl font-black text-slate-300 font-display">
                        {item.number}
                      </span>
                    )}
                  </div>

                  <h3 className="text-xl font-bold font-display text-pryce-navy mb-3 group-hover:text-pryce-blue transition-colors">
                    {item.title}
                  </h3>

                  <p className="text-sm text-slate-600 leading-relaxed font-normal">
                    {item.description}
                  </p>
                </div>

                <div className="pt-6 mt-6 border-t border-slate-200/60 flex items-center text-xs font-bold text-pryce-navy group-hover:text-pryce-blue transition-colors">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 mr-2 shrink-0" />
                  <span>Verified Operational SLA</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Feature highlight banner beneath cards */}
        <div className="mt-14 p-5 sm:p-8 rounded-3xl bg-gradient-to-r from-pryce-dark via-pryce-navy to-pryce-blue text-white shadow-xl relative overflow-hidden">
          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center lg:text-left">
              <span className="text-xs font-bold uppercase tracking-wider text-pryce-cyan">
                Tailored Approach · Effective Solutions
              </span>
              <h3 className="text-2xl sm:text-3xl font-black font-display text-white">
                Ready to accelerate revenue and streamline customer touchpoints?
              </h3>
              <p className="text-sm text-slate-200 max-w-2xl">
                Deploy or expand dedicated marketing squads and sales reps rapidly for product launches, new territory entries, and seasonal campaigns without fixed payroll overhead.
              </p>
            </div>
            <a
              href="#contact"
              className="shrink-0 bg-white hover:bg-slate-100 text-pryce-navy font-bold text-sm px-7 py-3.5 rounded-xl shadow-md transition-all duration-200"
            >
              Consult an Outsourcing Strategist
            </a>
          </div>
        </div>

      </div>
    </section>
  );
};
