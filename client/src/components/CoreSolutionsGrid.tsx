import React from 'react';
import { Link } from 'react-router-dom';
import { coreSolutions } from '../data/content';
import { Megaphone, Users, BarChart3, Headphones, Compass, ArrowRight, Check } from 'lucide-react';

const iconMap: Record<string, React.ReactNode> = {
  Megaphone: <Megaphone className="w-6 h-6 text-white" />,
  Users: <Users className="w-6 h-6 text-white" />,
  BarChart3: <BarChart3 className="w-6 h-6 text-white" />,
  Headphones: <Headphones className="w-6 h-6 text-white" />,
  Compass: <Compass className="w-6 h-6 text-white" />
};

export const CoreSolutionsGrid: React.FC = () => {
  return (
    <section id="solutions-grid" className="py-16 lg:py-24 xl:py-28 bg-slate-50 relative">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-4">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-blue-100/70 text-xs font-bold text-pryce-blue uppercase tracking-wider">
            <span>Core Solutions Grid</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display text-pryce-navy tracking-tight">
            Our Solutions for Your Business
          </h2>

          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            High-impact operational models engineered to eliminate revenue bottlenecks, fuel outbound sales, and protect customer lifetime value.
          </p>
        </div>

        {/* 5 Cards Grid: Top 2 large cards, bottom 3 balanced cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 xl:gap-8">
          
          {/* Card 1: Top Solution / Core Focal Point highlighted */}
          {coreSolutions.map((item) => {
            const isHighlighted = item.badge === 'Top Solution';
            return (
              <div
                key={item.id}
                className={`relative rounded-3xl p-5 sm:p-8 transition-all duration-300 flex flex-col justify-between ${
                  isHighlighted
                    ? 'bg-gradient-to-br from-pryce-navy via-pryce-dark to-[#131640] text-white shadow-card hover:shadow-2xl md:col-span-2 lg:col-span-1 border border-blue-400/30'
                    : 'bg-white text-slate-800 shadow-soft hover:shadow-card border border-slate-200/80 hover:border-pryce-blue/40'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-6">
                    <div
                      className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-md shrink-0 ${
                        isHighlighted ? 'bg-pryce-blue' : 'bg-pryce-navy'
                      }`}
                    >
                      {iconMap[item.iconName]}
                    </div>

                    {item.badge && (
                      <span
                        className={`inline-flex items-center text-xs font-bold px-3 py-1 rounded-full ${
                          isHighlighted
                            ? 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/40'
                            : 'bg-blue-50 text-pryce-blue border border-blue-200'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>

                  <h3
                    className={`text-2xl font-bold font-display mb-3 ${
                      isHighlighted ? 'text-white' : 'text-pryce-navy'
                    }`}
                  >
                    {item.title}
                  </h3>

                  <p
                    className={`text-sm leading-relaxed mb-6 ${
                      isHighlighted ? 'text-slate-200' : 'text-slate-600'
                    }`}
                  >
                    {item.summary}
                  </p>

                  {/* Deliverables Bullet List */}
                  {item.deliverables && (
                    <div className="space-y-2.5 mb-8">
                      {item.deliverables.map((deliv, i) => (
                        <div key={i} className="flex items-center space-x-2 text-xs">
                          <div
                            className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                              isHighlighted ? 'bg-cyan-400/20 text-cyan-300' : 'bg-blue-100 text-pryce-blue'
                            }`}
                          >
                            <Check className="w-2.5 h-2.5" />
                          </div>
                          <span className={isHighlighted ? 'text-slate-200' : 'text-slate-700 font-medium'}>
                            {deliv}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-200/30">
                  <Link
                    to={item.slug}
                    className={`inline-flex items-center space-x-2 text-sm font-bold transition-all group ${
                      isHighlighted
                        ? 'text-cyan-300 hover:text-white'
                        : 'text-pryce-navy hover:text-pryce-blue'
                    }`}
                  >
                    <span>Explore Detailed Offering</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            );
          })}

        </div>

      </div>
    </section>
  );
};
